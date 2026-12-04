# QA Testing with AI and Playwright MCP

A Playwright test suite for an appointment booking app, with emphasis on requirements, risk-based testing, Playwright API and UI tests, and AI exploration with Playwright MCP. The app supports account registration and sign-in, real bookings and cancellations, booking ownership, and prevention of double bookings.

## Testing evidence

| Start here                                                | What it shows                                                                                        |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Requirements](docs/requirements.md)                      | App rules and 14 acceptance criteria.                                                                |
| [Risks](docs/risks.md)                                    | Why double booking, ownership, and the cancellation cutoff received priority.                        |
| [Test strategy](docs/test-strategy.md)                    | Why each rule is checked through the API, UI, or both.                                               |
| [Coverage](docs/coverage.md)                              | Each acceptance criterion mapped to its automated checks.                                            |
| [Test cases](docs/test-cases.md)                          | Preconditions, steps, expected results, and observed results for the automated scenarios.            |
| [Playwright tests](api/tests)                             | Repeatable API and UI checks with controlled accounts, slots, sessions, and server time.             |
| [Playwright MCP findings](docs/ai-testing-exploration.md) | What the AI assistant tried, what it observed, saved evidence, and the tests or fixes that followed. |

## Run the app locally

Use Node.js 26 and npm. From the repository root, start the API in one terminal:

```bash
cd api
npm install
npm run seed
npm run dev
```

The seed command adds six appointment start times per day for seven days, starting tomorrow at 09:00, 10:00, 13:00, 14:00, 16:00, and 17:00 in the provider's time zone. Re-running it does not duplicate slots. The provider time zone defaults to UTC. If you change `PROVIDER_TIME_ZONE`, use the same value when seeding and running the API. Existing slots retain their stored start times.

In a second terminal, start the UI:

```bash
cd web
npm install
npm run dev
```

Open the URL printed by Vite. The UI sends API requests through Vite's development proxy to port 3000.

## Run the tests

Install dependencies in both folders as above. Inside the `api` folder, install Playwright's Chromium browser and run the suites:

```bash
npx playwright install chromium
npm run typecheck
npm run test:api
npm run test:ui
```

The Playwright configs start their own test servers. Tests use `api/data/playwright.sqlite`, which is deleted and recreated at the start of each suite, separate from the app database. The UI suite also starts Vite. GitHub Actions installs dependencies and Chromium, checks the API types, lints and builds the UI, and runs both suites on pushes and pull requests.

## Design reference

- [Technical design](docs/technical-design.md): UI, API, database, and code layout.
- [Data model](docs/data-model.md): accounts, sessions, slots, bookings, and the active-booking constraint.
- [API contract](docs/api-contract.md): request inputs, success responses, and errors.

This version covers one provider and one appointment type. Payments, email notifications, and password recovery are outside its scope.
