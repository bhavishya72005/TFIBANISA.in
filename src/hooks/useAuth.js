import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured, getFriendlyErrorMessage } from '../lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const fetchProfile = useCallback(async (userId) => {
    if (!isSupabaseConfigured || !userId) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, total_points, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      setAuthError(getFriendlyErrorMessage(error));
      return null;
    }
    setProfile(data || null);
    return data || null;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthError(getFriendlyErrorMessage(error));
        }
        const currentUser = data?.session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          fetchProfile(currentUser.id).finally(() => {
            if (active) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        setAuthError(getFriendlyErrorMessage(err));
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchProfile(nextUser.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured) {
      throw new Error(getFriendlyErrorMessage());
    }
    setAuthError(null);
    const redirectTo = `${window.location.origin}/profile`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      setAuthError(getFriendlyErrorMessage(error));
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(getFriendlyErrorMessage(error));
      throw error;
    }
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(() => {
    if (user?.id) {
      return fetchProfile(user.id);
    }
    return Promise.resolve(null);
  }, [user, fetchProfile]);

  const value = {
    user,
    profile,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    signInWithGoogle,
    signOut,
    refreshProfile,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
