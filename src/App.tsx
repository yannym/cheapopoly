import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameView } from './components/GameView';
import { LobbyView } from './components/LobbyView';
import { auth, googleProvider } from './firebase/config';
import {
  createOnlineRoom,
  fetchOnlineRoomOnce,
  joinOnlineRoom,
  leaveWaitingRoom,
  listMyActiveRooms,
  startOnlineRoom,
  subscribeToOnlineRoom,
  syncOnlineMove,
} from './firebase/rooms';
import { TOKENS } from './game/constants';
import { createGameState } from './game/engine';
import { HouseRules, MonopolyGameState, PlayerState, TokenOption } from './game/types';

interface ToastItem {
  id: string;
  msg: string;
  tone: 'emerald' | 'amber' | 'rose';
}

const LOCAL_SAVE_KEY = 'monopoly_local_game_v1';
const PENDING_ROOM_KEY = 'monopoly_pending_room_v1';

function activeRoomKey(uid: string) {
  return `monopoly_active_room_${uid}`;
}

function getInitialRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room') || '';
  return room.trim().toUpperCase().slice(0, 8);
}

function syncRoomUrlParam(code: string | null) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set('room', code);
  } else {
    url.searchParams.delete('room');
  }
  window.history.replaceState({}, '', url.toString());
}

function loadSavedLocalGame(): MonopolyGameState | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MonopolyGameState;
    return parsed && parsed.status === 'playing' ? parsed : null;
  } catch {
    return null;
  }
}

function MonopolyApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeRooms, setActiveRooms] = useState<MonopolyGameState[]>([]);
  const [onlineRoomCode, setOnlineRoomCode] = useState<string | null>(null);
  const [onlineState, setOnlineState] = useState<MonopolyGameState | null>(null);
  const [localState, setLocalState] = useState<MonopolyGameState | null>(null);
  const [savedLocalGame, setSavedLocalGame] = useState<MonopolyGameState | null>(loadSavedLocalGame);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastRemoteToastRef = useRef<string | null>(null);
  const autoAttemptedRef = useRef<string | null>(null);
  const [initialRoomCode] = useState<string>(() => {
    const urlRoom = getInitialRoomParam();
    if (urlRoom && typeof window !== 'undefined') {
      window.sessionStorage.setItem(PENDING_ROOM_KEY, urlRoom);
      return urlRoom;
    }
    return (typeof window !== 'undefined' && window.sessionStorage.getItem(PENDING_ROOM_KEY)) || '';
  });

  const pushToast = useCallback((msg: string, tone: 'emerald' | 'amber' | 'rose' = 'emerald') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, msg, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch(() => {});
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Auto-rejoin persisted room or auto-join ?room=CODE immediately upon sign-in
  useEffect(() => {
    if (!authReady || !user || onlineRoomCode || localState) return;
    const urlRoom = getInitialRoomParam();
    const pendingRoom = window.sessionStorage.getItem(PENDING_ROOM_KEY) || '';
    const savedRoom = window.localStorage.getItem(activeRoomKey(user.uid)) || '';
    const targetRoom = urlRoom || pendingRoom || savedRoom;

    if (!targetRoom || autoAttemptedRef.current === `${user.uid}:${targetRoom}`) return;
    autoAttemptedRef.current = `${user.uid}:${targetRoom}`;

    const displayName = user.displayName?.split(' ')[0] || 'Player';
    setBusy(true);
    joinOnlineRoom(targetRoom, displayName, TOKENS[0], TOKENS)
      .then(() => {
        window.sessionStorage.removeItem(PENDING_ROOM_KEY);
        window.localStorage.setItem(activeRoomKey(user.uid), targetRoom);
        syncRoomUrlParam(targetRoom);
        setOnlineRoomCode(targetRoom);
      })
      .catch(() => {
        // If a stale room code cannot be joined, clear saved state silently so lobby stays usable
        if (savedRoom === targetRoom) {
          window.localStorage.removeItem(activeRoomKey(user.uid));
        }
        window.sessionStorage.removeItem(PENDING_ROOM_KEY);
      })
      .finally(() => setBusy(false));
  }, [authReady, user, onlineRoomCode, localState]);

  useEffect(() => {
    if (!authReady || !user) {
      setActiveRooms([]);
      return;
    }
    listMyActiveRooms()
      .then((rooms) => setActiveRooms(rooms))
      .catch(() => setActiveRooms([]));
  }, [authReady, user, onlineRoomCode]);

  // Real-time Firestore subscription + iOS wake-from-idle resync
  useEffect(() => {
    if (!authReady || !user || !onlineRoomCode) return;
    const unsub = subscribeToOnlineRoom(
      onlineRoomCode,
      (room) => {
        if (!room) {
          pushToast('Room was closed by the host.', 'amber');
          window.localStorage.removeItem(activeRoomKey(user.uid));
          syncRoomUrlParam(null);
          setOnlineRoomCode(null);
          setOnlineState(null);
          return;
        }
        setOnlineState(room);
        if (room.lastToast && room.lastToast.id !== lastRemoteToastRef.current) {
          lastRemoteToastRef.current = room.lastToast.id;
          pushToast(room.lastToast.msg, 'emerald');
        }
      },
      (err) => {
        pushToast(err.message || 'Room sync error.', 'rose');
      }
    );

    const handleWakeSync = () => {
      if (document.visibilityState === 'visible') {
        void fetchOnlineRoomOnce(onlineRoomCode)
          .then((fresh) => {
            if (fresh) setOnlineState(fresh);
          })
          .catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleWakeSync);
    window.addEventListener('pageshow', handleWakeSync);
    window.addEventListener('online', handleWakeSync);

    return () => {
      unsub();
      document.removeEventListener('visibilitychange', handleWakeSync);
      window.removeEventListener('pageshow', handleWakeSync);
      window.removeEventListener('online', handleWakeSync);
    };
  }, [authReady, user, onlineRoomCode, pushToast]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('Signed in with Google.', 'emerald');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      pushToast(err instanceof Error ? err.message : 'Sign-in cancelled.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (user) {
      window.localStorage.removeItem(activeRoomKey(user.uid));
    }
    syncRoomUrlParam(null);
    setOnlineRoomCode(null);
    setOnlineState(null);
    await signOut(auth);
  };

  const handleCreateOnlineRoom = async (name: string, token: TokenOption, rules: HouseRules) => {
    if (!user) return;
    setBusy(true);
    try {
      const code = await createOnlineRoom(name, token, rules);
      window.localStorage.setItem(activeRoomKey(user.uid), code);
      syncRoomUrlParam(code);
      setOnlineRoomCode(code);
      pushToast(`Created room ${code}.`, 'emerald');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create room.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinOnlineRoom = async (rawCode: string, name: string, token: TokenOption) => {
    if (!user) return;
    const code = rawCode.trim().toUpperCase();
    setBusy(true);
    try {
      await joinOnlineRoom(code, name, token, TOKENS);
      window.localStorage.setItem(activeRoomKey(user.uid), code);
      syncRoomUrlParam(code);
      setOnlineRoomCode(code);
      pushToast(`Joined room ${code}.`, 'emerald');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not join room.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleStartLocalGame = (players: PlayerState[], rules: HouseRules) => {
    const fresh = createGameState('LOCAL', players, rules, 'playing');
    window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(fresh));
    setSavedLocalGame(fresh);
    setLocalState(fresh);
  };

  const handleUpdateState = useCallback(
    (next: MonopolyGameState) => {
      if (localState) {
        setLocalState(next);
        if (next.status === 'finished') {
          window.localStorage.removeItem(LOCAL_SAVE_KEY);
          setSavedLocalGame(null);
        } else {
          window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(next));
          setSavedLocalGame(next);
        }
        return;
      }
      if (onlineRoomCode) {
        setOnlineState(next);
        void syncOnlineMove(next).catch((err) => {
          pushToast(err instanceof Error ? err.message : 'Sync failed.', 'rose');
        });
      }
    },
    [localState, onlineRoomCode, pushToast]
  );

  const handleExitGame = () => {
    if (localState) {
      setLocalState(null);
      return;
    }
    if (user) {
      window.localStorage.removeItem(activeRoomKey(user.uid));
    }
    syncRoomUrlParam(null);
    setOnlineRoomCode(null);
    setOnlineState(null);
  };

  const activeGame = localState || (onlineState && onlineState.status !== 'waiting' ? onlineState : null);
  const waitingRoom = !localState && onlineState && onlineState.status === 'waiting' ? onlineState : null;

  return (
    <>
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-1.5 w-[90%] max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-pop-in px-3.5 py-2 rounded-xl border text-xs font-bold text-center shadow-xl ${
              t.tone === 'amber'
                ? 'bg-amber-400 border-amber-200 text-slate-950'
                : t.tone === 'rose'
                ? 'bg-rose-600 border-rose-300 text-white'
                : 'bg-emerald-600 border-emerald-300 text-white'
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>

      {activeGame ? (
        <GameView
          state={activeGame}
          currentUserId={localState ? '' : user?.uid || ''}
          isLocalMode={Boolean(localState)}
          onUpdateState={handleUpdateState}
          onExitGame={handleExitGame}
          onNotify={pushToast}
        />
      ) : (
        <LobbyView
          authReady={authReady}
          user={user}
          initialRoomCode={initialRoomCode}
          activeRooms={activeRooms}
          waitingRoom={waitingRoom}
          savedLocalGame={savedLocalGame}
          busy={busy}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onSignOut={() => void handleSignOut()}
          onCreateOnlineRoom={(n, t, r) => void handleCreateOnlineRoom(n, t, r)}
          onJoinOnlineRoom={(c, n, t) => void handleJoinOnlineRoom(c, n, t)}
          onRejoinOnlineRoom={(c) => {
            if (user) window.localStorage.setItem(activeRoomKey(user.uid), c);
            syncRoomUrlParam(c);
            setOnlineRoomCode(c);
          }}
          onStartOnlineRoom={() => {
            if (waitingRoom) void startOnlineRoom(waitingRoom);
          }}
          onLeaveWaitingRoom={() => {
            if (waitingRoom) {
              void leaveWaitingRoom(waitingRoom).then(() => {
                if (user) window.localStorage.removeItem(activeRoomKey(user.uid));
                syncRoomUrlParam(null);
                setOnlineRoomCode(null);
                setOnlineState(null);
              });
            }
          }}
          onStartLocalGame={handleStartLocalGame}
          onResumeLocalGame={() => {
            if (savedLocalGame) setLocalState(savedLocalGame);
          }}
          onDiscardLocalGame={() => {
            window.localStorage.removeItem(LOCAL_SAVE_KEY);
            setSavedLocalGame(null);
          }}
          onNotify={pushToast}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MonopolyApp />
    </ErrorBoundary>
  );
}
