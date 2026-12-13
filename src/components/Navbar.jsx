import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, profile } = useAuth();

  const navLinkClass = ({ isActive }) =>
    `min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg font-display text-xl tracking-wider transition-colors ${
      isActive
        ? 'bg-poster-red text-off-white'
        : 'text-cream hover:bg-cream/10 hover:text-off-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-maroon border-b-4 border-poster-red shadow-md">
      <nav
        className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4"
        aria-label="Main navigation"
      >
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="focus-visible:outline-cream rounded-lg"
          aria-label="TFIBANISA.in Home"
        >
          <Logo compact showTagline={false} />
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-2">
          <NavLink to="/games" className={navLinkClass}>
            Games
          </NavLink>
          <NavLink to="/rooms" className={navLinkClass}>
            Rooms
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            Leaderboard
          </NavLink>
          {isAuthenticated ? (
            <NavLink to="/profile" className={navLinkClass}>
              {profile?.username || 'Profile'}
              {typeof profile?.total_points === 'number' && (
                <span className="ml-2 px-2 py-0.5 text-sm rounded-full bg-cream text-maroon font-sans font-bold">
                  {profile.total_points} pts
                </span>
              )}
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl bg-poster-red border-2 border-cream font-display text-xl tracking-wider text-off-white hover:bg-[#a32922] transition-colors"
            >
              Login
            </NavLink>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border-2 border-cream/50 text-cream hover:bg-cream/10"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden bg-maroon border-t border-cream/20 px-4 py-3 flex flex-col gap-2"
        >
          <NavLink
            to="/games"
            className={navLinkClass}
            onClick={() => setMenuOpen(false)}
          >
            Games
          </NavLink>
          <NavLink
            to="/rooms"
            className={navLinkClass}
            onClick={() => setMenuOpen(false)}
          >
            Rooms
          </NavLink>
          <NavLink
            to="/leaderboard"
            className={navLinkClass}
            onClick={() => setMenuOpen(false)}
          >
            Leaderboard
          </NavLink>
          {isAuthenticated ? (
            <NavLink
              to="/profile"
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Profile ({profile?.username || 'Banisa'} • {profile?.total_points ?? 0} pts)
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-poster-red border-2 border-cream font-display text-xl tracking-wider text-off-white"
              onClick={() => setMenuOpen(false)}
            >
              Login with Google
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
