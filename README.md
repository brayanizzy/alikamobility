# 🚕 Alika Mobility

> **SaaS multi-tenant platform for taximoto associations in Bunia, RDC (Democratic Republic of Congo)**

Alika Mobility digitizes the daily operations of taximoto (motorcycle taxi) associations — fee collection, receipt issuance, member management, and financial reporting — with full offline support for field collectors.

---

## 🏗️ Architecture

```
alikamobility/
├── apps/
│   ├── web-admin/          # Next.js 14+ admin dashboard (TypeScript + TailwindCSS)
│   └── mobile/             # Flutter app (Phase 2 — offline-first for collectors)
├── packages/
│   ├── ui/                 # Shared React components (Button, Card, Input)
│   ├── types/              # Shared TypeScript domain types
│   └── api/                # Supabase client factory + type-safe query helpers
├── supabase/
│   └── migrations/         # SQL schema migrations
├── turbo.json              # Turborepo pipeline config
├── package.json            # Root workspace definition
└── README.md
```

## 🛠️ Tech Stack

| Layer         | Technology                                  |
| ------------- | ------------------------------------------- |
| **Monorepo**  | Turborepo + npm workspaces                  |
| **Web App**   | Next.js (App Router) + TypeScript + TailwindCSS v4 |
| **Mobile**    | Flutter (Phase 2)                           |
| **Backend**   | Supabase (PostgreSQL + Auth + Realtime + Storage) |
| **UI**        | Custom component library (`@alika/ui`)      |
| **Types**     | Shared TypeScript interfaces (`@alika/types`) |

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 10
- (Optional) **Supabase CLI** for local development

### 1. Install Dependencies

```bash
cd alikamobility
npm install
```

### 2. Set Up Environment

Copy the environment template and fill in your Supabase credentials:

```bash
cp apps/web-admin/.env.local.example apps/web-admin/.env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> Get these values from your Supabase project settings → API.

### 3. Run the Development Server

```bash
npm run dev
```

This starts the web admin at **http://localhost:3001**.

### 4. Build for Production

```bash
npm run build
```

## 📦 Packages

### `@alika/types`

Core domain models used across all apps:

| Type            | Description                                     |
| --------------- | ----------------------------------------------- |
| `Organization`  | Taximoto association (multi-tenant boundary)     |
| `Taximen`       | Registered motorcycle taxi driver                |
| `Parking`       | Parking station / depot                          |
| `Payment`       | Daily fee payment record                         |
| `Receipt`       | Generated receipt for a payment                  |
| `User`          | Platform user linked to Supabase Auth            |
| `Role`          | RBAC role with granular permissions              |
| `AuditLog`      | Immutable compliance trail                       |
| `SyncQueue`     | Offline sync queue for mobile clients            |

### `@alika/api`

Supabase client factories and query helpers:

```ts
import { createBrowserClient, getActiveTaximen } from "@alika/api";

const supabase = createBrowserClient();
const { data: taximen } = await getActiveTaximen(supabase, orgId);
```

Available helpers:
- `getOrganizations()` — List all orgs
- `getActiveTaximen()` — Active drivers for an org
- `getPaymentsByDateRange()` — Payments with taximen/parking joins
- `getTodayPaymentTotal()` — Today's collected fees
- `getPendingSyncItems()` — Offline sync queue
- `getAuditLogs()` — Compliance audit trail
- `getRoles()` — RBAC roles

### `@alika/ui`

Shared React components with Alika Mobility branding:

```tsx
import { Button, Card, Input } from "@alika/ui";

<Button variant="primary" size="lg" isLoading={false}>
  Se connecter
</Button>

<Card title="Taximen actifs" description="Liste des chauffeurs">
  {/* content */}
</Card>

<Input label="Email" error="Invalid email" />
```

## 🎨 Design Tokens

| Token              | Value     | Usage                |
| ------------------ | --------- | -------------------- |
| `--color-alika-blue`     | `#1E5B8F` | Primary, headers, buttons |
| `--color-alika-blue-dark`| `#164670` | Hover states         |
| `--color-alika-yellow`   | `#F2C300` | Accent, logo, highlights |
| `--color-alika-gray-*`   | various   | Text, backgrounds, borders |

## 🗄️ Database

The Supabase schema follows a **multi-tenant pattern**:

- Every core table has an `organization_id` for tenant isolation
- Row Level Security (RLS) policies restrict data access per organization
- The `audit_logs` table is append-only for compliance
- The `sync_queue` table manages offline-first mobile synchronization

Migrations live in `supabase/migrations/` and follow semantic versioning:

```
0000_init.sql          -- Initial schema (organizations, users, roles)
0001_taximen.sql       -- Taximen and parkings
0002_payments.sql      -- Payments and receipts
0003_audit_sync.sql    -- Audit logs and sync queue
```

## 📋 Roadmap

| Phase | Feature                              | Status     |
| ----- | ------------------------------------ | ---------- |
| 1     | Monorepo foundation + Web admin skeleton | ✅ Done   |
| 2     | Supabase schema + Auth integration   | 🔜 Next    |
| 3     | Taximen CRUD + Payment recording     | 📋 Planned |
| 4     | Receipt generation (PDF)             | 📋 Planned |
| 5     | Mobile app (Flutter, offline-first)  | 📋 Phase 2 |
| 6     | Dashboards + Analytics               | 📋 Phase 2 |
| 7     | Multi-language (FR/EN/Swahili)       | 📋 Phase 2 |

## 🤝 Contributing

1. Create feature branches from `main`
2. Run `npm run typecheck` before pushing
3. Add Supabase migrations for any schema changes
4. Update this README for significant changes

## 📄 License

Private — Alika Mobility © 2025

---

*Built for the taximen of Bunia, Ituri — République Démocratique du Congo 🇨🇩*
