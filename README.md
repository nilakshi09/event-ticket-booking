# TicketWise: Event Ticket Booking System

[![CI](https://github.com/nilakshi09/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/nilakshi09/event-ticket-booking/actions/workflows/ci.yml)

A full-stack app for browsing events, booking tickets and managing events as an admin. It was built test-first for the Incubyte Software Craftsperson assessment.

- **Live app:** https://ticketwise-one.vercel.app
- **API:** https://ticketwise-api.onrender.com/api/health
- **Demo logins** (throwaway accounts that only exist in the demo database):
  - user `user@ticketwise.demo` / `Demo@User2026`
  - admin `admin@ticketwise.demo` / `Demo@Admin2026`
- This is a shared demo, so other visitors may have changed the data.

> The API runs on Render's free plan, which sleeps after 15 minutes without traffic. The first request after that can take about a minute. Everything is quick once it has woken up.

![Events page](docs/screenshots/events-desktop.png)

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Running it locally](#running-it-locally)
- [Running the tests](#running-the-tests)
- [API](#api)
- [Design decisions](#design-decisions)
- [How it was built: TDD](#how-it-was-built-tdd)
- [Deployment](#deployment)
- [My AI Usage](#my-ai-usage)

## Features

**Everyone (after logging in)**
- Browse upcoming events as ticket-style cards: price, seats left, a "Selling fast" tag when few seats remain.
- Search and filter by name, venue, category, date range and price range. Filters combine, and they're kept in the URL so a search can be shared.
- Book tickets, choosing how many. The Book button is disabled when an event is sold out or has started.
- See every booking in **My bookings**, with the price paid, and cancel before the event starts. The seats go back on sale.

**Admins**
- Create, edit and delete events, and add seats. Past events are visible behind a "Show past events" switch.
- An event with confirmed bookings can't be deleted. The app explains why instead of failing.

**Built in**
- **No overselling, even under load.** Simultaneous bookings for the last seats are handled safely, and tested with real parallel requests.
- Prices are stored at booking time, so changing an event's price never alters existing bookings.
- Responsive from 390px phones to wide desktops, keyboard accessible, with loading, empty and error states.

## Screenshots

| | |
|---|---|
| ![Search and filters](docs/screenshots/search-filters.png) **Search and filters** | ![Booking dialog](docs/screenshots/booking-dialog.png) **Booking dialog** |
| ![My bookings](docs/screenshots/my-bookings-desktop.png) **My bookings** | ![Cancel a booking](docs/screenshots/cancel-booking-dialog.png) **Cancelling a booking** |
| ![Manage events](docs/screenshots/admin-desktop.png) **Manage events (admin)** | ![Duplicate code error](docs/screenshots/admin-event-form-error.png) **Event form with a server error** |
| ![Delete blocked](docs/screenshots/admin-delete-blocked.png) **Delete blocked by bookings** | ![Login](docs/screenshots/login.png) **Log in** |

| Phone | Phone | Tablet |
|---|---|---|
| ![Events on a phone](docs/screenshots/events-phone.png) | ![My bookings on a phone](docs/screenshots/my-bookings-phone.png) | ![Manage events on a tablet](docs/screenshots/admin-tablet.png) |

## Tech stack

| | |
|---|---|
| **Backend** | Node.js 22, TypeScript, Express 5, PostgreSQL, Prisma 7 (with the `pg` driver adapter), Zod, JWT, bcrypt |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7 |
| **Testing** | Jest, ts-jest and Supertest against a real Postgres for the backend; Vitest for the frontend |
| **Tooling** | Docker Compose for local databases, GitHub Actions CI, Render + Neon + Vercel for hosting |

```
backend/
  src/
    modules/        auth, events, bookings, health: routes -> controller -> service per feature
    middleware/     requireAuth, requireAdmin, validate (Zod), errorHandler
    errors/         AppError and friends -> one consistent error format
    lib/  config/   Prisma client, error helpers, environment settings
  prisma/           schema, migrations (with hand-added CHECK constraints), seed scripts
  tests/            API, business rules, concurrency, middleware, seed and unit tests
frontend/
  src/
    pages/          Events, My bookings, Manage events, Log in, Sign up, Not found
    features/       events, bookings, admin: components plus tested conversion logic
    components/ui/  the design system: Button, fields, Panel, Dialog, states, icons
    api/  auth/     typed API client, session handling, route guards
docs/               test report and screenshots
prompts/            the AI chat history for this assessment
```

## Running it locally

**You need:** Node.js 22 (or 20.19+), npm and Docker.

```bash
git clone https://github.com/nilakshi09/event-ticket-booking.git
cd event-ticket-booking
docker compose up -d                  # Postgres for development (port 5434) and tests (port 5435)
```

**Backend** (in one terminal):

```bash
cd backend
cp .env.example .env                  # then set JWT_SECRET and the ADMIN_* values
npm install                           # also generates the Prisma client
npx prisma migrate dev                # creates the tables
npm run seed                          # creates the admin account from .env
npm run seed:demo                     # optional: six sample events
npm run dev                           # API on http://localhost:4000
```

**Frontend** (in a second terminal):

```bash
cd frontend
npm install
npm run dev                           # app on http://localhost:5173
```

In development, Vite forwards `/api` to the backend, so no CORS setup is needed locally. Log in with the admin email and password you put in `.env`, or sign up as a normal user.

> On Windows, use `copy .env.example .env` instead of `cp`. Ports 5434 and 5435 are used so a Postgres already running on 5432 doesn't get in the way.

## Running the tests

```bash
docker compose up -d                  # the backend tests need the test database
cd backend && npm test                # 198 tests, runs migrations first
npm run test:coverage                 # the same, with coverage
cd ../frontend && npm test            # 52 tests
```

| | Tests | Coverage |
|---|---|---|
| Backend | 198 passing (25 files) | 98.83% statements, 94.53% branches, 100% functions, 98.8% lines |
| Frontend | 52 passing (5 files) | conversion and grouping logic |

The full **[test report](docs/TEST_REPORT.md)** has the coverage table, every test file and what it checks, and why the few uncovered lines were left that way.

## API

All endpoints except register, login and health need `Authorization: Bearer <token>`.

| Method | Path | Who | What it does |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Sign up. Returns a token and the user. |
| POST | `/api/auth/login` | anyone | Log in. Returns a token and the user. |
| GET | `/api/events` | logged in | Upcoming events, soonest first (`?includePast=true` for admins) |
| GET | `/api/events/search` | logged in | Filter by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | logged in | One event, including past ones |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update some fields. Seats can't be changed here. |
| DELETE | `/api/events/:id` | admin | Delete. Refused (409) if it has confirmed bookings. |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | logged in | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | logged in | Your bookings, newest first |
| POST | `/api/bookings/:id/cancel` | the booker | Cancel before the event starts |
| GET | `/api/health` | anyone | `{ "status": "ok" }` |

**Conventions**
- Prices are whole **paise** (₹499.00 = `49900`).
- Dates are ISO 8601 with a timezone, and responses use UTC.
- Search dates are inclusive. The frontend sends the start and end of the chosen day in the user's own timezone.

**Errors** always look like this:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 3 seats left for this event" } }
```

Validation errors (400) add `details: [{ "field": "...", "message": "..." }]`. Status codes: 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 conflicts with the current state (duplicate code, not enough seats, already cancelled, event has bookings).

## Design decisions

These are the choices that shaped the code, and why.

- **Money is stored as whole paise.** Integers avoid floating-point rounding, so `price × tickets` is always exact. On the frontend, rupee input is parsed from its digits rather than with `x * 100`, which is off by a paisa for values like 4.35.
- **Times are stored as `timestamptz` and exchanged as ISO strings with a timezone.** Times without a timezone are rejected, because they're ambiguous. The UI converts to and from the user's local time at the edges.
- **No overselling.** Booking takes seats with a single conditional `UPDATE … SET seats = seats - n WHERE seats >= n AND starts_at > now()`. Postgres locks the row, so parallel requests can't take the same seats, and the loser gets a clear 409. A database `CHECK (seats_available >= 0)` sits underneath as a last line of defence. Cancelling uses the same idea (`… WHERE status = 'CONFIRMED'`), so a double click can't return seats twice. Adding seats is an atomic increment.
- **The database has the final say on uniqueness and deletes.** Duplicate emails and event codes are caught from the unique index rather than checked first, so two simultaneous requests can't both succeed. Bookings reference events with `ON DELETE RESTRICT`. Delete checks for confirmed bookings first, and if one sneaks in, the foreign key still stops it and the API answers 409.
- **The price is copied onto the booking**, so admin price changes never affect existing bookings.
- **Layers with dependencies passed in.** Each feature is split into routes, controller (HTTP only), service (business rules, no HTTP) and schemas (Zod). Services receive the Prisma client through their constructor, which kept them easy to test, including one unit test with a fake database for a race that's hard to stage over HTTP.
- **One error format.** Expected problems are `AppError` subclasses. The error handler turns them into JSON and hides anything unexpected behind a generic 500, logging it on the server.
- **Admins can only be created by the seed script.** Registration ignores any `role` field, and a test checks the database, not just the response. Running the seed again resets the admin from `.env`, so `.env` stays the source of truth.
- **Login doesn't reveal which emails exist.** A wrong password and an unknown email get the same 401. The unknown email is still compared against a dummy bcrypt hash, so both take similar time.
- **Past events.** Lists show only upcoming events. Admins can add `includePast=true`, which is silently ignored for everyone else. Single events stay viewable by id, so booking history can link to them.
- **The session token is stored in `localStorage`.** It's simple and survives reloads, and the API uses `Authorization: Bearer` headers. The trade-off is that a cross-site scripting (XSS) bug could read the token. React escapes content by default and the app renders no user HTML, which limits that risk. An httpOnly cookie would remove it, at the cost of CSRF protection and cookie handling across the Vercel and Render domains. Expired tokens are discarded on load, and any 401 logs the user out.
- **CORS is opt-in.** Only origins listed in `CORS_ORIGIN` may call the API from a browser. With none listed, cross-origin calls are refused.

## How it was built: TDD

The backend was built in **red → green → refactor** cycles. Each behaviour started as a failing test, committed on its own (`test: …`), followed by the smallest change that made it pass (`feat:` or `fix:`), and a `refactor:` where the code needed tidying.

| Commit type | Count |
|---|---|
| `test:` failing test first | 30 |
| `feat:` / `fix:` making it pass | 34 |
| `refactor:` | 3 |
| `chore:` / `ci:` | 6 |
| `docs:` (README, test report, screenshots) | 2 |
| **Total** | **75** |

Some cycles worth looking at in the history:

- **Concurrency:** `test: add failing concurrency tests for booking the last seats` reproduced 500 errors under parallel bookings, then `fix: make booking the last seats safe under concurrent requests` replaced read-then-update with a conditional update.
- **Guard tests:** a few tests passed straight away. Their commit messages say so, explain why they were kept, and some note that they were checked by temporarily breaking the code (for example, registering as admin).
- **Bugs found by testing:** malformed JSON returning 500 (found while reviewing coverage), search treating `%` as a wildcard, and `.env` loading too late in `npm run dev`.

The frontend was built feature by feature. Its logic (money, dates, filters, forms, grouping) has unit tests, and every page was checked in a browser at 390, 768 and 1440px.

## Deployment

| Part | Host | Notes |
|---|---|---|
| Database | Neon (PostgreSQL) | |
| API | Render web service | root `backend`; build `npm ci --include=dev && npm run build && npx prisma migrate deploy`; start `node dist/server.js`; health check `/api/health` |
| Frontend | Vercel | root `frontend`; `VITE_API_URL` points at the API; `vercel.json` sends every path to `index.html` so deep links work |

API environment variables: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, `CORS_ORIGIN` (the Vercel URL). The admin and demo data were seeded once with `npm run seed` and `npm run seed:demo`, pointed at the production database.

## My AI Usage

**Tool used:** Claude (Anthropic), nothing else.

**How I used it**

I used Claude as a pair programmer for the whole project. Before writing any code we went through the assignment line by line and turned it into a checklist, so I wouldn't miss anything the spec asked for. Claude suggested options for the design decisions (how to store prices, who can cancel what, what happens to bookings when an event is deleted) and I picked the ones that made sense to me.

For the backend I followed TDD strictly. Claude wrote the failing test, I ran it myself and saw it go red, then it wrote the code and I ran it again to see it go green before every commit. That's why the history goes test → feat → refactor. I also used it for the frontend UI, the CI workflow and the first draft of this README.

**What I had to catch myself**

- The test counts it quoted were wrong a few times, so I started checking the actual numbers from the terminal instead of trusting what it said.
- The co-author email it first used in commits was linked to a random real GitHub user. I noticed it on GitHub and we fixed it.
- After a Prisma 7 migration the client wasn't regenerated, so the app broke. We found out Prisma 7 doesn't do that automatically anymore and added `prisma generate` as a step.
- The UI broke twice because Tailwind wasn't picking up styles from new folders. I reported it with screenshots until it was fixed properly.

**Reflection**

AI made me a lot faster, but it didn't make the decisions for me, and I had to check its work all the time. TDD and AI turned out to work really well together, because the tests are what tell you whether the AI's code is actually right. The best example was the concurrency test: 10 users trying to book 5 seats at once returned 500 errors instead of clean 409s, and that test is what pushed us to switch to an atomic database update. If I did this again, I'd review the frontend code as closely as I reviewed the backend.

The full chat history is in [`prompts/`](prompts/README.md).
