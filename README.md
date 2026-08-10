# versaCollections-admin

Internal administration for Versa Collections — Next.js 16 (App Router) on port 3001.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3001
```

Requires `versaCollections-be` on port 4000. Sign in with the seeded admin:
`admin@versacollections.com` / `Versa!Admin2026`.

## Authorisation — two layers, both required

**`src/proxy.ts`** is the cheap gate. It redirects anyone with no auth cookie to
`/login` before a render is paid for. It proves nothing about identity — a cookie
can be anything — and Next's own guidance is not to rely on proxy code for shared
state.

> Next 16 renamed the `middleware` file convention to `proxy`. Same behaviour,
> new file and export name.

**`requireAdmin()`** in `src/lib/guard.ts` is the real check. It runs in the
`(dash)` route-group layout, asks the API who the caller is, and redirects any
non-admin. Because it lives in the layout, no individual page can forget it.

The API enforces this a third time with `@Roles(Role.Admin)` — a customer token
gets a 403 on every write regardless of what the UI allows.

## Layout

Same warm ivory palette as the storefront, but dense and utilitarian. Glass is
confined to the navigation shell (`.glass-shell`); data sits on solid white
`.panel` surfaces so tables stay legible. Wide tables scroll inside
`.table-scroll`, never the page.

Status colours are darkened for a pale ground — `ok #15803d`, `warn #a16207`,
`danger #dc2626`. The bright dark-mode greens and ambers fail contrast on ivory,
so do not restore them.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Revenue, orders, product and member counters, plus recent orders |
| `/products` | Full catalogue including drafts and archived pieces |
| `/products/new`, `/products/[id]` | Create and edit, with inline validation |
| `/categories` | Collections list with an inline create/edit panel |
| `/orders`, `/orders/[id]` | Filter by status; advance an order through its lifecycle |
| `/members` | Review membership applications; browse accounts |

## Things worth knowing

**Prices** are entered in whole currency units and converted to integer cents on
submit — the API speaks only cents.

**Order status** follows the transition map in `src/lib/order-status.ts`, which
mirrors `ORDER_STATUS_TRANSITIONS` in the backend. The UI only offers legal
moves; the API rejects illegal ones either way. Cancelling returns every line to
stock.

**Deletes** use an inline two-step confirm rather than `window.confirm` — a
native dialog blocks the page.

**Product edits** load through `GET /products/by-id/:id`, the admin lookup that
returns drafts and archived pieces. The public `/products/:slug` route would 404
on anything unpublished.
