# TODO - Django + Static HTML/CSS/JS Migration

## Step 1: API inventory
- [x] Read core auth/tasks/wallet/admin/referrals routes + services.
- [x] Read IntaSend + video refresh logic + constants.
- [ ] Confirm remaining route/service files (if any) beyond auth/tasks/wallet/admin/referrals.

## Step 0: Migration target
- [ ] Replace Fastify API with Django API on the same endpoint paths.
- [ ] Replace Next.js UI with static HTML/CSS/JS that calls Django with cookies.
- [ ] Record endpoint paths, HTTP methods, auth requirements, request/response shapes.

## Step 2: Django project scaffold
- [ ] Create `backend/` Django project and app (e.g., `backend/api`).
- [ ] Configure DB (Postgres) and environment variables.
- [ ] Configure CORS and cookie settings.

## Step 3: Data model port
- [ ] Convert `server/prisma/schema.prisma` to Django models.
- [ ] Implement migrations.

## Step 4: Auth parity
- [ ] Implement JWT-in-cookie auth equivalent to Fastify `token` cookie.
- [ ] Implement endpoints: `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` GET/PUT.

## Step 5: API endpoint parity
- [ ] Port and implement: `/wallet/*`, `/tasks/*`, `/referrals/*`, `/admin/*`.
- [ ] Ensure responses match existing Fastify output.

## Step 6: STK Push + webhook parity
- [ ] Port IntaSend integration and callback handler.
- [ ] Implement `/wallet/intased/callback` and `/wallet/mpesa/status/:id`.

## Step 7: Static frontend
- [ ] Create `frontend/` with plain HTML/CSS/JS structure.
- [ ] Implement pages: home, login, register, dashboard, admin pages.
- [ ] Use `fetch(..., { credentials: 'include' })` to call Django endpoints.

## Step 8: Local dev wiring
- [ ] Decide serving strategy (Django serves static or separate static server).
- [ ] Provide run instructions.

## Step 9: Testing
- [ ] Smoke test register/login/logout and one protected flow.
- [ ] Smoke test tasks completion flow and wallet fetch.

