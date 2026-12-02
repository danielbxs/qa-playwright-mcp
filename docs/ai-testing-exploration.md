# AI-Assisted Testing Exploration

## Booking privacy after sign-out

**Question:** Can a customer see a previously viewed booking after signing out and using the browser's Back button or opening a booking URL directly?

**Method:** An AI assistant used Playwright MCP to operate the running app in an isolated browser context. It registered and signed in a customer, booked an available slot, viewed My Bookings, signed out through Account, and inspected the page and network responses. A dedicated local database kept this exploration separate from normal app data.

| Check                 | Observed result                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before sign-out       | My Bookings displayed the customer's active booking. `GET /api/bookings` returned `200`.                                                                      |
| Sign-out              | The app opened `/auth/signin` and displayed `You have signed out.` `POST /api/auth/signout` returned `200`.                                                   |
| Browser Back          | The browser returned to `/bookings`. The page showed `Sign in required`, explanatory text, and a Sign in link to `/auth/signin`. No booking details appeared. |
| Direct URL            | Opening `/bookings` and the active booking's detail URL after sign-out showed the same sign-in requirement. No booking details appeared.                      |
| Protected API request | An explicit request to `/api/bookings` after sign-out returned `401` with `{"error":"Sign in to view your bookings."}`.                                       |

The page did not request `/api/bookings` when Back or direct navigation displayed the sign-in requirement. Its account guard stopped the booking list from loading. The explicit API request is separate evidence that the signed-out browser could not retrieve booking data.

This exploration supports AC-06's customer-facing behavior. It led to [TC-06-02](test-cases.md#tc-06-02-signed-out-customer-cannot-revisit-bookings), which is implemented in [signout.spec.ts](../api/tests/ui/signout.spec.ts) and checks Back and direct navigation in a repeatable browser test. Automated API test **TC-06-01** separately checks that sign-out invalidates the session, including a second client retaining the old cookie.

## Conflict recovery from a stale slot view

**Question:** What does a customer see if someone else books a slot that still appears available on their page, and can they book another slot afterward?

**Method:** An AI assistant used Playwright MCP with two isolated browser contexts signed in as different customers. Both opened the same date and saw the same two available slots. Customer A booked the first slot while Customer B's page remained open. B then tried that slot and, after the conflict, tried the second slot. The assistant inspected both pages and their booking requests in a dedicated local database.

| Check | Observed result |
| --- | --- |
| Shared starting view | Both customers saw the same first and second slots as Available. |
| Customer A books | A's booking request returned `201`. A saw a confirmation, and the first slot changed to Booked on A's page. |
| Customer B's stale view | Before B acted, B's open page still showed the first slot as Available with a Book button. |
| Customer B tries the first slot | B's request returned `409` with `{"error":"This slot has already been booked."}`. The page showed that message and refreshed the first slot to Booked. The second slot remained available. |
| Recovery | B booked the second slot without reloading the page. The request returned `201`, and B saw a confirmation. |
| Booking lists | A's list contained only the first active booking. B's list contained only the second active booking. |

This was a sequence of browser actions, not a simultaneous-request test. It shows that the UI explains a conflict and lets the customer continue. The finding led to [TC-08-02](test-cases.md#tc-08-02-customer-recovers-after-a-stale-slot-conflicts), implemented in [booking-conflict.spec.ts](../api/tests/ui/booking-conflict.spec.ts). [TC-08-01](test-cases.md#tc-08-01-two-customers-cannot-book-the-same-slot) separately checks competing API requests, one saved booking for the contested slot, and the `201` and `409` outcomes.

## Booking journey at narrow widths

**Question:** Can a customer register, book, and manage an appointment at narrow viewport widths without losing access to controls or feedback?

**Method:** An AI assistant used Playwright MCP to inspect the app at desktop width (1280 px) and narrow widths (390 px and 320 px). It followed registration, sign-in, booking, My Bookings, booking details, and cancellation in a dedicated ignored SQLite database. Accessibility snapshots, screenshots, and network responses were checked after each action.

| Check | Observed result |
| --- | --- |
| Public appointment page | The date field, UTC label, six slot times, and availability labels remained readable at 390 px and 320 px. No horizontal page overflow was measured at 320 px. |
| Account access | The Sign in and Create account links opened their forms. The registration form fit within the narrow viewport. Registration returned `201`, then showed a confirmation on Sign in with the email filled in. Sign-in returned `200`. |
| Booking | A signed-in customer could use the Book button at 390 px. The request returned `201`, the success notice linked to My Bookings, and the booked slot changed to Booked. |
| Booking management | My Bookings showed the new booking and its status. A booking inside the 24-hour cutoff had a disabled Cancel booking button with an explanation. A later booking offered a cancellation confirmation. Confirming returned `200`, showed a success notice, and moved the cancelled record below the active booking. |
| Smallest viewport | At 320 px, Account wrapped to a second navigation row. The links remained usable and the document did not overflow horizontally. |

The Playwright MCP exploration identified two UI issues that were corrected:

1. Account wrapped below the other signed-in navigation links at 320 px. The links now fit on one row without clipping or horizontal overflow.
2. The booking confirmation showed a numeric date while My Bookings and booking details showed a written date. All three now use the same date and time format.

The booking and cancellation flows completed successfully. Existing automated tests cover their business rules; this exploration found presentation issues that those tests did not check. The 320 px navigation and matching booking dates were verified again after the changes.

## Booking details across customer accounts

**Question:** Can one signed-in customer see another customer's booking through its direct URL, and does the page reveal whether the booking exists?

**Method:** An AI assistant used Playwright MCP with two isolated browser contexts and a dedicated local database. Customer A created a booking and opened its detail page. Customer B opened A's booking URL, then a URL with a nonexistent booking ID. The assistant compared the page content and booking API responses, checked B's My Bookings list, and revisited A's booking.

| Check | Observed result |
| --- | --- |
| Owner's booking | A saw the appointment date, time zone, and Booked status. `GET /api/bookings/{id}` returned `200` for A's booking ID. |
| Other customer's direct URL | B saw `Booking not found.` with a link back to My Bookings. No appointment date, time zone, or status from A's booking appeared. `GET /api/bookings/{id}` returned `404` with `{"error":"Booking not found."}` for the same ID. |
| Nonexistent booking URL | B saw the same `Booking not found.` page. The API returned the same `404` status and error body as it did for A's booking. |
| B's booking list | My Bookings showed `You have no bookings yet.` The API returned `200` with an empty bookings array. |
| Owner after B's requests | A could still open the booking. The API returned `200`, and the page still showed Booked status. |

Opening a booking URL loads the app page; the booking details arrive in a separate API request. The `404` API response and the page's generic message are separate evidence that B could not view A's booking. [TC-10-01](test-cases.md#tc-10-01-another-customer-cannot-view-booking-details) checks the ownership rule through the API, while this exploration checks how the direct URL appears to a customer. No additional UI test was added because the existing API test enforces the rule and the UI exploration found no divergent behavior.
