import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { supabase, isSupabaseConfigured, getFriendlyErrorMessage } from '../lib/supabase.js';

const GAME_LABELS = {
  blanks: 'Blanks',
  letter_rush: 'Letter Rush',
  song_rush: 'Song Rush',
};

export default function Profile() {
  const { user, profile, loading, isAuthenticated, signOut, refreshProfile } = useAuth();
  const [usernameInput, setUsernameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState(null);

  useEffect(() => {
    if (profile?.username) {
      setUsernameInput(profile.username);
    }
  }, [profile?.username]);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured || !user?.id) {
      setSessionsLoading(false);
      return undefined;
    }

    setSessionsLoading(true);
    supabase
      .from('game_sessions')
      .select('id, game_type, duration_seconds, include_devotional, score, ended_at')
      .eq('user_id', user.id)
      .order('ended_at', { ascending: false })
      .limit(15)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSessionsError(getFriendlyErrorMessage(error));
        } else {
          setSessions(data || []);
        }
        setSessionsLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setSessionsError(getFriendlyErrorMessage(err));
        setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <p className="font-display text-3xl text-maroon">Waking up the theatre, please wait...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-maroon">Login Required</h1>
          <p className="text-sm text-maroon/80">
            Sign in with Google to view your profile, edit your fan username, and track your past games.
          </p>
          <Link to="/login" className="btn-poster-red w-full">
            Login with Google
          </Link>
        </div>
      </section>
    );
  }

  const handleUsernameSave = async (e) => {
    e.preventDefault();
    const trimmed = usernameInput.trim();
    if (trimmed.length < 3 || trimmed.length > 24) {
      setNameFeedback({ type: 'error', text: 'Username must be 3–24 characters.' });
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setNameFeedback({ type: 'error', text: 'Use letters, numbers, or underscores only.' });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username: trimmed })
        .eq('id', user.id);

      if (error) {
        if (error.code === '23505') {
          throw new Error('That username is already taken. Try another mass name!');
        }
        throw error;
      }

      await refreshProfile();
      setNameFeedback({ type: 'success', text: 'Mass! Username updated.' });
    } catch (err) {
      setNameFeedback({ type: 'error', text: getFriendlyErrorMessage(err) });
    } finally {
      setSavingName(false);
    }
  };

  return (
    <section className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      {/* Profile Header */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-poster-red">
              Banisa Pass
            </span>
            <h1 className="font-display text-4xl sm:text-5xl text-maroon">
              {profile?.username || 'TFI Banisa'}
            </h1>
            <p className="text-xs text-maroon/70">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="btn-poster-cream text-base"
          >
            Sign Out
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-cream border-[3px] border-maroon text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon/75">
              Total Points
            </p>
            <p className="font-display text-5xl text-poster-red mt-1">
              {profile?.total_points ?? 0}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-cream border-[3px] border-maroon text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon/75">
              Games Played
            </p>
            <p className="font-display text-5xl text-maroon mt-1">
              {sessions.length}
            </p>
          </div>
        </div>

        {/* Edit Username */}
        <form onSubmit={handleUsernameSave} className="space-y-2 pt-2 border-t-2 border-maroon/15">
          <label htmlFor="username-input" className="block text-sm font-bold text-maroon">
            Edit Public Username (shown on Leaderboard)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="username-input"
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              maxLength={24}
              placeholder="e.g. TFI_Mass_Fan"
              className="flex-1 min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream text-maroon font-medium focus:bg-off-white"
            />
            <button
              type="submit"
              disabled={savingName}
              className="btn-poster-red text-lg px-6"
            >
              {savingName ? 'Saving...' : 'Save Name'}
            </button>
          </div>
          {nameFeedback && (
            <p
              className={`text-xs font-semibold ${
                nameFeedback.type === 'success' ? 'text-success-green' : 'text-error-red'
              }`}
            >
              {nameFeedback.text}
            </p>
          )}
        </form>
      </div>

      {/* Recent Games */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl text-maroon">Recent Shows</h2>
          <Link to="/games" className="text-sm font-bold text-poster-red underline">
            Play Another
          </Link>
        </div>

        {sessionsLoading ? (
          <p className="text-sm text-maroon/75">Loading recent games...</p>
        ) : sessionsError ? (
          <p className="text-sm text-error-red">{sessionsError}</p>
        ) : sessions.length === 0 ? (
          <div className="p-5 rounded-xl bg-cream/70 border-2 border-maroon/30 text-center space-y-3">
            <p className="text-sm text-maroon/80">You haven&apos;t finished a game while logged in yet.</p>
            <Link to="/games" className="btn-poster-red">
              Start First Game
            </Link>
          </div>
        ) : (
          <ul className="divide-y-2 divide-maroon/15">
            {sessions.map((s) => (
              <li key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-maroon">
                    {GAME_LABELS[s.game_type] || s.game_type}
                  </p>
                  <p className="text-xs text-maroon/70">
                    {new Date(s.ended_at).toLocaleString()} • {s.duration_seconds}s •{' '}
                    {s.include_devotional ? 'With Devotional' : 'Mainstream Only'}
                  </p>
                </div>
                <span className="font-display text-2xl text-poster-red">
                  +{s.score} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
