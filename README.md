# Contract Testing with Pact (Node.js)

A small playground I built to learn how contract testing actually works end-to-end
with Pact. Two services that don't know about each other, a broker in the middle,
and a couple of tests that prove they still agree on the API shape.

Nothing fancy. The point was to wire up the full flow once, hit every problem
that comes with it, and end up with something I can come back to later.

## What's in here

```
contract-testing-node/
├── consumer-frontend/        the "frontend" that calls the API
├── provider-userservice/     the Express API being called
├── pact-broker-config/       (empty placeholder for broker config)
└── docker-compose.yml        spins up Postgres + Pact Broker locally
```

- **Consumer** is `FrontendApp`. It doesn't even have a UI — it's just a Jest
  test that pretends to be the frontend and says "if I call `GET /user/1`,
  this is what I expect back".
- **Provider** is `UserService`. A tiny Express server with one real route:
  `GET /user/:id`.
- **Pact Broker** is the middleman. The consumer publishes its contract here,
  the provider pulls it down and verifies against it.

## Prerequisites

- Node.js 18 or newer (the consumer test uses native `fetch`)
- Docker Desktop running
- Three terminals — easier than juggling tabs

## How to run it

You'll go through four stages. Open them in order, don't skip ahead.

### 1. Start the Pact Broker

From the project root:

```powershell
docker-compose up
```

Wait until the broker logs settle down and you see it listening on port 9292.
Open http://localhost:9292 in a browser — if the broker UI loads, you're good.

Behind the scenes this brings up two containers: a Postgres 13 database and the
official `pactfoundation/pact-broker` image. The broker stores everything it
knows about contracts in that Postgres instance.

Leave this terminal running.

### 2. Run the consumer test

In a second terminal:

```powershell
cd consumer-frontend
npm install      # first time only
npm test
```

This is the interesting part. The test in `consumer.pact.test.js` does NOT
talk to the real provider. It tells Pact "here's the interaction I expect to
happen", Pact spins up a mock HTTP server on a random port, the test fires
a `fetch` at that mock, and Pact checks that the response matches what was
declared.

If it does, Pact writes a JSON file describing that interaction:

```
consumer-frontend/pacts/FrontendApp-UserService.json
```

That JSON is the contract. Open it — it's readable. It says: "FrontendApp
expects to call `GET /user/1` and get back `{id: 1, name: "Ujjwal Mangal Atreya"}`
with a `200` status."

### 3. Publish the contract to the broker

Still in `consumer-frontend`:

```powershell
npm run publish-pacts
```

This runs `publish-to-broker.js`, which reads the JSON file from step 2 and
PUTs it to the broker's HTTP API. After it finishes, refresh
http://localhost:9292 — you should see **FrontendApp → UserService** listed,
tagged as `test`, at version `1.0.0`.

> Note: I originally tried using `pact-node`'s `publishPacts()` function for
> this, but the standalone Ruby CLI it depends on doesn't ship `pact-broker.bat`
> on the Windows build I ended up with. Hitting the broker's HTTP API directly
> with `axios` turned out to be simpler and has no native binary baggage.

### 4. Verify the provider

In a third terminal:

```powershell
cd provider-userservice
npm install      # first time only
npm test
```

This is where the contract earns its keep. The provider test:

1. Boots the real Express server on a random port (`app.listen(0, ...)`).
2. Hands the contract JSON to Pact's `Verifier`.
3. For each interaction in the contract, Pact replays the request against
   the live provider and compares the actual response against what the
   consumer expected.
4. If everything lines up, you get **"Pact Verification Complete!"**. If
   the provider drifted — wrong field name, wrong status, missing key —
   the test fails and tells you exactly what didn't match.

There's also a `stateHandlers` block for the `"User exists"` state. In a real
project, that's where you'd seed the DB before the interaction runs. Here
it's just a log statement, but the hook is there.

## What just happened, conceptually

This is the loop:

```
consumer test  →  generates contract  →  publishes to broker
                                                   │
                                                   ▼
provider test  ←  pulls contract  ←  verifies against real service
```

The point of all this: the consumer and provider never have to be running at
the same time. They never talk to each other directly. The contract is the
only thing they share. That means each side can be developed, tested and
deployed independently — and you still catch the moment one side breaks the
agreement.

Compared to end-to-end tests, this is faster, more focused, and the failure
messages actually tell you *what* changed and *who's* responsible.

## Running just the provider as a normal API

If you just want to hit the API by hand:

```powershell
cd provider-userservice
npm start
# then visit http://localhost:8080/user/1
```

## Things I ran into

- The `publish-to-broker.js` originally used `const {pact} = require(...)`,
  which destructures a property that doesn't exist on `pact-node@10`. The
  module's default export *is* the pact object. I switched to a direct
  HTTP PUT call to sidestep that whole library.
- The Windows install of `@pact-foundation/pact-node` extracted the wrong
  zip and was missing `pact-broker.bat`. Same fix as above — just talk to
  the broker over HTTP.
- The consumer test uses native `fetch`, so Node 18+ is non-negotiable.

## Useful endpoints

- Pact Broker UI: http://localhost:9292
- Provider (when run standalone): http://localhost:8080/user/1
- Broker API for the published contract:
  `GET http://localhost:9292/pacts/provider/UserService/consumer/FrontendApp/latest`
