import { buildSeed, DEMO, ONBOARDING_DEMO } from './seed.js';
import { store } from './store.js';

store.reset(buildSeed());
store.flush();
// eslint-disable-next-line no-console
console.log(`Seeded demo data. Sign in with ${DEMO.email} / ${DEMO.password} or phone +91 98765 43210. New-creator onboarding: ${ONBOARDING_DEMO.email} / ${ONBOARDING_DEMO.password}.`);
