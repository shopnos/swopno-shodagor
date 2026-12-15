import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";

const projectId = "demo-swopno-shodagor";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "products", "active-shirt"), { name: "Active Shirt", status: "active" });
    await setDoc(doc(db, "categories", "fashion"), { name: "Fashion", isActive: true });
    await setDoc(doc(db, "orders", "order-1"), { status: "pending" });
    await setDoc(doc(db, "users", "customer-1"), { email: "customer@example.com" });
    await setDoc(doc(db, "settings", "storefront"), { status: "published" });
    await setDoc(doc(db, "auditLogs", "audit-1"), { action: "seed" });
  });
});

after(async () => {
  await env.cleanup();
});

const contexts = [
  ["anonymous", () => env.unauthenticatedContext().firestore()],
  ["customer", () => env.authenticatedContext("customer-1", { role: "customer" }).firestore()],
  ["packer", () => env.authenticatedContext("packer-1", { role: "packer" }).firestore()],
  ["manager", () => env.authenticatedContext("manager-1", { role: "manager" }).firestore()],
  ["super_admin", () => env.authenticatedContext("owner-1", { role: "super_admin" }).firestore()],
];

for (const [role, getDb] of contexts) {
  test(`production deny-all rules block Firestore reads and writes for ${role}`, async () => {
    const db = getDb();
    for (const [collection, id] of [
      ["products", "active-shirt"],
      ["categories", "fashion"],
      ["orders", "order-1"],
      ["users", "customer-1"],
      ["settings", "storefront"],
      ["auditLogs", "audit-1"],
    ]) {
      await assertFails(getDoc(doc(db, collection, id)));
    }
    await assertFails(setDoc(doc(db, "products", `blocked-${role}`), {
      name: "Blocked", status: "active",
    }));
    await assertFails(setDoc(doc(db, "orders", `blocked-${role}`), {
      status: "pending",
    }));
  });
}
