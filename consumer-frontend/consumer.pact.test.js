const { PactV3 } = require('@pact-foundation/pact');
const { expect } = require('chai');
const path = require('path');

// Configure Pact
const provider = new PactV3({
  consumer: 'FrontendApp',
  provider: 'UserService',
  dir: path.resolve(process.cwd(), 'pacts'),
  logLevel: 'info',
  pactfileWriteMode: 'overwrite'
});

// Use native fetch (Node.js 18+) - remove node-fetch dependency
describe('User API Pact test', () => {
  it('should receive a user with ID 1', async () => {
    // Define the expected interaction
    await provider.addInteraction({
      states: [{ description: 'User exists' }],
      uponReceiving: 'a request for user with ID 1',
      withRequest: {
        method: 'GET',
        path: '/user/1',
      },
      willRespondWith: {
        status: 200,
        headers: { 
          'Content-Type': 'application/json' 
        },
        body: {
          id: 1,
          name: "Ujjwal Mangal Atreya",
        },
      },
    });

    // Execute the test
    await provider.executeTest(async (mockServer) => {
      console.log(`🎯 Mock server URL: ${mockServer.url}`);
      
      const response = await fetch(`${mockServer.url}/user/1`);
      const user = await response.json();
      
      console.log('📦 Response:', user);
      
      expect(response.status).to.equal(200);
      expect(user.id).to.equal(1);
      expect(user.name).to.equal('Ujjwal Mangal Atreya');
    });
  });
});