# Test Cases

Each case lists its setup, steps, expected outcome, and observed result. Tests use a separate database and close extra request contexts after use.

## TC-01-01: Visitor sees an available slot

- **Requirement:** AC-01
- **Type:** UI
- **Preconditions:** Signed-out browser; one free future slot.

**Steps to reproduce:**

1. Create an available future slot. Save its ID, UTC date, and start time.
2. Open the Appointments page at `/` without signing in.
3. Enter the slot's UTC date in the Date field. Verify that the field shows the selected date.
4. Locate the slot card using the saved slot ID. Verify that it displays the expected start time and Available label.
5. Verify that the appointment list displays `Time zone: UTC`.

**Expected result:** The card shows the recorded time, Available, and UTC.

**Actual result:** The card showed the recorded time and Available; the page showed `Time zone: UTC`. See [slots.spec.ts](../api/tests/ui/slots.spec.ts).

## TC-01-02: Visitor sees a booked slot

- **Requirement:** AC-01
- **Type:** UI
- **Preconditions:** Signed-out browser; one future slot booked through a separate API context.

**Steps to reproduce:**

1. Create an API request context for the test API. Register and sign in a new account in that context.
2. Create a future slot and book it using the signed-in API context. Save the slot ID, UTC date, and start time.
3. Open the Appointments page at `/` in the separate browser without signing in.
4. Enter the booked slot's UTC date in the Date field. Verify that the field shows the selected date.
5. Locate the slot card using the saved slot ID. Verify that it displays the expected start time and Booked label.
6. Verify that the appointment list displays `Time zone: UTC`.

**Expected result:** The card shows the recorded time, Booked, and UTC.

**Actual result:** The card showed the recorded time and Booked; the page showed `Time zone: UTC`. See [slots.spec.ts](../api/tests/ui/slots.spec.ts).

## TC-02-01: Registration creates an account without starting a session

- **Requirement:** AC-02; also checks the sign-in API used by AC-04.
- **Type:** API
- **Preconditions:** Signed-out API context; valid new account details.

**Steps to reproduce:**

1. Submit `POST /auth/register` with the valid name, unused email address, and password.
2. Verify the registration response has status `201`. Save the returned account details.
3. Using the same request context, send `GET /auth/me` before signing in. Verify the response has status `401`.
4. Submit `POST /auth/signin` with the registered email address and password. Verify the response has status `200`.
5. Send `GET /auth/me` again. Verify the response has status `200` and its account details equal those returned by registration.
6. Send `GET /bookings` using the signed-in context. Verify the response has status `200` and its bookings array is empty.

**Expected result:** Registration returns `201` without a session. Sign-in returns `200` and opens an empty bookings list.

**Actual result:** Registration returned `201`; `/auth/me` returned `401` before sign-in and `200` afterward. The account matched and bookings were empty. See [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-02-02: Customer registers through the UI without being signed in

- **Requirement:** AC-02
- **Type:** UI
- **Preconditions:** Signed-out browser; valid new account details.

**Steps to reproduce:**

1. Generate a valid name, unique email address, and valid password. Open `/auth/register` in the signed-out browser.
2. Enter the name, email address, and password in their labeled fields. Click Create account.
3. Verify that `POST /api/auth/register` returns `201` with the new account ID, name, and email address.
4. Verify that the browser opens `/auth/signin`, displays `Account created. Sign in to continue.`, and pre-fills the Email field with the registered address.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming registration did not start a browser session.
6. Enter the registered password and submit the Sign in form. Verify that `POST /api/auth/signin` returns `200` and My Bookings becomes available in the main navigation.

**Expected result:** Registration returns `201` without a session. The customer can then sign in and open My Bookings.

**Actual result:** Registration returned `201`; the browser showed the sign-in prompt and had no session (`401`). Sign-in returned `200` and My Bookings appeared. See [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-01: Registration rejects a name containing a digit

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** Signed-out browser; name with a digit and otherwise valid details.

**Steps to reproduce:**

1. Generate a unique email address and valid password. Use a name containing a digit, such as `Test Name2`. Open `/auth/register` in the signed-out browser.
2. Enter the name, email address, and password in their labeled fields. Click Create account.
3. Verify that `POST /api/auth/register` returns `400` with `field: "name"` and `error: "Name can contain letters and spaces only."`.
4. Verify that the error appears below the Name field and the browser stays on `/auth/register` without a registration confirmation.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming the rejected attempt did not start a session.
6. Send `POST /api/auth/signin` with the rejected email address and password. Verify that it returns `401`, confirming those credentials cannot sign in.

**Expected result:** Registration returns `400` with a Name error. No account or session is created.

**Actual result:** Registration returned `400`; Name showed the error. `/auth/me` and sign-in with the rejected details returned `401`. See [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-02: Registration rejects missing and invalid fields

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** Signed-out browser; use each invalid value in the table with other fields valid.

| Invalid input      | Value            | Error field | Expected message                               |
| ------------------ | ---------------- | ----------- | ---------------------------------------------- |
| Empty name         | `""`             | `name`      | `Name is required.`                            |
| Empty email        | `""`             | `email`     | `Enter a valid email address.`                 |
| Malformed email    | `invalid-email`  | `email`     | `Enter a valid email address.`                 |
| Empty password     | `""`             | `password`  | `Password must be 8 to 128 characters.`        |
| Short password     | Seven characters | `password`  | `Password must be 8 to 128 characters.`        |
| Long password      | 129 characters   | `password`  | `Password must be 8 to 128 characters.`        |
| All-space password | Eight spaces     | `password`  | `Password must contain a non-space character.` |

**Steps to reproduce:**

1. For each row, start in a signed-out browser at `/auth/register`. Prepare the listed invalid value and valid values for the other fields.
2. Fill the Name, Email, and Password fields. Click Create account.
3. Verify that `POST /api/auth/register` returns `400` with the row's error field and message.
4. Verify that the indicated input is marked invalid and its message appears beside that input.
5. Verify that the browser stays on `/auth/register` without a registration confirmation.
6. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming the rejected attempt did not create a session.

**Expected result:** Each attempt returns `400` with the correct field error and starts no session.

**Actual result:** All seven attempts returned `400` with matching field alerts; the browser stayed on registration and `/auth/me` returned `401`. See [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-03: Registration rejects an email already in use

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** Signed-out browser; an existing account in a separate API context.

**Steps to reproduce:**

1. In the separate API request context, register a valid account with a unique email address. Verify that registration returns `201`. Save its email address and original password.
2. Open `/auth/register` in the signed-out browser. Enter a valid name, the existing account's email address, and a different valid password. Click Create account.
3. Verify that `POST /api/auth/register` returns `409` with `field: "email"` and `error: "Email address is already in use."`.
4. Verify that the error appears beside the Email field and the browser stays on `/auth/register` without a registration confirmation.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming the rejected attempt did not create a browser session.
6. In the separate API request context, attempt to sign in with the existing email and the different password. Verify that it returns `401` with `Incorrect email or password.`.
7. In the separate API request context, sign in with the existing email and original password. Verify that it returns `200`, confirming the original account still works.

**Expected result:** Duplicate registration returns `409`. The attempted password fails; the original password still works.

**Actual result:** Duplicate registration returned `409` with an Email error. The browser stayed signed out; attempted sign-in returned `401` and the original account signed in with `200`. See [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-04-01: Registered customer can sign in and open My Bookings

- **Requirement:** AC-04
- **Type:** UI
- **Preconditions:** Signed-out browser; new account with no bookings.

**Steps to reproduce:**

1. From a separate API request context, submit `POST /auth/register` with a valid name, unique email address, and password. Verify the response has status `201`. Save the email address and password for the UI steps.
2. Open `/auth/signin` in the signed-out browser. Check that the Sign in heading, Email field, and Password field are visible.
3. Enter the registered email address in the Email field and the saved password in the Password field.
4. Submit the Sign in form. Check that the sign-in request succeeds with status `200`.
5. Check that the browser opens the Appointments page at `/` and that the main navigation shows My Bookings.
6. Use the My Bookings link in the main navigation to open `/bookings`.
7. Check that the My Bookings heading and `You have no bookings yet.` message are visible.

**Expected result:** Sign-in returns `200` and opens My Bookings with an empty list.

**Actual result:** Registration returned `201`; browser sign-in returned `200`. My Bookings opened and showed `You have no bookings yet.` See [signin.spec.ts](../api/tests/ui/signin.spec.ts).

## TC-05-01: Sign in rejects incorrect credentials

- **Requirement:** AC-05
- **Type:** UI
- **Preconditions:** Signed-out browser; existing account and two incorrect credential sets.

| Attempt        | Email                       | Password                   |
| -------------- | --------------------------- | -------------------------- |
| Wrong password | Registered account's email  | A different valid password |
| Unknown email  | A fresh, unregistered email | A valid password           |

**Steps to reproduce:**

1. In the separate API request context, register an account with a unique email and valid password. Verify registration returns `201`. Save its credentials.
2. For each row, open `/auth/signin` in a fresh signed-out browser. Enter the row's email and password, then click Sign in.
3. Verify that `POST /api/auth/signin` returns `401` with `{ "error": "Incorrect email or password." }` for both rows.
4. Verify that the form displays `Incorrect email or password.`, stays on `/auth/signin`, and does not show My Bookings in the signed-in navigation.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming no session was created.
6. Open `/bookings` in the browser. Verify that it shows the sign-in requirement and no private booking information.

**Expected result:** Both failures return the same `401` message and leave bookings inaccessible.

**Actual result:** Wrong password and unknown email each returned `401` with `Incorrect email or password.` The browser stayed signed out and `/bookings` asked for sign-in. See [signin.spec.ts](../api/tests/ui/signin.spec.ts).

## TC-06-01: Sign-out invalidates the current session

- **Requirement:** AC-06
- **Type:** API
- **Preconditions:** Signed-in API context; a second context holding a copy of its cookie.

**Steps to reproduce:**

1. From the original context, submit `POST /auth/register` with the valid account details. Verify the response has status `201`.
2. From the same context, submit `POST /auth/signin` with that email address and password. Verify the response has status `200`.
3. Save the original context's storage state after sign-in.
4. Create a second request context from the saved state, using the same API base URL. Keep it separate from the original context.
5. From the second context, send `GET /bookings` before sign-out. Verify the response has status `200`.
6. From the original context, submit `POST /auth/signout`. Verify the response has status `200`.
7. From the original context, send `GET /bookings` again. Verify the response has status `401`.
8. From the second context, send `GET /bookings` with its copy of the old session. Verify the response has status `401`.
9. Close the second context even if a request or check fails.

**Expected result:** The copied session works before sign-out. Both contexts receive `401` afterward.

**Actual result:** The copied session accessed bookings with `200` before sign-out. Sign-out returned `200`; both contexts then received `401`. See [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-AI-01: Signed-out customer cannot revisit bookings

- **Requirement:** AC-06
- **Type:** UI
- **Source:** [Playwright MCP sign-out exploration](ai-testing-exploration.md#booking-privacy-after-sign-out).
- **Preconditions:** Account with an active booking; separate signed-out browser before sign-in.

**Steps to reproduce:**

1. Create a separate API request context. Register a new account and verify that registration returns `201`.
2. Sign in through the API context and verify that sign-in returns `200`. Create a future slot, book it for that account, and verify that booking returns `201`. Save the booking ID and account credentials.
3. Open `/auth/signin` in the browser. Enter the saved credentials and submit the form. Verify that the browser sign-in request returns `200`.
4. Open My Bookings from the main navigation. Verify that `/bookings` displays the active booking and a link to `/bookings/{id}` for the saved booking ID. Verify that the booking list request returns `200`.
5. Open Account from the main navigation. Verify that the Sign out button is visible and enabled.
6. Click Sign out. Verify that `POST /api/auth/signout` returns `200`, the browser opens `/auth/signin`, and `You have signed out.` appears.
7. Press the browser's Back button once. Verify that the browser returns to `/bookings`, shows `Sign in required`, and displays a Sign in link to `/auth/signin`. Verify that the booking details and My Bookings heading are absent.
8. Open `/bookings/{id}` directly using the saved booking ID. Verify that the same sign-in requirement appears and no booking details are shown.
9. Close the API request context even if a check fails.

**Expected result:** After sign-out, Back and a direct booking URL show no private booking details.

**Actual result:** My Bookings showed the active booking before sign-out. Sign-out returned `200`; Back and the direct URL showed `Sign in required` without booking details. See [signout.spec.ts](../api/tests/ui/signout.spec.ts).

## TC-07-01: Customer books an available slot

- **Requirement:** AC-07; also checks the booking details shown for AC-09.
- **Type:** UI
- **Preconditions:** Signed-out browser; new account and one free future slot.

**Steps to reproduce:**

1. In a separate API request context, register a new account and verify that registration returns `201`. Create an available future slot. Save the account credentials, slot ID, UTC date, and start time.
2. Sign in through the browser using the saved credentials. Open the Appointments page at `/`.
3. Enter the slot's UTC date in the Date field. Locate its card using the saved slot ID. Verify that it shows the expected start time, Available status, and an enabled Book button.
4. Click Book and verify that `POST /api/bookings` returns `201`. Save the returned booking ID and verify that the response refers to the selected slot.
5. Verify that the confirmation notice shows the selected date and time and offers a See your bookings link. Verify that the slot card now shows Booked and has no Book button.
6. Follow See your bookings to `/bookings`. Locate the card using the saved booking ID. Verify that it shows the correct appointment date and time and Booked status.

**Expected result:** Booking returns `201`; the page confirms it, marks the slot Booked, and lists the correct booking.

**Actual result:** Booking returned `201`; the page confirmed the date and time, marked the slot Booked, and listed it in My Bookings. See [bookings.spec.ts](../api/tests/ui/bookings.spec.ts).

## TC-08-01: Competing requests create only one booking

- **Requirement:** AC-08
- **Type:** API
- **Preconditions:** Two signed-in API contexts; one free future slot.

**Steps to reproduce:**

1. Request `GET /slots?date=YYYY-MM-DD` for the slot's provider date. Locate the recorded slot ID and confirm its start time and `available: true` value.
2. From A's context, start `POST /bookings` with `{ "slotId": <recorded slot ID> }`.
3. From B's context, start `POST /bookings` with the recorded slot ID before awaiting either booking response. Collect both responses after both requests have started.
4. Identify the customer who received `201` and the customer who received `409`. Check the successful response's booking ID, slot ID, and `active` status. Check the conflict response's error message.
5. Request `GET /bookings` from each customer's context. Check that only the customer who received `201` has the active booking for the recorded slot ID.
6. Query the test database for bookings with the recorded slot ID. Check that exactly one row was saved.
7. Request `GET /slots?date=YYYY-MM-DD` again. Locate the same slot ID and check its availability.

**Expected result:** The requests return `201` and `409`; only the winner owns the one stored active booking.

**Actual result:** The requests returned `201` and `409`. The winner saw the active booking, the loser saw none, and the database held one booking for the unavailable slot. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-AI-02: Customer books another slot after a stale-view conflict

- **Requirement:** AC-08; also checks the two-account My Bookings isolation in AC-09.
- **Type:** UI
- **Source:** [Playwright MCP stale-slot exploration](ai-testing-exploration.md#conflict-recovery-from-a-stale-slot-view).
- **Preconditions:** Two signed-in browser contexts; a shared free slot and a second recovery slot.

**Steps to reproduce:**

1. Register Customers A and B with different email addresses. Create two available future slots. Save the account credentials and each slot's ID, provider date, and start time.
2. Open separate browser contexts for A and B. Sign in through each browser page and verify that each sign-in request returns `200`.
3. In both pages, select the first slot's provider date. Locate the first slot by its recorded slot ID and verify that it shows the expected start time, Available, and a Book button in both pages.
4. In A's page, click Book for the first slot. Verify that `POST /api/bookings` returns `201`, the page confirms the selected date and time, and the first slot changes to Booked.
5. Without refreshing B's page, verify that B still sees the first slot as Available with a Book button. Click that button and verify that `POST /api/bookings` returns `409`.
6. In B's page, verify that `This slot has already been booked.` appears and the first slot changes to Booked with no Book button.
7. In B's page, select the second slot's provider date and confirm that slot is Available. Click its Book button. Verify that `POST /api/bookings` returns `201`, the page confirms the second slot's date and time, and that slot changes to Booked.
8. Open My Bookings in both contexts. Verify that A sees only the first booking as Booked and B sees only the second booking as Booked.
9. Close both browser contexts and any setup request context even if a check fails.

**Expected result:** B sees `409` for A's booked slot, then books the other slot without reloading. Each sees only their own booking.

**Actual result:** A booked the shared slot with `201`; B saw `409` and the conflict message, then booked another slot with `201`. Each list showed only its owner's booking. See [booking-conflict.spec.ts](../api/tests/ui/booking-conflict.spec.ts).

## TC-10-01: Another customer cannot view booking details

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Two signed-in API contexts; A owns an active booking.

**Steps to reproduce:**

1. Record A's booking ID, slot ID, start time, and `active` status.
2. From A's context, request `GET /bookings/{id}` using the recorded booking ID. Check that the response matches A's booking.
3. From B's context, request `GET /bookings/{id}` using the same booking ID. Record the status and response body.
4. From B's context, request `GET /bookings/{id}` using a valid-format ID that does not exist. Compare its status and response body with B's request for A's booking.
5. From A's context, request the original booking ID again. Check that its details and status have not changed.

**Expected result:** B receives the same `404` for A's booking and an unknown ID. A's booking stays unchanged.

**Actual result:** B received identical `404` responses for A's ID and an unknown ID. A retrieved the same booking afterward. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-10-02: Another customer cannot cancel a booking

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Two signed-in API contexts; A owns an active future booking.

**Steps to reproduce:**

1. Record A's active booking ID, slot ID, and start time. Confirm that the start is more than 24 hours in the future.
2. From B's context, request `POST /bookings/{id}/cancel` using A's booking ID. Record the status and response body.
3. From B's context, request `POST /bookings/{id}/cancel` using a valid-format booking ID that does not exist. Compare its status and response body with B's cancellation request for A's booking.
4. From A's context, request `GET /bookings/{id}` using the original booking ID. Check its status and details.
5. Request `GET /slots?date=YYYY-MM-DD` for the slot's provider date. Locate the recorded slot ID and check its availability.

**Expected result:** B cannot cancel A's booking; its status and slot availability stay unchanged.

**Actual result:** B received identical `404` responses for A's ID and an unknown ID. A's booking stayed active and its slot unavailable. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-11-01: Customer cancels a booking before the 24-hour cutoff

- **Requirement:** AC-11
- **Type:** UI
- **Preconditions:** Signed-in customer with an active booking more than 24 hours away.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create an active booking for a slot more than 24 hours away. Save the account credentials, booking ID, slot ID, and UTC start time.
2. Sign in through the browser using the saved credentials. Open My Bookings at `/bookings`.
3. Locate the card for the saved booking ID. Verify that it shows Booked and that Cancel booking is enabled.
4. Click Cancel booking. Verify that the confirmation prompt appears, then click Confirm cancellation.
5. Verify that `POST /api/bookings/{id}/cancel` returns `200`, the page shows `Your booking has been cancelled.`, and the same booking card shows Cancelled.
6. Open the Appointments page at `/`. Enter the slot's UTC date in the Date field and locate its card using the saved slot ID. Verify that it shows Available and an enabled Book button.

**Expected result:** Cancellation returns `200`, shows confirmation and Cancelled status, and releases the slot.

**Actual result:** Cancellation returned `200`; My Bookings showed Cancelled and the released slot showed Available with an enabled Book button. See [cancellation.spec.ts](../api/tests/ui/cancellation.spec.ts).

## TC-12-01: Customer sees why cancellation is blocked inside 24 hours

- **Requirement:** AC-12
- **Type:** UI
- **Preconditions:** Signed-in customer with an active booking less than 24 hours away.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create a slot starting several hours from now and book it. Verify that booking succeeds and save the account credentials, booking ID, slot ID, and UTC start time.
2. Sign in through the browser using the saved credentials. Open My Bookings at `/bookings`.
3. Locate the card for the saved booking ID. Verify that it shows Booked and that Cancel booking is disabled.
4. Verify that the card displays `Bookings can only be cancelled with more than 24 hours' notice.`
5. Open the Appointments page at `/`. Enter the slot's UTC date in the Date field and locate its card using the saved slot ID. Verify that it shows Booked and has no Book button.

**Expected result:** The Cancel button is disabled with an explanation; the slot stays booked.

**Actual result:** My Bookings showed Booked, a disabled Cancel button, and the 24-hour notice. The slot still had no Book button. See [cancellation.spec.ts](../api/tests/ui/cancellation.spec.ts).

## TC-13-01: Cancellation fails at 24 hours and one millisecond later

- **Requirement:** AC-13
- **Type:** API
- **Preconditions:** Signed-in customer with an active future booking; controllable test-server time.

**Steps to reproduce:**

1. Register and sign in a new account. Create an active future booking and save its booking ID, slot ID, and UTC start time.
2. Set the cancellation request's test time to exactly 24 hours before the slot starts. Submit `POST /bookings/{id}/cancel` using the booking ID.
3. Verify that the response has status `409` and `{ "error": "Bookings require more than 24 hours' cancellation notice." }`.
4. Request `GET /bookings/{id}` as the owner. Verify status `200` and that the booking still has `active` status and its original slot and start time.
5. Request `GET /slots?date=YYYY-MM-DD` for the slot's UTC date. Locate the saved slot ID and verify that `available` is `false`.
6. Set the cancellation request's test time to one millisecond after the exact 24-hour cutoff. Submit `POST /bookings/{id}/cancel` again and repeat the response, booking, and slot checks.

**Expected result:** Cancellation at exactly 24 hours and one millisecond later returns `409`; booking and slot stay unchanged.

**Actual result:** Both requests returned `409` with the notice error. After each, the booking stayed active and the slot unavailable. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-14-01: Uncancelled past booking displays Past

- **Requirement:** AC-14, uncancelled booking scenario
- **Type:** UI
- **Preconditions:** A signed-in test account owns an active booking created for a future slot. The isolated test database can move that slot's start time into the past.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create a future slot and book it. Verify that `POST /bookings` returns `201`. Save the account credentials, booking ID, and slot ID.
2. Move the booked slot's start time into the past in the isolated test database. Request `GET /bookings/{id}` as the owner. Verify status `200`, the updated start time, `active` booking status, and `canCancel: false`.
3. Sign in through the browser using the saved credentials and open My Bookings at `/bookings`.
4. Locate the card by booking ID. Verify that it shows the past appointment date and time and the label Past. Verify that the card has no Cancel booking button or 24-hour cancellation notice.
5. Open the booking's detail link. Verify that the Booking details page shows the same appointment date and time and Past status, without the 24-hour cancellation notice.

**Expected result:** The past booking displays Past on both pages, offers no cancellation action or cutoff notice, and retains its `active` status in the API.

**Actual result:** The API kept `active` status and returned `canCancel: false`. My Bookings and Booking details showed Past with the updated date and time, without a cancel action or cutoff notice. See [past-bookings.spec.ts](../api/tests/ui/past-bookings.spec.ts).

## TC-14-02: Cancelled past booking remains Cancelled

- **Requirement:** AC-14, cancelled booking scenario
- **Type:** UI
- **Preconditions:** A signed-in test account owns a cancelled booking. The isolated test database can move its slot's start time into the past.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create a future slot and book it. Verify that `POST /bookings` returns `201`. Save the account credentials, booking ID, and slot ID.
2. Cancel the booking while its start time is still more than 24 hours away. Verify that `POST /bookings/{id}/cancel` returns `200` with `cancelled` status.
3. Move the slot's start time into the past in the isolated test database. Request `GET /bookings/{id}` as the owner. Verify status `200`, the updated start time, and `cancelled` booking status.
4. Sign in through the browser using the saved credentials and open My Bookings at `/bookings`. Locate the card by booking ID. Verify that it shows the past appointment date and time and the label Cancelled, not Past.
5. Verify that the card has no Cancel booking button or 24-hour cancellation notice. Open its detail link and verify that the Booking details page also shows Cancelled without the cutoff notice.

**Expected result:** A cancelled booking remains labelled Cancelled on both pages after its start time passes.

**Actual result:** Cancellation returned `200` before the slot was moved. The API kept `cancelled` status, and both pages showed Cancelled after the slot time moved into the past, without a cancel action or cutoff notice. See [past-bookings.spec.ts](../api/tests/ui/past-bookings.spec.ts).

## TC-API-01: Signed-out customer cannot list bookings

- **Requirement:** API contract for `GET /bookings`
- **Type:** API
- **Preconditions:** API context without a session.

**Steps to reproduce:**

1. From the signed-out context, send `GET /bookings` without a session cookie.
2. Verify the response has status `401`.
3. Read the response body. Verify it equals `{ "error": "Sign in to view your bookings." }` and contains no booking details.

**Expected result:** `GET /bookings` returns `401` without booking details.

**Actual result:** `GET /bookings` returned `401` with `Sign in to view your bookings.` See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-02: Signed-in customer can book an available slot

- **Requirement:** API contract for `POST /bookings`; supports AC-07. The customer-facing confirmation remains a UI check.
- **Type:** API
- **Preconditions:** Signed-in API context; one free future slot.

**Steps to reproduce:**

1. Submit `POST /bookings` from the signed-in customer's context with `{ "slotId": <recorded slot ID> }`.
2. Verify the response has status `201` and contains a positive integer booking ID, the recorded slot ID, and `active` status.
3. From the same context, request `GET /bookings`. Verify the response has status `200`.
4. Check that the bookings list contains the created booking with the recorded slot ID and start time and `active` status.

**Expected result:** Booking returns `201` and appears in the customer's list with the correct time.

**Actual result:** Booking returned `201` with an active booking. `GET /bookings` returned `200` and listed its recorded slot and start time. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-03: Booking rejects invalid or unknown slot IDs

- **Requirement:** API contract for `POST /bookings`; checks that invalid or unknown slots cannot be booked.
- **Type:** API
- **Preconditions:** Signed-in API context; no existing bookings.

**Steps to reproduce:**

1. From the signed-in customer's context, send `POST /bookings` with an empty JSON body. Verify status `400` and `{ "error": "A valid slot ID is required." }`.
2. Send `POST /bookings` with `{ "slotId": -1 }`. Verify the same `400` status and error body.
3. Send `POST /bookings` with `{ "slotId": 1.5 }`. Verify the same `400` status and error body.
4. Send `POST /bookings` with a positive integer slot ID that does not exist. Verify status `404` and `{ "error": "Slot not found." }`.
5. Send `GET /bookings` from the same signed-in context. Verify status `200` and an empty bookings list.

**Expected result:** Invalid slot IDs return `400`; an unknown valid ID returns `404`. No booking is saved.

**Actual result:** Missing, negative, and fractional IDs returned `400`; an unknown ID returned `404`. The bookings list stayed empty. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-04: Cannot book a slot without being signed in

- **Requirement:** API contract for `POST /bookings`; checks that a booking requires a signed-in session.
- **Type:** API
- **Preconditions:** Signed-out API context; one free future slot.

**Steps to reproduce:**

1. Create an available future slot. Record its ID and UTC start time.
2. From the signed-out request context, send `POST /bookings` with `{ "slotId": <recorded slot ID> }` and no session cookie.
3. Verify the booking response has status `401` and equals `{ "error": "Sign in to book an appointment." }`.
4. Send `GET /slots?date=<UTC date of the slot>` and verify status `200`. Find the recorded slot ID and verify that its start time is unchanged and `available` is `true`.
5. Check that the database contains no booking for the recorded slot ID.

**Expected result:** Booking returns `401`; the slot remains free and has no booking.

**Actual result:** Booking returned `401` with a sign-in error. The slot stayed available and its booking count stayed zero. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-05: Cannot book a slot in the past

- **Requirement:** API contract for `POST /bookings`; checks that a slot whose start time has passed cannot be booked.
- **Type:** API
- **Preconditions:** Signed-in API context; a slot whose start time has passed.

**Steps to reproduce:**

1. Register a new customer and sign in through the API request context. Create a slot whose UTC start time is about one hour in the past. Record its ID and start time.
2. From the signed-in context, send `POST /bookings` with `{ "slotId": <recorded slot ID> }`.
3. Verify the booking response has status `409` and equals `{ "error": "This appointment time has passed." }`.
4. Send `GET /bookings` from the same context. Verify status `200` and an empty bookings list.
5. Check that the database contains no booking for the recorded slot ID.

**Expected result:** Booking returns `409`; neither the customer nor the slot receives a booking.

**Actual result:** Booking returned `409` with the past-time error. The customer's list was empty and the slot had zero bookings. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-06: Signed-out customer cannot cancel a booking

- **Requirement:** API contract for `POST /bookings/{id}/cancel`; checks that cancellation requires a signed-in session.
- **Type:** API
- **Preconditions:** Signed-in owner with an active booking; separate signed-out API context.

**Steps to reproduce:**

1. Register and sign in the owner through one API request context. Create an active booking for a future slot and record its booking ID, slot ID, and start time.
2. Create a separate API request context without signing in. From that context, send `POST /bookings/<recorded booking ID>/cancel` without a session cookie.
3. Verify the cancellation response has status `401` and equals `{ "error": "Sign in to cancel a booking." }`.
4. From the owner's context, send `GET /bookings/<recorded booking ID>`. Verify status `200` and that the booking still has the recorded slot ID and start time with `active` status.
5. Request the slot's date through `GET /slots?date=<UTC date of the slot>`. Verify status `200` and that the recorded slot remains unavailable. Close the extra unsigned request context.

**Expected result:** The signed-out cancellation returns `401`; the owner's booking and slot remain unchanged.

**Actual result:** Cancellation returned `401`. The owner still retrieved the active booking with `200`, and its slot stayed unavailable. See [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-07: Malformed sign-in details are rejected

- **Requirement:** API contract for `POST /auth/signin`; supports AC-05 by distinguishing invalid input from incorrect credentials.
- **Type:** API
- **Preconditions:** Signed-out API context.

**Steps to reproduce:**

1. Send `POST /auth/signin` with `{ "email": "not-an-email", "password": "valid-password123" }`.
2. Verify status `400` and `{ "error": "Enter a valid email address.", "field": "email" }`.
3. Send `POST /auth/signin` with `{ "email": "person@example.test" }`, leaving out the password.
4. Verify status `400` and `{ "error": "Password is required.", "field": "password" }`.
5. Send `GET /auth/me` from the same context. Verify status `401` and `{ "error": "No valid session." }`.

**Expected result:** Malformed sign-in requests return `400` field errors and start no session.

**Actual result:** Invalid email and missing password returned `400` field errors. `/auth/me` returned `401`. See [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-API-08: Sign-out requires a valid session

- **Requirement:** API contract for `POST /auth/signout`; checks the response when no valid session exists.
- **Type:** API
- **Preconditions:** Signed-out API context.

**Steps to reproduce:**

1. From the signed-out context, send `POST /auth/signout` without a session cookie.
2. Verify status `401` and `{ "error": "No valid session." }`.
3. Send `GET /auth/me` from the same context. Verify status `401` and `{ "error": "No valid session." }`.

**Expected result:** Sign-out returns `401`; the context remains signed out.

**Actual result:** Sign-out and the following `/auth/me` request both returned `401` with `No valid session.` See [auth-session.spec.ts](../api/tests/auth-session.spec.ts).
