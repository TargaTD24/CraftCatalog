# King POD Platform — Build Summary & Retrospective
*For use as architectural reference in the Craft Catalog project*
*Session dates: June 11–25, 2026*

---

## What King POD Is

King POD is a multi-tenant print-on-demand storefront platform. Sellers (tenants) get a fully branded online store where they upload designs, set pricing, and sell products. Fulfillment routes automatically through Printify. The platform is sold to tenants — not operated as a single store.

**Tenant #1:** Uncharted Stitch (`unchartedstitch.store`)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (Turbopack) |
| Database | PostgreSQL 17 via Prisma 7 |
| Auth | NextAuth v5 (Google OAuth) |
| Payments | Stripe (Elements + Payment Intents) |
| Email | Resend |
| AI Copy | OLLAMA — qwen2.5:14b-instruct-q6_K (local) |
| AI Vision | OLLAMA — qwen2.5vl:7b (local) |
| Fulfillment | Printify API |
| Infrastructure | Hetzner CX33 VPS — nginx + PM2 + Let's Encrypt |
| DNS/CDN | Cloudflare |
| Version Control | GitHub (TargaTD24/KindPOD) |

---

## Architecture Decisions

### Multi-Tenancy Model
- Every request hits a proxy middleware (`src/proxy.ts`) that reads the `Host` header
- `getTenantByDomain()` resolves which tenant is active
- All DB queries are scoped by `tenantId`
- Storefront routes live under `/store/` — middleware rewrites `/path` → `/store/path`
- Studio routes live under `/store/studio/`
- CSS theme variables injected at layout level from `TenantTheme` DB record — every color, font, and spacing token is tenant-configurable

### Brand Hermes AI Copy Agent
- 10 voice presets (Road Warrior, Trail Finder, Saltwater Soul, Iron & Ink, Small Town Proud, Wild & Worn, Game Day, Laugh Track, Craft & Trade, Elevated Edge)
- Per-tenant brand memory stored in DB: anchor (5★) / rotation (4★) / neutral (3★) / restricted (2★) / blacklisted (1★)
- Rolling adjective cooldown window (8-output) to prevent repetition
- Magic wand (✨) on text fields — calls `/api/ai/improve-text`
- Vision model describes design images on bulk upload — calls `/api/ai/bulk-describe`
- Feedback stored in `CopyFeedback` table for model learning
- **Known issue:** OLLAMA is local-only (OMEN machine). Hetzner does not run OLLAMA. Content must be loaded locally then DB dumped to Hetzner.

### Printify Integration
- Vendor-agnostic architecture — Printify is the initial fulfillment partner
- `src/lib/printify.ts` — 7 adapter functions
- `src/lib/printify-fulfillment.ts` — auto-submits orders on checkout confirmation
- `src/app/api/printify/sync-product/route.ts` — creates Printify products from Studio activation
- Image upload uses base64 (URL fetch fails behind Cloudflare tunnel)
- Order flow: Stripe charges buyer → order written to DB → Printify auto-fulfills → Printify charges wholesale balance

### Upload Storage
- Design images stored in `public/uploads/designs/` on the server
- Served via `/api/uploads/serve/[...path]`
- **Future:** Cloudflare R2 (`R2_BUCKET_NAME="kingpod-vault"`) — not yet implemented

---

## Database Schema — Key Models

```
Tenant
TenantDomain (domain → tenant lookup)
TenantTheme (CSS design tokens)
TenantSettings (shipping, announcement bar, trust items JSON)
TenantBrandMemory (Brand Hermes learning)
CopyFeedback

User
TenantMembership
Account / Session (NextAuth)

Category
Collection (isFeatured, tone/feel, voice preset)
CollectionCategory
CollectionProductTemplate (per-product pricing grid with size upcharges)

Design (status: DRAFT/ACTIVE, imageUrl, aiDescription, slug)
DesignCollection (isPrimary flag)
DesignProduct (design → base product availability mapping)

BaseProduct (printifyBlueprintId, printifyProviderId)
BaseProductVariant (colorHex, sizeOptions, printifyVariantId)

Product (printifyProductId)
ProductVariant (sku, printifyVariantId)

Order (orderNumber, paymentStatus, orderStatus, printifyOrderId)
OrderItem

Promotion
MailingListSubscriber
Payout
```

---

## Seller Studio — Feature Inventory

Navigation order (matches onboarding workflow):
1. Dashboard (Getting Started checklist)
2. Categories
3. Collections
4. Designs
5. Products
6. Orders
7. Settings

### Categories
- CRUD with AI magic wand on description
- After save → concierge banner: "Add Another / Next: Create Collection →"

### Collections
- CRUD with tone/feel fields, voice preset selector
- Magic wand on description, target customer, mood/vibe, key themes
- After save → auto-advances to Product Template with concierge banner
- isFeatured flag controls home page hero

### Collection Product Template
- All base products shown at once — toggle to include, pricing fields expand when enabled
- Apparel: base price fills all sizes, individual size overrides for 2XL/3XL upcharges
- Non-apparel (mugs, posters, canvas): single retail price field
- Print area selector for multi-area products (Front/Back/Left Chest)
- Sticky save bar with enabled count
- After save → "Next: Review Designs →" button

### Designs
- Single upload with AI description generation
- Bulk upload (drag/drop, sequential AI vision descriptions, progress indicator)
- Drop tray: 120px height, "N designs loaded — ready to describe" green confirmation
- "N designs saved — redirecting..." green confirmation after save
- Collection review grid (horizontal card layout):
  - Thumbnail, name (inline edit), description (inline edit)
  - Product availability checkboxes organized by category
  - Status toggle (Draft/Live) overlaid on thumbnail
  - Bulk assign bar: "+ ProductName" assigns all designs, clicking again removes all
  - "Activate All Drafts" bulk action

### Products
- List view (design + base product pairing)
- Edit page (price, compare price, status)
- Products auto-created when designs are activated with product types assigned

### Orders
- Table view: order number, customer, date, items, total, status badge

### Settings
- Store name, support email
- Announcement bar toggle + text
- Shipping rates (free threshold, standard, express)

---

## Storefront — Feature Inventory

### Home Page
- Announcement bar (from TenantSettings)
- Nav with live cart counter (CartContext)
- Banner image
- Hero headline + design count (dynamic from DB)
- Featured collection hero (isFeatured flag)
- Collections browse grid
- Trust strip (configurable JSON in TenantSettings)
- Footer

### Catalog (`/catalog`)
- Collection filter chips
- 4-up responsive grid
- "From $X" pricing from collection template
- Dynamic page title from tenant name

### Product Page (`/product/[slug]`)
- Large design image (left)
- Breadcrumb navigation
- Product type selector (when multiple products assigned)
- Color swatches with hex mapping
- Size grid with per-size pricing (from collection template)
- Price display + Add to Cart button
- Stock note
- Product details section (from BaseProduct.description)
- Dynamic page title: "Design Name — Store Name"

### Cart (`/cart`)
- Line items with thumbnail, color swatch, size, qty controls
- Remove item
- Free shipping threshold progress
- Order summary with sticky positioning
- Proceed to Checkout

### Checkout (`/checkout`)
- Two-step: Details → Payment
- Contact + shipping address form with validation
- Delivery option selector (standard/express)
- Stripe Elements payment form (themed to brand colors)
- Promo code field (STITCH10 = 10% off)
- Order summary sidebar with item thumbnails and qty badges
- Confirmation: "Order Stitched Up!" with order number

---

## Order Flow (Complete)

1. Buyer adds to cart → localStorage
2. Buyer completes checkout → Stripe payment intent created
3. Stripe confirms payment → `confirm-order` API called
4. Order written to DB with `CAPTURED` payment status
5. Confirmation email sent via Resend (HTML template with wordmark)
6. Printify fulfillment triggered: design image uploaded → order submitted
7. Printify ships to buyer
8. Order appears in Seller Studio Orders page

---

## Deployment — Hetzner

**Server:** `targa-core-1` — CX33, Ubuntu 26.04, IP: `37.27.25.203`

**Process manager:** PM2
- `kingpod` — Next.js production server
- `targa-crm-api` — existing Targa CRM
- `td24-api` — existing TD24 API

**Web server:** nginx reverse proxy → port 3000

**SSL:** Let's Encrypt via Certbot (auto-renews)

**DNS:** Cloudflare proxied A records → 37.27.25.203

**Key commands:**
```bash
# Deploy update
cd /var/www/kingpod
git pull
DATABASE_URL="postgresql://postgres:targa2026@127.0.0.1:5432/kingpod" npm run build
pm2 restart kingpod

# DB migration
DATABASE_URL="postgresql://postgres:targa2026@127.0.0.1:5432/kingpod" npx prisma db push

# Seed tenant
DATABASE_URL="postgresql://postgres:targa2026@127.0.0.1:5432/kingpod" npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts

# Reset tenant content (keeps tenant/theme/settings/base products)
DATABASE_URL="postgresql://postgres:targa2026@127.0.0.1:5432/kingpod" npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/reset-tenant-content.ts

# View logs
pm2 logs kingpod --lines 50
```

**DB dump from OMEN → Hetzner:**
```powershell
# On OMEN — dump
$env:PGPASSWORD="targa2026"; & "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -U postgres -h 127.0.0.1 -d kingpod -f kingpod-dump.sql

# Transfer
scp kingpod-dump.sql root@37.27.25.203:/tmp/

# On Hetzner — restore
PGPASSWORD=targa2026 psql -U postgres -h 127.0.0.1 -d kingpod -f /tmp/kingpod-dump.sql
```

---

## Printify Blueprint Reference

| Product | Blueprint ID | Provider | Provider ID |
|---|---|---|---|
| B&C 3001 Unisex Tee | 12 | Printify Choice | 99 |
| Gildan 18500 Hoodie | 79 | T Shirt and Sons | 6 |
| Gildan 18000 Crewneck | 66 | Monster Digital | 29 |
| Classic Dad Cap | 1447 | — | — |
| 11oz Ceramic Mug | 68 | — | — |
| 12x18 Poster | 282 | — | — |
| 18x24 Poster | 284 | — | — |
| Canvas 0.75" | 937 | — | — |
| Canvas 1.25" | 1159 | — | — |
| Cotton Tote Bag | 553 | Fulfill Engine | 217 |
| Framed Posters | 764 | — | — |
| Acrylic Prints | 928 | — | — |
| Indoor Tapestry | 241 | — | — |
| 15oz Mug | 425 | — | — |
| 20oz Tumbler | 1507 | — | — |
| 30oz Tumbler | 1508 | — | — |
| Pint Glass | 633 | — | — |
| Wine Glass | 1266 | — | — |
| Backpack | 347 | — | — |
| Fanny Pack | 468 | — | — |
| Throw Pillow | 1572 | — | — |
| Throw Blanket | 744 | — | — |
| Mouse Pad | 608 | — | — |
| Kiss-Cut Stickers | 400 | — | — |
| Die-Cut Stickers | 600 | — | — |
| Greeting Cards | 962 | — | — |
| Spiral Notebook | 74 | — | — |
| Tank (B+C 3480) | 39 | — | — |
| Long Sleeve (B+C 3501) | 41 | — | — |
| V-Neck (B+C 3005) | 48 | — | — |
| Youth Tee | 417 | — | — |
| Bucket Hat | 1698 | — | — |
| Snapback Hat | 1703 | — | — |
| Cuff Beanie | 1689 | — | — |
| Trucker Cap | 1128 | — | — |

---

## Open Items — As of June 25, 2026

### Critical
- [ ] DB dump OMEN → Hetzner (needed before Lisa loads production content)
- [ ] OLLAMA local-only — AI copy unavailable on Hetzner (by design for now)
- [ ] Mockup compositor — design overlay on product images
- [ ] Product page image carousel (design flat + mockup shots)
- [ ] Mobile responsiveness (never tested)
- [ ] Base products seed missing new items from catalog expansion (18 items in DB, 35 planned)

### Important
- [ ] Collections page (`/collections` 404s)
- [ ] About page (`/about` 404s)
- [ ] Size chart on product page
- [ ] Cart counter persistence across page refreshes (works session only)
- [ ] Brand Hermes rotation — Route 66/road imagery bleeds across all collections regardless of content
- [ ] Cloudflare R2 storage for design images and mockup library

### Post-Launch
- [ ] Zeely ad integration
- [ ] Cross-sell recommendations
- [ ] Mailing list capture UI
- [ ] Platform admin (manage all tenants)
- [ ] King POD Design Doctrine document
- [ ] Stripe live mode (currently test keys)
- [ ] Seller payout flow
- [ ] Product page — Printify mockup images auto-generated on product creation

---

## Retrospective — What Worked

**The architecture is sound.** Multi-tenancy via host header, tenant theme tokens via CSS variables, vendor-agnostic fulfillment — these are the right foundations. A second tenant gets a fully branded store by adding one DB record.

**Brand Hermes is genuinely useful.** The AI copy agent with voice presets, brand memory, and the magic wand on every text field makes content creation fast. Lisa was generating descriptions for 18 designs in one batch session.

**The Seller Studio UX is strong.** The horizontal review grid with product availability checkboxes, bulk assign, and inline editing is significantly better than any existing POD platform. The concierge flow (category → collection → template → upload → review) guides sellers through the right sequence.

**Stripe + Printify integration works end to end.** Real payments, real orders in DB, real fulfillment submitted — confirmed with test orders US-10001 through US-10003.

**Hetzner is the right infrastructure call.** $8.99/month, 4 vCPU, 8GB RAM — PM2 + nginx + Let's Encrypt + Cloudflare is a production-grade stack that runs multiple projects on the same server.

---

## Retrospective — What to Do Differently

**Don't load content before the platform is complete.** The biggest mistake was having Lisa load 25+ collections before the workflow was fully validated. Every reset wiped her work. Build first, UAT second, content third.

**The workflow needs to be a single linear path.** The old Products → Create flow conflicted with the new Design Activation → Auto-Create flow. Two paths to the same destination confused users. Kill the manual product creator entirely — everything flows from design activation.

**Mock up before building.** Several UI components were rebuilt 2-3 times (review grid, bulk upload tray, concierge prompts) because the first version wasn't right. A quick sketch of the intended flow before coding would have saved rebuilds.

**AI copy needs collection-context grounding.** The brand voice presets were too generic — Road Warrior bled into every collection regardless of content (The Pour House kept getting Route 66 references). The bulk describe prompt needs to lead with collection context so strongly that the model can't drift.

**Separate concerns cleanly:** OLLAMA stays local, server stays on Hetzner, content loading happens locally then migrates. Don't blur these boundaries.

---

## Adapting This for Craft Catalog

The following components transfer directly with minimal changes:

**Reuse as-is:**
- Multi-tenant architecture (host header routing, TenantDomain, TenantTheme)
- NextAuth v5 Google OAuth flow
- Stripe checkout + order flow
- Resend email templates
- PM2 + nginx + Hetzner deployment pattern
- Prisma schema foundation (Tenant, User, Order models)
- CartContext client-side state
- Seller Studio layout + nav pattern

**Reskin with new brand tokens:**
- All CSS variables (canvas, ink, accent, primary, gold, border, muted)
- Fonts (Oswald + DM Sans → your chosen pairing)
- Announcement bar, trust strip content
- Email template colors + wordmark

**Rebuild for Craft Catalog's domain:**
- Product catalog (different SKUs, different categories)
- Collection taxonomy (craft categories vs apparel collections)
- Design upload flow (may not apply if products are catalog-based rather than design-on-product)
- Brand Hermes voice presets (replace with craft-appropriate voices)
- Printify blueprint mappings (different products)

**Key env vars needed for new tenant:**
```
DATABASE_URL
AUTH_SECRET
AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET
AUTH_URL
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_SECRET_KEY
RESEND_API_KEY
PRINTIFY_API_KEY (if using Printify)
PRINTIFY_SHOP_ID
```
