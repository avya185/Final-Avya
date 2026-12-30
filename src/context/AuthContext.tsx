import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface NotificationPreferences {
  courseUpdates: boolean;
  productNews: boolean;
  weeklyDigest: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider?: 'local' | 'google';
  avatarUrl?: string | null;
  emailVerified?: boolean;
  phone?: string | null;
  headline?: string | null;
  company?: string | null;
  location?: string | null;
  bio?: string | null;
  learningGoal?: string | null;
  notifications?: NotificationPreferences;
  dateOfBirth?: string | null;
  gender?: string | null;
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
  address?: string | null;
  country?: string | null;
  skills?: string | null;
  role?: 'student' | 'instructor' | 'admin';
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface ProfileUpdatePayload {
  name?: string;
  phone?: string | null;
  headline?: string | null;
  company?: string | null;
  location?: string | null;
  bio?: string | null;
  learningGoal?: string | null;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
  address?: string | null;
  country?: string | null;
  skills?: string | null;
  notifications?: Partial<NotificationPreferences>;
}

export interface ActivityItem {
  id: string;
  event: string;
  provider: string;
  createdAt: string;
}

export interface CourseProgressEntry {
  enrolled: boolean;
  completedLessons: string[];
  lastLessonId?: string;
  updatedAt: string;
}

export type CourseProgressMap = Record<string, CourseProgressEntry>;

export interface OtpRequestResult {
  ok: boolean;
  error?: string;
  delivery?: 'email' | 'dev_preview';
  devOtp?: string;
  cooldownSeconds?: number;
}

export interface BotCheckPayload {
  turnstileToken?: string;
  company_website_hp?: string;
  formStartedAt?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  progress: CourseProgressMap;
  loading: boolean;
  googleConfigured: boolean;
  googleClientId: string | null;
  login: (email: string, password: string, bot?: BotCheckPayload) => Promise<{ ok: boolean; error?: string }>;
  signup: (name: string, email: string, password: string, confirmPassword?: string, bot?: BotCheckPayload) => Promise<{ ok: boolean; error?: string }>;
  requestSignupOtp: (name: string, email: string, password: string, confirmPassword: string, bot?: BotCheckPayload) => Promise<OtpRequestResult>;
  verifySignupOtp: (email: string, otp: string) => Promise<{ ok: boolean; error?: string }>;
  requestLoginOtp: (email: string, bot?: BotCheckPayload) => Promise<OtpRequestResult>;
  verifyLoginOtp: (email: string, otp: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (credential: string) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>;
  requestEmailOtp: (newEmail?: string) => Promise<OtpRequestResult & { email?: string; purpose?: string }>;
  verifyEmailOtp: (otp: string) => Promise<{ ok: boolean; error?: string; changed?: boolean }>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  fetchActivity: () => Promise<ActivityItem[]>;
  logout: () => Promise<void>;
  updateProgress: (
    courseId: string,
    action: 'enroll' | 'toggle-lesson' | 'complete-lesson',
    lessonId?: string
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTH_SYNC_KEY = 'mvx-auth-sync';

function broadcastAuthChange() {
  try {
    window.localStorage.setItem(AUTH_SYNC_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [progress, setProgress] = useState<CourseProgressMap>({});
  const [loading, setLoading] = useState(true);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const meRes = await fetch('/api/auth/me', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (meRes.ok) {
        const data = await meRes.json();
        if (data?.user) {
          setUser(data.user);
          setProgress(data.progress ?? {});
          return;
        }
      }
      setUser(null);
      setProgress({});
    } catch {
      // Keep current state on transient network failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [, googleRes] = await Promise.all([
          refreshSession(),
          fetch('/api/auth/google/config', { credentials: 'include' }),
        ]);
        if (googleRes.ok) {
          const gData = await googleRes.json();
          if (active) {
            setGoogleConfigured(Boolean(gData?.configured && gData?.clientId));
            setGoogleClientId(gData?.clientId || null);
          }
        }
      } catch {
        // Offline or not signed in
      } finally {
        if (active) setLoading(false);
      }
    })();

    const onFocus = () => {
      refreshSession();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshSession();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_SYNC_KEY) refreshSession();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string, bot?: BotCheckPayload) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, ...(bot || {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Sign in failed. Please try again.' };
      }
      setUser(data.user);
      setProgress(data.progress ?? {});
      broadcastAuthChange();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string, confirmPassword?: string, bot?: BotCheckPayload) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, confirmPassword, ...(bot || {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Account creation failed. Please try again.' };
      }
      setUser(data.user);
      setProgress(data.progress ?? {});
      broadcastAuthChange();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const requestSignupOtp = useCallback(
    async (name: string, email: string, password: string, confirmPassword: string, bot?: BotCheckPayload): Promise<OtpRequestResult> => {
      try {
        const res = await fetch('/api/auth/signup/request-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ name, email, password, confirmPassword, ...(bot || {}) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data?.error || 'Could not send OTP. Please try again.' };
        }
        return {
          ok: true,
          delivery: data.delivery,
          devOtp: data.devOtp,
          cooldownSeconds: data.cooldownSeconds ?? 30,
        };
      } catch {
        return { ok: false, error: 'Network error. Please try again.' };
      }
    },
    []
  );

  const verifySignupOtp = useCallback(async (email: string, otp: string) => {
    try {
      const res = await fetch('/api/auth/signup/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'OTP verification failed.' };
      }
      setUser(data.user);
      setProgress(data.progress ?? {});
      broadcastAuthChange();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const requestLoginOtp = useCallback(async (email: string, bot?: BotCheckPayload): Promise<OtpRequestResult> => {
    try {
      const res = await fetch('/api/auth/login/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, ...(bot || {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Could not send OTP. Please try again.' };
      }
      return {
        ok: true,
        delivery: data.delivery,
        devOtp: data.devOtp,
        cooldownSeconds: data.cooldownSeconds ?? 30,
      };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const verifyLoginOtp = useCallback(async (email: string, otp: string) => {
    try {
      const res = await fetch('/api/auth/login/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'OTP verification failed.' };
      }
      setUser(data.user);
      setProgress(data.progress ?? {});
      broadcastAuthChange();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Google sign-in failed. Please try again.' };
      }
      setUser(data.user);
      setProgress(data.progress ?? {});
      broadcastAuthChange();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error during Google sign-in. Please try again.' };
    }
  }, []);

  const updateProfile = useCallback(async (payload: ProfileUpdatePayload) => {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Could not update profile.' };
      }
      if (data?.user) setUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const requestEmailOtp = useCallback(async (newEmail?: string) => {
    try {
      const res = await fetch('/api/auth/email/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newEmail ? { newEmail } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Could not send OTP.' };
      }
      return {
        ok: true,
        email: data.email,
        purpose: data.purpose,
        delivery: data.delivery,
        devOtp: data.devOtp,
        cooldownSeconds: data.cooldownSeconds ?? 30,
      };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const verifyEmailOtp = useCallback(async (otp: string) => {
    try {
      const res = await fetch('/api/auth/email/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ otp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'OTP verification failed.' };
      }
      if (data?.user) setUser(data.user);
      return { ok: true, changed: Boolean(data.changed) };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string) => {
      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data?.error || 'Could not change password.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error. Please try again.' };
      }
    },
    []
  );

  const fetchActivity = useCallback(async (): Promise<ActivityItem[]> => {
    try {
      const res = await fetch('/api/auth/activity', { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json().catch(() => ({}));
      return Array.isArray(data?.activity) ? data.activity : [];
    } catch {
      return [];
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Clear client state regardless
    }
    setUser(null);
    setProgress({});
    broadcastAuthChange();
  }, []);

  const updateProgress = useCallback(
    async (
      courseId: string,
      action: 'enroll' | 'toggle-lesson' | 'complete-lesson',
      lessonId?: string
    ) => {
      try {
        const res = await fetch('/api/courses/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ courseId, action, lessonId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.progress) setProgress(data.progress);
        }
      } catch {
        // Ignore transient network errors
      }
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        progress,
        loading,
        googleConfigured,
        googleClientId,
        login,
        signup,
        requestSignupOtp,
        verifySignupOtp,
        requestLoginOtp,
        verifyLoginOtp,
        loginWithGoogle,
        updateProfile,
        requestEmailOtp,
        verifyEmailOtp,
        changePassword,
        fetchActivity,
        logout,
        updateProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
