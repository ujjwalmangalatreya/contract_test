const axios = require('axios');
const fs = require('fs');
const path = require('path');

const PACT_FILE = path.resolve(__dirname, './pacts/FrontendApp-UserService.json');
const BROKER_URL = 'http://localhost:9292';
const CONSUMER_VERSION = '1.0.0';
const TAG = 'test';

async function publish() {
  const pact = JSON.parse(fs.readFileSync(PACT_FILE, 'utf-8'));
  const consumer = pact.consumer.name;
  const provider = pact.provider.name;

  const publishUrl = `${BROKER_URL}/pacts/provider/${provider}/consumer/${consumer}/version/${CONSUMER_VERSION}`;
  const tagUrl = `${BROKER_URL}/pacticipants/${consumer}/versions/${CONSUMER_VERSION}/tags/${TAG}`;

  console.log(`Publishing ${consumer} -> ${provider} (v${CONSUMER_VERSION}) to ${BROKER_URL}`);

  await axios.put(publishUrl, pact, {
    headers: { 'Content-Type': 'application/json' },
  });
  console.log('Contract uploaded.');

  await axios.put(tagUrl, {}, {
    headers: { 'Content-Type': 'application/json' },
  });
  console.log(`Tagged version ${CONSUMER_VERSION} as "${TAG}".`);

  console.log('Pact contract publishing complete!');
}

publish().catch((e) => {
  console.error('Pact contract publishing failed:', e.response?.data || e.message);
  process.exit(1);
});
