# Booking API Contract

The API identifies a signed-in customer from their session. Booking requests do not include an account ID. The date query uses `YYYY-MM-DD`. Appointment start times in responses use UTC. Registration creates an account; sign-in starts a session.

## Requests

| Operation | Method and path | Sign-in | Input |
| --- | --- | --- | --- |
| Create an account | `POST /auth/register` | No | Name, email address, and password in the request body. |
| Sign in | `POST /auth/signin` | No | Email address and password in the request body. |
| Sign out | `POST /auth/signout` | Yes | None. The session cookie identifies the customer. |
| View slots | `GET /slots?date=YYYY-MM-DD` | No | A date in `YYYY-MM-DD` format. |
| Book a slot | `POST /bookings` | Yes | Slot ID in the request body. The server gets the customer from the session and the time from the slot. |
| View My Bookings | `GET /bookings` | Yes | None. The session identifies the customer. |

## Responses

| Operation | Success | Errors |
| --- | --- | --- |
| Create an account | **201:** Account created. No session is started. | **400:** Required details are missing or invalid. **409:** Email address is already in use. |
| Sign in | **200:** Sign-in succeeds and the server sets a session cookie. | **400:** Required details are missing or malformed. **401:** Email address or password is incorrect. The response does not say which one. |
| Sign out | **200:** Session is invalidated. The old cookie can no longer access protected endpoints. | **401:** No valid session. |
| View slots | **200:** Date, time zone, and slots with ID, start time, and availability. A valid date with no slots returns an empty list. | **400:** Date is missing or invalid. |
| Book a slot | **201:** New booking ID, slot ID, and `active` status. | **401:** Not signed in. **409:** Slot already has an active booking; no second booking is created. |
| View My Bookings | **200:** Only that customer's bookings, with booking ID, slot ID, start time, and status. An account with no bookings receives an empty list. | **401:** Not signed in. |

`GET /bookings` does not accept an account ID, so a customer cannot select another account's list through this endpoint.

