# AI-Assisted Testing Exploration

## Booking privacy after sign-out

**Question:** Can a customer see a previously viewed booking after signing out and using the browser's Back button or opening a booking URL directly?

**Method:** An AI assistant used Playwright MCP to operate the running app in an isolated browser context. It registered and signed in a customer, booked an available slot, viewed My Bookings, signed out through Account, and inspected the page and network responses. A dedicated local database kept this exploration separate from normal app data.

| Check | Observed result |
| --- | --- |
| Before sign-out | My Bookings displayed the customer's active booking. `GET /api/bookings` returned `200`. |
| Sign-out | The app opened `/auth/signin` and displayed `You have signed out.` `POST /api/auth/signout` returned `200`. |
| Browser Back | The browser returned to `/bookings`. The page showed `Sign in required`, explanatory text, and a Sign in link to `/auth/signin`. No booking details appeared. |
| Direct URL | Opening `/bookings` and the active booking's detail URL after sign-out showed the same sign-in requirement. No booking details appeared. |
| Protected API request | An explicit request to `/api/bookings` after sign-out returned `401` with `{"error":"Sign in to view your bookings."}`. |

The page did not request `/api/bookings` when Back or direct navigation displayed the sign-in requirement. Its account guard stopped the booking list from loading. The explicit API request is separate evidence that the signed-out browser could not retrieve booking data.

This exploration supports AC-06's customer-facing behavior. It led to [TC-06-02](test-cases.md#tc-06-02-signed-out-customer-cannot-revisit-bookings), which is implemented in [signout.spec.ts](../api/tests/ui/signout.spec.ts) and checks Back and direct navigation in a repeatable browser test. Automated API test **TC-06-01** separately checks that sign-out invalidates the session, including a second client retaining the old cookie.
