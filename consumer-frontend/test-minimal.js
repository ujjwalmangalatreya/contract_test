const { execSync } = require('child_process');
const fs = require('fs');

console.log('🧪 Minimal Pact Test\n');

// Create a minimal valid pact file
const minimalPact = {
  "consumer": { "name": "TestConsumer" },
  "provider": { "name": "TestProvider" },
  "interactions": [
    {
      "description": "A minimal test interaction",
      "providerState": "test state",
      "request": {
        "method": "GET",
        "path": "/test"
      },
      "response": {
        "status": 200,
        "headers": {
          "Content-Type": "application/json"
        },
        "body": {
          "test": true
        }
      }
    }
  ],
  "metadata": {
    "pactSpecification": {
      "version": "2.0.0"
    }
  }
};

// Write to file
fs.writeFileSync('./test-pact.json', JSON.stringify(minimalPact, null, 2));
console.log('✅ Created test pact file');

try {
  // Publish the test pact
  console.log('📤 Publishing test pact...');
  const output = execSync(
    'npx pact-broker publish ./test-pact.json --broker-base-url=http://localhost:9292 --consumer-app-version=1.0.0 --verbose',
    { encoding: 'utf8', stdio: 'inherit', timeout: 30000 }
  );
  
  console.log('\n✅ Test publication completed');
  
  // Wait a moment
  setTimeout(() => {
    console.log('\n🔍 Checking broker contents...');
    try {
      const result = execSync(
        'npx pact-broker list-latest-pact-versions --broker-base-url=http://localhost:9292',
        { encoding: 'utf8' }
      );
      console.log('Broker contents:', result);
    } catch (e) {
      console.log('Could not list pacts:', e.message);
    }
  }, 3000);
  
} catch (error) {
  console.log('❌ Publication failed:', error.message);
  if (error.stderr) console.log('Error:', error.stderr);
}