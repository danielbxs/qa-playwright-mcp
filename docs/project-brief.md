# Appointment Booking: Requirements and Risk Assessment

This document defines the booking app's behavior and its main testing risks.

## Product Scope

A customer can create an account, log in, select a date, view 30-minute appointment slots, and book one slot. Signed-in customers can view and cancel their own appointments in **My Bookings**. The service has one appointment type, one provider, and one location.

This version does not include payments, email notifications, email verification, or password recovery. Customers who forget their password cannot regain access through the app.

## Booking and cancellation rules

- Each slot has a date and start time, lasts 30 minutes, and can hold one active booking.
- Appointments show date and time in the provider's configured time zone, which is named on the page. The 24-hour cancellation cutoff uses the actual time remaining, so the viewer's location does not change it.
- An account requires a name, email address, and password. Names may contain letters and spaces. Email addresses must be unique; invalid or missing registration details do not create an account. Passwords must be 8 to 128 characters long and contain at least one non-space character. Spaces, letters, numbers, and symbols are allowed, with no required mix of character types.
- A customer must be signed in to book or manage an appointment. The server associates each booking with the signed-in account and checks ownership before returning private booking details or accepting a cancellation request.
- Passwords are hashed before storage, never saved as plain text. Login starts a session; logout ends it.
- A booking succeeds only if the slot is still available when the server processes the request. If two customers request the same slot, at most one booking succeeds.
- A successful booking appears in the account owner's My Bookings list. Another account cannot view or cancel it, even with its booking ID.
- Cancellation is allowed only when the appointment start time is **more than 24 hours away**, measured using the server clock. At exactly 24 hours or less, cancellation is rejected.
- A successful cancellation makes the slot available again. A rejected cancellation leaves the booking active and the slot unavailable.

## Acceptance criteria

### AC-01: View slots

**Given** the booking page is open  
**When** a customer selects a date  
**Then** the page shows that date's slots with their start times, availability, and time zone.

### AC-02: Create an account

**Given** the customer is not signed in  
**When** they register with a name, an unused valid email address, and a password  
**Then** the account is created and the customer can sign in with those credentials.

### AC-03: Reject invalid registration

**Given** the customer is on the registration page  
**When** they submit missing details, an invalid email address, a password outside the allowed length, or an email address already used by another account\
**Then** the page explains the problem and no new account is created.

### AC-04: Sign in

**Given** a registered customer is signed out  
**When** they submit the correct email address and password  
**Then** they are signed in and can open My Bookings.

### AC-05: Reject incorrect credentials

**Given** the customer is signed out  
**When** they submit an incorrect email address or password  
**Then** sign-in fails and private booking information remains inaccessible.

### AC-06: Sign out

**Given** a customer is signed in  
**When** they sign out  
**Then** their authenticated session ends and My Bookings requires sign-in again.

### AC-07: Book an available slot

**Given** a signed-in customer selects an available slot  
**When** they submit a booking request  
**Then** the page confirms the selected date and time, the booking appears in their My Bookings list, and the slot becomes unavailable.

### AC-08: Prevent double booking

**Given** two signed-in customers have seen the same available slot  
**When** both attempt to book it  
**Then** only one request succeeds; the other receives a conflict message, no second booking is saved, and the successful booking remains active.

### AC-09: View owned bookings

**Given** a signed-in customer has an active booking  
**When** they open My Bookings  
**Then** their booking is listed with its date, start time, and status, and bookings owned by other accounts are not listed.

### AC-10: Enforce booking ownership

**Given** a signed-in customer does not own a booking  
**When** they request that booking's details or cancellation through the API  
**Then** access is denied and the booking remains unchanged.

### AC-11: Cancel before the cutoff

**Given** a signed-in customer owns an appointment starting more than 24 hours from now  
**When** they confirm cancellation from My Bookings  
**Then** the booking is cancelled, a confirmation appears, and the slot becomes available again.

### AC-12: Explain a blocked cancellation

**Given** a signed-in customer owns an appointment starting in 24 hours or less  
**When** they view it in My Bookings  
**Then** the cancel control is disabled and the page explains the cutoff.

### AC-13: Enforce the cutoff on the server

**Given** a signed-in customer owns an active appointment starting in 24 hours or less  
**When** their cancellation request reaches the API  
**Then** the request is rejected, the booking remains active, and the slot remains unavailable.

## Risk assessment and test priorities

These ratings are initial estimates. Likelihood describes the chance of a failure during normal use, rather than how often a customer performs an action.

| Priority | Risk | Likelihood | Impact | Reason for priority |
| --- | --- | --- | --- | --- |
| 1 | Double booking | High | High | Two customers may submit the same slot at nearly the same time. A failure would promise one appointment to both customers. |
| 2 | Unauthorized access to another customer's booking | Medium | High | An ownership error could expose another customer's details or let someone cancel their appointment. |
| 3 | Incorrect cancellation cutoff | Medium | High | A time calculation error could allow a late cancellation and leave the provider with an unusable slot. |
| 4 | Invalid account data | Medium | Medium | Weak registration checks could create unusable or duplicate accounts and prevent customers from managing bookings. |
