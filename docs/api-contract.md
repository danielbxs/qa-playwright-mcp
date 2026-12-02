# API Contract

Each section keeps an endpoint's input, successful response, and errors together. The JSON values below are examples. IDs, dates, and account details change with the data. Field names, status codes, and error messages match the API. The browser sends the same requests through Vite's `/api` proxy, so browser URLs begin with `/api` while direct API URLs do not.

Signing in sets an HTTP-only `booking_session` cookie. The browser sends it with later requests. Registration does not create a session. Booking requests contain a slot ID, never an account ID; the server gets the account from the cookie. Appointment start times are returned in UTC, and `timeZone` tells the UI how to display them.

## `POST /auth/register`

No session required. Names contain letters and spaces. Email must be valid and unused. Passwords are 8 to 128 characters and must contain a non-space character.

Request body:

```json
{ "name": "John Doe", "email": "john@email.com", "password": "password123" }
```

`201` response. No session cookie is set:

```json
{ "id": 1, "name": "John Doe", "email": "john@email.com" }
```

| Status | When                                    | Response JSON                                                                 |
| ------ | --------------------------------------- | ----------------------------------------------------------------------------- |
| `400`  | Body is not an object                   | `{"error":"Name, email, and password are required."}`                         |
| `400`  | Name is missing or blank                | `{"error":"Name is required.","field":"name"}`                                |
| `400`  | Name contains an invalid character      | `{"error":"Name can contain letters and spaces only.","field":"name"}`        |
| `400`  | Email is missing or malformed           | `{"error":"Enter a valid email address.","field":"email"}`                    |
| `400`  | Password is outside 8 to 128 characters | `{"error":"Password must be 8 to 128 characters.","field":"password"}`        |
| `400`  | Password contains only spaces           | `{"error":"Password must contain a non-space character.","field":"password"}` |
| `409`  | Email is already registered             | `{"error":"Email address is already in use.","field":"email"}`                |

The `field` value lets the UI place the message beside the relevant input. Email is stored in lowercase.

## `POST /auth/signin`

No session required. Request body:

```json
{ "email": "alex@example.test", "password": "password123" }
```

`200` response. The server also sets the `booking_session` cookie:

```json
{ "account": { "id": 1, "name": "Alex Rivera", "email": "alex@example.test" } }
```

| Status | When                           | Response JSON                                              |
| ------ | ------------------------------ | ---------------------------------------------------------- |
| `400`  | Body is not an object          | `{"error":"Email and password are required."}`             |
| `400`  | Email is missing or malformed  | `{"error":"Enter a valid email address.","field":"email"}` |
| `400`  | Password is missing or empty   | `{"error":"Password is required.","field":"password"}`     |
| `401`  | Email or password is incorrect | `{"error":"Incorrect email or password."}`                 |

The `401` response does not identify which credential was wrong.

## `POST /auth/signout`

Session required. No request body. `200` response:

```json
{ "message": "Signed out." }
```

The server clears the cookie and invalidates the current session. Without a valid session, it returns `401` with `{"error":"No valid session."}`.

## `GET /auth/me`

Session required. No request body. `200` response:

```json
{ "account": { "id": 1, "name": "Alex Rivera", "email": "alex@example.test" } }
```

Without a valid session, it returns `401` with `{"error":"No valid session."}`. The UI uses this endpoint to check whether a customer is signed in.

## `GET /config`

Public endpoint. `200` response:

```json
{ "timeZone": "UTC", "defaultDate": "2030-04-15" }
```

`defaultDate` is the next date in the provider's configured time zone. The example date changes when the server runs.

## `GET /slots?date=YYYY-MM-DD`

Public endpoint. The query value is a real calendar date in `YYYY-MM-DD` format. `200` response:

```json
{
  "date": "2030-04-15",
  "timeZone": "UTC",
  "slots": [
    { "id": 7, "startsAtUtc": "2030-04-15T09:00:00.000Z", "available": true },
    { "id": 8, "startsAtUtc": "2030-04-15T10:00:00.000Z", "available": false }
  ]
}
```

An unseeded date returns `200` with `"slots":[]`.

| Status | When                                         | Response JSON                                     |
| ------ | -------------------------------------------- | ------------------------------------------------- |
| `400`  | Date is missing or empty                     | `{"error":"Invalid date type or empty"}`          |
| `400`  | Format is not `YYYY-MM-DD`                   | `{"error":"Invalid date format. Use YYYY-MM-DD"}` |
| `400`  | Date has the right format but does not exist | `{"error":"Date provided is not a real date"}`    |

`available` is `false` when the slot has an active booking. Cancelled bookings do not block it.

## `POST /bookings`

Session required. Request body:

```json
{ "slotId": 7 }
```

`201` response:

```json
{ "id": 12, "slotId": 7, "status": "active" }
```

| Status | When                                             | Response JSON                                    |
| ------ | ------------------------------------------------ | ------------------------------------------------ |
| `400`  | Slot ID is missing, non-integer, or not positive | `{"error":"A valid slot ID is required."}`       |
| `401`  | No valid session                                 | `{"error":"Sign in to book an appointment."}`    |
| `404`  | Slot does not exist                              | `{"error":"Slot not found."}`                    |
| `409`  | Slot start has passed                            | `{"error":"This appointment time has passed."}`  |
| `409`  | Slot already has an active booking               | `{"error":"This slot has already been booked."}` |

The database allows no more than one active booking for a slot, including when two customers submit requests close together. A rejected request creates no booking.

## `GET /bookings`

Session required. Returns only the signed-in customer's bookings. No account ID is accepted. `200` response:

```json
{
  "timeZone": "UTC",
  "bookings": [
    {
      "id": 12,
      "slotId": 7,
      "startsAtUtc": "2030-04-15T09:00:00.000Z",
      "status": "active",
      "canCancel": true
    }
  ]
}
```

An account with no bookings receives `"bookings":[]`. Without a valid session, the response is `401` with `{"error":"Sign in to view your bookings."}`.

## `GET /bookings/{id}`

Session required. The booking ID is in the path. `200` response for its owner:

```json
{
  "id": 12,
  "slotId": 7,
  "startsAtUtc": "2030-04-15T09:00:00.000Z",
  "status": "active",
  "canCancel": true,
  "timeZone": "UTC"
}
```

| Status | When                                                                  | Response JSON                                |
| ------ | --------------------------------------------------------------------- | -------------------------------------------- |
| `401`  | No valid session                                                      | `{"error":"Sign in to view your bookings."}` |
| `404`  | Booking ID is invalid, does not exist, or belongs to another customer | `{"error":"Booking not found."}`             |

The same `404` response for missing and other-owned bookings avoids revealing whether another customer's booking exists.

## `POST /bookings/{id}/cancel`

Session required. The booking ID is in the path. No request body. Cancellation is allowed only when the appointment starts more than 24 hours from the server's current time. `200` response:

```json
{
  "id": 12,
  "slotId": 7,
  "startsAtUtc": "2030-04-15T09:00:00.000Z",
  "status": "cancelled",
  "canCancel": false
}
```

| Status | When                                                                  | Response JSON                                                           |
| ------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `401`  | No valid session                                                      | `{"error":"Sign in to cancel a booking."}`                              |
| `404`  | Booking ID is invalid, does not exist, or belongs to another customer | `{"error":"Booking not found."}`                                        |
| `409`  | Booking is already cancelled                                          | `{"error":"This booking has already been cancelled."}`                  |
| `409`  | Start time is exactly 24 hours away or sooner                         | `{"error":"Bookings require more than 24 hours' cancellation notice."}` |

Successful cancellation keeps the booking record with `cancelled` status and makes its slot available again. A rejected cancellation leaves both unchanged.

## `GET /health`

Public readiness endpoint used by the test runner. `200` response:

```json
{ "status": "ok" }
```
