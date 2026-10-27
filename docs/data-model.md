# Booking Data Model

The app stores accounts, appointment slots, and bookings. Each booking connects one account to one slot. The provider has one appointment type, so a separate service table is not needed for this version.

| Table      | Fields                                                                | Purpose                                                                    |
| ---------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `accounts` | `id`, `name`, `email`, `password_hash`, `created_at`                  | Stores customer identity and sign-in details.                              |
| `slots`    | `id`, `starts_at_utc`                                                 | Stores a bookable appointment start time. Every slot lasts 30 minutes.     |
| `bookings` | `id`, `account_id`, `slot_id`, `status`, `created_at`, `cancelled_at` | Records who booked a slot and whether that booking is active or cancelled. |

`account_id` refers to `accounts.id`. `slot_id` refers to `slots.id`. One account can have many bookings. One slot can have several bookings over time, but no more than one can be active at once. Each booking belongs to exactly one account and one slot.

## Data Rules

- Each table has a unique `id`. Account email addresses are unique.
- A booking must refer to an existing account and slot.
- Booking status is either `active` or `cancelled`.
- The database prevents more than one active booking for the same slot. This protects against two booking requests arriving together.
- Cancelling a booking changes its status to `cancelled` and records `cancelled_at`. The record remains so My Bookings can show its history. The slot becomes available if no active booking remains.

## Server Checks

Before creating a booking, the server checks that the customer is signed in, the slot is in the future, and the slot is available. The database's one-active-booking rule remains the final guard if two requests arrive together.

Before cancelling, the server checks that the signed-in account owns the booking, the booking is active, and the appointment starts more than 24 hours from the current server time. A rejected cancellation leaves the booking unchanged.

Slot times are stored as precise UTC times. The app displays them in the provider's configured time zone. The 24-hour cutoff compares the slot start with the current server time, so the customer's location does not change the result.
