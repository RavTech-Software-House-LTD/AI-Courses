import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { initDb } from './db/schema.js';
import { createApp } from './http/app.js';

const clock: () => Date = () => new Date();
const db = initDb();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDistDir = path.resolve(__dirname, '../../web/dist');
const app = createApp(db, clock, webDistDir);

const port = Number(process.env['PORT'] ?? 3001);
app.listen(port, () => {
  process.stderr.write(`API listening on port ${port}\n`);
});
