import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "নতুন অ্যাকাউন্ট" };

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
