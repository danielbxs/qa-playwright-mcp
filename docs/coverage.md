# Test Coverage

All 14 [acceptance criteria](requirements.md#acceptance-criteria) have automated checks. The [test cases](test-cases.md) give the steps and observed results. `TC-AI` identifies UI tests added after Playwright MCP exploration.

| Requirement | Automated checks | What they verify |
| --- | --- | --- |
| AC-01: View slots | TC-01-01, TC-01-02 | A signed-out visitor sees the selected date's available and booked slots, start times, and UTC label. |
| AC-02: Create an account | TC-02-01, TC-02-02 | Registration succeeds with valid data, starts no session, and the new credentials work at sign-in. |
| AC-03: Reject invalid registration | TC-03-01, TC-03-02, TC-03-03 | Invalid fields and duplicate email receive field errors without creating or changing an account. |
| AC-04: Sign in | TC-04-01, TC-02-01 | A registered customer signs in and can open My Bookings. |
| AC-05: Reject incorrect credentials | TC-05-01, TC-API-07 | Wrong credentials receive a general `401`; malformed input receives a field error and `400`. Neither starts a session. |
| AC-06: Sign out | TC-06-01, TC-AI-01 | Sign-out invalidates the session. Back and direct navigation show the sign-in requirement. |
| AC-07: Book a free slot | TC-07-01, TC-API-02 | The booking succeeds, appears in My Bookings, and makes the slot unavailable. |
| AC-08: Prevent double booking | TC-08-01, TC-AI-02 | Competing requests save one booking; a customer with a stale page sees the conflict and can book another slot. |
| AC-09: View owned bookings | TC-07-01, TC-AI-02 | The booking list shows correct details and keeps the two customers' bookings separate. |
| AC-10: Protect another customer's booking | TC-10-01, TC-10-02 | Viewing or cancelling another customer's booking returns the same `404` as a missing booking. |
| AC-11: Cancel with enough notice | TC-11-01 | The page confirms cancellation, keeps its history, and makes the slot available again. |
| AC-12: Explain blocked cancellation | TC-12-01 | The button is disabled, the reason is shown, and the booking remains active. |
| AC-13: Enforce the cutoff | TC-13-01 | Requests at exactly 24 hours and one millisecond inside the cutoff return `409`; booking and slot stay unchanged. |
| AC-14: Display past bookings | TC-14-01, TC-14-02 | An uncancelled past booking displays Past without cancellation controls; a cancelled past booking remains Cancelled. Both appear correctly in the list and details page. |

## Additional API contract checks

These API tests check response codes and failure cases beyond the main UI flows.

| Test | Request | What it verifies |
| --- | --- | --- |
| TC-API-01 | `GET /bookings` | A signed-out client receives `401`. |
| TC-API-02 | `POST /bookings` | A signed-in client receives `201` and sees the booking in its list. |
| TC-API-03 | `POST /bookings` | Missing or invalid slot IDs receive `400`; an unknown ID receives `404`. |
| TC-API-04 | `POST /bookings` | A signed-out client receives `401`; no booking is saved. |
| TC-API-05 | `POST /bookings` | A slot whose start time has passed receives `409`; no booking is saved. |
| TC-API-06 | `POST /bookings/{id}/cancel` | A signed-out client receives `401`; the owned booking remains active. |
| TC-API-07 | `POST /auth/signin` | Malformed email and missing password receive `400` with the correct field error. |
| TC-API-08 | `POST /auth/signout` | A client without a valid session receives `401`. |
