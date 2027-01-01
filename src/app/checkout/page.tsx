import { Suspense } from "react";
import { CheckoutPreview } from "@/components/storefront/checkout-preview";
import { StoreHeader, StoreFooter } from "@/components/storefront/site-chrome";

export default function CheckoutPage() {
  return <><StoreHeader /><Suspense fallback={<main className="min-h-screen p-8 text-center">Checkout লোড হচ্ছে...</main>}>
    <CheckoutPreview />
  </Suspense><StoreFooter /></>;
}
