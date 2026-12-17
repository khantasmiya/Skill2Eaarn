import type { Auth } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore/lite';
import {
  SEED_ENGAGEMENTS,
  SEED_PORTFOLIO,
  SEED_PROFILE,
  SEED_SETTINGS,
} from '../data/seedData';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import {
  EngagementMilestone,
  PortfolioItem,
  ProposalRecord,
  UserProfile,
  WorkspaceSettings,
} from '../types/app';
import { handleFirestoreError, OperationType } from './authService';

export const WORKSPACE_STORAGE_KEY = 'skill2earn_workspace_v4';
export const FIRESTORE_REQUEST_TIMEOUT_MS = 20000;

export interface PersistedWorkspaceState {
  savedIds: string[];
  appliedIds: string[];
  proposals: Record<string, ProposalRecord>;
  savedNotes: Record<string, string>;
  completedLessonIds: string[];
  portfolio: PortfolioItem[];
  profile: UserProfile;
  settings: WorkspaceSettings;
  engagements: EngagementMilestone[];
}

export type CloudWorkspaceSource =
  | 'cloud'
  | 'migrated-local'
  | 'seeded-default';

export interface CloudWorkspaceLoadResult {
  uid: string;
  state: PersistedWorkspaceState;
  source: CloudWorkspaceSource;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface WorkspaceStoreDeps {
  authInstance?: Auth | null;
  dbInstance?: Firestore | null;
  storage?: StorageLike | null;
  docFn?: (dbInstance: Firestore, uid: string) => DocumentReference;
  getDocFn?: (
    ref: DocumentReference
  ) => Promise<{ exists: () => boolean; data: () => unknown }>;
  setDocFn?: (
    ref: DocumentReference,
    data: Record<string, unknown>
  ) => Promise<void>;
  serverTimestampFn?: () => unknown;
  isOnlineFn?: () => boolean;
  timeoutMs?: number;
}

function checkNetworkOnline(deps: WorkspaceStoreDeps): void {
  const isOnline =
    deps.isOnlineFn?.() ??
    (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  if (!isOnline) {
    throw new Error('unavailable: browser is offline');
  }
}

async function runWithTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number
): Promise<T> {
  if (timeoutMs <= 0) {
    return operation;
  }
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error('unavailable: Cloud Firestore request timed out'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([operation, timeoutPromise]);
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}

function cloneDefaultData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createDefaultWorkspaceState(): PersistedWorkspaceState {
  return {
    savedIds: ['opp-1', 'opp-2'],
    appliedIds: ['opp-4'],
    proposals: {
      'opp-4': {
        note: 'Sample demo draft: Will edit 10 vertical reels and 3 screen-recorded tutorials with bilingual Hindi-English captions and matching thumbnail templates within 2 weeks.',
        submittedAt: '2026-03-01T10:00:00.000Z',
      },
    },
    savedNotes: {
      'opp-1': 'Highlight KhataFlow GST billing prototype from sample portfolio.',
    },
    completedLessonIds: ['code-1', 'code-2', 'des-1'],
    portfolio: cloneDefaultData(SEED_PORTFOLIO),
    profile: cloneDefaultData(SEED_PROFILE),
    settings: cloneDefaultData(SEED_SETTINGS),
    engagements: cloneDefaultData(SEED_ENGAGEMENTS),
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  return Array.from(
    new Set(value.filter((item): item is string => typeof item === 'string'))
  );
}

function toStringRecord(
  value: unknown,
  fallback: Record<string, string>
): Record<string, string> {
  if (!isPlainRecord(value)) return { ...fallback };
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string') {
      next[k] = v;
    }
  }
  return next;
}

function toProposalRecordMap(
  value: unknown,
  hasExistingAppliedIds: boolean,
  fallback: Record<string, ProposalRecord>
): Record<string, ProposalRecord> {
  if (!isPlainRecord(value)) {
    // Preserve existing cloud workspaces created before `proposals` existed without
    // injecting seed proposals into user-owned documents.
    return hasExistingAppliedIds ? {} : cloneDefaultData(fallback);
  }
  const next: Record<string, ProposalRecord> = {};
  for (const [oppId, rawEntry] of Object.entries(value)) {
    if (typeof rawEntry === 'string') {
      const trimmed = rawEntry.trim();
      if (trimmed) {
        next[oppId] = {
          note: trimmed,
          submittedAt: '',
        };
      }
      continue;
    }
    if (!isPlainRecord(rawEntry)) continue;
    if (typeof rawEntry.note !== 'string') continue;
    const trimmed = rawEntry.note.trim();
    if (!trimmed) continue;
    next[oppId] = {
      note: trimmed,
      submittedAt:
        typeof rawEntry.submittedAt === 'string' ? rawEntry.submittedAt : '',
      ...(typeof rawEntry.updatedAt === 'string'
        ? { updatedAt: rawEntry.updatedAt }
        : {}),
    };
  }
  return next;
}

export function normalizeWorkspaceState(raw: unknown): PersistedWorkspaceState {
  const defaults = createDefaultWorkspaceState();
  if (!isPlainRecord(raw)) {
    return defaults;
  }

  const rawProfile = isPlainRecord(raw.profile) ? raw.profile : {};
  const profile: UserProfile = {
    ...defaults.profile,
    ...(rawProfile as Partial<UserProfile>),
    skills: toStringArray(rawProfile.skills, defaults.profile.skills),
    experience: Array.isArray(rawProfile.experience)
      ? (cloneDefaultData(rawProfile.experience) as UserProfile['experience'])
      : defaults.profile.experience,
    credentials: Array.isArray(rawProfile.credentials)
      ? (cloneDefaultData(rawProfile.credentials) as UserProfile['credentials'])
      : defaults.profile.credentials,
  };

  const rawSettings = isPlainRecord(raw.settings) ? raw.settings : {};
  const settings: WorkspaceSettings = {
    ...defaults.settings,
    ...(rawSettings as Partial<WorkspaceSettings>),
  };

  const portfolio = Array.isArray(raw.portfolio)
    ? (cloneDefaultData(raw.portfolio) as PortfolioItem[])
    : defaults.portfolio;

  const engagements = Array.isArray(raw.engagements)
    ? (cloneDefaultData(raw.engagements) as EngagementMilestone[])
    : defaults.engagements;

  const hasExistingAppliedIds = Array.isArray(raw.appliedIds);

  return {
    savedIds: toStringArray(raw.savedIds, defaults.savedIds),
    appliedIds: toStringArray(raw.appliedIds, defaults.appliedIds),
    proposals: toProposalRecordMap(
      raw.proposals,
      hasExistingAppliedIds,
      defaults.proposals
    ),
    savedNotes: toStringRecord(raw.savedNotes, defaults.savedNotes),
    completedLessonIds: toStringArray(
      raw.completedLessonIds,
      defaults.completedLessonIds
    ),
    portfolio,
    profile,
    settings,
    engagements,
  };
}

export function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (isPlainRecord(value)) {
    const clean: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) {
        clean[key] = sanitizeForFirestore(entry);
      }
    }
    return clean as T;
  }
  return value;
}

function getBrowserStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readExistingLocalWorkspace(
  storageOverride?: StorageLike | null
): PersistedWorkspaceState | null {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return null;
  try {
    const raw = storage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainRecord(parsed)) return null;
    return normalizeWorkspaceState(parsed);
  } catch {
    return null;
  }
}

export function loadLocalWorkspace(
  storageOverride?: StorageLike | null
): PersistedWorkspaceState {
  return readExistingLocalWorkspace(storageOverride) ?? createDefaultWorkspaceState();
}

export function saveLocalWorkspace(
  state: PersistedWorkspaceState,
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

export function clearLocalWorkspace(
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return;
  try {
    storage.removeItem(WORKSPACE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getWorkspaceDocPath(uid: string): string {
  return `users/${uid}/workspace/state`;
}

export function getWorkspaceDocRef(dbInstance: Firestore, uid: string) {
  return doc(dbInstance, 'users', uid, 'workspace', 'state');
}

export function mapWorkspaceStoreError(error: unknown): string {
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? 'Unknown error');

  let extracted = rawMessage;
  try {
    const parsed = JSON.parse(rawMessage) as { error?: unknown };
    if (typeof parsed?.error === 'string') {
      extracted = parsed.error;
    }
  } catch {
    // Not JSON-wrapped FirestoreErrorInfo
  }

  const lower = extracted.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'Firestore permissions blocked access to your workspace (users/{uid}/workspace/state).';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch')
  ) {
    return 'Could not reach Cloud Firestore. Check your connection and retry.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Firestore usage quota exceeded. Please try again later.';
  }
  if (lower.includes('unauthenticated')) {
    return 'Your session is no longer authenticated. Please log in again.';
  }
  return extracted || 'Cloud workspace synchronization failed. Please retry.';
}

export async function loadOrCreateCloudWorkspace(
  uid: string,
  deps: WorkspaceStoreDeps = {}
): Promise<CloudWorkspaceLoadResult> {
  const trimmedUid = uid.trim();
  if (!trimmedUid) {
    throw new Error('Authenticated user UID is required to load cloud workspace.');
  }

  const authInstance = deps.authInstance !== undefined ? deps.authInstance : auth;
  const dbInstance = deps.dbInstance !== undefined ? deps.dbInstance : db;
  if (!dbInstance || (!deps.dbInstance && !isFirebaseConfigured)) {
    throw new Error(
      'Firebase Firestore is not configured in this environment.'
    );
  }

  if (authInstance?.currentUser && authInstance.currentUser.uid !== trimmedUid) {
    throw new Error('Session mismatch while loading cloud workspace.');
  }

  const path = getWorkspaceDocPath(trimmedUid);
  const docRef = (deps.docFn ?? getWorkspaceDocRef)(dbInstance, trimmedUid);
  const getDocImpl = deps.getDocFn ?? ((ref: DocumentReference) => getDoc(ref));
  const setDocImpl =
    deps.setDocFn ??
    ((ref: DocumentReference, data: Record<string, unknown>) =>
      setDoc(ref, data));
  const timestamp = (deps.serverTimestampFn ?? serverTimestamp)();
  const timeoutMs = deps.timeoutMs ?? FIRESTORE_REQUEST_TIMEOUT_MS;

  let snap: { exists: () => boolean; data: () => unknown };
  try {
    checkNetworkOnline(deps);
    snap = await runWithTimeout(getDocImpl(docRef), timeoutMs);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      path,
      authInstance?.currentUser ?? null
    );
  }

  if (snap.exists()) {
    return {
      uid: trimmedUid,
      state: normalizeWorkspaceState(snap.data()),
      source: 'cloud',
    };
  }

  // Cloud doc does not exist yet: migrate localStorage only on first initialization.
  const localExisting = readExistingLocalWorkspace(deps.storage);
  const initialState = localExisting ?? createDefaultWorkspaceState();
  const source: CloudWorkspaceSource = localExisting
    ? 'migrated-local'
    : 'seeded-default';

  const payload: Record<string, unknown> = {
    ...sanitizeForFirestore(initialState),
    ownerUid: trimmedUid,
    schemaVersion: 1,
    updatedAt: timestamp,
    ...(localExisting ? { migratedFromLocalAt: timestamp } : {}),
  };

  try {
    checkNetworkOnline(deps);
    await runWithTimeout(setDocImpl(docRef, payload), timeoutMs);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      path,
      authInstance?.currentUser ?? null
    );
  }

  // Clear localStorage after migrating into this user's cloud workspace so
  // subsequent users on the same browser do not inherit migrated data.
  if (localExisting) {
    clearLocalWorkspace(deps.storage);
  }

  return {
    uid: trimmedUid,
    state: initialState,
    source,
  };
}

export async function saveCloudWorkspace(
  uid: string,
  state: PersistedWorkspaceState,
  deps: WorkspaceStoreDeps = {}
): Promise<void> {
  const trimmedUid = uid.trim();
  if (!trimmedUid) {
    throw new Error('Authenticated user UID is required to save cloud workspace.');
  }

  const authInstance = deps.authInstance !== undefined ? deps.authInstance : auth;
  const dbInstance = deps.dbInstance !== undefined ? deps.dbInstance : db;
  if (!dbInstance || (!deps.dbInstance && !isFirebaseConfigured)) {
    throw new Error(
      'Firebase Firestore is not configured in this environment.'
    );
  }

  if (authInstance?.currentUser && authInstance.currentUser.uid !== trimmedUid) {
    throw new Error('Session mismatch prevented cross-user workspace write.');
  }

  const path = getWorkspaceDocPath(trimmedUid);
  const docRef = (deps.docFn ?? getWorkspaceDocRef)(dbInstance, trimmedUid);
  const setDocImpl =
    deps.setDocFn ??
    ((ref: DocumentReference, data: Record<string, unknown>) =>
      setDoc(ref, data));
  const timestamp = (deps.serverTimestampFn ?? serverTimestamp)();

  const normalized = normalizeWorkspaceState(state);
  const payload: Record<string, unknown> = {
    ...sanitizeForFirestore(normalized),
    ownerUid: trimmedUid,
    schemaVersion: 1,
    updatedAt: timestamp,
  };

  const timeoutMs = deps.timeoutMs ?? FIRESTORE_REQUEST_TIMEOUT_MS;

  try {
    checkNetworkOnline(deps);
    await runWithTimeout(setDocImpl(docRef, payload), timeoutMs);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      path,
      authInstance?.currentUser ?? null
    );
  }
}
