import { NextResponse } from "next/server";
import { getAdminServices, isBootstrapSecretValid, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isBootstrapSecretValid(request.headers.get("x-admin-bootstrap-secret"))) {
      return NextResponse.json({ error: "Invalid or missing bootstrap secret." }, { status: 403 });
    }

    const decoded = await verifyAdminRequest(request);
    if (!decoded.uid || !decoded.email) {
      return NextResponse.json({ error: "A verified Firebase account is required." }, { status: 403 });
    }
    const allowedEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    if (!allowedEmail || decoded.email.toLowerCase() !== allowedEmail) {
      return NextResponse.json({ error: "This account is not authorized for the initial bootstrap." }, { status: 403 });
    }

    const { auth, db } = getAdminServices();
    const stateRef = db.doc("_system/adminBootstrap");
    const reservation = await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(stateRef);
      if (!snapshot.exists) {
        transaction.create(stateRef, {
          status: "reserved",
          ownerUid: decoded.uid,
          ownerEmail: decoded.email,
          reservedAt: new Date(),
        });
        return "reserved";
      }

      const state = snapshot.data();
      if (state?.status === "complete") return "complete";
      if (state?.ownerUid === decoded.uid && state?.status === "reserved") return "reserved";
      return "unavailable";
    });

    if (reservation !== "reserved") {
      return NextResponse.json({ error: "Super Admin bootstrap has already been used or reserved." }, { status: 409 });
    }

    await auth.setCustomUserClaims(decoded.uid, { role: "super_admin" });

    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(stateRef);
      if (!snapshot.exists || snapshot.data()?.ownerUid !== decoded.uid || snapshot.data()?.status !== "reserved") {
        throw new Error("BOOTSTRAP_RESERVATION_CHANGED");
      }
      transaction.update(stateRef, {
        status: "complete",
        completedAt: new Date(),
        ownerEmail: decoded.email,
      });
      transaction.create(db.collection("auditLogs").doc(), {
        action: "bootstrap_super_admin",
        actorUid: decoded.uid,
        targetUid: decoded.uid,
        createdAt: new Date(),
      });
    });

    return NextResponse.json({
      success: true,
      message: "Super Admin role assigned. Sign out and sign in again to refresh the ID token.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
    if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Verify the account email first." }, { status: 403 });
    console.error("Admin bootstrap failed:", message);
    return NextResponse.json({ error: "Bootstrap could not be completed. Check server configuration and logs." }, { status: 500 });
  }
}
