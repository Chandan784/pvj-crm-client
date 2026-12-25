# TraceCRM-inspired frontend

A frontend-only CRM starter inspired by the supplied TraceCRM screenshots. It uses Next.js App Router, TypeScript, Tailwind CSS v4, Redux Toolkit, Recharts and Lucide icons.

## Requirements
- Node.js 20.9+ (Node.js 22 LTS recommended)
- npm

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Build
```bash
npm run build
npm run start
```

## Routes
- `/dashboard` — dashboard with KPI cards, lead chart, recent leads, status distribution, setup checklist and tasks widget.
- `/leads` — searchable and filterable lead table.
- `/leads/lead-001` — lead profile with form response, notes, activity timeline, contact details, status, tasks, tags, remarks and custom fields.
- `/tasks`, `/pipeline`, `/contacts`, `/quotes`, `/invoices`, `/reports`, `/team`, `/settings` — module landing pages.
- `/login` — frontend demo login.

## Architecture
- `src/app`: route composition and layouts.
- `src/components`: reusable UI, layout and shared components.
- `src/features`: reserved for feature-specific components, schemas, hooks and types as the app grows.
- `src/store`: Redux Toolkit store and slices.
- `src/data/mock`: local demo data.
- `src/services`: reserved API integration layer.

## State management
Redux Toolkit currently owns shared mock lead/task data and sidebar state. Local component state handles transient form inputs and modal visibility. RTK Query is intentionally not wired to a backend yet; add `createApi` endpoints in `src/services` when the separately developed backend is ready. Do not mirror server cache data into Redux slices.

## Important notes
- Login is a UI demo only and does not authenticate.
- Create Lead, assignment, quote/invoice builders and integrations are intentionally starter interactions; they show feedback but do not persist remotely.
- The lead list, search, status/source filters, lead status updates, notes, sidebar collapse/mobile navigation and task state are implemented locally.
- This project is not affiliated with TraceCRM; it recreates the general UI patterns shown in the screenshots.
