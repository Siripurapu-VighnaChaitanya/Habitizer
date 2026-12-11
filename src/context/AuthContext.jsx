import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { DEMO_USER } from '../lib/demoData';

// Real Supabase auth enabled by default
export const DEMO_MODE_ENABLED = false;
const DEMO_SIGNED_OUT_KEY = 'habitpulse_demo_signed_out';

const AuthContext = createContext(null);

function isDemoAllowed() {
  if (!DEMO_MODE_ENABLED) return false;
  try {
    return localStorage.getItem(DEMO_SIGNED_OUT_KEY) !== '1';
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!mounted) return;
      if (initialSession?.user) {
        setSession(initialSession);
        setUser(initialSession.user);
      } else if (isDemoAllowed()) {
        setSession(null);
        setUser(DEMO_USER);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (nextSession?.user) {
        try {
          localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
        } catch {
          // Ignore storage error
        }
        setSession(nextSession);
        setUser(nextSession.user);
      } else if (isDemoAllowed()) {
        setSession(null);
        setUser(DEMO_USER);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    try {
      localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
    } catch {
      // Ignore
    }
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signUp = async (email, password) => {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });
  };

  const signInWithGoogle = async () => {
    try {
      localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
    } catch {
      // Ignore
    }
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
  };

  const enterDemoMode = () => {
    try {
      localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
    } catch {
      // Ignore
    }
    setSession(null);
    setUser(DEMO_USER);
  };

  const signOut = async () => {
    if (user?.isDemo) {
      try {
        localStorage.setItem(DEMO_SIGNED_OUT_KEY, '1');
      } catch {
        // Ignore
      }
      setUser(null);
      setSession(null);
      return;
    }
    if (DEMO_MODE_ENABLED) {
      try {
        localStorage.setItem(DEMO_SIGNED_OUT_KEY, '1');
      } catch {
        // Ignore
      }
    }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isDemo: Boolean(user?.isDemo),
        signIn,
        signUp,
        signInWithGoogle,
        enterDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
