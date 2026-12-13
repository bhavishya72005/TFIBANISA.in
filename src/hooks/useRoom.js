import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import {
  DEFAULT_ROOM_SETTINGS,
  LOBBY_TIMEOUT_MS,
  SCORE_THROTTLE_MS,
  RESULTS_GRACE_MS,
  normalizeRoomCode,
  isValidRoomCode,
  canStartRoom,
  deduplicateDisplayNames,
  sortRoomResults,
} from '../lib/rooms.js';

function getSessionPlayerId(code) {
  const key = `tfibanisa_room_pid_${code}`;
  try {
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `p_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getStoredGuestName() {
  try {
    return window.sessionStorage.getItem('tfibanisa_room_guest_name') || '';
  } catch {
    return '';
  }
}

export function setStoredGuestName(name) {
  try {
    window.sessionStorage.setItem('tfibanisa_room_guest_name', name);
  } catch {
    // ignore storage errors
  }
}

export function savePendingRoomCreate(code, { capacity, settings }) {
  try {
    window.sessionStorage.setItem(
      `tfibanisa_room_creator_${code}`,
      JSON.stringify({
        capacity,
        settings,
        lobbyCreatedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

function readPendingRoomCreate(code) {
  try {
    const raw = window.sessionStorage.getItem(`tfibanisa_room_creator_${code}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearPendingRoomCreate(code) {
  try {
    window.sessionStorage.removeItem(`tfibanisa_room_creator_${code}`);
  } catch {
    // ignore
  }
}

function readRoomSessionBackup(code) {
  try {
    const raw = window.sessionStorage.getItem(`tfibanisa_room_state_${code}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeRoomSessionBackup(code, data) {
  try {
    window.sessionStorage.setItem(`tfibanisa_room_state_${code}`, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function clearRoomSessionBackup(code) {
  try {
    window.sessionStorage.removeItem(`tfibanisa_room_state_${code}`);
  } catch {
    // ignore
  }
}

/**
 * Single-channel Supabase Realtime hook for TFIBANISA.in Rooms.
 * Uses Presence for live player tracking + host failover, and Broadcast for
 * settings, game start (seed + startAtMs), throttled score_update, final_result,
 * play_again, and close_room.
 */
export function useRoom(rawCode, { authUser, authProfile, authLoading }) {
  const code = normalizeRoomCode(rawCode);
  const playerId = useMemo(() => (code ? getSessionPlayerId(code) : ''), [code]);

  const [connectionStatus, setConnectionStatus] = useState('connecting');
  // connecting | needs_name | ready | not_found | full | locked | closed | error
  const [closeReason, setCloseReason] = useState(null);
  const [phase, setPhase] = useState('lobby'); // lobby | countdown | playing | waiting_results | results
  const [capacity, setCapacity] = useState(7);
  const [settings, setSettings] = useState(DEFAULT_ROOM_SETTINGS);
  const [players, setPlayers] = useState([]);
  const [hostId, setHostId] = useState(null);
  const [seed, setSeed] = useState(null);
  const [startAtMs, setStartAtMs] = useState(null);
  const [rosterSnapshot, setRosterSnapshot] = useState([]);
  const [liveScores, setLiveScores] = useState({});
  const [finalResults, setFinalResults] = useState({});
  const [localFinished, setLocalFinished] = useState(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState(null);

  const [guestNameInput, setGuestNameInput] = useState(() => getStoredGuestName());
  const [isReady, setIsReady] = useState(true);

  const channelRef = useRef(null);
  const hasTrackedRef = useRef(false);
  const myJoinedAtRef = useRef(null);
  const hostMetaRef = useRef({
    capacity: 7,
    settings: DEFAULT_ROOM_SETTINGS,
    phase: 'lobby',
    seed: null,
    startAtMs: null,
    lobbyCreatedAt: Date.now(),
    rosterSnapshot: [],
  });
  const phaseRef = useRef('lobby');
  const playersRef = useRef([]);
  const rosterRef = useRef([]);
  const finalResultsRef = useRef({});
  const liveScoresRef = useRef({});
  const lastScoreSentAtRef = useRef(0);
  const throttleTimerRef = useRef(null);
  const pendingScoreRef = useRef(null);
  const graceTimerRef = useRef(null);
  const graceIntervalRef = useRef(null);
  const lobbyTimeoutRef = useRef(null);
  const discoveryTimerRef = useRef(null);
  const connectionStatusRef = useRef('connecting');

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    connectionStatusRef.current = connectionStatus;
  }, [connectionStatus]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    rosterRef.current = rosterSnapshot;
  }, [rosterSnapshot]);

  useEffect(() => {
    finalResultsRef.current = finalResults;
  }, [finalResults]);

  useEffect(() => {
    liveScoresRef.current = liveScores;
  }, [liveScores]);

  const resolvedName = useMemo(() => {
    if (authUser) {
      return (
        authProfile?.username ||
        authUser.user_metadata?.full_name ||
        authUser.email?.split('@')[0] ||
        'Banisa'
      );
    }
    return guestNameInput.trim();
  }, [authUser, authProfile, guestNameInput]);

  const isHost = Boolean(hostId && playerId && hostId === playerId);

  const trackSelf = useCallback(
    async ({ name, readyState, asHostMeta = null }) => {
      const ch = channelRef.current;
      if (!ch) return;
      if (!myJoinedAtRef.current) {
        myJoinedAtRef.current = Date.now();
      }
      hasTrackedRef.current = true;
      await ch.track({
        playerId,
        rawName: name,
        joinedAt: myJoinedAtRef.current,
        ready: readyState,
        hostMeta: asHostMeta,
      });
    },
    [playerId]
  );

  const startGraceWaitForResults = useCallback(() => {
    if (phaseRef.current === 'results' || graceTimerRef.current) return;
    setPhase('waiting_results');
    phaseRef.current = 'waiting_results';

    const roster = rosterRef.current;
    const activeIds = new Set(playersRef.current.map((p) => p.playerId));
    const missingActive = roster.filter(
      (p) => activeIds.has(p.playerId) && !finalResultsRef.current[p.playerId]
    );

    if (missingActive.length === 0) {
      setGraceSecondsLeft(0);
      setPhase('results');
      phaseRef.current = 'results';
      return;
    }

    const deadline = Date.now() + RESULTS_GRACE_MS;
    setGraceSecondsLeft(Math.ceil(RESULTS_GRACE_MS / 1000));

    graceIntervalRef.current = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setGraceSecondsLeft(left);
    }, 250);

    graceTimerRef.current = window.setTimeout(() => {
      if (graceIntervalRef.current) {
        window.clearInterval(graceIntervalRef.current);
        graceIntervalRef.current = null;
      }
      graceTimerRef.current = null;
      setGraceSecondsLeft(0);
      setPhase('results');
      phaseRef.current = 'results';
    }, RESULTS_GRACE_MS);
  }, []);

  // Check if all active roster players have finished when finalResults updates
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'waiting_results') return;
    const roster = rosterRef.current;
    if (roster.length === 0) return;

    const activeIds = new Set(players.map((p) => p.playerId));
    const activeRoster = roster.filter((p) => activeIds.has(p.playerId));
    if (activeRoster.length === 0) return;

    const allActiveDone = activeRoster.every((p) => Boolean(finalResults[p.playerId]));
    if (allActiveDone) {
      if (graceTimerRef.current) {
        window.clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
      if (graceIntervalRef.current) {
        window.clearInterval(graceIntervalRef.current);
        graceIntervalRef.current = null;
      }
      setPhase('results');
      phaseRef.current = 'results';
    }
  }, [finalResults, players, phase]);

  // Main channel subscription
  useEffect(() => {
    if (authLoading) return undefined;

    if (!isSupabaseConfigured) {
      setConnectionStatus('error');
      return undefined;
    }

    if (!isValidRoomCode(code)) {
      setConnectionStatus('not_found');
      return undefined;
    }

    const pendingCreate = readPendingRoomCreate(code);
    const backup = readRoomSessionBackup(code);

    if (pendingCreate) {
      hostMetaRef.current = {
        capacity: pendingCreate.capacity,
        settings: pendingCreate.settings,
        phase: 'lobby',
        seed: null,
        startAtMs: null,
        lobbyCreatedAt: pendingCreate.lobbyCreatedAt || Date.now(),
        rosterSnapshot: [],
      };
      setCapacity(pendingCreate.capacity);
      setSettings(pendingCreate.settings);
      if (backup?.joinedAt) {
        myJoinedAtRef.current = backup.joinedAt;
      }
    } else if (backup) {
      myJoinedAtRef.current = backup.joinedAt;
      if (backup.phase && backup.phase !== 'lobby') {
        hostMetaRef.current = {
          capacity: backup.capacity || 7,
          settings: backup.settings || DEFAULT_ROOM_SETTINGS,
          phase: backup.phase,
          seed: backup.seed,
          startAtMs: backup.startAtMs,
          lobbyCreatedAt: Date.now(),
          rosterSnapshot: backup.rosterSnapshot || [],
        };
      }
    }

    const channel = supabase.channel(`room:${code}`, {
      config: {
        presence: { key: playerId },
        broadcast: { self: true },
      },
    });
    channelRef.current = channel;

    const handlePresenceSync = () => {
      const state = channel.presenceState();
      const rawPeers = [];
      for (const [key, presences] of Object.entries(state)) {
        if (!Array.isArray(presences) || presences.length === 0) continue;
        // Take the most recent presence entry for that key
        const latest = presences[presences.length - 1];
        rawPeers.push({
          ...latest,
          presenceKey: key,
        });
      }

      // Sort deterministically by join time then playerId
      rawPeers.sort((a, b) => {
        const jDiff = (a.joinedAt || 0) - (b.joinedAt || 0);
        if (jDiff !== 0) return jDiff;
        return String(a.playerId).localeCompare(String(b.playerId));
      });

      const deduped = deduplicateDisplayNames(rawPeers);
      setPlayers(deduped);

      if (deduped.length === 0) {
        return;
      }

      // Room exists — cancel "not found" discovery timeout
      if (discoveryTimerRef.current) {
        window.clearTimeout(discoveryTimerRef.current);
        discoveryTimerRef.current = null;
      }

      const currentHost = deduped[0];
      setHostId(currentHost.playerId);

      // Extract authoritative hostMeta from whichever peer holds it (preferring currentHost)
      const metaSource =
        currentHost.hostMeta || deduped.find((p) => p.hostMeta)?.hostMeta || null;

      if (metaSource) {
        hostMetaRef.current = metaSource;
        setCapacity(metaSource.capacity);
        setSettings(metaSource.settings);

        if (metaSource.phase && metaSource.phase !== 'lobby' && phaseRef.current === 'lobby') {
          setSeed(metaSource.seed);
          setStartAtMs(metaSource.startAtMs);
          if (Array.isArray(metaSource.rosterSnapshot) && metaSource.rosterSnapshot.length > 0) {
            setRosterSnapshot(metaSource.rosterSnapshot);
          }
          const now = Date.now();
          if (metaSource.startAtMs && now < metaSource.startAtMs) {
            setPhase('countdown');
          } else {
            setPhase('playing');
          }
        }
      }

      const activeMeta = metaSource || hostMetaRef.current;

      // Host failover: if I am now the earliest joined peer and my presence lacks hostMeta, publish it!
      if (
        hasTrackedRef.current &&
        currentHost.playerId === playerId &&
        !currentHost.hostMeta
      ) {
        channel.track({
          playerId,
          rawName: resolvedName || guestNameInput || 'Host',
          joinedAt: myJoinedAtRef.current,
          ready: true,
          hostMeta: activeMeta,
        });
      }

      // Race-condition capacity check: if I joined over capacity, untrack immediately
      if (hasTrackedRef.current) {
        const myIdx = deduped.findIndex((p) => p.playerId === playerId);
        if (myIdx >= activeMeta.capacity && activeMeta.phase === 'lobby') {
          hasTrackedRef.current = false;
          channel.untrack();
          setConnectionStatus('full');
          return;
        }
      }

      // Handle discovery for someone opening /room/CODE who hasn't tracked yet
      if (!hasTrackedRef.current && !pendingCreate) {
        const wasInGame = Boolean(backup && backup.joinedAt);
        if (activeMeta.phase !== 'lobby' && !wasInGame) {
          setConnectionStatus('locked');
          return;
        }
        if (deduped.length >= activeMeta.capacity && !wasInGame) {
          setConnectionStatus('full');
          return;
        }

        const autoName = authUser
          ? authProfile?.username ||
            authUser.user_metadata?.full_name ||
            authUser.email?.split('@')[0] ||
            'Banisa'
          : getStoredGuestName().trim();

        if (autoName) {
          setConnectionStatus('ready');
          trackSelf({ name: autoName, readyState: true });
        } else {
          setConnectionStatus('needs_name');
        }
      }
    };

    channel
      .on('presence', { event: 'sync' }, handlePresenceSync)
      .on('broadcast', { event: 'settings' }, ({ payload }) => {
        if (!payload) return;
        if (payload.capacity) setCapacity(payload.capacity);
        if (payload.settings) setSettings(payload.settings);
        hostMetaRef.current = {
          ...hostMetaRef.current,
          capacity: payload.capacity ?? hostMetaRef.current.capacity,
          settings: payload.settings ?? hostMetaRef.current.settings,
        };
      })
      .on('broadcast', { event: 'start' }, ({ payload }) => {
        if (!payload) return;
        const nextSeed = payload.seed;
        const nextStartAt = payload.startAtMs;
        const nextSettings = payload.settings || hostMetaRef.current.settings;
        const nextCapacity = payload.capacity || hostMetaRef.current.capacity;
        const nextRoster = payload.roster || playersRef.current;

        hostMetaRef.current = {
          ...hostMetaRef.current,
          phase: 'playing',
          seed: nextSeed,
          startAtMs: nextStartAt,
          settings: nextSettings,
          capacity: nextCapacity,
          rosterSnapshot: nextRoster,
        };

        setSettings(nextSettings);
        setCapacity(nextCapacity);
        setSeed(nextSeed);
        setStartAtMs(nextStartAt);
        setRosterSnapshot(nextRoster);
        setLiveScores({});
        setFinalResults({});
        setLocalFinished(false);
        setGraceSecondsLeft(null);
        setPhase(Date.now() < nextStartAt ? 'countdown' : 'playing');

        writeRoomSessionBackup(code, {
          joinedAt: myJoinedAtRef.current,
          phase: 'playing',
          seed: nextSeed,
          startAtMs: nextStartAt,
          settings: nextSettings,
          capacity: nextCapacity,
          rosterSnapshot: nextRoster,
        });
      })
      .on('broadcast', { event: 'score_update' }, ({ payload }) => {
        if (!payload?.playerId) return;
        setLiveScores((prev) => ({
          ...prev,
          [payload.playerId]: {
            playerId: payload.playerId,
            name: payload.name,
            score: payload.score,
            correctCount: payload.correctCount,
          },
        }));
      })
      .on('broadcast', { event: 'final_result' }, ({ payload }) => {
        if (!payload?.playerId) return;
        setFinalResults((prev) => ({
          ...prev,
          [payload.playerId]: {
            playerId: payload.playerId,
            name: payload.name,
            score: payload.score,
            correctCount: payload.correctCount,
            finishedAtMs: payload.finishedAtMs,
          },
        }));
        setLiveScores((prev) => ({
          ...prev,
          [payload.playerId]: {
            playerId: payload.playerId,
            name: payload.name,
            score: payload.score,
            correctCount: payload.correctCount,
          },
        }));
      })
      .on('broadcast', { event: 'play_again' }, ({ payload }) => {
        if (graceTimerRef.current) {
          window.clearTimeout(graceTimerRef.current);
          graceTimerRef.current = null;
        }
        if (graceIntervalRef.current) {
          window.clearInterval(graceIntervalRef.current);
          graceIntervalRef.current = null;
        }
        const nextSettings = payload?.settings || hostMetaRef.current.settings;
        const nextCapacity = payload?.capacity || hostMetaRef.current.capacity;
        hostMetaRef.current = {
          ...hostMetaRef.current,
          phase: 'lobby',
          seed: null,
          startAtMs: null,
          lobbyCreatedAt: Date.now(),
          settings: nextSettings,
          capacity: nextCapacity,
          rosterSnapshot: [],
        };
        setPhase('lobby');
        setSeed(null);
        setStartAtMs(null);
        setRosterSnapshot([]);
        setLiveScores({});
        setFinalResults({});
        setLocalFinished(false);
        setGraceSecondsLeft(null);
        writeRoomSessionBackup(code, {
          joinedAt: myJoinedAtRef.current,
          phase: 'lobby',
        });
      })
      .on('broadcast', { event: 'close_room' }, ({ payload }) => {
        clearPendingRoomCreate(code);
        clearRoomSessionBackup(code);
        setCloseReason(payload?.reason || 'host_closed');
        setConnectionStatus('closed');
        hasTrackedRef.current = false;
        channel.untrack();
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          if (pendingCreate) {
            const creatorName =
              (authUser
                ? authProfile?.username ||
                  authUser.user_metadata?.full_name ||
                  authUser.email?.split('@')[0]
                : getStoredGuestName()) || 'Host';

            if (!authUser && !getStoredGuestName().trim()) {
              setConnectionStatus('needs_name');
            } else {
              setConnectionStatus('ready');
              await trackSelf({
                name: creatorName,
                readyState: true,
                asHostMeta: hostMetaRef.current,
              });
            }
          } else {
            // Non-creator waits briefly for Presence sync to discover room
            discoveryTimerRef.current = window.setTimeout(() => {
              if (playersRef.current.length === 0 && connectionStatusRef.current === 'connecting') {
                setConnectionStatus('not_found');
              }
            }, 2600);
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionStatus('error');
        }
      });

    return () => {
      if (discoveryTimerRef.current) window.clearTimeout(discoveryTimerRef.current);
      if (throttleTimerRef.current) window.clearTimeout(throttleTimerRef.current);
      if (graceTimerRef.current) window.clearTimeout(graceTimerRef.current);
      if (graceIntervalRef.current) window.clearInterval(graceIntervalRef.current);
      if (lobbyTimeoutRef.current) window.clearTimeout(lobbyTimeoutRef.current);
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
      hasTrackedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, playerId, authLoading]);

  // 30-minute lobby safety valve (host broadcasts close_room)
  useEffect(() => {
    if (!isHost || phase !== 'lobby' || connectionStatus !== 'ready') return undefined;
    const createdAt = hostMetaRef.current.lobbyCreatedAt || Date.now();
    const remaining = Math.max(1000, createdAt + LOBBY_TIMEOUT_MS - Date.now());

    lobbyTimeoutRef.current = window.setTimeout(() => {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'close_room',
        payload: { reason: 'timeout' },
      });
    }, remaining);

    return () => {
      if (lobbyTimeoutRef.current) {
        window.clearTimeout(lobbyTimeoutRef.current);
        lobbyTimeoutRef.current = null;
      }
    };
  }, [isHost, phase, connectionStatus]);

  // Keep sessionStorage backup updated with joinedAt for smooth page refreshes
  useEffect(() => {
    if (connectionStatus === 'ready' && myJoinedAtRef.current) {
      writeRoomSessionBackup(code, {
        joinedAt: myJoinedAtRef.current,
        phase,
        seed,
        startAtMs,
        settings,
        capacity,
        rosterSnapshot,
      });
    }
  }, [code, connectionStatus, phase, seed, startAtMs, settings, capacity, rosterSnapshot]);

  // Actions
  const submitGuestNameAndJoin = useCallback(
    async (name) => {
      const trimmed = (name || '').trim().slice(0, 20);
      if (!trimmed) return;
      setStoredGuestName(trimmed);
      setGuestNameInput(trimmed);
      setConnectionStatus('ready');

      const pendingCreate = readPendingRoomCreate(code);
      await trackSelf({
        name: trimmed,
        readyState: true,
        asHostMeta: pendingCreate ? hostMetaRef.current : null,
      });
    },
    [code, trackSelf]
  );

  const toggleReady = useCallback(async () => {
    const nextReady = !isReady;
    setIsReady(nextReady);
    const me = playersRef.current.find((p) => p.playerId === playerId);
    await trackSelf({
      name: me?.rawName || resolvedName || 'Banisa',
      readyState: nextReady,
      asHostMeta: isHost ? hostMetaRef.current : null,
    });
  }, [isReady, playerId, resolvedName, isHost, trackSelf]);

  const updateRoomSettings = useCallback(
    async (nextSettings, nextCapacity = capacity) => {
      if (!isHost || phaseRef.current !== 'lobby') return;
      const mergedSettings = { ...settings, ...nextSettings };
      hostMetaRef.current = {
        ...hostMetaRef.current,
        settings: mergedSettings,
        capacity: nextCapacity,
      };
      setSettings(mergedSettings);
      setCapacity(nextCapacity);

      const me = playersRef.current.find((p) => p.playerId === playerId);
      await trackSelf({
        name: me?.rawName || resolvedName || 'Host',
        readyState: isReady,
        asHostMeta: hostMetaRef.current,
      });

      await channelRef.current?.send({
        type: 'broadcast',
        event: 'settings',
        payload: { settings: mergedSettings, capacity: nextCapacity },
      });
    },
    [isHost, capacity, settings, playerId, resolvedName, isReady, trackSelf]
  );

  const startGame = useCallback(async () => {
    if (!isHost || !canStartRoom(playersRef.current.length, capacity)) return;

    const newSeed = Math.floor(Math.random() * 2147483647) + 1;
    // 4.5s future timestamp gives 3, 2, 1, Go! synchronized countdown across clients
    const newStartAtMs = Date.now() + 4500;
    const roster = playersRef.current.map((p) => ({
      playerId: p.playerId,
      name: p.name,
    }));

    hostMetaRef.current = {
      ...hostMetaRef.current,
      phase: 'playing',
      seed: newSeed,
      startAtMs: newStartAtMs,
      rosterSnapshot: roster,
    };

    const me = playersRef.current.find((p) => p.playerId === playerId);
    await trackSelf({
      name: me?.rawName || resolvedName || 'Host',
      readyState: true,
      asHostMeta: hostMetaRef.current,
    });

    await channelRef.current?.send({
      type: 'broadcast',
      event: 'start',
      payload: {
        seed: newSeed,
        startAtMs: newStartAtMs,
        settings,
        capacity,
        roster,
      },
    });
  }, [isHost, capacity, settings, playerId, resolvedName, trackSelf]);

  // Throttled score update (at most once every 4 seconds)
  const sendScoreUpdate = useCallback(
    ({ score, correctCount }) => {
      const me = playersRef.current.find((p) => p.playerId === playerId);
      const displayName = me?.name || resolvedName || 'Banisa';
      const payload = { playerId, name: displayName, score, correctCount };
      pendingScoreRef.current = payload;

      const elapsed = Date.now() - lastScoreSentAtRef.current;
      if (elapsed >= SCORE_THROTTLE_MS) {
        lastScoreSentAtRef.current = Date.now();
        pendingScoreRef.current = null;
        channelRef.current?.send({
          type: 'broadcast',
          event: 'score_update',
          payload,
        });
      } else if (!throttleTimerRef.current) {
        throttleTimerRef.current = window.setTimeout(() => {
          throttleTimerRef.current = null;
          if (pendingScoreRef.current && phaseRef.current === 'playing') {
            lastScoreSentAtRef.current = Date.now();
            const toSend = pendingScoreRef.current;
            pendingScoreRef.current = null;
            channelRef.current?.send({
              type: 'broadcast',
              event: 'score_update',
              payload: toSend,
            });
          }
        }, SCORE_THROTTLE_MS - elapsed);
      }
    },
    [playerId, resolvedName]
  );

  // One final result broadcast when local player finishes
  const sendFinalResult = useCallback(
    async ({ score, correctCount, finishedAtMs }) => {
      if (localFinished) return;
      setLocalFinished(true);
      if (throttleTimerRef.current) {
        window.clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }

      const me = playersRef.current.find((p) => p.playerId === playerId);
      const displayName = me?.name || resolvedName || 'Banisa';
      const payload = {
        playerId,
        name: displayName,
        score,
        correctCount,
        finishedAtMs: finishedAtMs || Date.now(),
      };

      await channelRef.current?.send({
        type: 'broadcast',
        event: 'final_result',
        payload,
      });
    },
    [localFinished, playerId, resolvedName]
  );

  const playAgain = useCallback(async () => {
    if (!isHost) return;
    hostMetaRef.current = {
      ...hostMetaRef.current,
      phase: 'lobby',
      seed: null,
      startAtMs: null,
      lobbyCreatedAt: Date.now(),
      rosterSnapshot: [],
    };
    const me = playersRef.current.find((p) => p.playerId === playerId);
    await trackSelf({
      name: me?.rawName || resolvedName || 'Host',
      readyState: true,
      asHostMeta: hostMetaRef.current,
    });
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'play_again',
      payload: { settings, capacity },
    });
  }, [isHost, settings, capacity, playerId, resolvedName, trackSelf]);

  const closeRoom = useCallback(async () => {
    if (!isHost) return;
    clearPendingRoomCreate(code);
    clearRoomSessionBackup(code);
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'close_room',
      payload: { reason: 'host_closed' },
    });
  }, [isHost, code]);

  const leaveRoom = useCallback(() => {
    clearPendingRoomCreate(code);
    clearRoomSessionBackup(code);
    hasTrackedRef.current = false;
    channelRef.current?.untrack();
  }, [code]);

  // Combined ranked standings for Results page (marking missing players as "left")
  const rankedResults = useMemo(() => {
    const activeIds = new Set(players.map((p) => p.playerId));
    const baseList = rosterSnapshot.length > 0 ? rosterSnapshot : players;

    const merged = baseList.map((member) => {
      const fin = finalResults[member.playerId];
      if (fin) {
        return {
          ...fin,
          left: false,
        };
      }
      const last = liveScores[member.playerId];
      return {
        playerId: member.playerId,
        name: member.name,
        score: last?.score ?? 0,
        correctCount: last?.correctCount ?? 0,
        finishedAtMs: Number.MAX_SAFE_INTEGER,
        left: true,
        stillConnected: activeIds.has(member.playerId),
      };
    });

    return sortRoomResults(merged);
  }, [rosterSnapshot, players, finalResults, liveScores]);

  const finishedCount = Object.keys(finalResults).length;

  return {
    code,
    playerId,
    connectionStatus,
    closeReason,
    phase,
    setPhase,
    capacity,
    settings,
    players,
    hostId,
    isHost,
    isReady,
    seed,
    startAtMs,
    rosterSnapshot,
    liveScores,
    finalResults,
    finishedCount,
    localFinished,
    graceSecondsLeft,
    rankedResults,
    submitGuestNameAndJoin,
    toggleReady,
    updateRoomSettings,
    startGame,
    sendScoreUpdate,
    sendFinalResult,
    startGraceWaitForResults,
    playAgain,
    closeRoom,
    leaveRoom,
  };
}
