import test from 'node:test';
import assert from 'node:assert/strict';
import type { Auth, User, UserCredential } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore/lite';
import {
  loginWithEmail,
  logoutUser,
  mapFirebaseAuthError,
  registerWithEmail,
  validateAuthInput,
  type UserAccountProfileDoc,
} from './authService';

test('validateAuthInput validates fullName on signup, email, and password length', () => {
  assert.match(
    validateAuthInput('signup', {
      fullName: 'A',
      email: 'user@example.com',
      password: 'password123',
    }) ?? '',
    /full name/i
  );

  assert.match(
    validateAuthInput('login', {
      email: 'invalid-email',
      password: 'password123',
    }) ?? '',
    /valid email/i
  );

  assert.match(
    validateAuthInput('login', {
      email: 'user@example.com',
      password: '123',
    }) ?? '',
    /at least 6 characters/i
  );

  assert.equal(
    validateAuthInput('signup', {
      fullName: 'Ananya Sharma',
      email: 'ananya@example.com',
      password: 'secretPassword1',
    }),
    null
  );
});

test('mapFirebaseAuthError maps common Firebase Auth errors cleanly', () => {
  assert.match(
    mapFirebaseAuthError({ code: 'auth/email-already-in-use' }),
    /already exists/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/invalid-credential' }),
    /invalid email or password/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/weak-password' }),
    /at least 6 characters/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'permission-denied' }),
    /users\/\{uid\}/i
  );
});

test('registerWithEmail creates auth user and writes users/{uid} without storing password', async () => {
  let capturedUid = '';
  const capturedPayloads: UserAccountProfileDoc[] = [];
  let capturedDisplayName = '';

  const fakeUser = {
    uid: 'uid-test-123',
    email: 'learner@example.com',
  } as unknown as User;

  const user = await registerWithEmail(
    {
      fullName: '  Riya Verma  ',
      email: ' learner@example.com ',
      password: 'SuperSecretPassword99',
    },
    {
      authInstance: {} as Auth,
      dbInstance: {} as Firestore,
      createUser: async (_auth, email, password) => {
        assert.equal(email, 'learner@example.com');
        assert.equal(password, 'SuperSecretPassword99');
        return { user: fakeUser } as UserCredential;
      },
      updateUserProfile: async (_user, profile) => {
        capturedDisplayName = profile.displayName ?? '';
      },
      writeUserProfileDoc: async (_db, uid, payload) => {
        capturedUid = uid;
        capturedPayloads.push(payload);
      },
    }
  );

  assert.equal(user.uid, 'uid-test-123');
  assert.equal(capturedDisplayName, 'Riya Verma');
  assert.equal(capturedUid, 'uid-test-123');
  assert.equal(capturedPayloads.length, 1);
  const [payload] = capturedPayloads;
  assert.equal(payload.uid, 'uid-test-123');
  assert.equal(payload.email, 'learner@example.com');
  assert.equal(payload.fullName, 'Riya Verma');
  assert.equal(payload.authProvider, 'password');
  assert.equal('password' in payload, false);
});

test('loginWithEmail and logoutUser invoke Firebase Auth functions cleanly', async () => {
  const fakeUser = {
    uid: 'uid-login-456',
    email: 'dev@example.com',
  } as unknown as User;

  let signedOutCalled = false;

  const loggedIn = await loginWithEmail(
    { email: 'dev@example.com', password: 'correct-password' },
    {
      authInstance: {} as Auth,
      signInUser: async (_auth, email, password) => {
        assert.equal(email, 'dev@example.com');
        assert.equal(password, 'correct-password');
        return { user: fakeUser } as UserCredential;
      },
    }
  );

  assert.equal(loggedIn.uid, 'uid-login-456');

  await logoutUser({
    authInstance: {} as Auth,
    signOutUser: async () => {
      signedOutCalled = true;
    },
  });

  assert.equal(signedOutCalled, true);
});
