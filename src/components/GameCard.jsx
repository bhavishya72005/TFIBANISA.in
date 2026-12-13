import React from 'react';
import { Link } from 'react-router-dom';

function GameIcon({ type }) {
  if (type === 'blanks') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 text-poster-red" aria-hidden="true">
        <rect x="6" y="14" width="52" height="38" rx="6" fill="#4A0D0D" />
        <path d="M8 22h48" stroke="#F3DDB5" strokeWidth="3" />
        <rect x="13" y="31" width="9" height="12" rx="2" fill="#F3DDB5" />
        <rect x="27" y="31" width="9" height="12" rx="2" fill="#B8322A" />
        <rect x="41" y="31" width="9" height="12" rx="2" fill="#F3DDB5" />
      </svg>
    );
  }
  if (type === 'letter_rush') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
        <rect x="6" y="12" width="16" height="24" rx="4" fill="#4A0D0D" />
        <rect x="24" y="18" width="16" height="24" rx="4" fill="#B8322A" stroke="#4A0D0D" strokeWidth="2.5" />
        <rect x="42" y="12" width="16" height="24" rx="4" fill="#4A0D0D" />
        <text x="14" y="30" textAnchor="middle" fill="#F3DDB5" fontFamily="Bebas Neue, sans-serif" fontSize="16">M</text>
        <text x="32" y="36" textAnchor="middle" fill="#FFF8EC" fontFamily="Bebas Neue, sans-serif" fontSize="16">H</text>
        <text x="50" y="30" textAnchor="middle" fill="#F3DDB5" fontFamily="Bebas Neue, sans-serif" fontSize="16">H</text>
        <path d="M12 50h40" stroke="#4A0D0D" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
      <circle cx="24" cy="44" r="10" fill="#4A0D0D" />
      <circle cx="46" cy="38" r="10" fill="#B8322A" stroke="#4A0D0D" strokeWidth="2.5" />
      <path d="M31 42V16l22-6v26" fill="none" stroke="#4A0D0D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function GameCard({ gameKey, title, badge, description, to }) {
  return (
    <article className="bg-off-white border-4 border-maroon rounded-2xl p-5 shadow-poster flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="p-2.5 rounded-xl bg-cream border-2 border-maroon">
            <GameIcon type={gameKey} />
          </div>
          {badge && (
            <span className="px-2.5 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-wider">
              {badge}
            </span>
          )}
        </div>
        <div>
          <h3 className="font-display text-3xl text-maroon leading-none">{title}</h3>
          <p className="text-sm text-maroon/80 mt-2 leading-relaxed">{description}</p>
        </div>
      </div>

      <Link to={to} className="btn-poster-red w-full">
        Play {title}
      </Link>
    </article>
  );
}
