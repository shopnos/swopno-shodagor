# Admin operations progress (development branch)

All changes below are committed only to `setup/development-environment`. Do not merge to `main` or deploy to production until CI and hosted end-to-end tests pass.

## Implemented in code
- POS sale endpoint and screen with transactional stock reservation and audit log.
- Product CSV import/export supports simple products and variable products. Variable colour/size data is stored as JSON in the `colors` CSV column. Import creates Draft products and checks generated SKU uniqueness. Limit: 100 products / 2 MB per import; export up to 5,000 products.
- Stock report for simple and variable products.
- Admin dashboard with daily/monthly order and sales summaries, pending orders, active products and low-stock products. Dashboard reads are bounded; the API indicates when result limits are reached.
- Super Admin staff role screen and API. Manager, Packer and Customer claims can be assigned to existing Firebase Auth accounts. Role changes revoke refresh tokens; users must sign in again. Super Admin roles cannot be changed from this screen.
- Packer queue supports pending -> processing -> shipped. Manager/Super Admin can confirm shipped -> delivered and record COD payment as paid. Cancellation restores inventory for pending orders.
- Product cost price fields for simple products and colour/size variations. Cost price is snapshotted onto new COD and POS order line items.
- Expense ledger and date-filtered profit/loss report. The report includes delivered product revenue, snapshotted cost of goods and recorded expenses. Missing cost snapshots are counted and clearly mark the report incomplete.
- Future integration flags for bKash/SMS/Courier/Fraud-checker. These flags do not activate providers; credentials and provider-specific implementation remain required.
- Product form includes direct ImageKit image/video upload controls. Upload requires the three ImageKit environment variables documented in `docs/R2_MEDIA_SETUP.md`.

## Accounting limitations
- Historical orders created before cost-price snapshots will have missing cost values; the report will not claim a complete profit figure for them.
- Refunds, returns, payment gateway reconciliation, taxes and formal accounting journals are not yet modeled. Delivery charges are excluded from product revenue. Record actual courier and operating expenses in the expense ledger.
- Inventory purchase is represented through product cost price and cost of goods sold, not as a second expense entry, to avoid double counting.

## Latest CI correction

The previous CI run identified TypeScript typing issues in the dashboard stock aggregation and expense report reducer. Explicit types were added. A fresh CI run is required to validate these fixes.

## Still requires hosted/live verification
- Confirm ImageKit environment variables in the hosting environment and perform real image/video uploads.
- End-to-end test COD checkout, stock contention across simultaneous orders, POS, packer transitions, delivery confirmation and expense/profit reports against the hosted Firebase project.
- Production hosting target is Ummah Host BD cPanel (Node.js / Passenger). Netlify is no longer used. Hosting plan purchase and live cPanel deployment are still pending.
