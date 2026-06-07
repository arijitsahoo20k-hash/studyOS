import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase, db } from '@/lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  // Prevent double-fetch when both getSession + onAuthStateChange fire on mount
  const fetchedRef = useRef(false);

  const fetchProfile = useCallback(async (userId) => {
    try {
      const [{ data: prof, error: profErr }, { data: sett }] = await Promise.all([
        db.profiles().select('*').eq('id', userId).maybeSingle(),
        db.userSettings().select('*').eq('id', userId).maybeSingle(),
      ]);

      if (profErr) console.error('Profile fetch error:', profErr);
      if (prof) setProfile(prof);

      if (sett) {
        setSettings(sett);
      } else {
        // Auto-create settings row (upsert to avoid duplicate-key on retry)
        const { data: newSett } = await db.userSettings()
          .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: false })
          .select()
          .maybeSingle();
        if (newSett) setSettings(newSett);
      }
    } catch (e) {
      console.error('fetchProfile error:', e);
    }
  }, []);

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u && !fetchedRef.current) {
        fetchedRef.current = true;
        fetchProfile(u.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    // Auth state changes (login / logout / token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user ?? null;
      setUser(u);

      if (u) {
        // Always re-fetch on SIGNED_IN; skip if already fetched on initial mount
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          fetchedRef.current = true;
          await fetchProfile(u.id);
        }
      } else {
        fetchedRef.current = false;
        setProfile(null);
        setSettings(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  // Apply saved theme on profile load
  useEffect(() => {
    if (profile?.theme) {
      document.documentElement.setAttribute('data-theme', profile.theme);
    }
  }, [profile?.theme]);

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signInWithGoogle = async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    return { data, error };
  };

  const signUp = async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const resetPassword = async (email) => {
    return supabase.auth.resetPasswordForEmail(email, {
      // Redirect back to /auth so the user can set a new password via the update flow
      redirectTo: `${window.location.origin}/auth`,
    });
  };

  const updateProfile = async (updates) => {
    if (!user) return { data: null, error: new Error('Not authenticated') };
    const { data, error } = await db.profiles()
      .update(updates)
      .eq('id', user.id)
      .select()
      .maybeSingle();
    if (!error && data) setProfile(data);
    return { data, error };
  };

  const updateSettings = async (updates) => {
    if (!user) return { data: null, error: new Error('Not authenticated') };
    const { data, error } = await db.userSettings()
      .upsert({ id: user.id, ...updates }, { onConflict: 'id' })
      .select()
      .maybeSingle();
    if (!error && data) setSettings(data);
    return { data, error };
  };

  return (
    <AuthContext.Provider
      value={{
        user, profile, settings, loading,
        signIn, signInWithGoogle, signUp, signOut,
        resetPassword, updateProfile, updateSettings,
        refetchProfile: () => user && fetchProfile(user.id),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
