# Swopno Shodagor admin settings and access-control data contract

Status: implementation contract for the first settings workstream. This document does not deploy or change live Firebase Security Rules.

## Principles

- Keep the existing Firebase project ID `swopno-shodagor`; do not create a replacement project as part of this work.
- Use Firestore document IDs as stable identifiers. Never use display names as relationships.
- Keep privileged writes behind authenticated Next.js server routes using Firebase Admin SDK. Verify the Firebase ID token, email verification, and role on every request.
- Keep `firestore.rules` deny-all until the proposed rules and emulator tests have been reviewed and the owner explicitly approves deployment.
- Never store service-account JSON, ImageKit private keys, bootstrap secrets, or integration credentials in public documents or browser-readable settings.
- Do not insert invented business policies, contact details, logos, or brand copy. Empty fields remain empty until the owner supplies values.

## Collections and document contracts

### `settings/storefront` (public, versioned)
Public brand identity and storefront presentation:
- `storeNameBn`, `storeNameEn`, `shortName`, `tagline`, `description`
- `mainLogoUrl`, `compactLogoUrl`, `faviconUrl`, `socialImageUrl`
- `colors`: `primary`, `secondary`, `background`, `text`, `accent`
- `browserTitle`, `metaDescription`, `footerDescription`, `copyrightText`
- `status`: draft/published, `publishedVersion`, `updatedAt`, `updatedBy`

The initial document may be absent or contain empty editable values. No generated or placeholder logo is an official brand asset. Media files live in ImageKit; Firestore stores validated URLs and metadata only.

### `settings/contact` (public, versioned)
- `address`, `mobile`, `whatsapp`, `email`, `facebookPage`, `messenger`, `imo`, `websiteUrl`
- `floatingEnabled`, `floatingChannel` (one of whatsapp, messenger, imo, phone, none)
- `status`, `publishedVersion`, `updatedAt`, `updatedBy`

Only one floating channel may be active. The public widget must remain hidden if the selected channel has no valid destination. Email is contact information, not a floating-channel option.

### `settings/footer` (public, versioned)
- `groups[]`: stable group ID, title, sort order, visibility
- `links[]`: stable link ID, label, internal page slug or external URL, sort order, visibility, openInNewTab
- `updatedAt`, `updatedBy`, `status`, `publishedVersion`

Do not expose draft, hidden, or empty policy pages through public footer links.

### `settingsPrivate/*` and `settings/integrations`
Server-only operational configuration. No public Firestore reads. Provider secrets are environment variables or secret storage, never Firestore public fields. Existing integrations API remains Super Admin-only unless explicitly revised.

### `pages/{pageId}`
- `title`, `slug`, `content` (initially empty), `status` (draft/published)
- `isVisible`, `seoTitle`, `metaDescription`
- Optional `externalUrl`, `openInNewTab`
- `createdAt`, `updatedAt`, `updatedBy`, `publishedAt`, `publishedBy`

Public reads are allowed only for published and visible pages. Managers and Super Admins may create/update; deletion/restore policy is enforced by server routes and audit logs. Predefined page records contain titles/slugs only, never invented policy wording.

### `categories/{categoryId}`
Three-level hierarchy:
- `name`, `slug`, `description`, optional `imageUrl`
- `level`: category | subcategory | child_category
- `parentId`: null for root category; required stable parent document ID for levels 2 and 3
- `pathIds`: ordered ancestor IDs (root to this node), `pathNames`: display snapshot only
- `isActive`, `sortOrder`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy`

A root has no parent; a subcategory parent must be a root category; a child category parent must be a subcategory. Reject cycles, missing parents, and invalid level transitions on the server. A category referenced by products or child nodes cannot be hard-deleted; deactivate it or use an audited archive flow instead.

Bulk category import/export must validate the entire input, resolve parent references by stable external key or explicit parent path, detect duplicate normalized slugs and cycles, return row-level errors, and avoid partial writes by default. Product CSV import/export is a separate existing feature and must not be conflated with category import/export.

### Product category references
New product records should retain the existing `categoryId` compatibility field during transition and add `subcategoryId` and `childCategoryId` when selected. Store a name snapshot only for display; resolve authoritative category relationships by IDs. Existing products must remain readable when the new IDs are absent. Do not bulk-rewrite existing product documents without a separately reviewed migration.

## Role matrix

| Capability | Super Admin | Manager | Packer | Customer | Anonymous |
| --- | --- | --- | --- | --- | --- |
| Read public published storefront settings/pages/categories/products | Yes | Yes | Yes | Yes | Yes |
| Edit brand, contact, footer, pages and categories | Yes | Yes | No | No | No |
| Import/export categories | Yes | Yes | No | No | No |
| Edit integrations and private operational settings | Yes | No by default | No | No | No |
| Manage staff roles | Yes | No | No | No | No |
| Read/write private customer/order data | Scoped server endpoints only | Scoped server endpoints only | Fulfillment-only server endpoints | Own records only | No |

All privileged actions require server-side authorization. UI hiding is not an authorization control. Managers cannot grant roles or change private integration credentials.

## Publishing and versioning

Draft edits must not change public output. Publishing writes a validated public snapshot and increments a monotonically increasing version. Keep prior published snapshots in a version-history collection or immutable version subcollection, with actor and timestamp. Revert creates a new version from a prior snapshot; it does not erase history.

## Safe rollout sequence

1. Audit existing documents, role claims, API routes and current deployed Rules.
2. Add and test schemas, validators, server endpoints and emulator coverage.
3. Keep live `firestore.rules` deny-all until explicit owner approval.
4. Deploy application code to a protected preview and test with Super Admin, Manager, Packer, Customer and anonymous sessions.
5. Only after review and explicit approval, deploy the minimum required Rules. Never use broad authenticated-user access as a workaround.
