# Data Model

Each booking belongs to one account and one appointment slot. An account can have many bookings. A slot can have a cancelled booking in its history, but only one active booking at a time.

| Table | Key fields | Purpose |
| --- | --- | --- |
| `accounts` | `id`, `name`, `email`, `password_hash` | Stores customers. Email is unique; passwords are stored as hashes. |
| `sessions` | `token_hash`, `account_id`, `expires_at` | Connects a signed-in session to an account. Sign-out removes the current session. |
| `slots` | `id`, `starts_at_utc` | Stores appointment start times. |
| `bookings` | `id`, `account_id`, `slot_id`, `status`, `cancelled_at` | Records active and cancelled bookings. Cancelled rows remain for My Bookings history. |

The partial unique index `one_active_booking_per_slot` in [schema.sql](../api/schema.sql) blocks a second active booking for the same slot. This is the rule tested by two-customer booking checks. The slot time is stored in UTC and displayed in the provider's configured time zone. Cancellation compares the slot start with the server's current time, so the customer's location does not change the 24-hour cutoff.
