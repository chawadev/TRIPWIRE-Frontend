/**
 * Backend connection settings.
 *
 * The Go API base URL is configurable so the frontend can point at any
 * environment (local dev server, staging, etc). Persisted in localStorage.
 */

const STORAGE_KEY = 'tripwire-api-base'
export const DEFAULT_API_BASE = 'http://localhost:8080'

export function getApiBase(): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  const base = saved?.trim() ? saved : DEFAULT_API_BASE
  return base.replace(/\/+$/, '') // strip trailing slashes
}

export function setApiBase(url: string): void {
  localStorage.setItem(STORAGE_KEY, url.trim().replace(/\/+$/, ''))
}

/** Builds an absolute URL for an API path like "/api/v1/discovery". */
export function apiUrl(path: string): string {
  return `${getApiBase()}${path}`
}
