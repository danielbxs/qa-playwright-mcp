# First Test Priorities

The first tests cover double bookings, access to another customer's booking, and late cancellation. An error in any of these areas could affect customers or the provider. API tests check the booking rules directly. UI tests check what customers see.

| Requirement | Test type | Test data | Expected result |
| --- | --- | --- | --- |
| AC-08 — Prevent double booking | API | Two signed-in customers and one free slot. | Both try to book the same slot at the same time. One succeeds, one receives a conflict response, and only one active booking exists. |
| AC-09 — View owned bookings | UI | Customers A and B each have a booking. | My Bookings shows each customer only their own booking, including its date, start time, and status. |
| AC-10 — Enforce booking ownership | API | Customer A has a booking; customer B is signed in. | B cannot view or cancel A's booking, even with its booking ID. A's booking remains unchanged. |
| AC-13 — Enforce the cancellation cutoff | API | A customer has a booking. Set the current time so it starts exactly 24 hours away, then 23 hours and 59 minutes away. | Both cancellation requests fail with an explanation. The booking stays active and the slot stays unavailable. |

The time-based tests use a fixed clock so they give the same result on every run.

## Manual Check

Open My Bookings while signed out. Try again after logging out and using the Back button. Check that no private booking details appear and that the page clearly asks the customer to sign in.

## Scope

This plan covers the highest-risk cases. The [requirements and risk assessment](./project-brief.md) also defines registration, login, slot display, normal booking, and the customer-facing cancellation flow.
