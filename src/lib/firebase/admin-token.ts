import { auth } from "@/lib/firebase/client";

export async function getFreshAdminToken(): Promise<string> {
  if (!auth) {
    throw new Error("আবার Admin account দিয়ে লগইন করুন।");
  }
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }
  if (!auth.currentUser) {
    throw new Error("আবার Admin account দিয়ে লগইন করুন।");
  }
  return auth.currentUser.getIdToken();
}
