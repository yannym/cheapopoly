import React from 'react';
import { X } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { MonopolyGameState, PlayerState } from '../game/types';
import { PixelToken } from './PixelToken';

export const JailModal: React.FC<{
  open: boolean;
  player: PlayerState | undefined;
  onPayFine: () => void;
  onUseCard: () => void;
  onClose: () => void;
}> = ({ open, player, onPayFine, onUseCard, onClose }) => {
  if (!open || !player) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm liquid-glass-strong rounded-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-xl font-bold text-white">Leave Jail</h3>
        <p className="text-sm text-slate-300">
          Turn {player.jailTurns + 1} of 3 in Jail. Pay $50 bail, use a Get Out of Jail Free card, or roll doubles on your turn.
        </p>
        <div className="space-y-2">
          <button
            type="button"
            disabled={player.cash < 50}
            onClick={onPayFine}
            className="w-full min-h-[44px] bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm rounded-xl"
          >
            Pay $50 Bail
          </button>
          {player.goojfCards > 0 && (
            <button
              type="button"
              onClick={onUseCard}
              className="w-full min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl"
            >
              Use Get Out of Jail Free Card ({player.goojfCards})
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export const BankruptModal: React.FC<{
  open: boolean;
  creditorName?: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ open, creditorName, onConfirm, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm liquid-glass-strong rounded-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-xl font-bold text-rose-400">Declare Bankruptcy?</h3>
        <p className="text-sm text-slate-300 leading-relaxed">
          {creditorName
            ? `Your remaining cash, properties, and Jail cards will transfer to ${creditorName}, and you will exit the match.`
            : 'All your properties will return to the Bank unmortgaged, and you will exit the match.'}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm rounded-xl"
          >
            Confirm Bankruptcy
          </button>
        </div>
      </div>
    </div>
  );
};

export const GameLogModal: React.FC<{
  open: boolean;
  state: MonopolyGameState;
  onClose: () => void;
}> = ({ open, state, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-glass-strong rounded-2xl p-5 max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xl font-bold text-white">Activity Log</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800 pr-1">
          {state.log.map((entry) => (
            <div key={entry.id} className="py-2 text-xs text-slate-300">
              {entry.msg}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const HelpModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-glass-strong rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-white">Rules & Controls</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <ul className="text-xs sm:text-sm text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
          <li>Roll doubles to roll again; three consecutive doubles send you directly to Jail.</li>
          <li>Declining to buy an unowned property triggers a live Auction where all players can bid.</li>
          <li>Own every property in a color group to collect double base rent and build Houses or Hotels evenly.</li>
          <li>If your cash drops below $0, raise funds by mortgaging or selling houses before ending your turn.</li>
          <li>Desktop shortcuts: <strong>Space / R</strong> to Roll, <strong>B</strong> to Buy, <strong>E</strong> to End Turn, <strong>Esc</strong> to close modals.</li>
        </ul>
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl"
        >
          Got It
        </button>
      </div>
    </div>
  );
};

export const WinnerModal: React.FC<{
  state: MonopolyGameState;
  onPlayAgain: () => void;
}> = ({ state, onPlayAgain }) => {
  if (state.status !== 'finished') return null;
  const winner = state.players.find((p) => p.id === state.winnerId);
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm liquid-glass-strong border-amber-400/50 rounded-2xl p-6 text-center space-y-4">
        <div className="mx-auto w-20 h-20 rounded-2xl overflow-hidden border border-amber-300/60 bg-emerald-950 shadow-xl relative flex items-center justify-center">
          <img
            src={GAME_ASSETS.trophyCrest}
            alt="Winner 32-bit golden trophy crest"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover pixelated"
          />
          {winner && (
            <span className="absolute bottom-1 right-1 bg-black/70 rounded-md p-1 border border-white/20">
              <PixelToken tokenId={winner.token} color={winner.color} className="w-5 h-5" />
            </span>
          )}
        </div>
        <h2 className="font-display text-3xl font-bold text-amber-300">
          {winner ? `${winner.name} Wins!` : 'Match Complete'}
        </h2>
        <p className="text-sm text-slate-200 font-mono-num">
          Final Cash: ${winner?.cash ?? 0}
        </p>
        <button
          type="button"
          onClick={onPlayAgain}
          className="w-full min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl"
        >
          Play Again
        </button>
      </div>
    </div>
  );
};
