# Technical Design

The app uses a React UI, an Express API, and SQLite. A customer acts in the UI, the API checks the request and session, and the database stores the result.

| Part | What it does | Where to look |
| --- | --- | --- |
| UI | Shows slots, account forms, bookings, and messages. | `web/src/pages`, `web/src/components` |
| API | Validates input, checks ownership and cancellation rules, and returns JSON. | `api/src/auth`, `api/src/slots`, `api/src/bookings` |
| Database | Stores accounts, sessions, slots, and booking history. | `api/schema.sql`, [data model](data-model.md) |
| Tests | Check server rules through the API and customer behavior through the UI. | `api/tests`, [coverage](coverage.md) |

The UI has separate pages for appointments (`/`), My Bookings (`/bookings`), booking details (`/bookings/{id}`), account details (`/account`), sign-in, and registration. Vite forwards browser requests under `/api` to the Express API.

The database has a unique index that permits only one active booking per slot. This is the final safeguard when two customers try to book the same time. Cancelled bookings remain in history and allow the slot to be booked again. The [API contract](api-contract.md) lists the exact responses the UI and tests use.
