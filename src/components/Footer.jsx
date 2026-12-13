import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-maroon text-cream border-t-4 border-poster-red mt-12">
      {/* Perforated film-strip border */}
      <div className="h-2.5 w-full film-strip-edge opacity-80" aria-hidden="true" />

      <div className="max-w-6xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-3 items-start">
        <div>
          <p className="font-display text-2xl tracking-wider text-off-white">
            TFIBANISA.in
          </p>
          <p className="text-sm text-cream/85 mt-1 leading-relaxed">
            TFI BANISALA ADDA — A fast, free Telugu cinema guessing playground built for movie buffs on mobile and desktop.
          </p>
        </div>

        <div className="flex flex-col gap-2 text-sm">
          <span className="font-display text-lg tracking-wider text-off-white">
            Quick Links
          </span>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/games" className="underline underline-offset-4 hover:text-off-white">
              Play Games
            </Link>
            <Link to="/leaderboard" className="underline underline-offset-4 hover:text-off-white">
              Leaderboard
            </Link>
            <a
              href="https://github.com/YOUR_USERNAME/tfibanisa-in"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-off-white"
            >
              GitHub Repo (Open Source • MIT)
            </a>
          </div>
        </div>

        <div className="text-sm text-cream/85 space-y-2">
          <p className="font-semibold text-off-white">
            Made with love for Telugu cinema fans
          </p>
          <p className="text-xs leading-relaxed text-cream/75">
            Privacy note: When you sign in with Google, only your email (for authentication) and username are stored. No movie posters, stills, or copyrighted audio are used on this site.
          </p>
        </div>
      </div>
    </footer>
  );
}
