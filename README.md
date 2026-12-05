# RideNearby-backend

RideNearby-backend is a REST API for a ride-hailing service. It manages drivers and riders, finds the closest available drivers, and runs a trip from request to payment, rating and driver payout.

## Features

- **Drivers and riders**: lists, lookups by ID, and search of available drivers near a location.
- **Trips**: create a trip by assigning a driver to a rider, complete a trip, list active trips.
- **Ride lifecycle**: request, dispatch offers to nearby drivers, accept or decline, arrive, start, finish, cancel (with a cancellation fee), and a full event history for each trip.
- **Payments**: card (Stripe), mobile money (MTN MoMo) and cash, with refunds and receipts. A built-in fake provider is used when no keys are set, so you can run everything locally.
- **Driver earnings and payouts**: the platform keeps a commission, drivers see their balance, and admins record payouts.
- **Ratings**: riders and drivers rate each other after a completed trip.
- **Promo codes**: percent or fixed discounts with dates, usage limits and a maximum discount.

## Technologies

1. Node.js
2. Express
3. Sequelize
4. PostgreSQL
5. Jest and Supertest (tests)

## Installation

1. Install Node.js, then clone this repository.
2. Install PostgreSQL and create a database named `RideNearby-backend` (owner `postgres`).
3. Install the packages:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and fill in your values (see [Configuration](#configuration)).
5. Create the tables and load the sample data:

   ```bash
   npm run migrate
   npm run seed
   ```

   You can also run `npm run db:setup` to create the database, run the migrations and seed it in one step.

6. Start the server:

   ```bash
   npm start        # production
   npm run dev      # auto-restart with nodemon
   ```

7. Run the tests:

   ```bash
   npm test
   ```

## Configuration

All settings are read from `.env`. Every value below is optional and has a default, except the database settings.

| Group         | Variables                                                                                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ride          | `OFFER_SECONDS`, `MAX_PICKUP_KM`, `MAX_DISPATCH_ATTEMPTS`, `DRIVER_POSITION_MAX_AGE_MINUTES`, `CANCEL_FEE`, `CANCEL_GRACE_SECONDS`, `TIME_ZONE`                                                                                       |
| Card payments | `PAYMENT_PROVIDER` (`stripe`), `STRIPE_SECRET_KEY`, `PAYMENT_CURRENCY`                                                                                                                                                                |
| Mobile money  | `MOMO_PROVIDER` (`momo`), `MOMO_BASE_URL`, `MOMO_TARGET_ENVIRONMENT`, `MOMO_CURRENCY`, `MOMO_TIMEOUT_MINUTES`, `MOMO_SUBSCRIPTION_KEY`, `MOMO_API_USER`, `MOMO_API_KEY`, plus the three `MOMO_DISBURSEMENT_*` values used for refunds |
| Earnings      | `COMMISSION_PERCENT` (default 20), `MIN_PAYOUT` (default 10)                                                                                                                                                                          |
| Ratings       | `RATING_WINDOW_DAYS` (default 7)                                                                                                                                                                                                      |
| Promo codes   | `PROMO_MIN_PAYABLE` (default 1)                                                                                                                                                                                                       |

If `PAYMENT_PROVIDER` or `MOMO_PROVIDER` is not set, the fake provider is used. Cash payments never leave the app.

Never commit your real `.env` file.

## Authentication

Log in through the auth endpoints and send the token in the `x-auth-token` header. Roles are:

| Profile | Role   |
| ------- | ------ |
| 1       | Admin  |
| 2       | Driver |
| 3       | Rider  |

## API Endpoints

All endpoints start with `/api/v1`.

### Drivers

| Method | Endpoint                                | Description                 |
| ------ | --------------------------------------- | --------------------------- |
| GET    | `/drivers`                              | Get all drivers             |
| GET    | `/driversavail`                         | Get available drivers       |
| GET    | `/drivers/:driverId`                    | Get a driver by ID          |
| GET    | `/drivers/location/:distance/:location` | Get drivers near a location |
| GET    | `/users/requests/:requestId`            | Get a request               |

### Riders

| Method | Endpoint                         | Description                         |
| ------ | -------------------------------- | ----------------------------------- |
| GET    | `/riders`                        | Get all riders                      |
| GET    | `/riders/:riderId`               | Get a rider by ID                   |
| GET    | `/riders/closestdriver/:riderId` | Get the closest drivers for a rider |

### Trips

| Method | Endpoint | Description       |
| ------ | -------- | ----------------- |
| GET    | `/trips` | Get active trips  |
| POST   | `/trips` | Create a new trip |
| PUT    | `/trips` | Complete a trip   |

### Ride lifecycle

| Method | Endpoint                 | Who           | Description                         |
| ------ | ------------------------ | ------------- | ----------------------------------- |
| POST   | `/rides`                 | Rider         | Request a ride                      |
| GET    | `/rides`                 | Admin         | List all rides                      |
| GET    | `/rides/mine`            | Driver, Rider | List my rides                       |
| GET    | `/rides/offers/current`  | Driver        | See the offer waiting for me        |
| POST   | `/rides/dispatch/sweep`  | Admin         | Expire old offers and send new ones |
| GET    | `/rides/:tripId`         | Any           | Get a ride                          |
| GET    | `/rides/:tripId/events`  | Any           | Get the ride history                |
| POST   | `/rides/:tripId/accept`  | Driver        | Accept an offer                     |
| POST   | `/rides/:tripId/decline` | Driver        | Decline an offer                    |
| POST   | `/rides/:tripId/arrived` | Driver        | Arrived at pickup                   |
| POST   | `/rides/:tripId/start`   | Driver        | Start the trip                      |
| POST   | `/rides/:tripId/finish`  | Driver        | Finish the trip                     |
| POST   | `/rides/:tripId/cancel`  | Any           | Cancel (a fee may apply)            |

### Payments

| Method | Endpoint                  | Who   | Description                         |
| ------ | ------------------------- | ----- | ----------------------------------- |
| POST   | `/rides/:tripId/pay`      | Any   | Pay for a ride (card, MoMo or cash) |
| GET    | `/rides/:tripId/payments` | Any   | List payments of a ride             |
| GET    | `/rides/:tripId/receipt`  | Any   | Get the receipt                     |
| POST   | `/rides/:tripId/refund`   | Admin | Refund a ride                       |
| GET    | `/payments`               | Admin | List payments                       |
| GET    | `/payments/summary`       | Admin | Totals by status and method         |
| GET    | `/payments/:paymentId`    | Admin | Get a payment                       |

### Driver earnings and payouts

| Method | Endpoint             | Who           | Description                |
| ------ | -------------------- | ------------- | -------------------------- |
| GET    | `/earnings`          | Driver, Admin | List earnings              |
| GET    | `/earnings/balance`  | Driver, Admin | Get the balance still owed |
| GET    | `/earnings/drivers`  | Admin         | Balance of every driver    |
| POST   | `/payouts`           | Admin         | Record a payout            |
| GET    | `/payouts`           | Driver, Admin | List payouts               |
| GET    | `/payouts/:payoutId` | Driver, Admin | Get a payout               |

### Ratings

| Method | Endpoint                     | Who           | Description                                           |
| ------ | ---------------------------- | ------------- | ----------------------------------------------------- |
| POST   | `/rides/:tripId/rating`      | Driver, Rider | Rate the other side (score 1 to 5)                    |
| GET    | `/rides/:tripId/ratings`     | Any           | Get the ratings of a ride                             |
| GET    | `/ratings`                   | Admin         | List ratings                                          |
| GET    | `/ratings/drivers`           | Admin         | Drivers with a low average (`?maxAverage=&minCount=`) |
| GET    | `/ratings/drivers/:driverId` | Any           | Driver average and score counts                       |
| GET    | `/ratings/riders/:riderId`   | Admin, Rider  | Rider average and score counts                        |

Rules: only completed rides can be rated, each side rates once, within `RATING_WINDOW_DAYS` days, and a score of 1 or 2 needs a comment.

### Promo codes

| Method | Endpoint               | Who   | Description                                            |
| ------ | ---------------------- | ----- | ------------------------------------------------------ |
| POST   | `/promos`              | Admin | Create a code                                          |
| GET    | `/promos`              | Admin | List codes                                             |
| GET    | `/promos/:promoId`     | Admin | Get a code with its usage                              |
| PUT    | `/promos/:promoId`     | Admin | Update a code (the text, type and value cannot change) |
| GET    | `/promos/preview`      | Rider | Show the discount without saving (`?tripId=&code=`)    |
| POST   | `/rides/:tripId/promo` | Rider | Apply a code to a finished, unpaid ride                |

Rules: one code per ride, the fare never goes below `PROMO_MIN_PAYABLE`, and the discounted fare is used for the payment, the receipt and the driver's earnings.

## Notes

- Money is stored with two decimals and calculated in cents to avoid rounding errors.
- Every change of a ride is saved in a history table (`TripEvents`).
- Routes are loaded automatically from every file ending in `Route.js` in `server/routes`.
- Files in `server/models` must all be Sequelize models, because every file there is loaded as a model.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for the full text.

Copyright (c) 2026 Christian Uwakristu
