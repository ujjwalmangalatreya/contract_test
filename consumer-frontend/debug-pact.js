const { execSync } = require('child_process');

console.log('🐛 Debugging Pact Publication\n');

// Test 1: Check broker connectivity
try {
  console.log('1. Testing broker connectivity...');
  const status = execSync('curl -s -o /dev/null -w "%{http_code}" http://localhost:9292', { encoding: 'utf8' });
  console.log(`   Broker HTTP Status: ${status}`);
} catch (e) {
  console.log('   ❌ Broker not accessible');
}

// Test 2: Try publishing with full debug output
console.log('\n2. Attempting publication with full debug...');
try {
  const output = execSync(
    'npx pact-broker publish ./pacts --broker-base-url=http://localhost:9292 --consumer-app-version=1.0.0 --verbose 2>&1',
    { encoding: 'utf8', timeout: 60000 }
  );
  console.log('   Publication output:');
  console.log(output);
} catch (error) {
  console.log('   ❌ Publication failed');
  console.log('   Error:', error.message);
  if (error.stdout) console.log('   Stdout:', error.stdout);
  if (error.stderr) console.log('   Stderr:', error.stderr);
}

// Test 3: Check what the broker CLI sees
console.log('\n3. Checking broker state...');
try {
  const versions = execSync('npx pact-broker list-latest-pact-versions --broker-base-url=http://localhost:9292', { encoding: 'utf8' });
  console.log('   Latest versions:', versions || '(empty)');
} catch (e) {
  console.log('   Could not list versions:', e.message);
}