import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import type { DbShape } from './types.js';

const empty = (): DbShape => ({
  users: [],
  sessions: [],
  otps: [],
  resets: [],
  availability: [],
  unavailable: [],
  calls: [],
});

/**
 * Tiny persistence layer: the whole dataset lives in memory and is flushed to a JSON
 * file (atomic write, debounced). It keeps the project zero-setup; every module talks to
 * it only through its repository functions, so moving to Postgres/Mongo means replacing
 * those functions, not the routes or services.
 */
class JsonStore {
  private data: DbShape = empty();
  private timer: NodeJS.Timeout | null = null;
  private readonly file: string | null;

  constructor(file: string | null) {
    this.file = file ? path.resolve(file) : null;
    if (this.file && fs.existsSync(this.file)) {
      try {
        this.data = { ...empty(), ...JSON.parse(fs.readFileSync(this.file, 'utf8')) };
      } catch (err) {
        logger.error({ err }, 'Could not read data file — starting with an empty store');
      }
    }
  }

  get db(): DbShape {
    return this.data;
  }

  isEmpty() {
    return this.data.users.length === 0;
  }

  reset(next: DbShape = empty()) {
    this.data = next;
    this.persist();
  }

  /** Schedules a write. Call after every mutation. */
  persist() {
    if (!this.file) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 50);
  }

  flush() {
    if (!this.file) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
      fs.renameSync(tmp, this.file);
    } catch (err) {
      // A failed write must not crash the process (e.g. read-only disk); data stays in memory.
      logger.error({ err, file: this.file }, 'Could not write data file');
    }
  }
}

export const store = new JsonStore(env.isTest ? null : env.DATA_FILE);
process.on('exit', () => store.flush());
