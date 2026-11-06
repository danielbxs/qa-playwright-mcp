# Technical Design

The app uses TypeScript across the UI, API, and automated tests. It has a React UI built with Vite, an Express API, and a SQLite database. The UI and API live in the same repository.

| Part | Responsibility |
| --- | --- |
| React UI | Shows slots and bookings, sends customer actions to the API, and displays success and error responses. |
| Express API | Checks the signed-in session, validates requests, applies booking and cancellation rules, and returns the responses defined in the API contract. |
| SQLite database | Stores accounts, sessions, slots, and booking history. A unique index allows no more than one active booking for each slot. |
| Playwright tests | Planned API and UI checks will cover customer flows and booking rules, including concurrent booking attempts. |
| Playwright MCP | Supports AI-assisted exploration of the running UI, including how customers see and recover from errors. Findings are reviewed before they become automated tests. |

## Code layout

| Location | Contents |
| --- | --- |
| `web/src/pages` | Screens for appointments, bookings, authentication, and account details. Each page loads its data and handles its actions. |
| `web/src/components` | Slot and booking cards used by the pages. |
| `web/src/api` | Browser requests and response handling. |
| `api/src/auth`, `api/src/bookings`, `api/src/slots` | Route handlers and related code for each feature. |
| `api/src/server.ts`, `api/src/db.ts` | Express setup and SQLite connection. |

The UI has separate routes for appointments (`/`), My Bookings (`/bookings`), a booking's details (`/bookings/{id}`), account details (`/account`), and sign-in and registration (`/auth/signin` and `/auth/register`). A booking detail URL checks the signed-in session and requests the booking through the API. A missing booking or one owned by another account displays `Booking not found.`

For two customers booking the same slot, both pages may initially show it as available. The API handles both requests, but the database prevents a second active booking. The API returns `201` for the successful request and `409` for the conflict. The test checks both responses and confirms that the slot has exactly one active booking. Cancelled bookings remain in the database as history and do not block a new active booking.
