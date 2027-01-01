import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameView } from './components/GameView';
import { LobbyView } from './components/LobbyView';
import { auth, googleProvider } from './firebase/config';
import {
  createOnlineRoom,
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

function getInitialRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room') || '';
  return room.trim().toUpperCase().slice(0, 8);
}

function MonopolyApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeRooms, setActiveRooms] = useState<MonopolyGameState[]>([]);
  const [onlineRoomCode, setOnlineRoomCode] = useState<string | null>(null);
  const [onlineState, setOnlineState] = useState<MonopolyGameState | null>(null);
  const [localState, setLocalState] = useState<MonopolyGameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastRemoteToastRef = useRef<string | null>(null);
  const [initialRoomCode] = useState<string>(getInitialRoomParam);

  const pushToast = useCallback((msg: string, tone: 'emerald' | 'amber' | 'rose' = 'emerald') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, msg, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setActiveRooms([]);
      return;
    }
    listMyActiveRooms()
      .then((rooms) => setActiveRooms(rooms))
      .catch(() => setActiveRooms([]));
  }, [authReady, user, onlineRoomCode]);

  useEffect(() => {
    if (!authReady || !user || !onlineRoomCode) return;
    const unsub = subscribeToOnlineRoom(
      onlineRoomCode,
      (room) => {
        if (!room) {
          pushToast('Room was closed by the host.', 'amber');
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
    return unsub;
  }, [authReady, user, onlineRoomCode, pushToast]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('Signed in with Google.', 'emerald');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Sign-in cancelled.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setOnlineRoomCode(null);
    setOnlineState(null);
    await signOut(auth);
  };

  const handleCreateOnlineRoom = async (name: string, token: TokenOption, rules: HouseRules) => {
    setBusy(true);
    try {
      const code = await createOnlineRoom(name, token, rules);
      setOnlineRoomCode(code);
      pushToast(`Created room ${code}.`, 'emerald');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create room.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinOnlineRoom = async (code: string, name: string, token: TokenOption) => {
    setBusy(true);
    try {
      await joinOnlineRoom(code, name, token, TOKENS);
      setOnlineRoomCode(code.trim().toUpperCase());
      pushToast(`Joined room ${code.toUpperCase()}.`, 'emerald');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not join room.', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const handleStartLocalGame = (players: PlayerState[], rules: HouseRules) => {
    setLocalState(createGameState('LOCAL', players, rules, 'playing'));
  };

  const handleUpdateState = useCallback(
    (next: MonopolyGameState) => {
      if (localState) {
        setLocalState(next);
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
    setLocalState(null);
    setOnlineRoomCode(null);
    setOnlineState(null);
  };

  const activeGame = localState || (onlineState && onlineState.status !== 'waiting' ? onlineState : null);
  const waitingRoom = !localState && onlineState && onlineState.status === 'waiting' ? onlineState : null;

  return (
    <>
      {/* Live Toast Feed */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-1.5 w-[92%] max-w-md pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold text-center shadow-xl ${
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
          busy={busy}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onSignOut={() => void handleSignOut()}
          onCreateOnlineRoom={(n, t, r) => void handleCreateOnlineRoom(n, t, r)}
          onJoinOnlineRoom={(c, n, t) => void handleJoinOnlineRoom(c, n, t)}
          onRejoinOnlineRoom={(c) => setOnlineRoomCode(c)}
          onStartOnlineRoom={() => {
            if (waitingRoom) void startOnlineRoom(waitingRoom);
          }}
          onLeaveWaitingRoom={() => {
            if (waitingRoom) {
              void leaveWaitingRoom(waitingRoom).then(() => {
                setOnlineRoomCode(null);
                setOnlineState(null);
              });
            }
          }}
          onStartLocalGame={handleStartLocalGame}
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
