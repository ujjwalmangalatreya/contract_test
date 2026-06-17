const path = require("path");
const { Verifier } = require("@pact-foundation/pact");
const app = require("./server");
const chai = require("chai");

describe("Pact Verification", () => {
  let server;
  let port;

  beforeAll(async () => {
    return new Promise((resolve) => {
      server = app.listen(0, () => {
        port = server.address().port;
        console.log(`Provider service running on http://localhost:${port}`);
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      server.close();
    }
  });

  it("validates the expectations of FrontendApp", async () => {
    const opts = {
      provider: "UserService",
      providerBaseUrl: `http://localhost:${port}`,
      pactUrls: [path.resolve(__dirname, "../consumer-frontend/pacts/frontendapp-userservice.json")],
      stateHandlers: {
        "User exists": async () => {
          console.log("State handler: User exists - ensuring user with ID 1 has name 'John Doe'");
          // If you had a database, you would set up test data here
          // For example: await database.setUser(1, "John Doe");
          return Promise.resolve("User 1 setup with name John Doe");
        },
      },
      // Add request filtering if needed
      requestFilter: (req, res, next) => {
        console.log(`Pact Verification Request: ${req.method} ${req.path}`);
        next();
      },
      logLevel: "debug",
      providerVersion: "1.0.0",
      verbose: true,
    };

    try {
      console.log("Starting Pact verification...");
      const output = await new Verifier(opts).verifyProvider();
      console.log("Pact Verification Complete!");
    } catch (error) {
      console.error("Pact verification failed:", error);
      throw error;
    }
  });
});