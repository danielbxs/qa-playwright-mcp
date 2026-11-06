# Booking API Contract

The API identifies a signed-in customer from their session. Booking requests do not include an account ID. The date query uses `YYYY-MM-DD`. Appointment start times in responses use UTC. Registration creates an account; sign-in starts a session.

## Requests

| Operation | Method and path | Sign-in | Input |
| --- | --- | --- | --- |
| Create an account | `POST /auth/register` | No | Name, email address, and password in the request body. |
| Sign in | `POST /auth/signin` | No | Email address and password in the request body. |
| Sign out | `POST /auth/signout` | Yes | None. The session cookie identifies the customer. |
| View current account | `GET /auth/me` | Yes | None. The session cookie identifies the customer. |
| View provider settings | `GET /config` | No | None. |
| View slots | `GET /slots?date=YYYY-MM-DD` | No | A date in `YYYY-MM-DD` format. |
| Book a slot | `POST /bookings` | Yes | Slot ID in the request body. The server gets the customer from the session and the time from the slot. |
| View My Bookings | `GET /bookings` | Yes | None. The session identifies the customer. |
| View one booking | `GET /bookings/{id}` | Yes | Booking ID in the path. The server checks that the booking belongs to the signed-in customer. |
| Cancel a booking | `POST /bookings/{id}/cancel` | Yes | Booking ID in the path. No request body. The server checks ownership and the cancellation cutoff. |

## Responses

| Operation | Success | Errors |
| --- | --- | --- |
| Create an account | **201:** Account created. No session is started. | **400:** Required details are missing or invalid. **409:** Email address is already in use. |
| Sign in | **200:** Sign-in succeeds and the server sets a session cookie. | **400:** Required details are missing or malformed. **401:** Email address or password is incorrect. The response does not say which one. |
| Sign out | **200:** Session is invalidated. The old cookie can no longer access protected endpoints. | **401:** No valid session. |
| View current account | **200:** The signed-in account's ID, name, and email address. | **401:** No valid session. |
| View provider settings | **200:** Provider time zone and the next date in that time zone. | None. |
| View slots | **200:** Date, time zone, and slots with ID, start time, and availability. A valid date with no slots returns an empty list. | **400:** Date is missing or invalid. |
| Book a slot | **201:** New booking ID, slot ID, and `active` status. | **400:** Slot ID is missing or invalid. **401:** Not signed in. **404:** Slot does not exist. **409:** Slot is already booked or its start time has passed; no booking is created. |
| View My Bookings | **200:** Provider time zone and only that customer's bookings, with booking ID, slot ID, start time, status, and whether cancellation is currently allowed. An account with no bookings receives an empty list. | **401:** Not signed in. |
| View one booking | **200:** The customer's booking, with booking ID, slot ID, start time, status, whether cancellation is currently allowed, and the provider time zone. | **401:** Not signed in. **404:** Booking does not exist or belongs to another customer. |
| Cancel a booking | **200:** Booking ID, slot ID, `cancelled` status, and `canCancel: false`. The slot becomes available again. | **401:** Not signed in. **404:** Booking does not exist or belongs to another customer. **409:** Booking is already cancelled, or its start time is exactly 24 hours away or less. No booking or slot state changes. |

`GET /bookings` does not accept an account ID, so a customer cannot select another account's list through this endpoint.

For both endpoints with a booking ID, a missing booking and another customer's booking return the same `404` response. The API does not reveal whether another customer's booking exists.

Registration and sign-in validation errors include a `field` value of `name`, `email`, or `password` when one input needs correction. An incorrect email or password at sign-in remains a general `401` error without a field value.

