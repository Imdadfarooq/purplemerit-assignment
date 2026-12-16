// Vercel serverless entry: runs the compiled Express API (server/dist) as one function.
// `npm run build` (see vercel.json) compiles the server before this file is bundled.
import { createApp } from '../server/dist/app.js';
import { seedIfEmpty } from '../server/dist/db/seed.js';

seedIfEmpty();

export default createApp();
