# Testing with Playwright MCP

An AI assistant used Playwright MCP to operate the app, inspect page content, and compare what the browser showed with API responses. These notes record the question, the observed behavior, and what changed afterward. A passing page view alone is not treated as proof that the API returned the expected status.

The repository also includes [MCP rechecks](#saved-mcp-evidence) of sign-out and booking conflict recovery with saved browser and network evidence. They were captured after the original explorations and tests, so they support those findings rather than serving as the source of the tests.

The older commits below use the original case IDs `TC-06-02` and `TC-08-02`. The current IDs are `TC-AI-01` and `TC-AI-02`; only their labels changed in this documentation update.

## Booking privacy after sign-out

**Question:** "If I sign out and press Back, can I still see my booking? What if I paste the URL directly?"

**Method:** An AI assistant used Playwright MCP to operate the running app in an isolated browser context. It registered and signed in a customer, booked an available slot, viewed My Bookings, signed out through Account, and inspected the page and network responses. A dedicated local database kept this exploration separate from normal app data.

| Check                 | Observed result                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before sign-out       | My Bookings displayed the customer's active booking. `GET /api/bookings` returned `200`.                                                                      |
| Sign-out              | The app opened `/auth/signin` and displayed `You have signed out.` `POST /api/auth/signout` returned `200`.                                                   |
| Browser Back          | The browser returned to `/bookings`. The page showed `Sign in required`, explanatory text, and a Sign in link to `/auth/signin`. No booking details appeared. |
| Direct URL            | Opening `/bookings` and the active booking's detail URL after sign-out showed the same sign-in requirement. No booking details appeared.                      |
| Protected API request | An explicit request to `/api/bookings` after sign-out returned `401` with `{"error":"Sign in to view your bookings."}`.                                       |

The page did not request `/api/bookings` when Back or direct navigation displayed the sign-in requirement. Its account guard stopped the booking list from loading. The explicit API request is separate evidence that the signed-out browser could not retrieve booking data.

This exploration led to [TC-AI-01](test-cases.md#tc-ai-01-signed-out-customer-cannot-revisit-bookings) in [signout.spec.ts](../api/tests/ui/signout.spec.ts), which repeats the Back and direct-URL checks. TC-06-01 separately checks that the old session cookie cannot retrieve bookings. The exploration and UI test were recorded in commit `7188fd8`.

## Conflict recovery from a stale slot view

**Question:** "If another customer books a slot while my page is open, what happens when I click Book? Can I still book a different time?"

**Method:** An AI assistant used Playwright MCP with two isolated browser contexts signed in as different customers. Both opened the same date and saw the same two available slots. Customer A booked the first slot while Customer B's page remained open. B then tried that slot and, after the conflict, tried the second slot. The assistant inspected both pages and their booking requests in a dedicated local database.

| Check                           | Observed result                                                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shared starting view            | Both customers saw the same first and second slots as Available.                                                                                                                           |
| Customer A books                | A's booking request returned `201`. A saw a confirmation, and the first slot changed to Booked on A's page.                                                                                |
| Customer B's stale view         | Before B acted, B's open page still showed the first slot as Available with a Book button.                                                                                                 |
| Customer B tries the first slot | B's request returned `409` with `{"error":"This slot has already been booked."}`. The page showed that message and refreshed the first slot to Booked. The second slot remained available. |
| Recovery                        | B booked the second slot without reloading the page. The request returned `201`, and B saw a confirmation.                                                                                 |
| Booking lists                   | A's list contained only the first active booking. B's list contained only the second active booking.                                                                                       |

This was a sequence of browser actions, not a simultaneous-request test. It led to [TC-AI-02](test-cases.md#tc-ai-02-customer-books-another-slot-after-a-stale-view-conflict) in [booking-conflict.spec.ts](../api/tests/ui/booking-conflict.spec.ts), recorded in commit `03aeabd`. TC-08-01 separately checks competing API requests and the stored booking count. The browser test keeps B's page open while A books, then checks B's conflict and recovery without reloading.

## Booking journey at narrow widths

**Question:** "Does registration, booking, and cancellation still work at 390 px and 320 px? Does anything wrap or look wrong?"

**Method:** An AI assistant used Playwright MCP to inspect the app at desktop width (1280 px) and narrow widths (390 px and 320 px). It followed registration, sign-in, booking, My Bookings, booking details, and cancellation in a dedicated ignored SQLite database. Accessibility snapshots, screenshots, and network responses were checked after each action.

| Check                   | Observed result                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public appointment page | The date field, UTC label, six slot times, and availability labels remained readable at 390 px and 320 px. No horizontal page overflow was measured at 320 px.                                                                                                                                                     |
| Account access          | The Sign in and Create account links opened their forms. The registration form fit within the narrow viewport. Registration returned `201`, then showed a confirmation on Sign in with the email filled in. Sign-in returned `200`.                                                                                |
| Booking                 | A signed-in customer could use the Book button at 390 px. The request returned `201`, the success notice linked to My Bookings, and the booked slot changed to Booked.                                                                                                                                             |
| Booking management      | My Bookings showed the new booking and its status. A booking inside the 24-hour cutoff had a disabled Cancel booking button with an explanation. A later booking offered a cancellation confirmation. Confirming returned `200`, showed a success notice, and moved the cancelled record below the active booking. |
| Smallest viewport       | At 320 px, Account wrapped to a second navigation row. The links remained usable and the document did not overflow horizontally.                                                                                                                                                                                   |

The Playwright MCP exploration identified two UI issues that were corrected in commit `3afab66`:

1. Account wrapped below the other signed-in navigation links at 320 px. The links now fit on one row without clipping or horizontal overflow.
2. The booking confirmation showed a numeric date while My Bookings and booking details showed a written date. All three now use the same date and time format.

The booking and cancellation flows completed successfully. Existing automated tests cover their business rules; this exploration found presentation issues that those tests did not check. The 320 px navigation and matching booking dates were verified again after the changes.

## Booking details across customer accounts

**Question:** "If customer B opens customer A's booking URL, can B see anything private? Does the error reveal that A's booking exists?"

**Method:** An AI assistant used Playwright MCP with two isolated browser contexts and a dedicated local database. Customer A created a booking and opened its detail page. Customer B opened A's booking URL, then a URL with a nonexistent booking ID. The assistant compared the page content and booking API responses, checked B's My Bookings list, and revisited A's booking.

| Check                       | Observed result                                                                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Owner's booking             | A saw the appointment date, time zone, and Booked status. `GET /api/bookings/{id}` returned `200` for A's booking ID.                                                                                                           |
| Other customer's direct URL | B saw `Booking not found.` with a link back to My Bookings. No appointment date, time zone, or status from A's booking appeared. `GET /api/bookings/{id}` returned `404` with `{"error":"Booking not found."}` for the same ID. |
| Nonexistent booking URL     | B saw the same `Booking not found.` page. The API returned the same `404` status and error body as it did for A's booking.                                                                                                      |
| B's booking list            | My Bookings showed `You have no bookings yet.` The API returned `200` with an empty bookings array.                                                                                                                             |
| Owner after B's requests    | A could still open the booking. The API returned `200`, and the page still showed Booked status.                                                                                                                                |

Opening a booking URL loads the app page; the booking details arrive in a separate API request. The `404` response and the page's generic message are separate evidence that B could not view A's booking. [TC-10-01](test-cases.md#tc-10-01-another-customer-cannot-view-booking-details) already checked the ownership rule through the API. The later MCP exploration, recorded in commit `6b8c3bd`, checked the customer-facing page and found no different behavior, so it did not lead to a new test.

## Saved MCP evidence

**Sign-out:** Codex used Playwright MCP with a separate database. The [before](evidence/mcp-before-signout.yml) and [after Back](evidence/mcp-after-signout-back.yml) snapshots show the booking disappear behind the sign-in requirement. A [screenshot](evidence/mcp-after-signout-back.png) shows the page, and an explicit bookings request returned [401 with its JSON error](evidence/mcp-after-signout-api.json). This recheck was captured after TC-AI-01 was written.

**Booking conflict:** In another isolated database, [A's page showed the booked 9:00 slot](evidence/mcp-conflict-a-booked.yml) while [B's still-open page offered Book for 9:00](evidence/mcp-conflict-b-stale.yml). B's [rejected view](evidence/mcp-conflict-b-rejected.yml) and [screenshot](evidence/mcp-conflict-b-rejected.png) show the conflict message. The [response body](evidence/mcp-conflict-b-error.json) and [request list](evidence/mcp-conflict-b-requests.txt) record the `409` conflict followed by a `201` booking for another slot. The [recovered view](evidence/mcp-conflict-b-recovered.yml) and [booking response](evidence/mcp-conflict-b-recovery.json) show B booked 10:00. This recheck was captured after TC-AI-02 was written.

The Git commits cited above show which earlier findings became tests or UI fixes.
