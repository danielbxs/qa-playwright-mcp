# Appointment Booking

A single-provider appointment booking application with requirements, risk assessment, and a test strategy focused on customer-facing behavior and business rules.

## Run locally

Use Node.js 26 and npm. In one terminal:

~~~bash
cd api
npm install
npm run seed
npm run dev
~~~

The seed command adds six 30-minute slots per day for the next seven days, starting at 09:00, 10:00, 13:00, 14:00, 16:00, and 17:00 in the provider's time zone. It can be run again without duplicating slots. Slots from previous seed runs remain in the database, including previously booked times.
The provider time zone defaults to UTC. To use another IANA time zone, set `PROVIDER_TIME_ZONE` to the same value when running both the seed command and the API. Set it before seeding a new database because existing slots keep their stored UTC start times.

In a second terminal:

~~~bash
cd web
npm install
npm run dev
~~~

Open the URL printed by Vite. The UI sends requests through Vite's development proxy to the API on port 3000.

## Project documents

- [Requirements and risk assessment](docs/project-brief.md)
- [Test strategy](docs/test-strategy.md)
- [Test cases](docs/test-cases.md)
- [Data model](docs/data-model.md)
- [API contract](docs/api-contract.md)
- [Technical design](docs/technical-design.md)
