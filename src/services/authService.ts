import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  doc,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore/lite';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { validateEmail } from '../utils/workspaceLogic';

export type AuthMode = 'login' | 'signup';

export interface AuthFormInput {
  fullName?: string;
  email: string;
  password: string;
}

export interface UserAccountProfileDoc {
  uid: string;
  email: string;
  fullName: string;
  authProvider: 'password';
  createdAt: unknown;
  updatedAt: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  currentUser: User | null = auth?.currentUser ?? null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function validateAuthInput(
  mode: AuthMode,
  input: AuthFormInput
): string | null {
  if (mode === 'signup') {
    const name = (input.fullName ?? '').trim();
    if (name.length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
  }
  if (!validateEmail(input.email)) {
    return 'Please enter a valid email address.';
  }
  if (input.password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  return null;
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const message =
    error instanceof Error ? error.message : String(error ?? 'Unknown error');

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many authentication attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password authentication is not enabled in the connected Firebase project.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication.';
    case 'permission-denied':
      return 'Account created in Firebase Auth, but Firestore rules blocked writing your users/{uid} profile document.';
    default:
      if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
        return 'Account created in Firebase Auth, but Firestore rules blocked writing your users/{uid} profile document.';
      }
      return message || 'Authentication request failed. Please try again.';
  }
}

export interface AuthServiceDeps {
  authInstance?: Auth | null;
  dbInstance?: Firestore | null;
  createUser?: typeof createUserWithEmailAndPassword;
  signInUser?: typeof signInWithEmailAndPassword;
  signOutUser?: typeof signOut;
  updateUserProfile?: typeof updateProfile;
  writeUserProfileDoc?: (
    dbInstance: Firestore,
    uid: string,
    payload: UserAccountProfileDoc,
    currentUser: User
  ) => Promise<void>;
}

async function defaultWriteUserProfileDoc(
  dbInstance: Firestore,
  uid: string,
  payload: UserAccountProfileDoc,
  currentUser: User
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(dbInstance, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path, currentUser);
  }
}

export async function registerWithEmail(
  input: Required<AuthFormInput>,
  deps: AuthServiceDeps = {}
): Promise<User> {
  const validationError = validateAuthInput('signup', input);
  if (validationError) {
    throw new Error(validationError);
  }

  const authInstance = deps.authInstance ?? auth;
  const dbInstance = deps.dbInstance ?? db;
  if (!authInstance || !dbInstance) {
    throw new Error(
      'Firebase is not configured. Add your VITE_FIREBASE_* values before creating an account.'
    );
  }

  const createUser = deps.createUser ?? createUserWithEmailAndPassword;
  const updateUserProfile = deps.updateUserProfile ?? updateProfile;
  const writeProfileDoc = deps.writeUserProfileDoc ?? defaultWriteUserProfileDoc;

  const trimmedEmail = input.email.trim();
  const trimmedName = input.fullName.trim();

  const credential = await createUser(authInstance, trimmedEmail, input.password);
  try {
    await updateUserProfile(credential.user, { displayName: trimmedName });
  } catch {
    // Non-fatal: displayName update failure should not block users/{uid} creation
  }

  const profilePayload: UserAccountProfileDoc = {
    uid: credential.user.uid,
    email: credential.user.email ?? trimmedEmail,
    fullName: trimmedName,
    authProvider: 'password',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await writeProfileDoc(
    dbInstance,
    credential.user.uid,
    profilePayload,
    credential.user
  );

  return credential.user;
}

export async function loginWithEmail(
  input: Pick<AuthFormInput, 'email' | 'password'>,
  deps: AuthServiceDeps = {}
): Promise<User> {
  const validationError = validateAuthInput('login', input);
  if (validationError) {
    throw new Error(validationError);
  }

  const authInstance = deps.authInstance ?? auth;
  if (!authInstance) {
    throw new Error(
      'Firebase is not configured. Add your VITE_FIREBASE_* values before signing in.'
    );
  }

  const signInUser = deps.signInUser ?? signInWithEmailAndPassword;
  const credential = await signInUser(
    authInstance,
    input.email.trim(),
    input.password
  );
  return credential.user;
}

export async function logoutUser(deps: AuthServiceDeps = {}): Promise<void> {
  const authInstance = deps.authInstance ?? auth;
  if (!authInstance) {
    return;
  }
  const signOutUser = deps.signOutUser ?? signOut;
  await signOutUser(authInstance);
}

export function subscribeToAuthChanges(
  onUserChange: (user: User | null) => void,
  authInstance: Auth | null = auth
): Unsubscribe {
  if (!isFirebaseConfigured || !authInstance) {
    onUserChange(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, onUserChange);
}
