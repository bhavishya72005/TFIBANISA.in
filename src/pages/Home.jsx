import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import GameCard from '../components/GameCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSettings } from '../hooks/useSettings.js';
import { supabase, isSupabaseConfigured, getFriendlyErrorMessage } from '../lib/supabase.js';

export default function Home() {
  const { isAuthenticated, profile } = useAuth();
  const { includeDevotional, setIncludeDevotional } = useSettings();
  const [topPlayers, setTopPlayers] = useState([]);
  const [lbLoading, setLbLoading] = useState(true);
  const [lbError, setLbError] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      setLbLoading(false);
      return undefined;
    }

    supabase
      .from('leaderboard_all_time')
      .select('username, points')
      .limit(5)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLbError(getFriendlyErrorMessage(error));
        } else {
          setTopPlayers(data || []);
        }
        setLbLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLbError(getFriendlyErrorMessage(err));
        setLbLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* HERO SECTION: Full-width animated sunburst + retro camera */}
      <section className="relative overflow-hidden border-b-4 border-maroon bg-poster-red">
        {/* Rotating Sunburst */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 w-[220vmax] h-[220vmax] sunburst-bg animate-sunburst opacity-95"
          aria-hidden="true"
        />
        {/* Subtle vintage grain */}
        <div className="pointer-events-none absolute inset-0 vintage-grain" aria-hidden="true" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 py-12 sm:py-16 text-center flex flex-col items-center gap-5 animate-hero-enter">
          <Logo showTagline />

          <h1 className="sr-only">TFIBANISA.in — TFI BANISALA ADDA</h1>

          <p className="inline-block px-5 py-2 rounded-2xl bg-off-white/95 border-[3px] border-maroon font-display text-2xl sm:text-3xl md:text-4xl text-maroon shadow-poster">
            దేశ భాషలందు తెలుగు లెస్స
          </p>

          <p className="max-w-xl text-sm sm:text-base font-medium bg-maroon/90 text-maroon px-4 py-2 rounded-xl border-2 border-cream/40">
            Test your Tollywood brain across 3 mass movie games — no AI gimmicks, instant verdicts, full fan energy.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2 w-full sm:w-auto">
            <a
              href="#games-section"
              className="btn-poster-red text-2xl px-8 py-3.5 w-full sm:w-auto"
            >
              Play Now
            </a>
            {isAuthenticated ? (
              <Link to="/profile" className="btn-poster-cream text-lg px-5 py-3 w-full sm:w-auto">
                Ready aa, {profile?.username || 'Mawa'}! ({profile?.total_points ?? 0} pts)
              </Link>
            ) : (
              <Link to="/login" className="btn-poster-cream text-lg px-5 py-3 w-full sm:w-auto">
                Login to save your points
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* THREE GAME CARDS */}
      <section id="games-section" className="max-w-6xl mx-auto px-4 py-10 sm:py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-poster-red">
              First Day First Show
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-maroon">
              Choose Your Game
            </h2>
          </div>
          <p className="text-sm text-maroon/75">
            Play free as a guest or login with Google to climb the leaderboard.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <GameCard
            gameKey="blanks"
            title="Blanks"
            badge="10 Movies • 3 Reels"
            description="Guess the missing letters of hit Telugu titles before your 3 film reels burn out."
            to="/play/blanks"
          />
          <GameCard
            gameKey="letter_rush"
            title="Letter Rush"
            badge="5 / 10 / 15 Min"
            description="Crack the Movie, Hero & Heroine from just their first letters against the clock."
            to="/play/letter_rush"
          />
          <GameCard
            gameKey="song_rush"
            title="Song Rush"
            badge="30 Sec / Movie"
            description="See a movie title and fire out 2 chartbuster songs from it before the timer hits zero."
            to="/play/song_rush"
          />
        </div>

        {/* PLAY WITH FRIENDS CARD */}
        <article className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-7 shadow-poster flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-block px-3 py-0.5 rounded-full bg-poster-red text-off-white text-xs font-bold uppercase tracking-widest">
              7 or 15 Players • Live Race
            </span>
            <h3 className="font-display text-3xl sm:text-4xl text-maroon">
              Play With Friends (Rooms)
            </h3>
            <p className="text-sm text-maroon/80 leading-relaxed">
              Host a private 7-player or 15-player room, share your TFI room code, and race through the exact same movies &amp; songs in real time!
            </p>
          </div>
          <Link to="/rooms" className="btn-poster-maroon text-xl px-7 py-3 w-full md:w-auto shrink-0">
            Create / Join Room
          </Link>
        </article>
      </section>

      {/* MIX YOUR CINEMA STRIP */}
      <section className="max-w-6xl mx-auto px-4 pb-10">
        <div className="bg-maroon text-cream border-4 border-poster-red rounded-3xl p-6 sm:p-8 shadow-poster flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-block px-3 py-0.5 rounded-full bg-poster-red text-off-white text-xs font-bold uppercase tracking-widest">
              Mix Your Cinema
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-off-white">
              Want Devotional &amp; Mythological Classics Too?
            </h2>
            <p className="text-sm text-cream/85 leading-relaxed">
              By default, games stick to mainstream Telugu entertainers. Flip the filter on anytime to include timeless devotional &amp; mythological masterpieces like <strong>Sri Rama Rajyam</strong> and <strong>Annamayya</strong>.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setIncludeDevotional(!includeDevotional)}
              aria-pressed={includeDevotional}
              className={`min-h-[48px] px-5 py-2.5 rounded-xl border-[3px] font-display text-xl tracking-wider transition-colors ${
                includeDevotional
                  ? 'bg-success-green border-off-white text-off-white'
                  : 'bg-cream border-poster-red text-maroon hover:bg-off-white'
              }`}
            >
              {includeDevotional ? 'Devotional Mix: ON' : 'Devotional Mix: OFF'}
            </button>
            <span className="text-xs text-cream/75 text-center sm:text-right">
              Saved automatically for your next game
            </span>
          </div>
        </div>
      </section>

      {/* LEADERBOARD TEASER (TOP 5) */}
      <section className="max-w-6xl mx-auto px-4 pb-6">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-poster-red">
                Box Office Toppers
              </span>
              <h2 className="font-display text-3xl sm:text-4xl text-maroon">
                Top 5 TFI Banisalu
              </h2>
            </div>
            <Link to="/leaderboard" className="btn-poster-cream text-base">
              See full leaderboard
            </Link>
          </div>

          {lbLoading ? (
            <div className="py-6 text-center text-sm font-medium text-maroon/75">
              Waking up the theatre, please wait...
            </div>
          ) : lbError ? (
            <div className="p-4 rounded-xl bg-cream border-2 border-maroon text-sm text-maroon">
              {lbError}
            </div>
          ) : topPlayers.length === 0 ? (
            <div className="p-5 rounded-xl bg-cream/70 border-2 border-maroon/40 text-center text-sm text-maroon/80">
              No scores on the board yet — login with Google and claim the #1 spot!
            </div>
          ) : (
            <ol className="divide-y-2 divide-maroon/15">
              {topPlayers.map((player, index) => (
                <li
                  key={`${player.username}-${index}`}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl border-2 border-maroon font-display text-xl flex items-center justify-center shrink-0 ${
                        index === 0
                          ? 'bg-poster-red text-off-white'
                          : 'bg-cream text-maroon'
                      }`}
                    >
                      #{index + 1}
                    </span>
                    <span className="font-bold text-maroon truncate">{player.username}</span>
                  </div>
                  <span className="font-display text-2xl text-poster-red shrink-0">
                    {player.points} pts
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
