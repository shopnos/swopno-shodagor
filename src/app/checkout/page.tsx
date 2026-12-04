import { Suspense } from "react";
import { CheckoutPreview } from "@/components/storefront/checkout-preview";

export default function CheckoutPage() {
  return <Suspense fallback={<main className="min-h-screen p-8 text-center">Checkout লোড হচ্ছে...</main>}>
    <CheckoutPreview />
  </Suspense>;
}
