import assert from "node:assert/strict";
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
  });
});

after(async () => {
  await env.cleanup();
});

test("anonymous visitors can read active products", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, "products", "active-shirt")));
});

test("anonymous visitors cannot read draft products or private users", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "products", "draft-shirt")));
  await assertFails(getDoc(doc(db, "users", "private-profile")));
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

test("customer and packer cannot write catalog products", async () => {
  const customerDb = env.authenticatedContext("customer-1", { role: "customer" }).firestore();
  const packerDb = env.authenticatedContext("packer-1", { role: "packer" }).firestore();
  const newProduct = {
    name: "Blocked Product", slug: "blocked-product", status: "draft", productType: "simple",
  };
  await assertFails(setDoc(doc(customerDb, "products", "customer-product"), newProduct));
  await assertFails(setDoc(doc(packerDb, "products", "packer-product"), newProduct));
});

test("invalid product status is rejected even for managers", async () => {
  const db = env.authenticatedContext("manager-2", { role: "manager" }).firestore();
  await assertFails(setDoc(doc(db, "products", "invalid-product"), {
    name: "Invalid Product", slug: "invalid-product", status: "published", productType: "simple",
  }));
});
