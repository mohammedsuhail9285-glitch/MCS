# Cadence storefront

Next.js 14 App Router · React 18 · TypeScript · Tailwind CSS · TanStack Query · Zustand.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | development server on :3000 |
| `npm run build` | production build |
| `npm start` | production server |
| `npm run lint` | Next ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit tests |

## Structure

```
src/
├── app/
│   ├── (store)/          storefront route group (header/footer)
│   │   ├── page.tsx      homepage
│   │   ├── products/     listing + [slug] detail
│   │   ├── categories/   index + [slug]
│   │   ├── search/ cart/ checkout/ wishlist/ compare/
│   │   ├── account/      login/register/profile/addresses/orders
│   │   ├── about/ contact/ faq/ policies/
│   │   └── layout.tsx    announcement, header, footer
│   ├── admin/            guarded dashboard and management pages
│   ├── layout.tsx        fonts, metadata, providers, cart drawer
│   ├── sitemap.ts robots.ts manifest.ts
├── components/           layout, home, products, checkout, account, admin, ui, forms
├── hooks/                auth, cart, wishlist, mounted
├── lib/                  api client, server fetch, utils, validators, fonts, Razorpay
├── store/                UI (Zustand) and persisted comparison
├── constants/            policy documents
└── types/                shared API/domain types
```

## Design system

- Palette: ink `#0B0F0E`, paper `#F6F4EE`, lime `#D8FF3E`, flame `#FF5C35`.
- Type: Space Grotesk (display) + Inter (body), self-hosted variable fonts.
- Reusable classes in `globals.css` (`.btn-*`, `.input`, `.card-surface`, `.eyebrow`) plus
  `Button`, `Input`, `Badge`, `Modal`, `Pagination`, `StarRating`, state components.
- Responsive at mobile, tablet and desktop; mobile drawers for navigation, search, filters
  and cart.
- Original AI-generated bicycle photography in `public/images`; original SVG identity in
  `public/logo`.

## Data flow

- Public pages use server-side fetch with revalidation and graceful fallbacks.
- Authenticated/admin data uses TanStack Query against `/api` (same-origin proxy).
- On a 401 the API wrapper attempts one refresh then retries.
- Cart, wishlist, orders and prices are always server-authoritative.
- Comparison persists in localStorage; UI drawers use Zustand.

## Environment

```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
API_URL=http://localhost:4000
```

Leaving `NEXT_PUBLIC_API_URL` empty keeps all browser calls relative and first-party.
