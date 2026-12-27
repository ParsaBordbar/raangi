import { fail } from './errors.js';

export function requiredString(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    fail(422, 'Invalid ' + field + '.', field);
  }
  return value.trim();
}

export function hex(value: unknown): string {
  if (typeof value !== 'string' || !/^#?[0-9a-f]{6}$/i.test(value)) {
    fail(422, 'Enter a six-digit hex color.', 'hex');
  }
  return value.replace('#', '').toUpperCase();
}

export function pageInt(value: unknown): number {
  if (typeof value === 'string') return parseInt(value, 10) || 0;
  if (Array.isArray(value) && typeof value[0] === 'string') return parseInt(value[0], 10) || 0;
  return 0;
}
