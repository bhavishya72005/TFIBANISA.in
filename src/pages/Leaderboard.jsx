import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured, getFriendlyErrorMessage } from '../lib/supabase.js';

export default function Leaderboard() {
  const [tab, setTab] = useState('all_time'); // 'all_time' | 'weekly'
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBoard = useCallback(async (selectedTab) => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(getFriendlyErrorMessage());
      return;
    }

    setLoading(true);
    setError(null);

    const viewName = selectedTab === 'weekly' ? 'leaderboard_weekly' : 'leaderboard_all_time';

    try {
      const { data, error: queryError } = await supabase
        .from(viewName)
        .select('username, points')
        .limit(20);

      if (queryError) throw queryError;
      setRows(data || []);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoard(tab);
  }, [tab, fetchBoard]);

  return (
    <section className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <div className="text-center space-y-2">
        <span className="inline-block px-3 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-widest">
          Hall of Fame
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-maroon">
          TFI Banisa Leaderboard
        </h1>
        <p className="text-sm text-maroon/80">
          Top 20 cinema buffs ranked by points earned across Blanks, Letter Rush, and Song Rush.
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-3 bg-off-white p-2 rounded-2xl border-4 border-maroon shadow-poster-sm">
        <button
          type="button"
          onClick={() => setTab('all_time')}
          aria-pressed={tab === 'all_time'}
          className={`min-h-[44px] rounded-xl font-display text-2xl tracking-wider transition-colors ${
            tab === 'all_time'
              ? 'bg-poster-red text-off-white border-2 border-maroon'
              : 'text-maroon hover:bg-cream'
          }`}
        >
          All Time
        </button>
        <button
          type="button"
          onClick={() => setTab('weekly')}
          aria-pressed={tab === 'weekly'}
          className={`min-h-[44px] rounded-xl font-display text-2xl tracking-wider transition-colors ${
            tab === 'weekly'
              ? 'bg-poster-red text-off-white border-2 border-maroon'
              : 'text-maroon hover:bg-cream'
          }`}
        >
          This Week
        </button>
      </div>

      {/* Board */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster">
        {loading ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-display text-2xl text-maroon">
              Waking up the theatre, please wait...
            </p>
            <p className="text-xs text-maroon/70">Loading top scores from box office</p>
          </div>
        ) : error ? (
          <div className="py-6 text-center space-y-4">
            <p className="text-sm font-medium text-maroon">{error}</p>
            <button
              type="button"
              onClick={() => fetchBoard(tab)}
              className="btn-poster-red"
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-10 text-center space-y-4">
            <p className="font-display text-2xl text-maroon">
              {tab === 'weekly' ? 'No scores this week yet!' : 'No scores on the board yet!'}
            </p>
            <p className="text-sm text-maroon/75">
              Be the first mass fan to post a score.
            </p>
            <Link to="/games" className="btn-poster-red">
              Play a Game
            </Link>
          </div>
        ) : (
          <ol className="divide-y-2 divide-maroon/15">
            {rows.map((entry, idx) => {
              const rank = idx + 1;
              const isTopThree = rank <= 3;
              return (
                <li
                  key={`${entry.username}-${idx}`}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl border-2 border-maroon font-display text-2xl flex items-center justify-center shrink-0 ${
                        rank === 1
                          ? 'bg-poster-red text-off-white'
                          : isTopThree
                            ? 'bg-maroon text-cream'
                            : 'bg-cream text-maroon'
                      }`}
                    >
                      #{rank}
                    </span>
                    <span className="font-bold text-base sm:text-lg text-maroon truncate">
                      {entry.username}
                    </span>
                  </div>
                  <span className="font-display text-2xl sm:text-3xl text-poster-red shrink-0">
                    {entry.points} pts
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
