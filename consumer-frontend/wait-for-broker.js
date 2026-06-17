const { execSync } = require('child_process');
const http = require('http');

console.log('⏳ Waiting for Pact Broker to be ready...');

function waitForBroker(retries = 30, interval = 5000) {
  return new Promise((resolve, reject) => {
    const check = (attempt) => {
      console.log(`   Attempt ${attempt}/${retries}...`);
      
      const req = http.request({
        hostname: 'localhost',
        port: 9292,
        path: '/diagnostic/status/heartbeat',
        method: 'GET',
        timeout: 5000
      }, (res) => {
        if (res.statusCode === 200) {
          console.log('✅ Pact Broker is ready and healthy!');
          resolve(true);
        } else {
          if (attempt >= retries) {
            reject(new Error('Broker not ready within timeout'));
          } else {
            setTimeout(() => check(attempt + 1), interval);
          }
        }
      });
      
      req.on('error', () => {
        if (attempt >= retries) {
          reject(new Error('Broker not accessible within timeout'));
        } else {
          setTimeout(() => check(attempt + 1), interval);
        }
      });
      
      req.end();
    };
    
    check(1);
  });
}

waitForBroker()
  .then(() => {
    console.log('\n🚀 Broker is ready! You can now publish pacts.');
    console.log('🌐 Access the UI at: http://localhost:9292');
  })
  .catch(error => {
    console.log('\n❌ Broker failed to start:', error.message);
    console.log('💡 Check logs with: docker-compose logs pact-broker');
    process.exit(1);
  });