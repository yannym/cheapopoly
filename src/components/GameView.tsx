import React, { useEffect, useRef, useState } from 'react';
import { Copy, HelpCircle, Home, LogOut, ScrollText, Volume2, VolumeX } from 'lucide-react';
import { SPACES } from '../game/constants';
import {
  addLog,
  calculateNetWorth,
  cloneState,
  executeBotStep,
  getActivePlayer,
  getPlayerById,
  performAcceptTrade,
  performAuctionBid,
  performAuctionPass,
  performBankruptcy,
  performBuildHouse,
  performBuyProperty,
  performDeclineProperty,
  performEndTurn,
  performPayJailFine,
  performRollDice,
  performSellHouse,
  performToggleMortgage,
  performUseJailCard,
} from '../game/engine';
import { soundFx } from '../game/sound';
import { MonopolyGameState, TradeOffer } from '../game/types';
import { AuctionModal } from './AuctionModal';
import { MonopolyBoard } from './MonopolyBoard';
import { PropertyManagerModal } from './PropertyManagerModal';
import { SpaceDetailModal } from './SpaceDetailModal';
import { IncomingTradeModal, TradeBuilderModal } from './TradeModals';
import {
  BankruptModal,
  GameLogModal,
  HelpModal,
  JailModal,
  WinnerModal,
} from './UtilityModals';

interface Props {
  state: MonopolyGameState;
  currentUserId: string;
  isLocalMode: boolean;
  onUpdateState: (next: MonopolyGameState) => void;
  onExitGame: () => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'rose') => void;
}

interface CashDelta {
  id: string;
  delta: number;
}

export const GameView: React.FC<Props> = ({
  state,
  currentUserId,
  isLocalMode,
  onUpdateState,
  onExitGame,
  onNotify,
}) => {
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [showProps, setShowProps] = useState(false);
  const [showTrade, setShowTrade] = useState(false);
  const [showJail, setShowJail] = useState(false);
  const [showBankrupt, setShowBankrupt] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [diceRolling, setDiceRolling] = useState(false);
  const [muted, setMuted] = useState(soundFx.muted);

  // Animation states
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    state.players.forEach((p) => {
      map[p.id] = p.position;
    });
    return map;
  });
  const [steppingPlayerId, setSteppingPlayerId] = useState<string | null>(null);
  const [cashDeltas, setCashDeltas] = useState<Record<string, CashDelta>>({});
  const [idleSeconds, setIdleSeconds] = useState(0);

  const prevPositionsRef = useRef<Record<string, number>>({});
  const prevCashRef = useRef<Record<string, number>>({});
  const prevDiceKeyRef = useRef<string>('');
  const prevCardIdRef = useRef<string | null>(null);

  const activePlayer = getActivePlayer(state);
  const actorId = isLocalMode ? activePlayer?.id || '' : currentUserId;
  const actingPlayer = getPlayerById(state, actorId);
  const isMyTurn = Boolean(
    activePlayer &&
      !activePlayer.bankrupt &&
      (isLocalMode ? !activePlayer.isBot : activePlayer.id === currentUserId)
  );

  // Track idle time for online matches so players can skip an AFK player's turn after 60s
  useEffect(() => {
    setIdleSeconds(0);
    if (isLocalMode || state.status !== 'playing') return;
    const interval = window.setInterval(() => {
      setIdleSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isLocalMode, state.status, state.currentTurnIndex, state.turnPhase, state.log[0]?.id]);

  // Trigger dice animation whenever any player rolls (including remote moves)
  useEffect(() => {
    const diceKey = `${state.dice[0]}-${state.dice[1]}-${state.hasRolled}-${state.log[0]?.id || ''}`;
    if (prevDiceKeyRef.current && prevDiceKeyRef.current !== diceKey && state.hasRolled) {
      soundFx.roll();
      setDiceRolling(true);
      const t = window.setTimeout(() => setDiceRolling(false), 360);
      prevDiceKeyRef.current = diceKey;
      return () => window.clearTimeout(t);
    }
    prevDiceKeyRef.current = diceKey;
  }, [state.dice, state.hasRolled, state.log]);

  // Card reveal sound
  useEffect(() => {
    if (state.lastCard?.id && state.lastCard.id !== prevCardIdRef.current) {
      prevCardIdRef.current = state.lastCard.id;
      soundFx.card();
    }
  }, [state.lastCard]);

  // Floating cash deltas (+$200, -$150)
  useEffect(() => {
    const nextDeltas: Record<string, CashDelta> = {};
    let changed = false;
    for (const p of state.players) {
      const prev = prevCashRef.current[p.id];
      if (typeof prev === 'number' && prev !== p.cash) {
        nextDeltas[p.id] = { id: `${Date.now()}-${p.id}`, delta: p.cash - prev };
        changed = true;
      }
      prevCashRef.current[p.id] = p.cash;
    }
    if (changed) {
      setCashDeltas((curr) => ({ ...curr, ...nextDeltas }));
      const t = window.setTimeout(() => {
        setCashDeltas((curr) => {
          const copy = { ...curr };
          Object.keys(nextDeltas).forEach((pid) => {
            if (copy[pid]?.id === nextDeltas[pid].id) delete copy[pid];
          });
          return copy;
        });
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, [state.players]);

  // Step-by-step token hopping animation
  useEffect(() => {
    const timers: number[] = [];
    for (const p of state.players) {
      const prev = prevPositionsRef.current[p.id];
      if (typeof prev !== 'number') {
        prevPositionsRef.current[p.id] = p.position;
        setVisualPositions((v) => ({ ...v, [p.id]: p.position }));
        continue;
      }
      if (prev === p.position) continue;
      prevPositionsRef.current[p.id] = p.position;

      // Instant snap when sent to Jail
      if (p.inJail && p.position === 10) {
        soundFx.jail();
        setVisualPositions((v) => ({ ...v, [p.id]: 10 }));
        continue;
      }

      const forwardDist = (p.position - prev + 40) % 40;
      const backwardDist = (prev - p.position + 40) % 40;
      const steps: number[] = [];
      if (backwardDist > 0 && backwardDist <= 3) {
        for (let i = 1; i <= backwardDist; i++) steps.push((prev - i + 40) % 40);
      } else if (forwardDist > 0 && forwardDist <= 14) {
        for (let i = 1; i <= forwardDist; i++) steps.push((prev + i) % 40);
      } else {
        steps.push(p.position);
      }

      setSteppingPlayerId(p.id);
      steps.forEach((tileId, idx) => {
        const timer = window.setTimeout(() => {
          soundFx.step();
          setVisualPositions((v) => ({ ...v, [p.id]: tileId }));
          if (idx === steps.length - 1) {
            setSteppingPlayerId((curr) => (curr === p.id ? null : curr));
          }
        }, (idx + 1) * 110);
        timers.push(timer);
      });
    }
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [state.players]);

  // Automatic AI Bot execution in Local mode
  useEffect(() => {
    if (!isLocalMode || state.status !== 'playing') return;
    const isBotTurn =
      (state.turnPhase === 'auction' &&
        state.activeAuction &&
        getPlayerById(state, state.activeAuction.activeBidderId)?.isBot) ||
      (state.activeTrade && getPlayerById(state, state.activeTrade.toId)?.isBot) ||
      Boolean(activePlayer?.isBot);

    if (!isBotTurn) return;

    const timer = window.setTimeout(() => {
      const next = executeBotStep(state);
      if (next !== state) {
        onUpdateState(next);
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isLocalMode, state, activePlayer, onUpdateState]);

  useEffect(() => {
    if (state.status === 'finished') {
      soundFx.win();
    }
  }, [state.status]);

  const handleRoll = () => {
    if (!isMyTurn || state.turnPhase !== 'pre_roll' || !activePlayer) return;
    onUpdateState(performRollDice(state, activePlayer.id));
  };

  const handleBuy = () => {
    if (!isMyTurn || state.turnPhase !== 'action' || !activePlayer) return;
    soundFx.buy();
    onUpdateState(performBuyProperty(state, activePlayer.id));
  };

  const handleDecline = () => {
    if (!isMyTurn || state.turnPhase !== 'action' || !activePlayer) return;
    onUpdateState(performDeclineProperty(state, activePlayer.id));
  };

  const handleEndTurn = () => {
    if (!isMyTurn || state.turnPhase !== 'end_turn' || !activePlayer) return;
    onUpdateState(performEndTurn(state, activePlayer.id));
  };

  const handleSkipIdleTurn = () => {
    if (!activePlayer || isMyTurn || isLocalMode || idleSeconds < 60) return;
    const next = cloneState(state);
    next.turnPhase = 'end_turn';
    if (activePlayer.cash < 0) activePlayer.cash = 0;
    addLog(next, `${activePlayer.name}'s idle turn was passed.`);
    onUpdateState(performEndTurn(next, activePlayer.id));
  };

  // Keyboard shortcuts for desktop ergonomics
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        setSelectedSpaceId(null);
        setShowProps(false);
        setShowTrade(false);
        setShowJail(false);
        setShowBankrupt(false);
        setShowLog(false);
        setShowHelp(false);
      } else if ((e.key === ' ' || e.key.toLowerCase() === 'r') && isMyTurn && state.turnPhase === 'pre_roll') {
        e.preventDefault();
        handleRoll();
      } else if (e.key.toLowerCase() === 'b' && isMyTurn && state.turnPhase === 'action') {
        handleBuy();
      } else if (e.key.toLowerCase() === 'e' && isMyTurn && state.turnPhase === 'end_turn') {
        handleEndTurn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const currentSpace = activePlayer ? SPACES[activePlayer.position] : undefined;
  const creditorName = state.owedToId ? getPlayerById(state, state.owedToId)?.name : undefined;

  const copyRoomInvite = async () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${state.code}`;
    try {
      await navigator.clipboard.writeText(url);
      onNotify(`Room ${state.code} invite link copied.`, 'amber');
    } catch {
      onNotify(`Room code: ${state.code}`, 'amber');
    }
  };

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#0b141a] text-slate-100 flex flex-col">
      {/* Compact Header */}
      <header className="h-11 lg:h-12 shrink-0 bg-[#101c24] border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-display font-black text-sm sm:text-lg text-white whitespace-nowrap shrink-0">
            Monopoly
          </span>
          {!isLocalMode && (
            <button
              type="button"
              onClick={() => void copyRoomInvite()}
              className="text-xs font-mono-num font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Copy invite link"
            >
              {state.code}
              <Copy className="w-3 h-3" />
            </button>
          )}
          <span className="text-xs text-slate-400 truncate">
            {activePlayer ? `${activePlayer.emoji} ${activePlayer.name}'s Turn` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.muted = !muted;
              setMuted(!muted);
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowLog(true)}
            aria-label="Open activity log"
            className="lg:hidden min-w-[36px] min-h-[36px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            aria-label="Rules and shortcuts"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExitGame}
            aria-label="Exit to lobby"
            className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center gap-1 text-xs font-semibold text-slate-300"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Lobby</span>
          </button>
        </div>
      </header>

      {/* Mobile Player Strip */}
      <div className="lg:hidden h-12 shrink-0 flex items-center gap-1.5 overflow-x-auto px-2 bg-[#091015] border-b border-slate-800/80">
        {state.players.map((p) => {
          const isTurn = activePlayer?.id === p.id && !p.bankrupt;
          const propCount = Object.values(state.properties).filter((pr) => pr.owner === p.id).length;
          const deltaObj = cashDeltas[p.id];
          return (
            <div
              key={p.id}
              className={`relative shrink-0 rounded-lg px-2.5 py-1 border ${
                p.bankrupt
                  ? 'opacity-40 bg-slate-900 border-slate-800'
                  : isTurn
                  ? 'bg-[#172833] border-amber-400'
                  : 'bg-[#111c24] border-slate-800'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-bold text-white leading-tight">
                <span>{p.emoji}</span>
                <span className="truncate max-w-[64px]">{p.name}</span>
                {p.inJail && <span className="text-[9px] text-rose-400">⛓</span>}
              </div>
              <div className="text-[10px] font-mono-num text-emerald-400 leading-tight">
                ${p.cash} <span className="text-slate-400">· {propCount}</span>
              </div>
              {deltaObj && (
                <span
                  key={deltaObj.id}
                  className={`animate-cash-float absolute -top-2 right-1 text-[10px] font-mono-num font-bold pointer-events-none ${
                    deltaObj.delta >= 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {deltaObj.delta >= 0 ? `+$${deltaObj.delta}` : `-$${Math.abs(deltaObj.delta)}`}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Zero-Scroll Main Tabletop */}
      <main className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-1.5 sm:px-5 py-1.5 sm:py-3 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] gap-4 items-center overflow-hidden">
        {/* Dominant Square Board */}
        <div className="h-full min-h-0 flex items-center justify-center overflow-hidden">
          <MonopolyBoard
            state={state}
            visualPositions={visualPositions}
            steppingPlayerId={steppingPlayerId}
            diceRolling={diceRolling}
            onSelectSpace={(id) => setSelectedSpaceId(id)}
          />
        </div>

        {/* Desktop Sidebar Console */}
        <aside className="hidden lg:flex h-full min-h-0 flex-col gap-3 overflow-hidden">
          {/* Turn Action Panel */}
          <div className="shrink-0 bg-[#132029] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">Current Turn</p>
                <h2 className="font-display text-lg font-bold text-white">
                  {activePlayer ? `${activePlayer.emoji} ${activePlayer.name}` : 'Match'}
                </h2>
              </div>
              {activePlayer && (
                <div className="text-right font-mono-num">
                  <div className={`text-base font-bold ${activePlayer.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    ${activePlayer.cash}
                  </div>
                  <div className="text-[11px] text-slate-400">On: {currentSpace?.shortName}</div>
                </div>
              )}
            </div>

            {state.turnPhase === 'debt' && isMyTurn && activePlayer && (
              <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-2.5 text-xs text-rose-200">
                You owe <strong>${Math.abs(activePlayer.cash)}</strong>
                {creditorName ? ` to ${creditorName}` : ' to the Bank'}. Sell buildings, mortgage deeds, or declare bankruptcy.
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {isMyTurn && state.turnPhase === 'pre_roll' && (
                <>
                  <button
                    type="button"
                    onClick={handleRoll}
                    className={`${
                      activePlayer?.inJail ? 'col-span-1' : 'col-span-2'
                    } min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl transition-colors`}
                  >
                    {activePlayer?.inJail ? 'Roll Doubles' : state.canRollAgain ? 'Roll Again' : 'Roll Dice'}
                  </button>
                  {activePlayer?.inJail && (
                    <button
                      type="button"
                      onClick={() => setShowJail(true)}
                      className="min-h-[44px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl"
                    >
                      Bail / Card
                    </button>
                  )}
                </>
              )}

              {isMyTurn && state.turnPhase === 'action' && currentSpace && (
                <>
                  <button
                    type="button"
                    onClick={handleBuy}
                    className="min-h-[44px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl"
                  >
                    Buy (${currentSpace.price})
                  </button>
                  <button
                    type="button"
                    onClick={handleDecline}
                    className="min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl border border-slate-700"
                  >
                    {state.rules.auctionsEnabled ? 'Auction' : 'Decline'}
                  </button>
                </>
              )}

              {isMyTurn && state.turnPhase === 'end_turn' && (
                <button
                  type="button"
                  onClick={handleEndTurn}
                  className="col-span-2 min-h-[44px] bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm rounded-xl"
                >
                  End Turn
                </button>
              )}

              {!isMyTurn && (
                <div className="col-span-2 min-h-[44px] rounded-xl bg-[#0b141a] border border-slate-800 flex items-center justify-between px-3 text-xs font-semibold text-slate-400">
                  <span className="truncate">
                    {activePlayer?.isBot
                      ? `${activePlayer.name} is thinking...`
                      : `Waiting for ${activePlayer?.name || 'player'}...`}
                  </span>
                  {!isLocalMode && idleSeconds >= 60 && (
                    <button
                      type="button"
                      onClick={handleSkipIdleTurn}
                      className="text-amber-300 hover:text-amber-200 font-bold shrink-0 ml-2"
                    >
                      Skip Idle
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={!actingPlayer || actingPlayer.bankrupt}
                onClick={() => setShowProps(true)}
                className="min-h-[40px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                Properties
              </button>
              <button
                type="button"
                disabled={!actingPlayer || actingPlayer.bankrupt}
                onClick={() => setShowTrade(true)}
                className="min-h-[40px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700"
              >
                Trade
              </button>

              {actingPlayer && !actingPlayer.bankrupt && (
                <button
                  type="button"
                  onClick={() => setShowBankrupt(true)}
                  className="col-span-2 min-h-[36px] bg-transparent hover:bg-rose-950/60 text-rose-400 font-bold text-xs rounded-xl border border-slate-800"
                >
                  Declare Bankruptcy
                </button>
              )}
            </div>
          </div>

          {/* Players Roster */}
          <div className="shrink-0 bg-[#132029] border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Players</h3>
            <div className="divide-y divide-slate-800">
              {state.players.map((p) => {
                const isTurn = activePlayer?.id === p.id && !p.bankrupt;
                const propCount = Object.values(state.properties).filter((pr) => pr.owner === p.id).length;
                const netWorth = calculateNetWorth(state, p.id);
                const deltaObj = cashDeltas[p.id];
                return (
                  <div
                    key={p.id}
                    className={`relative py-1.5 flex items-center justify-between gap-2 ${
                      p.bankrupt ? 'opacity-40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{p.emoji}</span>
                      <div className="min-w-0">
                        <div className={`text-xs font-bold truncate ${isTurn ? 'text-amber-300' : 'text-white'}`}>
                          {p.name}
                          {p.inJail && <span className="text-[11px] text-rose-400 font-normal"> · Jail</span>}
                          {p.bankrupt && <span className="text-[11px] text-slate-400 font-normal"> · Out</span>}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono-num">
                          {propCount} deeds · Net ${netWorth}
                        </div>
                      </div>
                    </div>
                    <div className={`font-mono-num text-xs font-bold ${p.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      ${p.cash}
                    </div>
                    {deltaObj && (
                      <span
                        key={deltaObj.id}
                        className={`animate-cash-float absolute right-0 -top-1 text-xs font-mono-num font-bold pointer-events-none ${
                          deltaObj.delta >= 0 ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {deltaObj.delta >= 0 ? `+$${deltaObj.delta}` : `-$${Math.abs(deltaObj.delta)}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Log (internal scroll only) */}
          <div className="flex-1 min-h-0 bg-[#132029] border border-slate-800 rounded-2xl p-3.5 flex flex-col overflow-hidden">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mb-1.5">Activity</h3>
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-800/70 pr-1">
              {state.log.slice(0, 20).map((entry) => (
                <div key={entry.id} className="py-1 text-xs text-slate-300">
                  {entry.msg}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Action Bar (In-flow shrink-0, zero overlap, >= 44px touch targets) */}
      <footer className="lg:hidden shrink-0 bg-[#101c24] border-t border-slate-800 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1.5">
          {isMyTurn && state.turnPhase === 'pre_roll' && (
            <>
              <button
                type="button"
                onClick={handleRoll}
                className={`${
                  activePlayer?.inJail ? 'col-span-1' : 'col-span-2'
                } min-h-[44px] bg-emerald-500 text-slate-950 font-extrabold text-xs rounded-xl active:scale-95 transition-transform`}
              >
                {activePlayer?.inJail ? 'Roll' : state.canRollAgain ? 'Again' : 'Roll Dice'}
              </button>
              {activePlayer?.inJail && (
                <button
                  type="button"
                  onClick={() => setShowJail(true)}
                  className="min-h-[44px] bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl active:scale-95 transition-transform"
                >
                  Jail
                </button>
              )}
            </>
          )}

          {isMyTurn && state.turnPhase === 'action' && currentSpace && (
            <>
              <button
                type="button"
                onClick={handleBuy}
                className="min-h-[44px] bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl truncate px-1 active:scale-95 transition-transform"
              >
                Buy ${currentSpace.price}
              </button>
              <button
                type="button"
                onClick={handleDecline}
                className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 active:scale-95 transition-transform"
              >
                {state.rules.auctionsEnabled ? 'Auction' : 'Pass'}
              </button>
            </>
          )}

          {isMyTurn && state.turnPhase === 'end_turn' && (
            <button
              type="button"
              onClick={handleEndTurn}
              className="col-span-2 min-h-[44px] bg-sky-400 text-slate-950 font-extrabold text-xs rounded-xl active:scale-95 transition-transform"
            >
              End Turn
            </button>
          )}

          {isMyTurn && state.turnPhase === 'debt' && (
            <div className="col-span-2 min-h-[44px] bg-rose-950/70 border border-rose-500/40 rounded-xl flex items-center justify-center text-[11px] font-bold text-rose-200">
              Debt ${Math.abs(activePlayer?.cash || 0)}
            </div>
          )}

          {!isMyTurn && !isLocalMode && idleSeconds >= 60 ? (
            <button
              type="button"
              onClick={handleSkipIdleTurn}
              className="col-span-2 min-h-[44px] bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl"
            >
              Skip Idle
            </button>
          ) : !isMyTurn ? (
            <div className="col-span-2 min-h-[44px] bg-[#0b141a] border border-slate-800 rounded-xl flex items-center justify-center text-[11px] font-semibold text-slate-400 truncate px-1">
              Wait...
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setShowProps(true)}
            className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 active:scale-95 transition-transform"
          >
            Props
          </button>
          <button
            type="button"
            onClick={() => setShowTrade(true)}
            className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 active:scale-95 transition-transform"
          >
            Trade
          </button>
          <button
            type="button"
            onClick={() => setShowBankrupt(true)}
            className="min-h-[44px] bg-slate-800 text-rose-400 font-bold text-xs rounded-xl border border-slate-700 active:scale-95 transition-transform"
          >
            Quit
          </button>
        </div>
      </footer>

      {/* Modals */}
      <SpaceDetailModal
        spaceId={selectedSpaceId}
        state={state}
        onClose={() => setSelectedSpaceId(null)}
      />

      {actingPlayer && (
        <PropertyManagerModal
          open={showProps}
          state={state}
          playerId={actingPlayer.id}
          onBuild={(sid) => {
            soundFx.buy();
            onUpdateState(performBuildHouse(state, actingPlayer.id, sid));
          }}
          onSell={(sid) => {
            soundFx.cash();
            onUpdateState(performSellHouse(state, actingPlayer.id, sid));
          }}
          onToggleMortgage={(sid) => {
            soundFx.cash();
            onUpdateState(performToggleMortgage(state, actingPlayer.id, sid));
          }}
          onClose={() => setShowProps(false)}
        />
      )}

      {actingPlayer && (
        <TradeBuilderModal
          open={showTrade}
          state={state}
          currentPlayerId={actingPlayer.id}
          onSendTrade={(offer: TradeOffer) => {
            const next = cloneState(state);
            next.activeTrade = offer;
            addLog(next, `${offer.fromName} sent a trade offer to ${offer.toName}.`);
            onUpdateState(next);
          }}
          onClose={() => setShowTrade(false)}
        />
      )}

      <IncomingTradeModal
        trade={state.activeTrade}
        currentUserId={isLocalMode ? state.activeTrade?.toId || '' : currentUserId}
        onAccept={(trade) => {
          soundFx.cash();
          onUpdateState(performAcceptTrade(state, trade));
        }}
        onDecline={() => {
          const next = cloneState(state);
          addLog(next, `Trade offer was declined.`);
          next.activeTrade = null;
          onUpdateState(next);
        }}
      />

      <AuctionModal
        state={state}
        viewerId={currentUserId}
        isLocalMode={isLocalMode}
        onBid={(bidderId, amt) => {
          soundFx.cash();
          onUpdateState(performAuctionBid(state, bidderId, amt));
        }}
        onPass={(bidderId) => onUpdateState(performAuctionPass(state, bidderId))}
      />

      <JailModal
        open={showJail}
        player={activePlayer}
        onPayFine={() => {
          if (!activePlayer) return;
          soundFx.cash();
          setShowJail(false);
          onUpdateState(performPayJailFine(state, activePlayer.id));
        }}
        onUseCard={() => {
          if (!activePlayer) return;
          soundFx.cash();
          setShowJail(false);
          onUpdateState(performUseJailCard(state, activePlayer.id));
        }}
        onClose={() => setShowJail(false)}
      />

      <BankruptModal
        open={showBankrupt}
        creditorName={creditorName}
        onConfirm={() => {
          if (!actingPlayer) return;
          soundFx.jail();
          setShowBankrupt(false);
          onUpdateState(performBankruptcy(state, actingPlayer.id));
        }}
        onClose={() => setShowBankrupt(false)}
      />

      <GameLogModal open={showLog} state={state} onClose={() => setShowLog(false)} />
      <HelpModal open={showHelp} onClose={() => setShowHelp(false)} />
      <WinnerModal state={state} onPlayAgain={onExitGame} />
    </div>
  );
};
