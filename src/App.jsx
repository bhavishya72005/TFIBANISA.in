import React, { useState, useEffect } from 'react';
import { Routes, Route, useParams, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import GameSettings from './pages/GameSettings.jsx';
import RoomCreate from './pages/RoomCreate.jsx';
import RoomLobby from './pages/RoomLobby.jsx';
import RoomGame from './pages/RoomGame.jsx';
import RoomResults from './pages/RoomResults.jsx';
import FillBlanks from './games/FillBlanks.jsx';
import LetterRush from './games/LetterRush.jsx';
import SongRush from './games/SongRush.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.js';
import { useSettings } from './hooks/useSettings.js';
import { useRoom, getStoredGuestName } from './hooks/useRoom.js';
import { formatRoomCode } from './lib/rooms.js';

function PlayGameRoute() {
  const { gameType } = useParams();
  const [started, setStarted] = useState(false);
  const {
    includeDevotional,
    letterRushMinutes,
    setIncludeDevotional,
    setLetterRushMinutes,
  } = useSettings();

  // Reset to pre-game settings whenever switching between games
  useEffect(() => {
    setStarted(false);
  }, [gameType]);

  if (!started) {
    return (
      <GameSettings
        gameType={gameType}
        includeDevotional={includeDevotional}
        onToggleDevotional={setIncludeDevotional}
        letterRushMinutes={letterRushMinutes}
        onChangeMinutes={setLetterRushMinutes}
        onStartGame={() => setStarted(true)}
      />
    );
  }

  if (gameType === 'blanks') {
    return (
      <FillBlanks
        includeDevotional={includeDevotional}
        onToggleDevotional={setIncludeDevotional}
        onBackToSettings={() => setStarted(false)}
      />
    );
  }

  if (gameType === 'letter_rush') {
    return (
      <LetterRush
        includeDevotional={includeDevotional}
        onToggleDevotional={setIncludeDevotional}
        letterRushMinutes={letterRushMinutes}
        onChangeMinutes={setLetterRushMinutes}
        onBackToSettings={() => setStarted(false)}
      />
    );
  }

  if (gameType === 'song_rush') {
    return (
      <SongRush
        includeDevotional={includeDevotional}
        onToggleDevotional={setIncludeDevotional}
        onBackToSettings={() => setStarted(false)}
      />
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
      <h1 className="font-display text-4xl text-maroon">Game Not Found</h1>
      <Link to="/games" className="btn-poster-red">
        Back to Games
      </Link>
    </div>
  );
}

function RoomRoute() {
  const { code } = useParams();
  const { user, profile, loading } = useAuth();
  const room = useRoom(code, {
    authUser: user,
    authProfile: profile,
    authLoading: loading,
  });
  const [nameInput, setNameInput] = useState(() => getStoredGuestName());
  const [nameError, setNameError] = useState('');

  if (room.connectionStatus === 'connecting') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-display text-4xl text-maroon">Entering Room...</p>
        <p className="text-sm text-maroon/75">Connecting to live theatre channel</p>
      </section>
    );
  }

  if (room.connectionStatus === 'not_found') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-poster-red">Room Not Found</h1>
          <p className="text-sm text-maroon/80">
            No active room matches that code. Double-check the 6 characters or create a new room!
          </p>
          <Link to="/rooms" className="btn-poster-red">
            Back to Rooms
          </Link>
        </div>
      </section>
    );
  }

  if (room.connectionStatus === 'full') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-poster-red">Room Full</h1>
          <p className="text-sm text-maroon/80">
            All {room.capacity} seats in {formatRoomCode(room.code)} are already taken.
          </p>
          <Link to="/rooms" className="btn-poster-red">
            Create or Join Another Room
          </Link>
        </div>
      </section>
    );
  }

  if (room.connectionStatus === 'locked') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-poster-red">Room Locked</h1>
          <p className="text-sm text-maroon/80">
            This match has already started! Late joiners cannot enter mid-race.
          </p>
          <Link to="/rooms" className="btn-poster-red">
            Back to Rooms
          </Link>
        </div>
      </section>
    );
  }

  if (room.connectionStatus === 'closed') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-maroon">Room Closed</h1>
          <p className="text-sm text-maroon/80">
            {room.closeReason === 'timeout'
              ? 'This room closed automatically after 30 minutes of waiting in the lobby.'
              : 'The host closed this room.'}
          </p>
          <Link to="/rooms" className="btn-poster-red">
            Back to Rooms
          </Link>
        </div>
      </section>
    );
  }

  if (room.connectionStatus === 'error') {
    return (
      <section className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
          <h1 className="font-display text-4xl text-maroon">Waking up the theatre...</h1>
          <p className="text-sm text-maroon/80">
            Could not connect to Supabase Realtime. Check your connection or environment variables.
          </p>
          <Link to="/rooms" className="btn-poster-red">
            Back to Rooms
          </Link>
        </div>
      </section>
    );
  }

  if (room.connectionStatus === 'needs_name') {
    const handleNameSubmit = (e) => {
      e.preventDefault();
      if (!nameInput.trim()) {
        setNameError('Please enter your display name to join!');
        return;
      }
      room.submitGuestNameAndJoin(nameInput);
    };

    return (
      <section className="max-w-md mx-auto px-4 py-12">
        <form
          onSubmit={handleNameSubmit}
          className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster-lg space-y-5 text-center"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-widest">
            Room {formatRoomCode(room.code)}
          </span>
          <h1 className="font-display text-4xl text-maroon">What&apos;s Your Name, Banisa?</h1>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              setNameError('');
            }}
            maxLength={20}
            placeholder="Enter display name..."
            autoFocus
            className="w-full min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream text-maroon font-medium focus:bg-off-white"
          />
          {nameError && <p className="text-xs font-semibold text-error-red">{nameError}</p>}
          <button type="submit" className="btn-poster-red w-full text-2xl">
            Enter Lobby
          </button>
        </form>
      </section>
    );
  }

  if (room.phase === 'results') {
    return <RoomResults room={room} />;
  }

  if (room.phase === 'countdown' || room.phase === 'playing' || room.phase === 'waiting_results') {
    return <RoomGame room={room} />;
  }

  return <RoomLobby room={room} />;
}

function NotFound() {
  return (
    <section className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster space-y-4">
        <h1 className="font-display text-5xl text-poster-red">404 • Show Cancelled!</h1>
        <p className="text-sm text-maroon/80">
          This reel doesn&apos;t exist. Head back to the main theatre!
        </p>
        <Link to="/" className="btn-poster-red">
          Back Home
        </Link>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-cream text-maroon">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/games" element={<GameSettings />} />
            <Route path="/play/:gameType" element={<PlayGameRoute />} />
            <Route path="/rooms" element={<RoomCreate />} />
            <Route path="/room/:code" element={<RoomRoute />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
