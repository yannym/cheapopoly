import React from 'react';
import { COLOR_HEX, getGridPosition, SPACES } from '../game/constants';
import { getActivePlayer, getPlayerById } from '../game/engine';
import { MonopolyGameState } from '../game/types';

interface Props {
  state: MonopolyGameState;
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
      className={`w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl border border-slate-300 shadow-lg p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5 transition-transform ${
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

export const MonopolyBoard: React.FC<Props> = ({ state, diceRolling, onSelectSpace }) => {
  const activePlayer = getActivePlayer(state);
  const lastLog = state.log[0]?.msg || 'Roll dice to start the turn';

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="monopoly-board w-full min-w-[560px] max-w-[740px] mx-auto select-none">
        {/* Center Felt Surface */}
        <div className="board-center flex flex-col items-center justify-between p-3 sm:p-5 text-center">
          <div className="flex items-center justify-between w-full text-[10px] sm:text-xs text-emerald-100/80 font-medium">
            <span className="font-mono-num">Houses: {state.bankHouses}/32</span>
            {state.rules.freeParkingJackpot && (
              <span className="font-mono-num text-amber-300 font-bold">
                Jackpot: ${state.freeParkingPot}
              </span>
            )}
            <span className="font-mono-num">Hotels: {state.bankHotels}/12</span>
          </div>

          <div className="flex flex-col items-center gap-2 sm:gap-3 my-auto">
            <div className="bg-red-600 text-white font-display font-black tracking-[0.14em] text-lg sm:text-3xl px-4 sm:px-7 py-1.5 rounded-lg border-2 border-white shadow-xl -rotate-6">
              MONOPOLY
            </div>

            <div className="flex items-center gap-3 mt-1">
              <DieFace value={state.dice[0]} rolling={diceRolling} />
              <DieFace value={state.dice[1]} rolling={diceRolling} />
            </div>

            <p className="text-[11px] sm:text-xs font-semibold text-emerald-50 bg-black/30 px-3 py-1.5 rounded-lg max-w-[260px] sm:max-w-[340px] line-clamp-2">
              {lastLog}
            </p>

            {state.lastCard && (
              <div
                className={`max-w-[260px] sm:max-w-[320px] px-3 py-2 rounded-xl border text-left shadow-md ${
                  state.lastCard.deck === 'chance'
                    ? 'bg-amber-100 border-amber-400 text-amber-950'
                    : 'bg-sky-100 border-sky-400 text-sky-950'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                  {state.lastCard.deck === 'chance' ? 'Chance' : 'Community Chest'} · {state.lastCard.playerName}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold leading-snug mt-0.5">
                  {state.lastCard.text}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-[240px]">
            <div className="bg-amber-400/95 text-amber-950 rounded-lg py-1.5 px-2 border border-amber-700/40 shadow text-[10px] font-extrabold tracking-wide">
              CHANCE ?
            </div>
            <div className="bg-sky-300/95 text-sky-950 rounded-lg py-1.5 px-2 border border-sky-700/40 shadow text-[10px] font-extrabold tracking-wide">
              COMMUNITY CHEST
            </div>
          </div>
        </div>

        {/* 40 Classic Spaces */}
        {SPACES.map((space) => {
          const pos = getGridPosition(space.id);
          const prop = state.properties[String(space.id)];
          const owner = prop?.owner ? getPlayerById(state, prop.owner) : undefined;
          const playersHere = state.players.filter((p) => !p.bankrupt && p.position === space.id);
          const isActiveSpot = activePlayer && !activePlayer.bankrupt && activePlayer.position === space.id;
          const isCorner = space.id % 10 === 0;

          return (
            <button
              key={space.id}
              type="button"
              onClick={() => onSelectSpace(space.id)}
              style={{ gridRow: pos.row, gridColumn: pos.col }}
              className={`relative flex flex-col justify-between items-center text-center bg-[#f4f1ea] text-slate-900 rounded-[3px] p-[2px] sm:p-1 overflow-hidden transition-transform hover:z-20 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-amber-400 ${
                prop?.mortgaged ? 'opacity-65 grayscale-[0.65]' : ''
              } ${isActiveSpot ? 'ring-2 ring-amber-400 z-10' : ''}`}
              title={`${space.name}${owner ? ` · Owned by ${owner.name}` : ''}`}
            >
              {/* Color / Header Strip */}
              {space.type === 'property' && space.color && (
                <div
                  className="w-full h-2.5 sm:h-3.5 shrink-0 border-b border-black/15 flex items-center justify-center gap-0.5 px-0.5"
                  style={{ backgroundColor: COLOR_HEX[space.color] }}
                >
                  {prop?.houses === 5 ? (
                    <span className="w-2.5 h-2 bg-red-600 border border-white rounded-[1px]" title="Hotel" />
                  ) : (
                    Array.from({ length: prop?.houses || 0 }).map((_, i) => (
                      <span key={i} className="w-1.5 h-1.5 bg-emerald-600 border border-white rounded-[1px]" />
                    ))
                  )}
                </div>
              )}

              {space.type === 'railroad' && (
                <div className="w-full h-2.5 sm:h-3.5 shrink-0 bg-slate-700 text-white text-[8px] sm:text-[9px] flex items-center justify-center">
                  🚂
                </div>
              )}

              {space.type === 'utility' && (
                <div className="w-full h-2.5 sm:h-3.5 shrink-0 bg-slate-500 text-white text-[8px] sm:text-[9px] flex items-center justify-center">
                  {space.id === 12 ? '💡' : '💧'}
                </div>
              )}

              {/* Title */}
              <div
                className={`font-bold leading-[1.05] px-0.5 break-words w-full ${
                  isCorner
                    ? 'text-[9px] sm:text-[11px] my-auto font-display'
                    : 'text-[7px] sm:text-[8.5px] mt-0.5 line-clamp-2'
                }`}
              >
                {isCorner ? space.name : space.shortName}
              </div>

              {/* Price / Sublabel */}
              <div className="text-[7px] sm:text-[8px] font-mono-num font-bold text-slate-600 pb-0.5">
                {prop?.mortgaged
                  ? 'MORT'
                  : space.price
                  ? `$${space.price}`
                  : space.amount
                  ? `-$${space.amount}`
                  : space.id === 0
                  ? '← +$200'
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
                  className="absolute bottom-0 left-0 right-0 h-1"
                  style={{ backgroundColor: owner.color }}
                />
              )}

              {/* Player Tokens */}
              {playersHere.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 pointer-events-none pt-2">
                  {playersHere.map((p) => (
                    <span
                      key={p.id}
                      className="token-hop text-xs sm:text-base leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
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
    </div>
  );
};
