// Admin sign-in gate.
//
// This is a FRONT-END-ONLY demo gate: it keeps the admin console separated from
// the storefront and is a placeholder for real authentication. When the FastAPI
// backend is connected, `signIn` should post to an auth endpoint and store a
// real session token instead of this local flag. Do not treat it as security.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const KEY = 'sella.admin.session.v1';

// Demo credentials. Override via Vite env vars for a slightly less obvious gate.
const DEMO_USER = (import.meta.env.VITE_ADMIN_USER as string | undefined) || 'admin';
const DEMO_PASS = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined) || 'sella2024';
// Only reveal the hint when the default demo passcode is in use.
const USING_DEFAULTS = !import.meta.env.VITE_ADMIN_PASSCODE;

interface AuthState {
  isAuthed: boolean;
  signIn: (user: string, pass: string) => boolean;
  signOut: () => void;
  /** Demo credentials to show on the login card (only when defaults are used). */
  hint: { user: string; pass: string } | null;
}

const AuthContext = createContext<AuthState | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthed, setAuthed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(KEY) === 'ok';
    } catch {
      return false;
    }
  });

  const signIn = useCallback((user: string, pass: string) => {
    const ok = user.trim().toLowerCase() === DEMO_USER.toLowerCase() && pass === DEMO_PASS;
    if (ok) {
      try {
        sessionStorage.setItem(KEY, 'ok');
      } catch {
        /* ignore */
      }
      setAuthed(true);
    }
    return ok;
  }, []);

  const signOut = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setAuthed(false);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      isAuthed,
      signIn,
      signOut,
      hint: USING_DEFAULTS ? { user: DEMO_USER, pass: DEMO_PASS } : null,
    }),
    [isAuthed, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAdminAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
