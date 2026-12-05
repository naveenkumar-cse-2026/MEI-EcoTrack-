import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase';
import { authService } from '@/services/authService';
import type { Profile, UserRole } from '@/types/domain';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  loading: boolean;
  sessionExpired: boolean;
  profileError: string | null;
  isConfigured: boolean;
  setAuthData: (user: User, session: Session, profile: Profile) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfileForSession = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user) {
      setUser(null);
      setSession(null);
      setProfile(null);
      return;
    }

    setUser(activeSession.user);
    setSession(activeSession);
    setProfileError(null);

    try {
      const trustedProfile = await authService.ensureStudentProfile(activeSession.user);
      if (!trustedProfile.isActive) {
        await authService.signOut();
        setUser(null);
        setSession(null);
        setProfile(null);
        setProfileError('Your account is currently deactivated. Contact an administrator.');
        return;
      }
      setProfile(trustedProfile);
    } catch (err) {
      setProfile(null);
      setProfileError(
        err instanceof Error ? err.message : 'Unable to load or provision user profile.',
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    authService
      .getSession()
      .then(async (initialSession) => {
        if (!mounted) return;
        await loadProfileForSession(initialSession);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { unsubscribe } = authService.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT') {
        setUser(null);
        setSession(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      if (event === 'TOKEN_REFRESHED' && !nextSession) {
        setSessionExpired(true);
      }

      setLoading(true);
      await loadProfileForSession(nextSession);
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadProfileForSession]);

  const setAuthData = useCallback(
    (nextUser: User, nextSession: Session, nextProfile: Profile) => {
      setUser(nextUser);
      setSession(nextSession);
      setProfile(nextProfile);
      setProfileError(null);
      setSessionExpired(false);
      setLoading(false);
    },
    [],
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const updated = await authService.fetchTrustedProfile(user.id);
    if (updated) {
      setProfile(updated);
    }
  }, [user]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
    setProfileError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      role: profile?.role ?? null,
      loading,
      sessionExpired,
      profileError,
      isConfigured: isSupabaseConfigured,
      setAuthData,
      refreshProfile,
      signOut,
      clearSessionExpired,
    }),
    [
      user,
      session,
      profile,
      loading,
      sessionExpired,
      profileError,
      setAuthData,
      refreshProfile,
      signOut,
      clearSessionExpired,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
