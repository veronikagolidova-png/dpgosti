const { configureWebsiteWebhook } = require('../lib/configure-website-webhook');
const { mkdirSync, writeFileSync } = require('node:fs');
async function verify() {
  if (process.env.VERCEL_ENV !== 'production') return;
  const result = await configureWebsiteWebhook();
  if (!result.ok) {
    console.error('Website integration verification failed at:', result.step);
    process.exitCode = 1;
    return;
  }
  mkdirSync('.well-known', { recursive: true });
  writeFileSync('.well-known/website-booking.json', JSON.stringify({ version: 'automatic-start-v1', verified: true, commit: process.env.VERCEL_GIT_COMMIT_SHA || null }));
  console.log('Bot identity, booking destination, website bridge and Telegram webhook verified.');
}
verify().catch(() => { console.error('Website integration verification failed.'); process.exitCode = 1; });
