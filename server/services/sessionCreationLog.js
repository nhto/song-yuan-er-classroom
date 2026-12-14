import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const LOG_FILE = path.join(LOG_DIR, 'session-creations.jsonl');

/**
 * Append a session creation record for ops tracing (JSONL).
 * @param {object} record
 */
export function logSessionCreation(record) {
  const line =
    JSON.stringify({
      ...record,
      loggedAt: new Date().toISOString(),
    }) + '\n';
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch (err) {
    console.error('session creation log write failed', err);
  }
  console.info('[session-created]', record.sessionId, record.classLabel);
}