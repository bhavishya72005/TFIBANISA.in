import React, { useState } from 'react';
import { reportMissingAnswer } from '../lib/gameData.js';
import { useAuth } from '../hooks/useAuth.js';

export default function ReportButton({ gameType, answerGiven, movieId, note = '' }) {
  const { user } = useAuth();
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  if (!answerGiven) return null;

  const handleReport = async () => {
    if (status === 'sending' || status === 'sent') return;
    setStatus('sending');
    try {
      await reportMissingAnswer({
        userId: user?.id || null,
        gameType,
        answerGiven,
        movieId,
        note,
      });
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'sent') {
    return (
      <span className="text-xs font-semibold text-success-green">
        Reported! Thanks macha, we&apos;ll check this alias.
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleReport}
      disabled={status === 'sending'}
      className="min-h-[44px] px-3 py-1.5 rounded-xl border-2 border-maroon/40 bg-cream text-xs font-bold text-maroon hover:border-maroon hover:bg-off-white transition-colors"
    >
      {status === 'sending'
        ? 'Reporting...'
        : status === 'error'
          ? 'Retry Report my answer'
          : 'Report my answer'}
    </button>
  );
}
