import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './configs/config.js';

function write(category: string, file: string, line: string): void {
  try {
    const dir = join(config.paths.logsDir, category);
    mkdirSync(dir, { recursive: true });
    appendFileSync(join(dir, file), line + '\n');
  } catch {
    // Logging must never crash a request.
  }
}

const stamp = () => new Date().toISOString();

export const logger = {
  info(message: string): void {
    console.log(message);
    write('express', `access-${stamp().slice(0, 10)}.log`, `${stamp()} info ${message}`);
  },
  error(message: string, error?: unknown): void {
    console.error(message, error);
    const detail = error instanceof Error ? (error.stack ?? error.message) : String(error ?? '');
    write('express', 'error-exceptions.log', `${stamp()} error ${message}${detail ? ' ' + detail : ''}`);
  },
};
