import test from 'node:test';
import assert from 'node:assert/strict';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore/lite';
import {
  createDefaultWorkspaceState,
  getWorkspaceDocPath,
  loadLocalWorkspace,
  loadOrCreateCloudWorkspace,
  mapWorkspaceStoreError,
  normalizeWorkspaceState,
  sanitizeForFirestore,
  saveCloudWorkspace,
  saveLocalWorkspace,
  WORKSPACE_STORAGE_KEY,
  type StorageLike,
} from './workspaceStore';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

test('getWorkspaceDocPath targets users/{uid}/workspace/state', () => {
  assert.equal(getWorkspaceDocPath('user-123'), 'users/user-123/workspace/state');
});

test('loadOrCreateCloudWorkspace loads existing cloud data without overwriting it with localStorage or defaults', async () => {
  const localState = createDefaultWorkspaceState();
  localState.profile.name = 'Local Demo Edited Name';
  localState.savedIds = ['opp-8'];

  const storage = createMemoryStorage({
    [WORKSPACE_STORAGE_KEY]: JSON.stringify(localState),
  });

  const cloudDoc = createDefaultWorkspaceState();
  cloudDoc.profile.name = 'Cloud User Priya';
  cloudDoc.settings.fullName = 'Cloud User Priya';
  cloudDoc.savedIds = ['opp-5', 'opp-7'];
  cloudDoc.appliedIds = ['opp-5'];
  cloudDoc.savedNotes = { 'opp-5': 'Weekend cohort pitch note' };
  cloudDoc.completedLessonIds = ['med-1', 'med-3'];

  const fakeDocRef = (uid: string) =>
    ({ path: getWorkspaceDocPath(uid) }) as unknown as import('firebase/firestore/lite').DocumentReference;

  let writeCount = 0;
  const result = await loadOrCreateCloudWorkspace('uid-priya', {
    authInstance: { currentUser: { uid: 'uid-priya' } } as unknown as Auth,
    dbInstance: {} as Firestore,
    storage,
    docFn: (_db, uid) => fakeDocRef(uid),
    getDocFn: async () => ({
      exists: () => true,
      data: () => cloudDoc,
    }),
    setDocFn: async () => {
      writeCount += 1;
    },
    serverTimestampFn: () => 'SERVER_TS',
  });

  assert.equal(result.source, 'cloud');
  assert.equal(result.state.profile.name, 'Cloud User Priya');
  assert.deepEqual(result.state.savedIds, ['opp-5', 'opp-7']);
  assert.deepEqual(result.state.appliedIds, ['opp-5']);
  assert.equal(result.state.savedNotes['opp-5'], 'Weekend cohort pitch note');
  assert.deepEqual(result.state.completedLessonIds, ['med-1', 'med-3']);
  assert.equal(writeCount, 0);
  // Existing localStorage remains intact when cloud already existed
  assert.ok(storage.getItem(WORKSPACE_STORAGE_KEY));
});

test('loadOrCreateCloudWorkspace migrates localStorage once when cloud doc does not exist and clears localStorage', async () => {
  const localState = createDefaultWorkspaceState();
  localState.profile.name = 'Migrated Local User';
  localState.savedIds = ['opp-3', 'opp-6'];
  localState.savedNotes = { 'opp-6': 'Migrated note from demo mode' };

  const storage = createMemoryStorage({
    [WORKSPACE_STORAGE_KEY]: JSON.stringify(localState),
  });

  const fakeDocRef = (uid: string) =>
    ({ path: getWorkspaceDocPath(uid) }) as unknown as import('firebase/firestore/lite').DocumentReference;

  const written: Array<{ path: string; data: Record<string, unknown> }> = [];
  const result = await loadOrCreateCloudWorkspace('uid-new-1', {
    authInstance: { currentUser: { uid: 'uid-new-1' } } as unknown as Auth,
    dbInstance: {} as Firestore,
    storage,
    docFn: (_db, uid) => fakeDocRef(uid),
    getDocFn: async () => ({
      exists: () => false,
      data: () => undefined,
    }),
    setDocFn: async (ref, data) => {
      written.push({ path: ref.path, data });
    },
    serverTimestampFn: () => 'SERVER_TS',
  });

  assert.equal(result.source, 'migrated-local');
  assert.equal(result.state.profile.name, 'Migrated Local User');
  assert.deepEqual(result.state.savedIds, ['opp-3', 'opp-6']);
  assert.equal(written.length, 1);
  assert.equal(written[0].path, 'users/uid-new-1/workspace/state');
  assert.equal(written[0].data.ownerUid, 'uid-new-1');
  assert.equal(written[0].data.migratedFromLocalAt, 'SERVER_TS');
  assert.equal(storage.getItem(WORKSPACE_STORAGE_KEY), null);

  // Second user signing up in the same browser gets clean default state, not user 1's migrated data
  const writtenUser2: Array<{ path: string; data: Record<string, unknown> }> = [];
  const result2 = await loadOrCreateCloudWorkspace('uid-new-2', {
    authInstance: { currentUser: { uid: 'uid-new-2' } } as unknown as Auth,
    dbInstance: {} as Firestore,
    storage,
    docFn: (_db, uid) => fakeDocRef(uid),
    getDocFn: async () => ({
      exists: () => false,
      data: () => undefined,
    }),
    setDocFn: async (ref, data) => {
      writtenUser2.push({ path: ref.path, data });
    },
    serverTimestampFn: () => 'SERVER_TS',
  });

  assert.equal(result2.source, 'seeded-default');
  assert.equal(result2.state.profile.name, 'Ananya Sharma');
  assert.deepEqual(result2.state.savedIds, ['opp-1', 'opp-2']);
  assert.equal(writtenUser2[0].path, 'users/uid-new-2/workspace/state');
  assert.equal(writtenUser2[0].data.ownerUid, 'uid-new-2');
});

test('saveCloudWorkspace strips undefined fields and rejects mismatched session UIDs', async () => {
  const state = createDefaultWorkspaceState();
  state.portfolio.unshift({
    id: 'port-custom',
    title: 'Custom Study Deck',
    client: 'Demo',
    category: 'Design & Decks',
    year: '2026',
    outcomeMetric: '10 slides',
    summary: 'Sample summary',
    imageUrl: undefined,
    stack: ['Canva'],
  });

  const fakeDocRef = (uid: string) =>
    ({ path: getWorkspaceDocPath(uid) }) as unknown as import('firebase/firestore/lite').DocumentReference;

  const written: Array<{ path: string; data: Record<string, unknown> }> = [];
  await saveCloudWorkspace('uid-a', state, {
    authInstance: { currentUser: { uid: 'uid-a' } } as unknown as Auth,
    dbInstance: {} as Firestore,
    docFn: (_db, uid) => fakeDocRef(uid),
    setDocFn: async (ref, data) => {
      written.push({ path: ref.path, data });
    },
    serverTimestampFn: () => 'SERVER_TS',
  });

  assert.equal(written[0].path, 'users/uid-a/workspace/state');
  const firstItem = (written[0].data.portfolio as Array<Record<string, unknown>>)[0];
  assert.equal('imageUrl' in firstItem, false);
  assert.equal(written[0].data.ownerUid, 'uid-a');

  await assert.rejects(
    () =>
      saveCloudWorkspace('uid-b', state, {
        authInstance: { currentUser: { uid: 'uid-a' } } as unknown as Auth,
        dbInstance: {} as Firestore,
        docFn: (_db, uid) => fakeDocRef(uid),
        setDocFn: async () => {},
      }),
    /Session mismatch/
  );
});

test('mapWorkspaceStoreError extracts readable messages and localStorage helpers preserve demo mode', () => {
  const storage = createMemoryStorage();
  const initialLocal = loadLocalWorkspace(storage);
  assert.equal(initialLocal.profile.name, 'Ananya Sharma');

  initialLocal.savedIds = ['opp-7'];
  saveLocalWorkspace(initialLocal, storage);
  assert.deepEqual(loadLocalWorkspace(storage).savedIds, ['opp-7']);

  const wrappedPermErr = new Error(
    JSON.stringify({ error: 'Missing or insufficient permissions.' })
  );
  assert.match(mapWorkspaceStoreError(wrappedPermErr), /Firestore permissions blocked/);

  assert.match(
    mapWorkspaceStoreError(new Error('Failed to get document because the client is offline.')),
    /Could not reach Cloud Firestore/
  );

  const sanitized = sanitizeForFirestore({ a: 1, b: undefined, c: [{ x: undefined, y: 2 }] });
  assert.deepEqual(sanitized, { a: 1, c: [{ y: 2 }] });
  assert.equal(normalizeWorkspaceState(null).savedIds.length, 2);
});

test('loadOrCreateCloudWorkspace and saveCloudWorkspace fail fast when offline or timed out', async () => {
  const state = createDefaultWorkspaceState();
  const fakeDocRef = (uid: string) =>
    ({ path: getWorkspaceDocPath(uid) }) as unknown as import('firebase/firestore/lite').DocumentReference;

  await assert.rejects(
    () =>
      loadOrCreateCloudWorkspace('uid-offline', {
        authInstance: { currentUser: { uid: 'uid-offline' } } as unknown as Auth,
        dbInstance: {} as Firestore,
        docFn: (_db, uid) => fakeDocRef(uid),
        getDocFn: async () => ({ exists: () => false, data: () => undefined }),
        isOnlineFn: () => false,
      }),
    /unavailable/
  );

  await assert.rejects(
    () =>
      saveCloudWorkspace('uid-timeout', state, {
        authInstance: { currentUser: { uid: 'uid-timeout' } } as unknown as Auth,
        dbInstance: {} as Firestore,
        docFn: (_db, uid) => fakeDocRef(uid),
        setDocFn: () => new Promise<void>(() => {}),
        timeoutMs: 25,
      }),
    /timed out/
  );
});

test('normalizeWorkspaceState preserves proposals, deduplicates IDs, and does not inject seed proposals into legacy user docs', () => {
  const legacyUserDoc = {
    savedIds: ['opp-1', 'opp-1', 'opp-2'],
    appliedIds: ['opp-7', 'opp-7'],
    savedNotes: { 'opp-1': 'Keep note' },
    completedLessonIds: ['code-1'],
  };

  const normalizedLegacy = normalizeWorkspaceState(legacyUserDoc);
  assert.deepEqual(normalizedLegacy.savedIds, ['opp-1', 'opp-2']);
  assert.deepEqual(normalizedLegacy.appliedIds, ['opp-7']);
  assert.deepEqual(normalizedLegacy.proposals, {});

  const withProposals = normalizeWorkspaceState({
    ...legacyUserDoc,
    proposals: {
      'opp-7': {
        note: 'Built responsive Tailwind clinic sites with validated forms before.',
        submittedAt: '2026-12-17T01:00:00.000Z',
      },
      'opp-invalid': {
        note: '   ',
      },
    },
  });
  assert.equal(
    withProposals.proposals['opp-7'].note,
    'Built responsive Tailwind clinic sites with validated forms before.'
  );
  assert.equal(withProposals.proposals['opp-invalid'], undefined);
});
