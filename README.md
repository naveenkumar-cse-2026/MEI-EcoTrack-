# MEI EcoTrack

**Smart Campus Waste Management & Reporting System**  
**Institution:** Mahendra Educational Institutions (MEI), Tamil Nadu, India

MEI EcoTrack is a responsive, installable web application that connects **Students**, **Cleaning Staff**, and **Administrators** to report, assign, clean, verify, and resolve waste and cleanliness issues across the entire campus.

---

## 1. Technology Stack

- **Frontend:** React 18, Vite 6, TypeScript 5, Tailwind CSS 3, React Router 7, Lucide React
- **Backend (Phase 2–3+):** Supabase PostgreSQL, Supabase Auth, Private Supabase Storage, Supabase Realtime, Row Level Security (RLS)
- **Maps (Phase 7):** Leaflet + OpenStreetMap
- **PWA (Phase 10):** Vite PWA Plugin, Web App Manifest, Service Worker, Offline Drafts
- **Deployment (Phase 12):** GitHub + Vercel (`main` branch production, feature branches for major modules)

---

## 2. Project Folder Structure

```text
mei-ecotrack/
├── public/                     # Static assets & PWA icons
├── supabase/
│   └── migrations/             # Version-controlled SQL migrations
├── src/
│   ├── components/
│   │   ├── layout/             # AppShell, PublicNavbar, responsive navigation
│   │   └── ui/                 # Reusable UI primitives (Button, Card, Badge, StatCard, etc.)
│   ├── features/               # Domain feature modules (expanded in Phases 2–10)
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Constants, env helpers, shared utilities
│   ├── pages/                  # Route-level pages (Landing, Auth, Student, Staff, Admin)
│   ├── routes/                 # React Router configuration
│   ├── services/               # Typed Supabase & storage service layer (Phase 2+)
│   └── types/                  # Domain & database TypeScript types
├── .env.example                # Public environment variable template
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## 3. Local Development Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Run TypeScript project build & Vite production bundle
- `npm run preview` — Preview production build locally

---

## 4. Environment Configuration (Dev vs. Production)

- **Development (`.env.local`):** Point `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to a dedicated development Supabase project. Set `VITE_APP_ENV=development`.
- **Production (Vercel Environment Variables):** Point to the production Supabase project with `VITE_APP_ENV=production`.
- **Security Rule:** Never commit `.env` or `.env.local`. Never place Supabase `service_role` keys anywhere in frontend code or `VITE_*` variables.

---

## 5. Phased Implementation Roadmap

1. **Phase 1 (Current):** Project foundation, design system, landing page, responsive navigation, Student/Admin/Staff UI shells, initial SQL schema proposal, documentation.
2. **Phase 2:** Supabase Authentication & role-based route protection (public registration restricted to Students).
3. **Phase 3:** Database schema, RLS policies, private storage buckets, and status transition triggers.
4. **Phase 4:** Student Waste Reporting (camera/gallery, GPS, building selector, 8 categories).
5. **Phase 5:** Admin Dashboard, task assignments, priorities, and verification/resolution workflow.
6. **Phase 6:** Cleaning Staff Dashboard, task acceptance, and after-cleaning photo uploads.
7. **Phase 7:** Interactive Campus Map (Leaflet + OpenStreetMap) & Admin building/zone configuration.
8. **Phase 8:** Realtime notifications (Supabase Realtime).
9. **Phase 9:** Analytics Dashboard & report exports.
10. **Phase 10:** PWA installation, service worker, offline fallback, and offline drafts.
11. **Phase 11:** Security & end-to-end functionality testing.
12. **Phase 12:** GitHub & Vercel production deployment.
