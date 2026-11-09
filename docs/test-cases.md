# Test Cases

These cases are planned and have not been run. Actual results will be recorded after execution. Each case uses its own accounts and slot in an isolated test database. Request contexts are closed after each case, including when a check fails.

## TC-10-01: Another customer cannot view booking details

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Customers A and B are signed in separately. A owns an active booking. Its ID and details are known.

**Steps to reproduce:**

1. As A, request `GET /bookings/{id}` for A's booking.
2. As B, request the same booking ID.
3. As B, request a booking ID that does not exist.
4. As A, request the original booking again.

**Expected results:** A receives `200` and the original booking details in steps 1 and 4. B receives `404` and `Booking not found.` in steps 2 and 3. Both `404` responses are the same and include no booking details. A's booking is unchanged.

**Actual result:** Not run.

## TC-10-02: Another customer cannot cancel a booking

- **Requirement:** AC-10
- **Type:** API
- **Preconditions:** Customers A and B are signed in separately. A owns an active booking more than 24 hours in the future. Its ID and slot are known.

**Steps to reproduce:**

1. As B, request `POST /bookings/{id}/cancel` for A's booking.
2. As B, request cancellation for a booking ID that does not exist.
3. As A, request the original booking and its slot.

**Expected results:** B receives `404` and `Booking not found.` in steps 1 and 2. The responses are the same. A's booking remains active, and the slot remains unavailable in step 3.

**Actual result:** Not run.
