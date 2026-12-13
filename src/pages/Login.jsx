import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { isSupabaseConfigured, getFriendlyErrorMessage } from '../lib/supabase.js';

export default function Login() {
  const { isAuthenticated, loading, signInWithGoogle, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState(null);

  if (!loading && isAuthenticated) {
    return <Navigate to="/profile" replace />;
  }

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(getFriendlyErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster-lg text-center space-y-6">
        <Logo compact={false} showTagline={false} className="scale-75 -my-4" />

        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-5xl text-maroon">
            Join the Banisa Adda
          </h1>
          <p className="text-sm text-maroon/80">
            Sign in with Google to save your game points, track your streak, and battle for #1 on the leaderboard.
          </p>
        </div>

        {(localError || authError) && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-error-red/10 border-2 border-error-red text-sm font-medium text-maroon"
          >
            {localError || authError}
          </div>
        )}

        {!isSupabaseConfigured && (
          <div className="p-3.5 rounded-xl bg-cream border-2 border-maroon text-xs text-maroon">
            Supabase environment variables are not configured yet. Check README.md to connect your project.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting || !isSupabaseConfigured}
          className="btn-poster-red w-full text-xl py-3"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
          </svg>
          {submitting ? 'Opening Google Theatre...' : 'Continue with Google'}
        </button>

        <div className="pt-2 border-t-2 border-maroon/15 space-y-3">
          <p className="text-xs text-maroon/70">
            Only your email and Google display name (editable as a username) are stored. No spam, ever.
          </p>
          <Link to="/games" className="btn-poster-cream w-full text-base">
            Play as Guest Instead
          </Link>
        </div>
      </div>
    </section>
  );
}
