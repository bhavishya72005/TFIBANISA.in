import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function GuestBanner({ className = '' }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading || isAuthenticated) return null;

  return (
    <div
      className={`bg-maroon text-cream border-[3px] border-poster-red rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-poster-sm ${className}`}
      role="region"
      aria-label="Guest notice"
    >
      <div className="flex items-center gap-2.5 text-sm">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-poster-red text-off-white font-bold">
          !
        </span>
        <span className="font-medium">
          Playing as guest. <strong>Login to save your points</strong> and climb the leaderboard!
        </span>
      </div>
      <Link
        to="/login"
        className="min-h-[44px] inline-flex items-center px-4 py-1.5 rounded-xl bg-poster-red border-2 border-cream font-display text-lg tracking-wider text-off-white hover:bg-[#a32922]"
      >
        Login
      </Link>
    </div>
  );
}
