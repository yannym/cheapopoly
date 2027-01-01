import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Copy, LogIn, LogOut, Plus, Trash2, Users } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { DEFAULT_RULES, TOKENS } from '../game/constants';
import { HouseRules, MonopolyGameState, PlayerState, TokenOption } from '../game/types';
import { PixelToken } from './PixelToken';

interface LocalSetupPlayer {
  name: string;
  token: TokenOption;
  isBot: boolean;
}

interface Props {
  authReady: boolean;
  user: User | null;
  initialRoomCode: string;
  activeRooms: MonopolyGameState[];
  waitingRoom: MonopolyGameState | null;
  savedLocalGame: MonopolyGameState | null;
  busy: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onCreateOnlineRoom: (name: string, token: TokenOption, rules: HouseRules) => void;
  onJoinOnlineRoom: (code: string, name: string, token: TokenOption) => void;
  onRejoinOnlineRoom: (code: string) => void;
  onStartOnlineRoom: () => void;
  onLeaveWaitingRoom: () => void;
  onStartLocalGame: (players: PlayerState[], rules: HouseRules) => void;
  onResumeLocalGame: () => void;
  onDiscardLocalGame: () => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'rose') => void;
}

export const LobbyView: React.FC<Props> = ({
  authReady,
  user,
  initialRoomCode,
  activeRooms,
  waitingRoom,
  savedLocalGame,
  busy,
  onGoogleSignIn,
  onSignOut,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onRejoinOnlineRoom,
  onStartOnlineRoom,
  onLeaveWaitingRoom,
  onStartLocalGame,
  onResumeLocalGame,
  onDiscardLocalGame,
  onNotify,
}) => {
  const [mode, setMode] = useState<'online' | 'local'>(initialRoomCode || user ? 'online' : 'local');
  const [playerName, setPlayerName] = useState(user?.displayName?.split(' ')[0] || 'Player 1');
  const [selectedToken, setSelectedToken] = useState<TokenOption>(TOKENS[0]);
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [rules, setRules] = useState<HouseRules>(DEFAULT_RULES);

  useEffect(() => {
    if (user?.displayName) {
      setPlayerName((prev) => (prev === 'Player 1' ? user.displayName!.split(' ')[0] : prev));
    }
  }, [user]);

  useEffect(() => {
    if (initialRoomCode) {
      setMode('online');
      setJoinCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  const [localPlayers, setLocalPlayers] = useState<LocalSetupPlayer[]>([
    { name: 'You', token: TOKENS[0], isBot: false },
    { name: 'Bot Banker', token: TOKENS[1], isBot: true },
    { name: 'Bot Tycoon', token: TOKENS[2], isBot: true },
  ]);

  const addLocalPlayer = () => {
    if (localPlayers.length >= 6) return;
    const used = new Set(localPlayers.map((p) => p.token.id));
    const nextToken = TOKENS.find((t) => !used.has(t.id)) || TOKENS[localPlayers.length % TOKENS.length];
    setLocalPlayers([
      ...localPlayers,
      { name: `Player ${localPlayers.length + 1}`, token: nextToken, isBot: true },
    ]);
  };

  const removeLocalPlayer = (idx: number) => {
    if (localPlayers.length <= 2) return;
    setLocalPlayers(localPlayers.filter((_, i) => i !== idx));
  };

  const handleLaunchLocal = () => {
    const players: PlayerState[] = localPlayers.map((lp, idx) => ({
      id: `local-${idx + 1}`,
      name: lp.name.trim() || `Player ${idx + 1}`,
      token: lp.token.id,
      emoji: lp.token.emoji,
      color: lp.token.color,
      isBot: lp.isBot,
      cash: rules.startingCash,
      position: 0,
      inJail: false,
      jailTurns: 0,
      goojfCards: 0,
      bankrupt: false,
    }));
    onStartLocalGame(players, rules);
  };

  const copyInvite = async (code: string) => {
    const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      onNotify(`Invite link for room ${code} copied.`, 'amber');
    } catch {
      onNotify(`Share code: ${code}`, 'amber');
    }
  };

  if (waitingRoom) {
    const isHost = user?.uid === waitingRoom.hostId;
    return (
      <div className="relative min-h-dvh bg-[#0b141a] flex items-center justify-center p-4 sm:p-8 overflow-hidden">
        <img
          src={GAME_ASSETS.tableWalnut}
          alt="32-bit dark walnut tabletop"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-35 pixelated"
        />
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,44,36,0.34),rgba(7,14,19,0.88))]" />

        <div className="relative z-10 animate-pop-in w-full max-w-lg liquid-glass-strong rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-400">Online Waiting Room</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Room <span className="font-mono-num text-amber-300">{waitingRoom.code}</span>
              </h1>
            </div>
            <button
              type="button"
              onClick={() => void copyInvite(waitingRoom.code)}
              className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-2 border border-white/15 shrink-0"
            >
              <Copy className="w-4 h-4" />
              Copy Link
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Players ({waitingRoom.players.length}/6)</span>
              <span>Starting Cash: ${waitingRoom.rules.startingCash}</span>
            </div>
            <div className="divide-y divide-white/10 bg-black/35 border border-white/10 rounded-xl">
              {waitingRoom.players.map((p) => (
                <div key={p.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <PixelToken tokenId={p.token} color={p.color} className="w-6 h-6 shrink-0" />
                    <div className="text-sm font-bold text-white">
                      {p.name}
                      {p.id === waitingRoom.hostId && (
                        <span className="text-xs text-amber-300 font-semibold"> · Host</span>
                      )}
                      {p.id === user?.uid && (
                        <span className="text-xs text-emerald-400 font-semibold"> · You</span>
                      )}
                    </div>
                  </div>
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {isHost ? (
              <button
                type="button"
                disabled={busy || waitingRoom.players.length < 2}
                onClick={onStartOnlineRoom}
                className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm rounded-xl transition-colors"
              >
                {waitingRoom.players.length < 2
                  ? 'Waiting for at least 1 more player...'
                  : 'Start Match'}
              </button>
            ) : (
              <p className="text-sm text-center text-slate-300 py-2">
                Waiting for the host to start the match...
              </p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={onLeaveWaitingRoom}
              className="w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl transition-colors"
            >
              {isHost ? 'Close Room' : 'Leave Room'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh bg-[#0b141a] text-slate-100 flex flex-col">
      <img
        src={GAME_ASSETS.tableWalnut}
        alt="32-bit dark walnut tabletop"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-35 pixelated"
      />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(16,44,36,0.34),rgba(7,14,19,0.88))]" />

      <header className="relative z-10 liquid-glass border-x-0 border-t-0">
        <div className="px-4 sm:px-8 h-14 flex items-center justify-between max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-300/40 bg-emerald-950 shrink-0">
              <img
                src={GAME_ASSETS.trophyCrest}
                alt="Monopoly 32-bit golden crest"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pixelated"
              />
            </div>
            <span className="font-display text-lg sm:text-2xl font-black tracking-tight text-white whitespace-nowrap shrink-0">
              Monopoly Tabletop
            </span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-100 flex items-center gap-2 border border-white/15 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={!authReady || busy}
                onClick={onGoogleSignIn}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-4 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Intro & House Rules */}
        <section className="lg:col-span-5 space-y-4">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-black text-white leading-tight text-balance">
              Classic Real Estate Trading, Anywhere.
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Play live online rooms across iPhone, Android, and desktop, or pass-and-play against smart AI opponents offline. Matches persist automatically even if players leave or go idle.
            </p>
          </div>

          {savedLocalGame && savedLocalGame.status === 'playing' && (
            <div className="liquid-glass border-emerald-400/50 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-emerald-300">Saved Local Match</div>
                <div className="text-xs text-slate-200 mt-0.5">
                  {savedLocalGame.players.filter((p) => !p.bankrupt).length} active players
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onDiscardLocalGame}
                  className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={onResumeLocalGame}
                  className="min-h-[38px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Resume
                </button>
              </div>
            </div>
          )}

          <div className="liquid-glass rounded-2xl p-4 space-y-2.5">
            <h2 className="font-display text-base font-bold text-white">Table House Rules</h2>
            <label className="flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-200 cursor-pointer min-h-[32px]">
              <span>Property Auctions on Decline</span>
              <input
                type="checkbox"
                checked={rules.auctionsEnabled}
                onChange={(e) => setRules({ ...rules, auctionsEnabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-200 cursor-pointer min-h-[32px]">
              <span>Free Parking Tax Jackpot</span>
              <input
                type="checkbox"
                checked={rules.freeParkingJackpot}
                onChange={(e) => setRules({ ...rules, freeParkingJackpot: e.target.checked })}
                className="w-4 h-4 accent-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-200 cursor-pointer min-h-[32px]">
              <span>Double Cash ($400) Landing on GO</span>
              <input
                type="checkbox"
                checked={rules.doubleOnGo}
                onChange={(e) => setRules({ ...rules, doubleOnGo: e.target.checked })}
                className="w-4 h-4 accent-emerald-500"
              />
            </label>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs sm:text-sm text-slate-200">Starting Cash</span>
              <select
                value={rules.startingCash}
                onChange={(e) => setRules({ ...rules, startingCash: Number(e.target.value) })}
                className="bg-[#0b141a] border border-slate-700 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-mono-num text-white"
              >
                <option value={1000}>$1,000</option>
                <option value={1500}>$1,500</option>
                <option value={2000}>$2,000</option>
              </select>
            </div>
          </div>
        </section>

        {/* Right: Mode Switcher */}
        <section className="lg:col-span-7 liquid-glass rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-black/35 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setMode('local')}
              className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                mode === 'local' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Local &amp; AI Bots
            </button>
            <button
              type="button"
              onClick={() => setMode('online')}
              className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                mode === 'online' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Online Multiplayer
            </button>
          </div>

          {mode === 'local' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Table Roster ({localPlayers.length}/6)
                </span>
                {localPlayers.length < 6 && (
                  <button
                    type="button"
                    onClick={addLocalPlayer}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Seat
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {localPlayers.map((lp, idx) => (
                  <div
                    key={idx}
                    className="bg-black/30 border border-white/10 rounded-xl p-2 flex flex-wrap sm:flex-nowrap items-center gap-2"
                  >
                    <PixelToken tokenId={lp.token.id} color={lp.token.color} className="w-5 h-5 shrink-0 ml-1" />
                    <select
                      value={lp.token.id}
                      onChange={(e) => {
                        const tok = TOKENS.find((t) => t.id === e.target.value) || TOKENS[0];
                        const copy = [...localPlayers];
                        copy[idx] = { ...copy[idx], token: tok };
                        setLocalPlayers(copy);
                      }}
                      className="min-h-[40px] bg-slate-900/90 border border-white/15 rounded-lg px-2 text-xs font-semibold text-white"
                      aria-label={`Select token for player ${idx + 1}`}
                    >
                      {TOKENS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      maxLength={18}
                      value={lp.name}
                      onChange={(e) => {
                        const copy = [...localPlayers];
                        copy[idx] = { ...copy[idx], name: e.target.value };
                        setLocalPlayers(copy);
                      }}
                      placeholder={`Player ${idx + 1}`}
                      className="flex-1 min-w-[110px] min-h-[40px] bg-slate-900 border border-slate-700 rounded-lg px-3 text-sm text-white"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        const copy = [...localPlayers];
                        copy[idx] = { ...copy[idx], isBot: !copy[idx].isBot };
                        setLocalPlayers(copy);
                      }}
                      className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border whitespace-nowrap ${
                        lp.isBot
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                          : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      }`}
                    >
                      {lp.isBot ? 'AI Bot' : 'Human'}
                    </button>

                    {localPlayers.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeLocalPlayer(idx)}
                        aria-label="Remove seat"
                        className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleLaunchLocal}
                className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl transition-colors"
              >
                Start Local Match
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {!authReady ? (
                <p className="text-sm text-slate-400 py-6 text-center">Connecting to multiplayer service...</p>
              ) : !user ? (
                <div className="bg-[#0b141a] border border-slate-800 rounded-xl p-6 text-center space-y-4">
                  <h3 className="font-display text-xl font-bold text-white">
                    {joinCode ? `Sign In to Join Room ${joinCode}` : 'Sign In for Online Rooms'}
                  </h3>
                  <p className="text-sm text-slate-300">
                    {joinCode
                      ? 'Continue with Google to automatically enter the room.'
                      : 'Sign in with Google to host private rooms, sync moves in real time across devices, and rejoin anytime.'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onGoogleSignIn}
                    className="min-h-[48px] px-6 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl inline-flex items-center gap-2"
                  >
                    <LogIn className="w-4 h-4" />
                    Continue with Google
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">Display Name</label>
                    <input
                      type="text"
                      maxLength={18}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[44px] bg-[#0b141a] border border-slate-700 rounded-xl px-3.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">Select Token</label>
                    <div className="grid grid-cols-4 gap-2">
                      {TOKENS.map((t) => {
                        const active = selectedToken.id === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedToken(t)}
                            className={`min-h-[54px] rounded-xl border flex flex-col items-center justify-center gap-1 p-1 transition-colors ${
                              active
                                ? 'bg-emerald-500/20 border-emerald-400 text-white'
                                : 'bg-black/30 border-white/10 text-slate-300 hover:border-white/30'
                            }`}
                          >
                            <PixelToken tokenId={t.id} color={t.color} className="w-5 h-5" />
                            <span className="text-[10px] font-medium truncate max-w-full">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onCreateOnlineRoom(playerName, selectedToken, rules)}
                      className="min-h-[48px] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm rounded-xl transition-colors"
                    >
                      Create Online Room
                    </button>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="CODE"
                        className="w-24 min-h-[48px] text-center font-mono-num font-bold uppercase tracking-widest bg-[#0b141a] border border-slate-700 rounded-xl text-sm text-white"
                      />
                      <button
                        type="button"
                        disabled={busy || joinCode.trim().length < 4}
                        onClick={() => onJoinOnlineRoom(joinCode, playerName, selectedToken)}
                        className="flex-1 min-h-[48px] bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm rounded-xl transition-colors"
                      >
                        Join Room
                      </button>
                    </div>
                  </div>

                  {activeRooms.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="text-xs font-semibold text-slate-400">Your Active Rooms</div>
                      <div className="space-y-1.5">
                        {activeRooms.map((r) => (
                          <div
                            key={r.code}
                            className="bg-[#0b141a] border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between"
                          >
                            <div className="text-xs">
                              <span className="font-mono-num font-bold text-amber-300">{r.code}</span>
                              <span className="text-slate-400"> · {r.players.length} players · {r.status}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRejoinOnlineRoom(r.code)}
                              className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                            >
                              Rejoin
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
