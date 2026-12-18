/**
 * Forge bridge — the frontend's only channel into Atlassian.
 *
 * Inside the Forge iframe, `invoke()` calls the resolvers in forge-app/src/api.js,
 * which run server-side in Atlassian's runtime with the installation's own
 * Jira permissions. Outside Forge (local `vite dev`), every function here
 * resolves to null/false so the app falls back to the direct-backend dev flow.
 *
 * The frontend NEVER sees Jira credentials, API tokens, or tenant secrets —
 * the resolvers attach the shared secret and cloudId themselves.
 */
import { invoke } from '@forge/bridge'

export interface ForgeContext {
  cloudId: string
  siteUrl: string
  siteName: string
  user?: { displayName: string; accountId?: string }
}

export interface ForgeProject {
  id: string
  key: string
  name: string
  projectTypeKey: string
  style: string
  simplified?: boolean
  avatarUrl?: string
}

export interface ProjectsResult {
  projects: ForgeProject[]
  error: 'permission-denied' | 'fetch-failed' | null
  message?: string
}

export interface ProjectDetails {
  id: string
  key: string
  name: string
  projectTypeKey: string
  style: string
  issueCount: number | null
}

export interface ProjectDetailsResult {
  error: 'permission-denied' | 'not-found' | 'fetch-failed' | null
  message?: string
  project?: ProjectDetails
}

export interface ForgeSyncResult {
  issuesScanned: number
  issuesSkipped: number
  commentsScanned: number
  candidatesFound: number
  candidatesSaved: number
  candidatesUpdated: number
  duplicates: number
  rejected: number
  empty?: boolean
}

let detected: boolean | null = null
let cachedContext: ForgeContext | null = null

/**
 * True when running inside the Forge iframe. Probes once with a lightweight
 * resolver call; outside Forge, invoke() rejects and we cache false.
 */
export async function isForge(): Promise<boolean> {
  if (detected !== null) return detected
  try {
    await invoke('getContext')
    detected = true
  } catch {
    detected = false
  }
  return detected
}

/** Installation identity for the onboarding screen. Null outside Forge. */
export async function getForgeContext(): Promise<ForgeContext | null> {
  if (!(await isForge())) return null
  if (cachedContext) return cachedContext
  try {
    cachedContext = (await invoke('getContext')) as ForgeContext
    return cachedContext
  } catch {
    return null
  }
}

export async function getProjects(): Promise<ProjectsResult> {
  return (await invoke('getProjects')) as ProjectsResult
}

export async function getProjectDetails(projectKey: string): Promise<ProjectDetailsResult> {
  return (await invoke('getProjectDetails', { projectKey })) as ProjectDetailsResult
}

export async function syncProject(projectKey: string, limit = 25): Promise<ForgeSyncResult> {
  return (await invoke('syncProject', { projectKey, limit })) as ForgeSyncResult
}

export async function selectProject(projectKey: string): Promise<{ projectKey: string }> {
  return (await invoke('selectProject', { projectKey })) as { projectKey: string }
}

/**
 * Authenticated backend proxy — the Forge equivalent of fetchJSON. The
 * resolver attaches the shared secret + cloudId server-side.
 */
export async function backendCall<T>(method: string, path: string, body?: unknown): Promise<T> {
  return (await invoke('backend', { method, path, body })) as T
}
