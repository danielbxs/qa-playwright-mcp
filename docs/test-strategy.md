# Test Strategy

The first tests cover double bookings, access to another customer's booking, and late cancellation. Account and slot checks cover the main customer path. API tests check booking rules directly. UI tests check what customers see and do.

## Highest-Risk Checks

| Requirement | Test type | Test data | Expected result |
| --- | --- | --- | --- |
| AC-08 — Prevent double booking | API | Two signed-in customers and one free slot. | Both try to book the same slot at the same time. One succeeds, one receives a conflict response, and only one active booking exists. |
| AC-09 — View owned bookings | UI | Customers A and B each have a booking. | My Bookings shows each customer only their own booking, including its date, start time, and status. |
| AC-10 — Enforce booking ownership | API | Customer A has a booking; customer B is signed in. | B cannot view or cancel A's booking, even with its booking ID. A's booking remains unchanged. |
| AC-13 — Enforce the cancellation cutoff | API | A customer has a booking. Set the current time so it starts exactly 24 hours away, then 23 hours and 59 minutes away. | Both cancellation requests fail with an explanation. The booking stays active and the slot stays unavailable. |

The time-based tests use a fixed clock so they give the same result on every run.

## Accounts and Slot Display

| Requirement | Test type | Test data | Expected result |
| --- | --- | --- | --- |
| AC-01 — View slots | UI | A date with both free and booked slots. | The selected date shows the correct start times, availability, and time zone. |
| AC-02 — Create an account | UI | An unused email address, name, and valid password. | Registration through the UI succeeds. The new credentials also work through the login API, proving the account was saved. |
| AC-03 — Reject invalid registration | UI | Missing fields, an invalid email address, and an email address already in use. | Each attempt shows a relevant error. Rejected new credentials cannot sign in; the existing account still accepts its original password and rejects the attempted new one. |
| AC-04 — Sign in | UI | A registered account with the correct password. | Sign-in succeeds and My Bookings opens. |
| AC-05 — Reject incorrect credentials | UI | A registered email with a wrong password, and an unknown email. | Sign-in fails in both cases and My Bookings remains inaccessible. |
| AC-06 — Sign out | UI | A signed-in account. | The Sign out control works. My Bookings requires sign-in again, and the old session cannot retrieve bookings through the API. |

## Manual Check

Open My Bookings while signed out. Try again after logging out and using the Back button. Check that no private booking details appear and that the page clearly asks the customer to sign in.

## Remaining Coverage

The [requirements and risk assessment](./project-brief.md) also defines normal booking and the customer-facing cancellation flow (AC-07, AC-11, and AC-12). Those checks will complete the coverage map.
