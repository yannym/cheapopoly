import React from 'react';
import { COLOR_HEX, getGridPosition, SPACES } from '../game/constants';
import { getActivePlayer, getPlayerById } from '../game/engine';
import { MonopolyGameState } from '../game/types';

interface Props {
  state: MonopolyGameState;
  visualPositions: Record<string, number>;
  steppingPlayerId: string | null;
  diceRolling: boolean;
  onSelectSpace: (spaceId: number) => void;
}

const DIE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips = DIE_PIPS[value] || DIE_PIPS[1];
  return (
    <div
      className={`w-8 h-8 sm:w-11 sm:h-11 bg-white rounded-lg sm:rounded-xl border border-slate-300 shadow-lg p-1 sm:p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5 ${
        rolling ? 'dice-rolling' : ''
      }`}
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-slate-900" />}
        </span>
      ))}
    </div>
  );
}

export const MonopolyBoard: React.FC<Props> = ({
  state,
  visualPositions,
  steppingPlayerId,
  diceRolling,
  onSelectSpace,
}) => {
  const activePlayer = getActivePlayer(state);
  const lastLog = state.log[0]?.msg || 'Roll dice to start';

  return (
    <div className="monopoly-board w-[min(calc(100vw-10px),calc(100dvh-166px))] lg:w-[min(calc(100dvh-80px),calc(100vw-420px),760px)] mx-auto select-none shrink-0">
      {/* Center Felt Surface */}
      <div className="board-center flex flex-col items-center justify-between p-2 sm:p-4 text-center overflow-hidden">
        <div className="flex items-center justify-between w-full text-[9px] sm:text-xs text-emerald-100/85 font-medium">
          <span className="font-mono-num">🏠 {state.bankHouses}</span>
          {state.rules.freeParkingJackpot && (
            <span className="font-mono-num text-amber-300 font-bold">
              Pot ${state.freeParkingPot}
            </span>
          )}
          <span className="font-mono-num">🏨 {state.bankHotels}</span>
        </div>

        <div className="flex flex-col items-center gap-1.5 sm:gap-2.5 my-auto w-full">
          <div className="bg-red-600 text-white font-display font-black tracking-[0.14em] text-sm sm:text-2xl lg:text-3xl px-3 sm:px-6 py-0.5 sm:py-1 rounded-md sm:rounded-lg border-2 border-white shadow-xl -rotate-6">
            MONOPOLY
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <DieFace value={state.dice[0]} rolling={diceRolling} />
            <DieFace value={state.dice[1]} rolling={diceRolling} />
          </div>

          <p className="text-[9px] sm:text-xs font-semibold text-emerald-50 bg-black/30 px-2.5 py-1 rounded-lg max-w-[92%] line-clamp-2 leading-tight">
            {lastLog}
          </p>

          {state.lastCard && (
            <div
              key={state.lastCard.id}
              className={`animate-pop-in max-w-[92%] px-2.5 py-1 sm:py-1.5 rounded-lg border text-left shadow-md ${
                state.lastCard.deck === 'chance'
                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-sky-100 border-sky-400 text-sky-950'
              }`}
            >
              <div className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wider opacity-75">
                {state.lastCard.deck === 'chance' ? 'Chance' : 'Community Chest'} · {state.lastCard.playerName}
              </div>
              <div className="text-[9px] sm:text-[11px] font-semibold leading-tight line-clamp-2">
                {state.lastCard.text}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 w-full max-w-[200px]">
          <div className="bg-amber-400/95 text-amber-950 rounded py-0.5 sm:py-1 px-1.5 border border-amber-700/40 shadow text-[8px] sm:text-[10px] font-extrabold tracking-wide">
            CHANCE ?
          </div>
          <div className="bg-sky-300/95 text-sky-950 rounded py-0.5 sm:py-1 px-1.5 border border-sky-700/40 shadow text-[8px] sm:text-[10px] font-extrabold tracking-wide">
            CHEST
          </div>
        </div>
      </div>

      {/* 40 Classic Spaces */}
      {SPACES.map((space) => {
        const pos = getGridPosition(space.id);
        const prop = state.properties[String(space.id)];
        const owner = prop?.owner ? getPlayerById(state, prop.owner) : undefined;
        const playersHere = state.players.filter((p) => {
          if (p.bankrupt) return false;
          const vPos = visualPositions[p.id] ?? p.position;
          return vPos === space.id;
        });
        const activeVisualPos = activePlayer
          ? visualPositions[activePlayer.id] ?? activePlayer.position
          : -1;
        const isActiveSpot = activePlayer && !activePlayer.bankrupt && activeVisualPos === space.id;
        const isSteppingHere = playersHere.some((p) => p.id === steppingPlayerId);
        const isCorner = space.id % 10 === 0;

        return (
          <button
            key={space.id}
            type="button"
            onClick={() => onSelectSpace(space.id)}
            style={{ gridRow: pos.row, gridColumn: pos.col }}
            className={`relative flex flex-col justify-between items-center text-center bg-[#f4f1ea] text-slate-900 rounded-[2px] sm:rounded-[3px] p-[1px] sm:p-1 overflow-hidden transition-transform hover:z-20 hover:scale-[1.05] focus-visible:outline-2 focus-visible:outline-amber-400 ${
              prop?.mortgaged ? 'opacity-65 grayscale-[0.65]' : ''
            } ${
              isSteppingHere
                ? 'ring-2 ring-emerald-400 bg-amber-50 z-20 scale-[1.04]'
                : isActiveSpot
                ? 'ring-2 ring-amber-400 z-10'
                : ''
            }`}
            title={`${space.name}${owner ? ` · Owned by ${owner.name}` : ''}`}
          >
            {/* Color / Header Strip */}
            {space.type === 'property' && space.color && (
              <div
                className="w-full h-1.5 sm:h-3 shrink-0 border-b border-black/15 flex items-center justify-center gap-0.5 px-0.5"
                style={{ backgroundColor: COLOR_HEX[space.color] }}
              >
                {prop?.houses === 5 ? (
                  <span className="w-2 h-1.5 sm:w-2.5 sm:h-2 bg-red-600 border border-white rounded-[1px]" />
                ) : (
                  Array.from({ length: prop?.houses || 0 }).map((_, i) => (
                    <span key={i} className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-emerald-600 border border-white rounded-[1px]" />
                  ))
                )}
              </div>
            )}

            {space.type === 'railroad' && (
              <div className="w-full h-1.5 sm:h-3 shrink-0 bg-slate-700 text-white text-[6px] sm:text-[9px] flex items-center justify-center leading-none">
                🚂
              </div>
            )}

            {space.type === 'utility' && (
              <div className="w-full h-1.5 sm:h-3 shrink-0 bg-slate-500 text-white text-[6px] sm:text-[9px] flex items-center justify-center leading-none">
                {space.id === 12 ? '💡' : '💧'}
              </div>
            )}

            {/* Title */}
            <div
              className={`font-bold leading-[1.02] px-[1px] break-words w-full ${
                isCorner
                  ? 'text-[6.5px] sm:text-[10px] my-auto font-display'
                  : 'text-[5.5px] sm:text-[8px] mt-[1px] line-clamp-2'
              }`}
            >
              {isCorner ? space.shortName : space.shortName}
            </div>

            {/* Price / Sublabel */}
            <div className="text-[5.5px] sm:text-[7.5px] font-mono-num font-bold text-slate-600 pb-[1px] leading-none">
              {prop?.mortgaged
                ? 'MORT'
                : space.price
                ? `$${space.price}`
                : space.amount
                ? `-$${space.amount}`
                : space.id === 0
                ? '+$200'
                : space.id === 30
                ? '⛓'
                : space.id === 10
                ? '🔒'
                : space.id === 20
                ? '🅿️'
                : space.type === 'chance'
                ? '?'
                : '📦'}
            </div>

            {/* Owner Strip */}
            {owner && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2.5px] sm:h-1"
                style={{ backgroundColor: owner.color }}
              />
            )}

            {/* Player Tokens */}
            {playersHere.length > 0 && (
              <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 pointer-events-none pt-1">
                {playersHere.map((p) => (
                  <span
                    key={`${p.id}-${visualPositions[p.id] ?? p.position}`}
                    className="token-hop text-[11px] sm:text-sm lg:text-base leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                  >
                    {p.emoji}
                  </span>
                ))}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
