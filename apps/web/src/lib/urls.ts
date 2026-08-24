import { API_URL } from './api';

export function apiOrigin(): string {
  try {
    return new URL(API_URL).origin;
  } catch {
    return '';
  }
}

export function storageUrl(path: string): string {
  return `${apiOrigin()}${path}`;
}
