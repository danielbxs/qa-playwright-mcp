# Test Strategy

The planned tests cover the booking rules and the main customer path. API tests will check rules that must hold even when the page is bypassed. UI tests will check what customers see and do. The highest risks receive direct checks first.

## Highest-Risk Checks

| Requirement                            | Test type | Test data                                                                                                             | Expected result                                                                                                                      |
| -------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| AC-08: Prevent double booking          | API       | Two signed-in customers and one free slot.                                                                            | Both try to book the same slot at the same time. One succeeds, one receives a conflict response, and only one active booking exists. |
| AC-09: View owned bookings             | UI        | Customers A and B each have a booking.                                                                                | My Bookings shows each customer only their own booking, including its date, start time, and status.                                  |
| AC-10: Enforce booking ownership       | API       | Customer A has a booking; customer B is signed in.                                                                    | B cannot view or cancel A's booking, even with its booking ID. A's booking remains unchanged.                                        |
| AC-13: Enforce the cancellation cutoff | API       | A customer has a booking. Set the current time so it starts exactly 24 hours away, then 23 hours and 59 minutes away. | Both cancellation requests fail with an explanation. The booking stays active and the slot stays unavailable.                        |

## Accounts and Slot Display

| Requirement                         | Test type | Test data                                                                                                                                                               | Expected result                                                                                                                                                           |
| ----------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01: View slots                   | UI        | A date with both free and booked slots.                                                                                                                                 | The selected date shows the correct start times, availability, and time zone.                                                                                             |
| AC-02: Create an account            | UI        | An unused email address, name, and an 8-character password.                                                                                                             | Registration through the UI succeeds. The new credentials also work through the login API, proving the account was saved.                                                 |
| AC-03: Reject invalid registration  | UI        | Missing fields, an invalid email address, a name with digits or symbols, passwords of 7 and 129 characters, an all-space password, and an email address already in use. | Each attempt shows a relevant error. Rejected new credentials cannot sign in; the existing account still accepts its original password and rejects the attempted new one. |
| AC-04: Sign in                      | UI        | A registered account with the correct password.                                                                                                                         | Sign-in succeeds and My Bookings can be opened.                                                                                                                            |
| AC-05: Reject incorrect credentials | UI        | A registered email with a wrong password, and an unknown email.                                                                                                         | Sign-in fails in both cases and My Bookings remains inaccessible.                                                                                                         |
| AC-06: Sign out                     | UI        | A signed-in account.                                                                                                                                                    | The Sign out control works. My Bookings requires sign-in again, and the old session cannot retrieve bookings through the API.                                             |

## Booking and Cancellation

| Requirement                           | Test type | Test data                                                                                              | Expected result                                                                                                              |
| ------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| AC-07: Book an available slot         | UI        | A signed-in customer and one free slot.                                                                | The page confirms the booking. It appears in My Bookings with the chosen date and time, and the slot is no longer available. |
| AC-11: Cancel before the cutoff       | UI        | A signed-in customer owns a booking starting 24 hours and one minute from the fixed current time.      | The page confirms cancellation, My Bookings shows the cancelled status, and the slot becomes available again.                |
| AC-12: Explain a blocked cancellation | UI        | A signed-in customer owns a booking starting exactly 24 hours away, then 23 hours and 59 minutes away. | The Cancel button is disabled, the page explains the 24-hour rule, and the booking stays active.                             |

Time-based checks will use a fixed clock so they give the same result on every run.

## Manual Check

1. Open My Bookings while signed out. Try again after logging out and using the Back button. Check that no private booking details appear and that the page clearly asks the customer to sign in.
2. After cancelling an eligible booking, try to book the released slot again with the same account. Check whether the new booking succeeds and whether My Bookings clearly distinguishes the cancelled and active bookings.

## Coverage

All 13 acceptance criteria in the [requirements and risk assessment](./project-brief.md) have a planned check above. The automated checks and their data setup will be designed and written during the QA phase.

The current evidence below comes from reported manual exploration. Reproducible execution records and automated checks have not yet been added to the repository.

| Criterion | Planned check | Current evidence | Gap |
| --- | --- | --- | --- |
| AC-01 | UI | Manual exploration showed free and booked slots for a selected date, including their times and time zone. A date without seeded slots showed an empty-state message. | Use controlled slot data to check the selected date, start times, availability, and displayed time zone in a repeatable UI test. |
| AC-02 | UI | A valid registration created an account without signing the customer in; the new credentials worked at sign-in. | Repeat the full registration and sign-in flow with a fresh account. Check the `201` response and confirm that no session exists before sign-in. |
| AC-03 | UI | Manual attempts with missing or invalid details were rejected and showed error messages. | Check each invalid input separately, including duplicate email and password boundaries. Verify the relevant message and `400` or `409` response, that rejected new credentials cannot sign in, and that an existing account still works with its original password. |
| AC-04 | UI | A registered account signed in successfully and could open My Bookings. | Use controlled credentials to check the `200` response, the new session, and access to My Bookings after sign-in. |
| AC-05 | UI | Manual attempts with a wrong password and an unknown email were rejected with a general error message. | Check both cases with a well-formed email address. Each should return `401` with the same message, create no session, and leave My Bookings inaccessible. Check malformed or missing input separately for `400`. |
| AC-06 | UI | A signed-in account used Sign out and could no longer open My Bookings or book a slot through the UI. | Check the sign-out flow and `200` response, then reuse the old session cookie for `GET /bookings`. It must return `401` and reveal no booking data. |
| AC-07 | UI | A signed-in customer booked an available slot. The page confirmed it, My Bookings listed it as booked, and another account saw the slot as booked. | With controlled account and slot data, check the `201` response, confirmation date and time, My Bookings entry, and unavailable slot after booking. |
| AC-08 | API | One customer booked a slot. A second customer then received a conflict message, and the UI showed the slot as booked. | Simultaneous requests remain untested. Send both requests together, check `201` and `409` with the conflict response, and confirm that only one active booking was saved. |
| AC-09 | UI | The owner saw their booking in My Bookings. | Check the displayed date, start time, and status, and verify with two accounts that each list excludes the other account's bookings. |
| AC-10 | API | Manual exploration reported that a second account could not view or cancel another customer's booking. | Check both API actions by booking ID. Each should return the same `404` response used for a missing booking, and the owner's booking must remain active. |
| AC-11 | UI | A booking starting more than 24 hours away was cancelled. The page confirmed cancellation, My Bookings retained it as cancelled, and the slot became available. | Use a controlled time more than 24 hours before the start. Check the cancellation response, confirmation, cancelled status, and released slot in a repeatable UI flow. |
| AC-12 | UI | For a booking near the cutoff, the Cancel button was disabled, the notice appeared, and the booking stayed booked. | At exactly 24 hours and below, check that the button remains disabled, the notice explains the rule, no cancellation request is sent, and the booking and slot stay unchanged. |
| AC-13 | API | After a manual time change, cancellation was rejected at and below the reported cutoff. The booking stayed active and the slot unavailable. | Control the server clock to check exactly 24 hours and just below it. Assert `409`, an active booking, and an unavailable slot after each rejection. |

## Additional API Contract Checks

The acceptance criteria above cover the main customer behavior. The API contract also needs checks for invalid or unauthorized requests:

- `POST /bookings`: `400` for a missing or invalid slot ID, `401` without a session, `404` for an unknown slot, and `409` for a past slot. The already-booked `409` case is covered by AC-08.
- `POST /bookings/{id}/cancel`: `401` without a session and `404` for a missing booking. AC-10 covers another customer's booking, and AC-13 covers the cutoff conflict.
- `POST /auth/signout`: `401` when there is no valid session.
