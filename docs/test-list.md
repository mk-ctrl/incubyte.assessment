# Backend test list

The behaviours the backend must prove, written before the code. Each line becomes one or more tests,
built red → green → refactor. Ticked items are implemented and passing.

Status codes: 400 validation error, 401 not logged in, 403 not allowed, 404 not found, 409 conflict.
Every error body has the shape `{ "error": { "code": "...", "message": "..." } }`.

## Auth: `POST /api/auth/register`, `POST /api/auth/login`
- [x] Register with valid name, email and password → 201, returns the user and a JWT
- [x] Response never contains the password or its hash
- [x] Password is stored hashed (bcrypt), never in plain text
- [x] A new user always gets role USER, even if the body says `"role": "ADMIN"`
- [x] Missing name / invalid email / password under 8 characters / password over 72 characters → 400
- [x] Email already registered → 409, and the check ignores letter case (`A@x.com` = `a@x.com`)
- [x] Malformed JSON body → 400 (not 500)
- [x] Login with correct email and password → 200, returns a JWT and the user
- [x] Login with wrong password → 401
- [x] Login with unknown email → 401 with the same message as a wrong password (no account enumeration)
- [x] Login email is case-insensitive

## Auth middleware and roles
- [x] Protected route without a token → 401
- [x] Malformed token, wrong signature, or expired token → 401
- [x] Token for a user that no longer exists → 401
- [x] Valid token → request proceeds; `GET /api/auth/me` returns the current user
- [x] USER calling an admin-only route → 403
- [x] ADMIN calling an admin-only route → allowed
- [x] Seed script creates the admin from environment variables; running it twice does not create a duplicate

## Events: create, list, update, delete, add seats
- [ ] Admin creates an event with all fields → 201 with id, code, name, venue, category, date/time, price, seats
- [ ] USER creates an event → 403; no token → 401
- [ ] Missing fields, unknown category, negative price, negative seats, non-integer seats, past date → 400
- [ ] Duplicate event code on create → 409 with a clear message
- [ ] `GET /api/events` requires a login and returns only upcoming, non-deleted events, soonest first
- [ ] Admin updates an event → 200 with the new values
- [ ] Update keeping the event's own code → allowed
- [ ] Update to another event's code → 409
- [ ] Update an unknown or deleted event → 404; USER → 403
- [ ] Delete an event with no bookings → event is soft-deleted and disappears from lists and search
- [ ] Delete an event that has confirmed bookings without a reason → 400
- [ ] Delete an event that has confirmed bookings with a reason → every confirmed booking is cancelled with that
      reason, each booker gets one notification, the event is soft-deleted, all in one transaction
- [ ] Delete an unknown event → 404; USER → 403
- [ ] Add seats `{ "seats": 50 }` → seats available increase by 50
- [ ] Add seats with 0, negative, decimal or text → 400 and seats unchanged; unknown event → 404; USER → 403

## Search: `GET /api/events/search`
- [ ] By name: partial match, ignores letter case
- [ ] By venue: partial match, ignores letter case
- [ ] By category: exact
- [ ] By date range `from` / `to` (inclusive)
- [ ] By price range `minPrice` / `maxPrice` (inclusive)
- [ ] Several filters together combine with AND
- [ ] No filters → same as the upcoming list
- [ ] Bad date, unknown category, `minPrice` > `maxPrice`, `from` after `to` → 400
- [ ] Never returns past or deleted events

## Booking: `POST /api/events/:id/book`
- [ ] Book `{ "tickets": 2 }` → 201; seats available drop by 2
- [ ] Booking stores user, event, tickets, total price, booked-at time and status CONFIRMED
- [ ] Total price = ticket price at booking time × tickets; a later price change does not change it
- [ ] Tickets 0, negative, decimal (2.5), text, or missing → 400 and seats unchanged
- [ ] More tickets than seats available → 409 and seats unchanged
- [ ] Booking exactly the remaining seats → allowed, seats become 0; sold-out event → 409
- [ ] Event already started or in the past → 400
- [ ] Unknown or deleted event → 404; no token → 401
- [ ] Two bookings at the same moment for the last seats → exactly one succeeds, seats never go below 0

## My bookings and cancellation
- [ ] `GET /api/bookings/me` returns only the logged-in user's bookings, newest first, with event details
- [ ] Bookings for an event that was later deleted are still listed, shown as cancelled with the reason
- [ ] Owner cancels before the event starts → status CANCELLED, cancelled-at set, tickets returned to seats
- [ ] Another user cancels → 403 (and nothing changes)
- [ ] Unknown booking → 404
- [ ] Cancelling an already-cancelled booking → 409 and seats are not returned twice
- [ ] Cancelling after the event has started → 400

## Notifications
- [ ] `GET /api/notifications/me` returns only my notifications, newest first, with read/unread state
- [ ] `POST /api/notifications/:id/read` marks mine as read; someone else's → 403 (or 404); unknown → 404
