# Test report

All tests pass: **250 tests** in total, **198 backend** and **52 frontend**.
The backend tests run against a real PostgreSQL database, not mocks or an in-memory store.
CI runs every test, plus type checks and production builds, on each push.

| Suite | Runner | Files | Tests | Result |
|---|---|---|---|---|
| Backend (API, rules, concurrency, middleware, seeds) | Jest + ts-jest + Supertest | 25 | 198 | All passing |
| Frontend (money, dates, filters, forms, bookings) | Vitest | 5 | 52 | All passing |

## How to reproduce

```bash
docker compose up -d            # test database on port 5435
cd backend && npm run test:coverage
cd ../frontend && npm test
```

## Backend coverage

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 98.83% (423/428) | 94.53% (121/128) | 100% (104/104) | 98.8% (412/417) |

```
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   98.83 |    94.53 |     100 |    98.8 |
 src                     |     100 |      100 |     100 |     100 |                   
  app.ts                 |     100 |      100 |     100 |     100 |                   
 src/config              |   85.71 |    66.66 |     100 |   85.71 |
  env.ts                 |   85.71 |    66.66 |     100 |   85.71 | 8
 src/errors              |     100 |      100 |     100 |     100 |                   
  AppError.ts            |     100 |      100 |     100 |     100 |                   
 src/lib                 |     100 |      100 |     100 |     100 |                   
  ids.ts                 |     100 |      100 |     100 |     100 |                   
  prisma.ts              |     100 |      100 |     100 |     100 |                   
  prismaErrors.ts        |     100 |      100 |     100 |     100 |                   
  schemaFields.ts        |     100 |      100 |     100 |     100 |                   
 src/middleware          |    98.3 |    95.83 |     100 |   98.18 |                   
  errorHandler.ts        |     100 |      100 |     100 |     100 |                   
  requireAdmin.ts        |     100 |      100 |     100 |     100 |                   
  requireAuth.ts         |   94.11 |    83.33 |     100 |   93.75 | 38                
  validate.ts            |     100 |      100 |     100 |     100 |                   
 src/modules/auth        |   98.43 |    91.66 |     100 |   98.43 |                   
  auth.controller.ts     |     100 |      100 |     100 |     100 |                   
  auth.routes.ts         |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts        |     100 |      100 |     100 |     100 |                   
  auth.service.ts        |      95 |     87.5 |     100 |      95 | 31                
  password.ts            |     100 |      100 |     100 |     100 |                   
  token.ts               |     100 |      100 |     100 |     100 |                   
 src/modules/bookings    |   98.88 |    96.66 |     100 |    98.8 |
  bookings.controller.ts |     100 |      100 |     100 |     100 |                   
  bookings.errors.ts     |     100 |      100 |     100 |     100 |                   
  bookings.mapper.ts     |     100 |      100 |     100 |     100 |                   
  bookings.routes.ts     |     100 |      100 |     100 |     100 |                   
  bookings.schemas.ts    |     100 |      100 |     100 |     100 |                   
  bookings.service.ts    |   97.43 |       95 |     100 |   97.14 | 95
 src/modules/events      |   99.19 |    95.65 |     100 |   99.18 |                   
  events.controller.ts   |     100 |      100 |     100 |     100 |                   
  events.errors.ts       |     100 |      100 |     100 |     100 |                   
  events.mapper.ts       |     100 |      100 |     100 |     100 |                   
  events.routes.ts       |     100 |      100 |     100 |     100 |                   
  events.schemas.ts      |     100 |      100 |     100 |     100 |                   
  events.service.ts      |   97.67 |    94.44 |     100 |   97.61 | 110               
 src/modules/health      |     100 |      100 |     100 |     100 |                   
  health.routes.ts       |     100 |      100 |     100 |     100 |                   
 src/seed                |     100 |      100 |     100 |     100 |                   
  seedAdmin.ts           |     100 |      100 |     100 |     100 |                   
  seedDemoEvents.ts      |     100 |      100 |     100 |     100 |                   
-------------------------|---------|----------|---------|---------|-------------------
```

The numbers above are from a run on Windows on 13 Dec 2026.

**Why the few remaining lines aren't tested.** They were reviewed one by one, and the meaningful gaps got tests instead of chasing 100%:

- `config/env.ts` line 8: the startup guard that refuses to run without `JWT_SECRET`. Testing it means reloading modules with a broken environment, a lot of machinery for a one-line guard.
- `requireAuth.ts` line 38: `currentUser()` throwing when a route is wired without `requireAuth`. It's a safety net against a programming mistake, and no route has that mistake.
- `bookings.service.ts` line 95: the "someone else cancelled it between our read and our update" branch. The concurrent-cancel test (3 simultaneous cancels) only reaches it when the requests' timing lines up, so whether it's counted changes from run to run. The test checks the outcome either way: seats come back exactly once.
- `auth.service.ts` line 31 and `events.service.ts` line 110: "not the error we handle, so re-throw it unchanged". Pass-through lines.

## Backend tests by file

| File | Tests | What it covers |
|---|---|---|
| `auth/register.test.ts` | 5 | Sign-up, no password in responses, duplicate email (any letter case), can't register as admin |
| `auth/register-validation.test.ts` | 7 | Field validation, email trimmed and lowercased |
| `auth/login.test.ts` | 8 | Valid login, token contents, same 401 for wrong password and unknown email, validation |
| `middleware/requireAuth.test.ts` | 8 | Missing, malformed, wrongly signed, expired and badly formed tokens |
| `middleware/requireAdmin.test.ts` | 4 | Admin allowed, user 403, fails closed without requireAuth |
| `middleware/errorHandler.test.ts` | 4 | Generic 500 without leaking details, logging, malformed JSON 400, multi-field errors |
| `events/createEvent.test.ts` | 6 | Admin-only create, duplicate codes (409) |
| `events/createEventValidation.test.ts` | 21 | Every field rule, code normalisation, free events, timezone offsets |
| `events/getEvent.test.ts` | 5 | Any user can view, past events, unknown and malformed ids |
| `events/updateEvent.test.ts` | 15 | Partial updates, seats can't change via PUT, own code isn't a conflict, nothing changes on failure |
| `events/deleteEvent.test.ts` | 10 | 204, blocked by confirmed bookings (409), cancelled bookings removed with the event |
| `events/listEvents.test.ts` | 10 | Upcoming only, soonest first, sold-out events listed, admin-only includePast |
| `events/searchEvents.test.ts` | 16 | Every filter, combinations, an IST-day date range, literal % and _ |
| `events/searchEventsValidation.test.ts` | 14 | Bad filter values, inverted ranges |
| `events/addSeats.test.ts` | 11 | Admin-only, validation, reopening sold-out events, **adding seats while people book** |
| `bookings/bookEvent.test.ts` | 6 | Booking, seats decrease, price copied at booking time |
| `bookings/bookEventRules.test.ts` | 11 | Ticket count, not enough seats, sold out, already started, unknown event |
| `bookings/bookEventConcurrency.test.ts` | 2 | **10 parallel bookings for 5 seats**: exactly 5 succeed, never oversold |
| `bookings/myBookings.test.ts` | 9 | Only your own, newest first, canCancel, **price unchanged after an admin edit** |
| `bookings/cancelBooking.test.ts` | 11 | Owner only (admins too get 403), before start, no double cancel, **3 simultaneous cancels return seats once** |
| `seed/seedAdmin.test.ts` | 5 | Creates or promotes the admin, safe to re-run, validates input |
| `seed/seedDemoEvents.test.ts` | 3 | Demo data is upcoming, covers every category, safe to re-run |
| `unit/eventService.delete.test.ts` | 1 | A booking slipping in just before a delete is reported as 409 |
| `cors.test.ts` | 5 | Only the configured frontend origin may call the API |
| `health.test.ts` | 1 | Health check |

## Frontend tests by file

| File | Tests | What it covers |
|---|---|---|
| `lib/money.test.ts` | 22 | Rupees to paise without float errors, invalid amounts, Indian digit grouping, "Free" |
| `lib/dates.test.ts` | 12 | Local time to UTC and back, local-day boundaries, display formats (pinned to IST) |
| `features/events/filters.test.ts` | 7 | Filter form to API search, per-field errors, filters in the URL |
| `features/admin/eventForm.test.ts` | 8 | Event form to API units, only changed fields sent on edit, server field names |
| `features/bookings/groupBookings.test.ts` | 3 | Upcoming vs past/cancelled grouping, booking reference |
