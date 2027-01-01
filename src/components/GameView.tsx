import React, { useEffect, useState } from 'react';
import { Copy, HelpCircle, Home, LogOut, ScrollText, Volume2, VolumeX } from 'lucide-react';
import { SPACES } from '../game/constants';
import {
  calculateNetWorth,
  executeBotStep,
  getActivePlayer,
  getPlayerById,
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
  performAcceptTrade,
  addLog,
  cloneState,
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

  const activePlayer = getActivePlayer(state);
  const actorId = isLocalMode ? activePlayer?.id || '' : currentUserId;
  const actingPlayer = getPlayerById(state, actorId);
  const isMyTurn = Boolean(
    activePlayer &&
      !activePlayer.bankrupt &&
      (isLocalMode ? !activePlayer.isBot : activePlayer.id === currentUserId)
  );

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

  // Victory sound
  useEffect(() => {
    if (state.status === 'finished') {
      soundFx.win();
    }
  }, [state.status]);

  const handleRoll = () => {
    if (!isMyTurn || state.turnPhase !== 'pre_roll' || !activePlayer) return;
    soundFx.roll();
    setDiceRolling(true);
    window.setTimeout(() => setDiceRolling(false), 320);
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
    <div className="min-h-screen bg-[#0b141a] text-slate-100 flex flex-col">
      {/* Compact Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 bg-[#101c24]/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-black text-base sm:text-lg text-white whitespace-nowrap shrink-0">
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

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.muted = !muted;
              setMuted(!muted);
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowLog(true)}
            aria-label="Open activity log"
            className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            aria-label="Rules and shortcuts"
            className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExitGame}
            aria-label="Exit to lobby"
            className="min-w-[40px] min-h-[40px] px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center gap-1.5 text-xs font-semibold text-slate-300"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Lobby</span>
          </button>
        </div>
      </header>

      {/* Mobile Player Strip */}
      <div className="lg:hidden flex gap-2 overflow-x-auto px-3 py-2 bg-[#091015] border-b border-slate-800/80">
        {state.players.map((p) => {
          const isTurn = activePlayer?.id === p.id && !p.bankrupt;
          const propCount = Object.values(state.properties).filter((pr) => pr.owner === p.id).length;
          return (
            <div
              key={p.id}
              className={`shrink-0 rounded-xl px-3 py-1.5 border ${
                p.bankrupt
                  ? 'opacity-40 bg-slate-900 border-slate-800'
                  : isTurn
                  ? 'bg-[#172833] border-amber-400'
                  : 'bg-[#111c24] border-slate-800'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <span>{p.emoji}</span>
                <span className="truncate max-w-[76px]">{p.name}</span>
                {p.inJail && <span className="text-[10px] text-rose-400">· Jail</span>}
              </div>
              <div className="text-[11px] font-mono-num text-emerald-400 mt-0.5">
                ${p.cash} <span className="text-slate-400">· {propCount} deeds</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Responsive Tabletop */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-2 sm:px-6 py-3 sm:py-5 pb-20 lg:pb-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        {/* Dominant Board Anchor */}
        <MonopolyBoard
          state={state}
          diceRolling={diceRolling}
          onSelectSpace={(id) => setSelectedSpaceId(id)}
        />

        {/* Desktop Sidebar Console */}
        <aside className="hidden lg:flex flex-col gap-4 sticky top-20">
          {/* Turn Action Panel */}
          <div className="bg-[#132029] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">Current Turn</p>
                <h2 className="font-display text-xl font-bold text-white">
                  {activePlayer ? `${activePlayer.emoji} ${activePlayer.name}` : 'Match'}
                </h2>
              </div>
              {activePlayer && (
                <div className="text-right font-mono-num">
                  <div className={`text-lg font-bold ${activePlayer.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    ${activePlayer.cash}
                  </div>
                  <div className="text-[11px] text-slate-400">Space: {currentSpace?.shortName}</div>
                </div>
              )}
            </div>

            {state.turnPhase === 'debt' && isMyTurn && activePlayer && (
              <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-200">
                You owe <strong>${Math.abs(activePlayer.cash)}</strong>
                {creditorName ? ` to ${creditorName}` : ' to the Bank'}. Sell buildings, mortgage properties, or declare bankruptcy.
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
                    } min-h-[46px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl transition-colors`}
                  >
                    {activePlayer?.inJail ? 'Roll Doubles' : state.canRollAgain ? 'Roll Again' : 'Roll Dice'}
                  </button>
                  {activePlayer?.inJail && (
                    <button
                      type="button"
                      onClick={() => setShowJail(true)}
                      className="min-h-[46px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl"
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
                    className="min-h-[46px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl"
                  >
                    Buy (${currentSpace.price})
                  </button>
                  <button
                    type="button"
                    onClick={handleDecline}
                    className="min-h-[46px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl border border-slate-700"
                  >
                    {state.rules.auctionsEnabled ? 'Auction' : 'Decline'}
                  </button>
                </>
              )}

              {isMyTurn && state.turnPhase === 'end_turn' && (
                <button
                  type="button"
                  onClick={handleEndTurn}
                  className="col-span-2 min-h-[46px] bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm rounded-xl"
                >
                  End Turn
                </button>
              )}

              {!isMyTurn && (
                <div className="col-span-2 min-h-[46px] rounded-xl bg-[#0b141a] border border-slate-800 flex items-center justify-center text-xs font-semibold text-slate-400">
                  {activePlayer?.isBot
                    ? `${activePlayer.name} is thinking...`
                    : `Waiting for ${activePlayer?.name || 'player'}...`}
                </div>
              )}

              <button
                type="button"
                disabled={!actingPlayer || actingPlayer.bankrupt}
                onClick={() => setShowProps(true)}
                className="min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                Properties
              </button>
              <button
                type="button"
                disabled={!actingPlayer || actingPlayer.bankrupt}
                onClick={() => setShowTrade(true)}
                className="min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700"
              >
                Trade
              </button>

              {actingPlayer && !actingPlayer.bankrupt && (
                <button
                  type="button"
                  onClick={() => setShowBankrupt(true)}
                  className="col-span-2 min-h-[40px] bg-transparent hover:bg-rose-950/60 text-rose-400 font-bold text-xs rounded-xl border border-slate-800"
                >
                  Declare Bankruptcy
                </button>
              )}
            </div>
          </div>

          {/* Players Roster */}
          <div className="bg-[#132029] border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Players</h3>
            <div className="divide-y divide-slate-800">
              {state.players.map((p) => {
                const isTurn = activePlayer?.id === p.id && !p.bankrupt;
                const propCount = Object.values(state.properties).filter((pr) => pr.owner === p.id).length;
                const netWorth = calculateNetWorth(state, p.id);
                return (
                  <div
                    key={p.id}
                    className={`py-2.5 flex items-center justify-between gap-2 ${
                      p.bankrupt ? 'opacity-40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg">{p.emoji}</span>
                      <div className="min-w-0">
                        <div className={`text-sm font-bold truncate ${isTurn ? 'text-amber-300' : 'text-white'}`}>
                          {p.name}
                          {p.inJail && <span className="text-xs text-rose-400 font-normal"> · Jail</span>}
                          {p.bankrupt && <span className="text-xs text-slate-400 font-normal"> · Bankrupt</span>}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {propCount} deeds · Net ${netWorth}
                        </div>
                      </div>
                    </div>
                    <div className={`font-mono-num text-sm font-bold ${p.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      ${p.cash}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Log */}
          <div className="bg-[#132029] border border-slate-800 rounded-2xl p-4 space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Activity</h3>
            <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/70 pr-1">
              {state.log.slice(0, 15).map((entry) => (
                <div key={entry.id} className="py-1.5 text-xs text-slate-300">
                  {entry.msg}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Sticky Bottom Action Bar (<= 64px, touches >= 44px) */}
      <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#101c24]/95 backdrop-blur-md border-t border-slate-800 px-2.5 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1.5">
          {isMyTurn && state.turnPhase === 'pre_roll' && (
            <>
              <button
                type="button"
                onClick={handleRoll}
                className={`${
                  activePlayer?.inJail ? 'col-span-1' : 'col-span-2'
                } min-h-[44px] bg-emerald-500 text-slate-950 font-extrabold text-xs rounded-xl`}
              >
                {activePlayer?.inJail ? 'Roll' : state.canRollAgain ? 'Again' : 'Roll Dice'}
              </button>
              {activePlayer?.inJail && (
                <button
                  type="button"
                  onClick={() => setShowJail(true)}
                  className="min-h-[44px] bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl"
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
                className="min-h-[44px] bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl truncate px-1"
              >
                Buy ${currentSpace.price}
              </button>
              <button
                type="button"
                onClick={handleDecline}
                className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700"
              >
                {state.rules.auctionsEnabled ? 'Auction' : 'Pass'}
              </button>
            </>
          )}

          {isMyTurn && state.turnPhase === 'end_turn' && (
            <button
              type="button"
              onClick={handleEndTurn}
              className="col-span-2 min-h-[44px] bg-sky-400 text-slate-950 font-extrabold text-xs rounded-xl"
            >
              End Turn
            </button>
          )}

          {isMyTurn && state.turnPhase === 'debt' && (
            <div className="col-span-2 min-h-[44px] bg-rose-950/70 border border-rose-500/40 rounded-xl flex items-center justify-center text-[11px] font-bold text-rose-200">
              Debt ${Math.abs(activePlayer?.cash || 0)}
            </div>
          )}

          {!isMyTurn && (
            <div className="col-span-2 min-h-[44px] bg-[#0b141a] border border-slate-800 rounded-xl flex items-center justify-center text-[11px] font-semibold text-slate-400 truncate px-1">
              Wait...
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowProps(true)}
            className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700"
          >
            Props
          </button>
          <button
            type="button"
            onClick={() => setShowTrade(true)}
            className="min-h-[44px] bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700"
          >
            Trade
          </button>
          <button
            type="button"
            onClick={() => setShowBankrupt(true)}
            className="min-h-[44px] bg-slate-800 text-rose-400 font-bold text-xs rounded-xl border border-slate-700"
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
