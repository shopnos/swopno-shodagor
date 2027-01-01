# PRODUCT.md — Siyabah Yasmin

- **Product:** **Siyabah Yasmin (সিয়াবাহ ইয়াসমিন)** — `https://siyabah.shop`
- **Purpose:** Authentic curated fashion, lifestyle, winter wear, sarees, and practical household essentials for Bangladeshi shoppers (Dhaka city, Dhaka suburb, and nationwide outside Dhaka).
- **Primary Language:** Bengali UI (`bn-BD` numerals `৳১,১৯৯` everywhere on storefront) with English product names supported naturally.

## Core Value Proposition

- Cash on Delivery (COD) nationwide
- Simple phone/one-page checkout
- WhatsApp support (`01313112216`)
- Phone-only order tracking
- Printable logo-bearing order memo

## Key Storefront Routes

- `/` — Home
- `/shop` — Catalog & search/filter
- `/products/[slug]` — Single Product
- `/cart` — Cart
- `/checkout` — Checkout
- `/order-tracking` — Order Tracking
- `/account` — Account

## Key Admin Routes

- `/admin/login`
- `/admin/dashboard`
- `/admin/orders` — pending → processing → shipped w/ courier link → delivered → returned w/ mandatory reason
- `/admin/packer`
- `/admin/products`
- `/admin/inventory`
- `/admin/coupons`
- `/admin/pos`
- `/admin/staff`
- `/admin/reports`
- `/admin/settings`
- `/admin/settings/appearance` — dynamic Bengali/English font selector + promotional offer popup

## Tech Stack & Hosting

- **Framework:** Next.js 16.5.0, React 19.3.1, TypeScript
- **Styling:** Tailwind CSS 4.1
- **Backend / Auth / Database:** Firebase Auth & Firestore (`swopno-shodagor`)
- **Media:** ImageKit
- **Hosting:** Ummah Host BD cPanel (Node.js 22 / Passenger)

## Separate Projects (Do NOT mix)

- `swopnoshodagor.shop` (WordPress)
- `shopnos/sy-accounting-app`
- `siyabah-yasmin-accounting`
