import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SlideOver } from './SlideOver';
import {
  loginWithEmail,
  mapFirebaseAuthError,
  registerWithEmail,
  validateAuthInput,
  type AuthMode,
} from '../services/authService';
import { isFirebaseConfigured } from '../lib/firebase';

interface AuthDrawerProps {
  isOpen: boolean;
  initialMode: AuthMode;
  onClose: () => void;
}

export function AuthDrawer({ isOpen, initialMode, onClose }: AuthDrawerProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg('');
      setPassword('');
    }
  }, [isOpen, initialMode]);

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateAuthInput(mode, {
      fullName,
      email,
      password,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      if (mode === 'signup') {
        await registerWithEmail({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
      } else {
        await loginWithEmail({
          email: email.trim(),
          password,
        });
      }
      setPassword('');
      setFullName('');
      setEmail('');
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) {
          setPassword('');
          onClose();
        }
      }}
      title={mode === 'signup' ? 'Create Skill2Earn Account' : 'Log In to Skill2Earn'}
      subtitle="Email & password authentication via Firebase. Signed-out demo data remains available locally."
    >
      <div className="space-y-6">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#09090B] border border-zinc-800/80"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleSwitchMode('login')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'login'
                ? 'bg-violet-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => handleSwitchMode('signup')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'signup'
                ? 'bg-violet-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Sign Up
          </button>
        </div>

        {!isFirebaseConfigured && (
          <div
            role="alert"
            className="px-4 py-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300"
          >
            Firebase client configuration is not active in this environment. You
            can continue using signed-out demo mode.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-full-name"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Ananya Sharma"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setPassword('');
                onClose();
              }}
              className="px-4 py-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-zinc-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isFirebaseConfigured}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {isSubmitting
                  ? mode === 'signup'
                    ? 'Creating Account...'
                    : 'Logging In...'
                  : mode === 'signup'
                  ? 'Create Account'
                  : 'Log In'}
              </span>
            </button>
          </div>
        </form>

        <p className="text-xs text-zinc-500 leading-relaxed pt-2 border-t border-zinc-800/80">
          Passwords are handled only by Firebase Authentication and are never
          stored in Firestore or browser localStorage.
        </p>
      </div>
    </SlideOver>
  );
}
