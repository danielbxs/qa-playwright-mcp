# Test Strategy

Testing starts with the [requirements](requirements.md) and the four main [risks](risks.md). API tests check rules the server must enforce even when someone bypasses the page. UI tests check the actions, messages, and booking details customers see.

| Check                   | Why it uses this approach                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Competing bookings      | Two signed-in API clients request the same slot. The test checks one `201`, one `409`, and one stored booking.                                                                                                      |
| Booking ownership       | API tests request another customer's booking and attempt to cancel it. The response must be the same `404` used for a missing booking.                                                                              |
| Cancellation cutoff     | An API test sets the test server's clock to exactly 24 hours before the appointment and one millisecond later. Both requests must fail.                                                                             |
| Customer journeys       | UI tests check registration, sign-in, booking, cancellation, and the messages shown when an action fails.                                                                                                           |
| AI-assisted exploration | Playwright MCP was used to try customer flows in the running app. Page content and network responses were checked before findings were added to [exploration notes](ai-testing-exploration.md), tests, or UI fixes. |

## Test data

The API and UI suites start a separate server on port 3001. It deletes and recreates `api/data/playwright.sqlite` at the start of each suite. Tests use new accounts and slots, and separate request or browser contexts when they need different customers. A database index prevents two active bookings for one slot. The test server accepts a controlled clock only for cancellation boundary checks; the normal app uses the real server time.

The competing-booking test starts both requests before waiting for either response. It verifies the final database state, but it cannot force the server to process both requests at the exact same instant.

## Results and coverage

The [coverage table](coverage.md) maps all 13 acceptance criteria and the additional API checks to their automated tests. [Test cases](test-cases.md) record steps and observed results. The GitHub Actions [CI workflow](../.github/workflows/ci.yml) runs API types, UI lint and build, and both Playwright test suites on pushes and pull requests. The [README](../README.md#run-the-tests) has local commands.
