import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";

const projectId = "demo-swopno-shodagor";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync("firestore.catalog.proposed.rules", "utf8") },
  });
  await env.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    await setDoc(doc(firestore, "products", "active-shirt"), {
      name: "Active Shirt", slug: "active-shirt", status: "active", productType: "variable",
    });
    await setDoc(doc(firestore, "products", "draft-shirt"), {
      name: "Draft Shirt", slug: "draft-shirt", status: "draft", productType: "simple",
    });
    await setDoc(doc(firestore, "products", "active-shirt", "variants", "navy-m"), {
      optionName: "Navy", size: "M", sku: "SHIRT-NAVY-M", stockQuantity: 4,
    });
    await setDoc(doc(firestore, "users", "private-profile"), { email: "private@example.com" });
    await setDoc(doc(firestore, "categories", "root-fashion"), {
      name: "Fashion", slug: "fashion", level: "category", parentId: null, isActive: true, sortOrder: 0,
    });
    await setDoc(doc(firestore, "categories", "women"), {
      name: "Women", slug: "women", level: "subcategory", parentId: "root-fashion", isActive: true, sortOrder: 0,
    });
    await setDoc(doc(firestore, "settings", "storefront"), {
      status: "published", storeNameBn: "সিয়াবাহ ইয়াসমিন",
    });
    await setDoc(doc(firestore, "settings", "integrations"), {
      status: "published", bkashEnabled: false,
    });
    await setDoc(doc(firestore, "pages", "shipping"), {
      title: "Shipping", slug: "shipping", content: "", status: "published", isVisible: true,
    });
    await setDoc(doc(firestore, "pages", "draft-policy"), {
      title: "Draft", slug: "draft-policy", content: "", status: "draft", isVisible: true,
    });
  });
});

after(async () => {
  await env.cleanup();
});

test("anonymous visitors can read active products and published public settings/pages", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, "products", "active-shirt")));
  await assertSucceeds(getDoc(doc(db, "settings", "storefront")));
  await assertSucceeds(getDoc(doc(db, "pages", "shipping")));
});

test("anonymous visitors cannot read drafts, private profiles, hidden pages or integrations", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "products", "draft-shirt")));
  await assertFails(getDoc(doc(db, "users", "private-profile")));
  await assertFails(getDoc(doc(db, "pages", "draft-policy")));
  await assertFails(getDoc(doc(db, "settings", "integrations")));
});

test("anonymous visitors can read legacy variants only for active products", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, "products", "active-shirt", "variants", "navy-m")));
  await assertFails(getDoc(doc(db, "products", "draft-shirt", "variants", "navy-m")));
});

test("manager can create and update catalog products", async () => {
  const db = env.authenticatedContext("manager-1", { role: "manager" }).firestore();
  await assertSucceeds(setDoc(doc(db, "products", "manager-product"), {
    name: "Manager Product", slug: "manager-product", status: "draft", productType: "simple",
  }));
  await assertSucceeds(setDoc(doc(db, "products", "active-shirt"), {
    name: "Updated Shirt", slug: "active-shirt", status: "active", productType: "variable",
  }));
});

test("manager can create a valid three-level category hierarchy", async () => {
  const db = env.authenticatedContext("manager-2", { role: "manager" }).firestore();
  await assertSucceeds(setDoc(doc(db, "categories", "root-home"), {
    name: "Home", slug: "home", level: "category", parentId: null, isActive: true, sortOrder: 1,
  }));
  await assertSucceeds(setDoc(doc(db, "categories", "kitchen"), {
    name: "Kitchen", slug: "kitchen", level: "subcategory", parentId: "root-home", isActive: true, sortOrder: 0,
  }));
  await assertSucceeds(setDoc(doc(db, "categories", "cookware"), {
    name: "Cookware", slug: "cookware", level: "child_category", parentId: "kitchen", isActive: true, sortOrder: 0,
  }));
});

test("category hierarchy rejects a child with a root parent", async () => {
  const db = env.authenticatedContext("manager-3", { role: "manager" }).firestore();
  await assertFails(setDoc(doc(db, "categories", "invalid-child"), {
    name: "Invalid", slug: "invalid", level: "child_category", parentId: "root-fashion", isActive: true, sortOrder: 0,
  }));
});

test("manager can update public settings and pages but not private integration settings", async () => {
  const db = env.authenticatedContext("manager-4", { role: "manager" }).firestore();
  await assertSucceeds(setDoc(doc(db, "settings", "contact"), { status: "draft", floatingChannel: "none" }));
  await assertSucceeds(setDoc(doc(db, "pages", "return-policy"), {
    title: "Return Policy", slug: "return-policy", content: "", status: "draft", isVisible: false,
  }));
  await assertFails(setDoc(doc(db, "settings", "integrations"), { bkashEnabled: true }));
});

test("customer and packer cannot write catalog, categories, settings or pages", async () => {
  const customerDb = env.authenticatedContext("customer-1", { role: "customer" }).firestore();
  const packerDb = env.authenticatedContext("packer-1", { role: "packer" }).firestore();
  const product = { name: "Blocked", slug: "blocked", status: "draft", productType: "simple" };
  const category = { name: "Blocked", slug: "blocked", level: "category", parentId: null, isActive: true, sortOrder: 0 };
  const page = { title: "Blocked", slug: "blocked", content: "", status: "draft", isVisible: false };
  await assertFails(setDoc(doc(customerDb, "products", "customer-product"), product));
  await assertFails(setDoc(doc(packerDb, "products", "packer-product"), product));
  await assertFails(setDoc(doc(customerDb, "categories", "customer-category"), category));
  await assertFails(setDoc(doc(packerDb, "categories", "packer-category"), category));
  await assertFails(setDoc(doc(customerDb, "pages", "customer-page"), page));
  await assertFails(setDoc(doc(packerDb, "settings", "storefront"), { status: "draft" }));
});

test("invalid product status is rejected even for managers", async () => {
  const db = env.authenticatedContext("manager-5", { role: "manager" }).firestore();
  await assertFails(setDoc(doc(db, "products", "invalid-product"), {
    name: "Invalid Product", slug: "invalid-product", status: "published", productType: "simple",
  }));
});
