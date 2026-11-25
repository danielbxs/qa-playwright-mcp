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
