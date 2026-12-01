# Test Cases

These cases describe the main account and booking checks. Automated cases record the observed result and link to the test; planned cases are marked Not run. Each case uses its own data in the isolated test database. Request contexts created by a test are closed even when a check fails.

## TC-01-01: Visitor sees an available slot

- **Requirement:** AC-01
- **Type:** UI
- **Preconditions:** A signed-out browser and one available future slot in the isolated test database. Record the slot ID and UTC start time.

**Steps to reproduce:**

1. Create an available future slot. Save its ID, UTC date, and start time.
2. Open the Appointments page at `/` without signing in.
3. Enter the slot's UTC date in the Date field. Verify that the field shows the selected date.
4. Locate the slot card using the saved slot ID. Verify that it displays the expected start time and Available label.
5. Verify that the appointment list displays `Time zone: UTC`.

**Expected results:** The signed-out visitor can select the date and see the available slot at the correct start time. The page identifies UTC as the provider time zone.

**Actual result:** The signed-out browser selected the slot's UTC date. The slot card displayed the expected start time and Available label, and the appointment list displayed `Time zone: UTC`. Verified by [slots.spec.ts](../api/tests/ui/slots.spec.ts).

## TC-01-02: Visitor sees a booked slot

- **Requirement:** AC-01
- **Type:** UI
- **Preconditions:** A signed-out browser and a separate signed-in API request context. The account owns one active booking for a future slot in the isolated test database. Record the slot ID and UTC start time.

**Steps to reproduce:**

1. Create an API request context for the test API. Register and sign in a new account in that context.
2. Create a future slot and book it using the signed-in API context. Save the slot ID, UTC date, and start time.
3. Open the Appointments page at `/` in the separate browser without signing in.
4. Enter the booked slot's UTC date in the Date field. Verify that the field shows the selected date.
5. Locate the slot card using the saved slot ID. Verify that it displays the expected start time and Booked label.
6. Verify that the appointment list displays `Time zone: UTC`.

**Expected results:** The signed-out visitor can select the date and see the booked slot at the correct start time. The card identifies the slot as Booked, and the page identifies UTC as the provider time zone.

**Actual result:** The signed-out browser selected the booked slot's UTC date. The slot card displayed the expected start time and Booked label, and the appointment list displayed `Time zone: UTC`. Verified by [slots.spec.ts](../api/tests/ui/slots.spec.ts).

## TC-02-01: Registration creates an account without starting a session

- **Requirement:** AC-02; also checks the sign-in API used by AC-04.
- **Type:** API
- **Preconditions:** A signed-out request context and a valid name, unused email address, and valid password.

**Steps to reproduce:**

1. Submit `POST /auth/register` with the valid name, unused email address, and password.
2. Verify the registration response has status `201`. Save the returned account details.
3. Using the same request context, send `GET /auth/me` before signing in. Verify the response has status `401`.
4. Submit `POST /auth/signin` with the registered email address and password. Verify the response has status `200`.
5. Send `GET /auth/me` again. Verify the response has status `200` and its account details equal those returned by registration.
6. Send `GET /bookings` using the signed-in context. Verify the response has status `200` and its bookings array is empty.

**Expected results:** Registration returns `201` with the new account. `GET /auth/me` returns `401` before sign-in. Sign-in returns `200`; afterward `GET /auth/me` returns `200` with the same account. `GET /bookings` returns `200` with an empty bookings list.

**Actual result:** Registration returned `201`; `GET /auth/me` returned `401` before sign-in; sign-in returned `200`; `GET /auth/me` then returned `200` with the registered account; `GET /bookings` returned `200` with an empty list. Verified by [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-02-02: Customer registers through the UI without being signed in

- **Requirement:** AC-02
- **Type:** UI
- **Preconditions:** The browser is signed out. A valid name, unused email address, and valid password are available for the isolated test database.

**Steps to reproduce:**

1. Generate a valid name, unique email address, and valid password. Open `/auth/register` in the signed-out browser.
2. Enter the name, email address, and password in their labeled fields. Click Create account.
3. Verify that `POST /api/auth/register` returns `201` with the new account ID, name, and email address.
4. Verify that the browser opens `/auth/signin`, displays `Account created. Sign in to continue.`, and pre-fills the Email field with the registered address.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming registration did not start a browser session.
6. Enter the registered password and submit the Sign in form. Verify that `POST /api/auth/signin` returns `200` and My Bookings becomes available in the main navigation.

**Expected results:** Registration creates the account with `201` and directs the customer to sign in. The browser has no session before sign-in. The new credentials then sign in successfully and make My Bookings available.

**Actual result:** Registration returned `201` with a positive account ID and the submitted name and email. The browser opened Sign in with a confirmation message and the email pre-filled. `GET /api/auth/me` returned `401` before sign-in. The new credentials then signed in with `200`, and My Bookings became available. Verified by [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-01: Registration rejects a name containing a digit

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** The browser is signed out. A name containing a digit, a valid unused email address, and a valid password are available for the isolated test database.

**Steps to reproduce:**

1. Generate a unique email address and valid password. Use a name containing a digit, such as `Test Name2`. Open `/auth/register` in the signed-out browser.
2. Enter the name, email address, and password in their labeled fields. Click Create account.
3. Verify that `POST /api/auth/register` returns `400` with `field: "name"` and `error: "Name can contain letters and spaces only."`.
4. Verify that the error appears below the Name field and the browser stays on `/auth/register` without a registration confirmation.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming the rejected attempt did not start a session.
6. Send `POST /api/auth/signin` with the rejected email address and password. Verify that it returns `401`, confirming those credentials cannot sign in.

**Expected results:** Registration returns `400` and explains the invalid name beside the Name field. The browser remains signed out, and the rejected credentials cannot sign in.

**Actual result:** Registration returned `400` with the name field error. The Name input was marked invalid, its error message was displayed, and the browser stayed on registration. `GET /api/auth/me` returned `401`, and the rejected credentials could not sign in (`401`). Verified by [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-02: Registration rejects missing and invalid fields

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** The browser is signed out. Use a fresh email address for each row except the invalid-email rows. Keep fields not named in the row valid.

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

**Expected results:** Each invalid input is rejected with `400` and the matching field message. The browser remains on registration and has no session.

**Actual result:** All seven inputs returned `400` with the expected error field and message. Each affected field showed the matching alert, the browser stayed on registration, and `GET /api/auth/me` returned `401`. The empty-name credentials also failed to sign in with `401`. Verified by [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-03-03: Registration rejects an email already in use

- **Requirement:** AC-03
- **Type:** UI
- **Preconditions:** The browser is signed out. A separate API request context is available to create and inspect an account in the isolated test database.

**Steps to reproduce:**

1. In the separate API request context, register a valid account with a unique email address. Verify that registration returns `201`. Save its email address and original password.
2. Open `/auth/register` in the signed-out browser. Enter a valid name, the existing account's email address, and a different valid password. Click Create account.
3. Verify that `POST /api/auth/register` returns `409` with `field: "email"` and `error: "Email address is already in use."`.
4. Verify that the error appears beside the Email field and the browser stays on `/auth/register` without a registration confirmation.
5. From the browser's request context, send `GET /api/auth/me`. Verify that it returns `401`, confirming the rejected attempt did not create a browser session.
6. In the separate API request context, attempt to sign in with the existing email and the different password. Verify that it returns `401` with `Incorrect email or password.`.
7. In the separate API request context, sign in with the existing email and original password. Verify that it returns `200`, confirming the original account still works.

**Expected results:** Duplicate registration returns `409` and explains the error beside Email. The browser remains signed out. The attempted new password cannot sign in, and the original password still works.

**Actual result:** The original account was created with `201`. The duplicate registration returned `409` with the email field error; the Email input showed the alert and the browser stayed on registration without a session (`401` from `/api/auth/me`). The attempted password failed to sign in (`401`), while the original password signed in to the original account (`200`). Verified by [auth.spec.ts](../api/tests/ui/auth.spec.ts).

## TC-04-01: Registered customer can sign in and open My Bookings

- **Requirement:** AC-04
- **Type:** UI
- **Preconditions:** A newly registered account with valid credentials and no bookings. The browser has no signed-in session.

**Steps to reproduce:**

1. From a separate API request context, submit `POST /auth/register` with a valid name, unique email address, and password. Verify the response has status `201`. Save the email address and password for the UI steps.
2. Open `/auth/signin` in the signed-out browser. Check that the Sign in heading, Email field, and Password field are visible.
3. Enter the registered email address in the Email field and the saved password in the Password field.
4. Submit the Sign in form. Check that the sign-in request succeeds with status `200`.
5. Check that the browser opens the Appointments page at `/` and that the main navigation shows My Bookings.
6. Use the My Bookings link in the main navigation to open `/bookings`.
7. Check that the My Bookings heading and `You have no bookings yet.` message are visible.

**Expected results:** The account setup succeeds with `201`. The UI sign-in request returns `200`, the customer reaches the Appointments page, and My Bookings becomes available in the navigation. The customer can open My Bookings and sees an empty list because no booking was created.

**Actual result:** Registration returned `201`. The browser sign-in request returned `200` and opened the Appointments page at `/`. My Bookings appeared in the navigation and opened `/bookings`, where the My Bookings heading and `You have no bookings yet.` message were visible. Verified by [signin.spec.ts](../api/tests/ui/signin.spec.ts).

## TC-05-01: Sign in rejects incorrect credentials

- **Requirement:** AC-05
- **Type:** UI
- **Preconditions:** The browser is signed out. A separate API request context can create an account in the isolated test database.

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

**Expected results:** Both attempts receive the same `401` response and UI message. Neither creates a session or grants access to My Bookings.

**Actual result:** Both browser sign-in attempts returned `401` with the same `Incorrect email or password.` response and form message. The browser remained on Sign in without My Bookings navigation, `GET /api/auth/me` and `GET /api/bookings` returned `401`, and `/bookings` showed the sign-in requirement. Verified by [signin.spec.ts](../api/tests/ui/signin.spec.ts).

## TC-06-01: Sign-out invalidates the current session

- **Requirement:** AC-06
- **Type:** API
- **Preconditions:** A signed-out request context and a valid name, unused email address, and valid password.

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

**Expected results:** The copied session can access bookings before sign-out and receives `200`. Sign-out returns `200`. After sign-out, both the original context and the context holding the old cookie receive `401` for `GET /bookings`.

**Actual result:** Registration returned `201` and sign-in returned `200`. The copied session accessed bookings with `200` before sign-out. Sign-out returned `200`; afterward, both the original and copied contexts received `401` from `GET /bookings`. Verified by [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-06-02: Signed-out customer cannot revisit bookings

- **Requirement:** AC-06
- **Type:** UI
- **Preconditions:** An isolated test database and a browser with no signed-in session. A separate API request context can create an account, a future slot, and an active booking for that account.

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

**Expected results:** The signed-in customer can view the active booking. Sign-out returns `200`. After sign-out, both Back and direct navigation to the booking URL show the sign-in requirement without revealing booking details. TC-06-01 separately checks that the old session cookie cannot access the bookings API.

**Actual result:** Registration returned `201`; API and browser sign-in returned `200`; booking creation returned `201`. My Bookings returned `200` and showed the active booking as Booked. Sign-out returned `200` and opened `/auth/signin` with `You have signed out.` Back returned to `/bookings`, where `Sign in required` and a link to `/auth/signin` appeared without the booking. Direct navigation to the booking detail URL showed the same sign-in requirement without booking details. Verified by [signout.spec.ts](../api/tests/ui/signout.spec.ts).

## TC-API-01: Signed-out customer cannot list bookings

- **Requirement:** API contract for `GET /bookings`
- **Type:** API
- **Preconditions:** A request context with no signed-in session.

**Steps to reproduce:**

1. From the signed-out context, send `GET /bookings` without a session cookie.
2. Verify the response has status `401`.
3. Read the response body. Verify it equals `{ "error": "Sign in to view your bookings." }` and contains no booking details.

**Expected results:** The response is `401` with `{ "error": "Sign in to view your bookings." }` and contains no booking details.

**Actual result:** `GET /bookings` returned `401` and exactly `{ "error": "Sign in to view your bookings." }`. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-02: Signed-in customer can book an available slot

- **Requirement:** API contract for `POST /bookings`; supports AC-07. The customer-facing confirmation remains a UI check.
- **Type:** API
- **Preconditions:** A signed-in customer and a future slot with no active booking in the isolated test database. Record the slot ID and start time.

**Steps to reproduce:**

1. Submit `POST /bookings` from the signed-in customer's context with `{ "slotId": <recorded slot ID> }`.
2. Verify the response has status `201` and contains a positive integer booking ID, the recorded slot ID, and `active` status.
3. From the same context, request `GET /bookings`. Verify the response has status `200`.
4. Check that the bookings list contains the created booking with the recorded slot ID and start time and `active` status.

**Expected results:** The booking request returns `201` with an active booking for the selected slot. `GET /bookings` returns `200` and lists that booking with the correct start time.

**Actual result:** Booking returned `201` with a positive integer ID, the selected slot ID, and `active` status. `GET /bookings` returned `200` and listed the booking with the recorded slot and start time. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-03: Booking rejects invalid or unknown slot IDs

- **Requirement:** API contract for `POST /bookings`; checks that invalid or unknown slots cannot be booked.
- **Type:** API
- **Preconditions:** A newly registered customer is signed in through an API request context. The isolated test database contains no bookings for this customer. Use a positive slot ID that does not exist in that database for the unknown-slot check.

**Steps to reproduce:**

1. From the signed-in customer's context, send `POST /bookings` with an empty JSON body. Verify status `400` and `{ "error": "A valid slot ID is required." }`.
2. Send `POST /bookings` with `{ "slotId": -1 }`. Verify the same `400` status and error body.
3. Send `POST /bookings` with `{ "slotId": 1.5 }`. Verify the same `400` status and error body.
4. Send `POST /bookings` with a positive integer slot ID that does not exist. Verify status `404` and `{ "error": "Slot not found." }`.
5. Send `GET /bookings` from the same signed-in context. Verify status `200` and an empty bookings list.

**Expected results:** A missing, negative, or fractional slot ID returns `400` with the valid-slot-ID error. A well-formed but unknown slot ID returns `404` with the slot-not-found error. None of the attempts creates a booking.

**Actual result:** Missing, negative, and fractional slot IDs each returned `400` with `{ "error": "A valid slot ID is required." }`. The unknown positive slot ID returned `404` with `{ "error": "Slot not found." }`. `GET /bookings` returned `200` with an empty bookings list. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-04: Cannot book a slot without being signed in

- **Requirement:** API contract for `POST /bookings`; checks that a booking requires a signed-in session.
- **Type:** API
- **Preconditions:** An API request context with no signed-in session and an available future slot in the isolated test database. Record the slot ID and UTC start time.

**Steps to reproduce:**

1. Create an available future slot. Record its ID and UTC start time.
2. From the signed-out request context, send `POST /bookings` with `{ "slotId": <recorded slot ID> }` and no session cookie.
3. Verify the booking response has status `401` and equals `{ "error": "Sign in to book an appointment." }`.
4. Send `GET /slots?date=<UTC date of the slot>` and verify status `200`. Find the recorded slot ID and verify that its start time is unchanged and `available` is `true`.
5. Check that the database contains no booking for the recorded slot ID.

**Expected results:** A customer without a valid session receives `401` with the sign-in error. The slot remains available and no booking is created for it.

**Actual result:** `POST /bookings` without a session returned `401` and `{ "error": "Sign in to book an appointment." }`. The slot remained available with its original start time, and no booking was saved for it. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-05: Cannot book a slot in the past

- **Requirement:** API contract for `POST /bookings`; checks that a slot whose start time has passed cannot be booked.
- **Type:** API
- **Preconditions:** A newly registered customer is signed in through an API request context. A slot started about one hour before the test in the isolated database and has no booking. Record its ID and UTC start time.

**Steps to reproduce:**

1. Register a new customer and sign in through the API request context. Create a slot whose UTC start time is about one hour in the past. Record its ID and start time.
2. From the signed-in context, send `POST /bookings` with `{ "slotId": <recorded slot ID> }`.
3. Verify the booking response has status `409` and equals `{ "error": "This appointment time has passed." }`.
4. Send `GET /bookings` from the same context. Verify status `200` and an empty bookings list.
5. Check that the database contains no booking for the recorded slot ID.

**Expected results:** Booking a past slot returns `409` with the past-appointment error. The customer has no booking, and no booking is saved for the slot.

**Actual result:** `POST /bookings` for the past slot returned `409` and `{ "error": "This appointment time has passed." }`. `GET /bookings` returned `200` with an empty bookings list, and the slot had zero saved bookings. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-06: Signed-out customer cannot cancel a booking

- **Requirement:** API contract for `POST /bookings/{id}/cancel`; checks that cancellation requires a signed-in session.
- **Type:** API
- **Preconditions:** A signed-in owner has an active booking for a future slot. A separate API request context has no signed-in session. Record the booking ID, slot ID, and start time.

**Steps to reproduce:**

1. Register and sign in the owner through one API request context. Create an active booking for a future slot and record its booking ID, slot ID, and start time.
2. Create a separate API request context without signing in. From that context, send `POST /bookings/<recorded booking ID>/cancel` without a session cookie.
3. Verify the cancellation response has status `401` and equals `{ "error": "Sign in to cancel a booking." }`.
4. From the owner's context, send `GET /bookings/<recorded booking ID>`. Verify status `200` and that the booking still has the recorded slot ID and start time with `active` status.
5. Request the slot's date through `GET /slots?date=<UTC date of the slot>`. Verify status `200` and that the recorded slot remains unavailable. Close the extra unsigned request context.

**Expected results:** Cancellation without a valid session returns `401` with the sign-in error. The owner's booking remains active and its slot remains unavailable.

**Actual result:** Cancellation without a session returned `401` and `{ "error": "Sign in to cancel a booking." }`. The owner still received `200` for the booking, which retained its slot ID, start time, and `active` status. The slot remained unavailable. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-API-07: Malformed sign-in details are rejected

- **Requirement:** API contract for `POST /auth/signin`; supports AC-05 by distinguishing invalid input from incorrect credentials.
- **Type:** API
- **Preconditions:** An API request context with no signed-in session. No account setup is required because the requests fail validation before credentials are checked.

**Steps to reproduce:**

1. Send `POST /auth/signin` with `{ "email": "not-an-email", "password": "valid-password123" }`.
2. Verify status `400` and `{ "error": "Enter a valid email address.", "field": "email" }`.
3. Send `POST /auth/signin` with `{ "email": "person@example.test" }`, leaving out the password.
4. Verify status `400` and `{ "error": "Password is required.", "field": "password" }`.
5. Send `GET /auth/me` from the same context. Verify status `401` and `{ "error": "No valid session." }`.

**Expected results:** Both malformed sign-in requests return `400` with the relevant field error. Neither creates a session.

**Actual result:** Invalid email and missing password requests each returned `400` with the expected field error. `GET /auth/me` returned `401` with `{ "error": "No valid session." }`. Verified by [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-API-08: Sign-out requires a valid session

- **Requirement:** API contract for `POST /auth/signout`; checks the response when no valid session exists.
- **Type:** API
- **Preconditions:** An API request context with no signed-in session.

**Steps to reproduce:**

1. From the signed-out context, send `POST /auth/signout` without a session cookie.
2. Verify status `401` and `{ "error": "No valid session." }`.
3. Send `GET /auth/me` from the same context. Verify status `401` and `{ "error": "No valid session." }`.

**Expected results:** Sign-out without a valid session returns `401`. The context remains signed out.

**Actual result:** `POST /auth/signout` without a session returned `401` with `{ "error": "No valid session." }`. A following `GET /auth/me` returned the same status and error. Verified by [auth-session.spec.ts](../api/tests/auth-session.spec.ts).

## TC-07-01: Customer books an available slot

- **Requirement:** AC-07; also checks the booking details shown for AC-09.
- **Type:** UI
- **Preconditions:** A newly registered account, a signed-out browser, and one available future slot in the isolated test database. Record the account credentials, slot ID, and UTC start time.

**Steps to reproduce:**

1. In a separate API request context, register a new account and verify that registration returns `201`. Create an available future slot. Save the account credentials, slot ID, UTC date, and start time.
2. Sign in through the browser using the saved credentials. Open the Appointments page at `/`.
3. Enter the slot's UTC date in the Date field. Locate its card using the saved slot ID. Verify that it shows the expected start time, Available status, and an enabled Book button.
4. Click Book and verify that `POST /api/bookings` returns `201`. Save the returned booking ID and verify that the response refers to the selected slot.
5. Verify that the confirmation notice shows the selected date and time and offers a See your bookings link. Verify that the slot card now shows Booked and has no Book button.
6. Follow See your bookings to `/bookings`. Locate the card using the saved booking ID. Verify that it shows the correct appointment date and time and Booked status.

**Expected results:** Booking returns `201` for the selected slot. The page confirms the selected date and time, the slot becomes unavailable, and My Bookings lists the new booking with the correct date, time, and status.

**Actual result:** The browser booked the selected slot with `201`. The page confirmed its date and time, changed the slot to Booked, and offered a link to My Bookings. The new booking appeared there with the expected date, time, and Booked status. Verified by [bookings.spec.ts](../api/tests/ui/bookings.spec.ts).

## TC-08-01: Two customers cannot book the same slot

- **Requirement:** AC-08
- **Type:** API
- **Preconditions:** Customers A and B have separate signed-in request contexts and known account IDs. A future slot exists in the isolated test database with no bookings. Record its ID, start time, and provider date.

**Steps to reproduce:**

1. Request `GET /slots?date=YYYY-MM-DD` for the slot's provider date. Locate the recorded slot ID and confirm its start time and `available: true` value.
2. From A's context, start `POST /bookings` with `{ "slotId": <recorded slot ID> }`.
3. From B's context, start `POST /bookings` with the recorded slot ID before awaiting either booking response. Collect both responses after both requests have started.
4. Identify the customer who received `201` and the customer who received `409`. Check the successful response's booking ID, slot ID, and `active` status. Check the conflict response's error message.
5. Request `GET /bookings` from each customer's context. Check that only the customer who received `201` has the active booking for the recorded slot ID.
6. Query the test database for bookings with the recorded slot ID. Check the number of rows, the saved status, and which customer owns the row.
7. Request `GET /slots?date=YYYY-MM-DD` again. Locate the same slot ID and check its availability.

**Expected results:** The two responses contain one `201` and one `409`, regardless of which customer wins. The `201` response contains a booking ID, the recorded slot ID, and `active` status. The `409` response is `{ "error": "This slot has already been booked." }`. Only the winning customer sees this booking in `GET /bookings`. The database contains exactly one booking row for the slot, owned by the winner and marked `active`. The slot changes from `available: true` to `available: false`.

**Actual result:** Two booking requests for the same slot returned `201` and `409`. The successful response contained an active booking; the conflict response was `{ "error": "This slot has already been booked." }`. The winner's bookings list contained that booking, the loser's list was empty, and the test database contained one booking row for the slot. The slot changed from available to unavailable. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-08-02: Customer recovers after a stale slot conflicts

- **Requirement:** AC-08; also checks the two-account My Bookings isolation in AC-09.
- **Type:** UI
- **Preconditions:** Two valid accounts and two available future slots. Customers A and B use separate browser contexts with separate signed-in sessions. Record each slot's ID, provider date, and start time.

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

**Expected results:** A books the first slot with `201`. B's attempt from a stale page returns `409` and shows a clear conflict message. B can book the second slot with `201` without reloading. Each customer sees only their own active booking. TC-08-01 separately checks the competing API requests and stored booking count for the contested slot.

**Actual result:** Both signed-in browser contexts initially showed the first slot as Available. A booked it with `201` and saw confirmation. B's still-open page continued to show Book, but B's request returned `409` and the page showed `This slot has already been booked.` The first slot then appeared as Booked. B booked the second slot with `201` and saw confirmation. Each My Bookings list contained one Booked entry for that customer's successful booking. Verified by [booking-conflict.spec.ts](../api/tests/ui/booking-conflict.spec.ts).

## TC-10-01: Another customer cannot view booking details

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Customers A and B are signed in separately. A owns an active booking. Its ID and details are known.

**Steps to reproduce:**

1. Record A's booking ID, slot ID, start time, and `active` status.
2. From A's context, request `GET /bookings/{id}` using the recorded booking ID. Check that the response matches A's booking.
3. From B's context, request `GET /bookings/{id}` using the same booking ID. Record the status and response body.
4. From B's context, request `GET /bookings/{id}` using a valid-format ID that does not exist. Compare its status and response body with B's request for A's booking.
5. From A's context, request the original booking ID again. Check that its details and status have not changed.

**Expected results:** A receives `200` and the original booking details both before and after B's requests. B receives `404` and `{ "error": "Booking not found." }` for both A's booking and the missing booking. Both `404` responses are identical and include no booking details. A's booking is unchanged.

**Actual result:** A retrieved the active booking with `200`. B received `404` and `{ "error": "Booking not found." }` for both A's booking ID and a missing ID. A retrieved the same booking details after B's requests. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-10-02: Another customer cannot cancel a booking

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Customers A and B are signed in separately. A owns an active booking more than 24 hours in the future. Its ID and slot are known.

**Steps to reproduce:**

1. Record A's active booking ID, slot ID, and start time. Confirm that the start is more than 24 hours in the future.
2. From B's context, request `POST /bookings/{id}/cancel` using A's booking ID. Record the status and response body.
3. From B's context, request `POST /bookings/{id}/cancel` using a valid-format booking ID that does not exist. Compare its status and response body with B's cancellation request for A's booking.
4. From A's context, request `GET /bookings/{id}` using the original booking ID. Check its status and details.
5. Request `GET /slots?date=YYYY-MM-DD` for the slot's provider date. Locate the recorded slot ID and check its availability.

**Expected results:** B receives `404` and `{ "error": "Booking not found." }` for both cancellation requests. The responses are identical. A can still retrieve the booking with `200`, and it remains `active` with its original slot and start time. The slot remains unavailable.

**Actual result:** B received `404` and `{ "error": "Booking not found." }` when attempting to cancel A's booking and when attempting to cancel a missing booking. A retrieved the same active booking details after B's requests. The booked slot remained unavailable. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).

## TC-11-01: Customer cancels a booking before the 24-hour cutoff

- **Requirement:** AC-11
- **Type:** UI
- **Preconditions:** A customer owns an active booking for a slot starting more than 24 hours in the future. The account and slot are in the isolated test database. Record the account credentials, booking ID, slot ID, and UTC start time.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create an active booking for a slot more than 24 hours away. Save the account credentials, booking ID, slot ID, and UTC start time.
2. Sign in through the browser using the saved credentials. Open My Bookings at `/bookings`.
3. Locate the card for the saved booking ID. Verify that it shows Booked and that Cancel booking is enabled.
4. Click Cancel booking. Verify that the confirmation prompt appears, then click Confirm cancellation.
5. Verify that `POST /api/bookings/{id}/cancel` returns `200`, the page shows `Your booking has been cancelled.`, and the same booking card shows Cancelled.
6. Open the Appointments page at `/`. Enter the slot's UTC date in the Date field and locate its card using the saved slot ID. Verify that it shows Available and an enabled Book button.

**Expected results:** The customer can confirm cancellation because the appointment is more than 24 hours away. The API returns `200`, My Bookings retains the booking with Cancelled status and shows a confirmation notice, and the released slot becomes available to book again.

**Actual result:** The customer confirmed cancellation. The request returned `200`, My Bookings showed the success notice and retained the booking with Cancelled status, and the released slot displayed Available with an enabled Book button. Verified by [cancellation.spec.ts](../api/tests/ui/cancellation.spec.ts).

## TC-12-01: Customer sees why cancellation is blocked inside 24 hours

- **Requirement:** AC-12
- **Type:** UI
- **Preconditions:** A signed-in customer owns an active booking for a slot starting several hours from now, inside the 24-hour cancellation cutoff. Record the account credentials, booking ID, slot ID, and UTC start time.

**Steps to reproduce:**

1. In a separate API request context, register and sign in a new account. Create a slot starting several hours from now and book it. Verify that booking succeeds and save the account credentials, booking ID, slot ID, and UTC start time.
2. Sign in through the browser using the saved credentials. Open My Bookings at `/bookings`.
3. Locate the card for the saved booking ID. Verify that it shows Booked and that Cancel booking is disabled.
4. Verify that the card displays `Bookings can only be cancelled with more than 24 hours' notice.`
5. Open the Appointments page at `/`. Enter the slot's UTC date in the Date field and locate its card using the saved slot ID. Verify that it shows Booked and has no Book button.

**Expected results:** My Bookings keeps the appointment as Booked, disables cancellation, and explains the 24-hour rule. The slot remains unavailable to book.

**Actual result:** My Bookings showed the active booking as Booked, disabled Cancel booking, and displayed the 24-hour notice. The corresponding slot remained Booked and had no Book button on the Appointments page. Verified by [cancellation.spec.ts](../api/tests/ui/cancellation.spec.ts).

## TC-13-01: Cancellation is rejected at and below the 24-hour cutoff

- **Requirement:** AC-13
- **Type:** API
- **Preconditions:** A signed-in customer owns an active future booking in the isolated test database. Record the booking ID, slot ID, and UTC start time. The test server accepts a controlled time for cancellation requests.

**Steps to reproduce:**

1. Register and sign in a new account. Create an active future booking and save its booking ID, slot ID, and UTC start time.
2. Set the cancellation request's test time to exactly 24 hours before the slot starts. Submit `POST /bookings/{id}/cancel` using the booking ID.
3. Verify that the response has status `409` and `{ "error": "Bookings require more than 24 hours' cancellation notice." }`.
4. Request `GET /bookings/{id}` as the owner. Verify status `200` and that the booking still has `active` status and its original slot and start time.
5. Request `GET /slots?date=YYYY-MM-DD` for the slot's UTC date. Locate the saved slot ID and verify that `available` is `false`.
6. Set the cancellation request's test time to one millisecond after the exact 24-hour cutoff. Submit `POST /bookings/{id}/cancel` again and repeat the response, booking, and slot checks.

**Expected results:** Both cancellation requests return `409` with `{ "error": "Bookings require more than 24 hours' cancellation notice." }`. After each request, the booking remains active with its original slot and start time, and the slot remains unavailable.

**Actual result:** Cancellation returned `409` with the expected notice error at exactly 24 hours and one millisecond inside the cutoff. After each attempt, the owner's booking remained active with its original slot and start time, and the slot remained unavailable. Verified by [bookings.spec.ts](../api/tests/bookings.spec.ts).
