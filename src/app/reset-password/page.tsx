import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "পাসওয়ার্ড রিসেট" };

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
