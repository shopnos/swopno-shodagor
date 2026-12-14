# Admin operations progress (development branch)

This work is being prepared on `setup/development-environment`. Do not merge to `main` or deploy to production until CI and a hosted end-to-end test pass.

## Implemented in this development batch
- POS endpoint: transactionally reserves stock and writes a completed POS sale. Only active products are accepted. Cash/mobile are operator-recorded payment methods, not gateway verification.
- POS screen: selects products and supports colour/size variants.
- Product CSV export: up to 5,000 parent products. Variable-product variant rows are not yet included.
- Product CSV import: up to 100 simple products per request, up to 2 MB; creates Draft products and checks SKU uniqueness. Variable product import is not supported yet.
- Stock report: available stock across simple and variable products, low-stock and out-of-stock counts.
- Integration flags: Super Admin can save bKash/SMS/Courier/Fraud-checker enable flags in Firestore. Flags do not activate providers; credentials and provider-specific implementation remain required.
- Product form already supports direct ImageKit image/video uploads when the ImageKit environment variables are configured.

## Remaining work / limitations
- Profit and loss is not reliable until cost price, expense, refunds/returns and payment reconciliation are modeled. Do not infer profit from sales revenue.
- CSV variable-product import/export and richer stock movement ledger are not included in this batch.
- Role claims are verified server-side; this app does not yet provide a staff-role management screen or full packer workflow.
- Full live checkout/POS concurrency and media upload tests require a working hosted deployment.
