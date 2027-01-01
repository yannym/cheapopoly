import React from 'react';
import { X } from 'lucide-react';
import { COLOR_HEX, SPACES } from '../game/constants';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  hasFullColorSet,
} from '../game/engine';
import { MonopolyGameState } from '../game/types';

interface Props {
  open: boolean;
  state: MonopolyGameState;
  playerId: string;
  onBuild: (spaceId: number) => void;
  onSell: (spaceId: number) => void;
  onToggleMortgage: (spaceId: number) => void;
  onClose: () => void;
}

export const PropertyManagerModal: React.FC<Props> = ({
  open,
  state,
  playerId,
  onBuild,
  onSell,
  onToggleMortgage,
  onClose,
}) => {
  if (!open) return null;
  const mySpaces = SPACES.filter((s) => state.properties[String(s.id)]?.owner === playerId);
  const player = state.players.find((p) => p.id === playerId);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#132029] border border-slate-700 rounded-2xl p-5 shadow-2xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-display text-xl font-bold text-white">Manage Properties</h3>
            <p className="text-xs text-slate-400">
              Cash: <span className="font-mono-num text-emerald-400 font-bold">${player?.cash ?? 0}</span> · Bank Houses: {state.bankHouses} · Hotels: {state.bankHotels}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property manager"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {mySpaces.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              You do not own any properties yet.
            </p>
          ) : (
            mySpaces.map((space) => {
              const prop = state.properties[String(space.id)];
              const buildCheck = canBuildHouse(state, playerId, space.id);
              const sellCheck = canSellHouse(state, playerId, space.id);
              const mortCheck = canMortgage(state, playerId, space.id);
              const unmortCost = Math.ceil(((space.price || 0) / 2) * 1.1);
              const isMonopoly = space.color ? hasFullColorSet(state, playerId, space.color) : false;

              return (
                <div
                  key={space.id}
                  className="bg-[#0b141a] border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: space.color ? COLOR_HEX[space.color] : '#475569' }}
                      />
                      <span className="text-sm font-bold text-white truncate">{space.name}</span>
                      {isMonopoly && space.type === 'property' && (
                        <span className="text-[11px] text-amber-300 font-semibold">· Monopoly</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono-num">
                      {prop.mortgaged
                        ? `Mortgaged (Unmortgage: $${unmortCost})`
                        : space.type === 'property'
                        ? prop.houses === 5
                          ? 'Hotel built'
                          : `${prop.houses} ${prop.houses === 1 ? 'house' : 'houses'}`
                        : `Value: $${space.price}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {space.type === 'property' && (
                      <>
                        <button
                          type="button"
                          disabled={!buildCheck.ok}
                          title={buildCheck.reason || 'Build evenly'}
                          onClick={() => onBuild(space.id)}
                          className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
                        >
                          +{prop.houses === 4 ? 'Hotel' : 'House'} (${space.houseCost})
                        </button>
                        {prop.houses > 0 && (
                          <button
                            type="button"
                            disabled={!sellCheck.ok}
                            title={sellCheck.reason || 'Sell evenly'}
                            onClick={() => onSell(space.id)}
                            className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
                          >
                            -House
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      disabled={prop.mortgaged ? (player?.cash || 0) < unmortCost : !mortCheck.ok}
                      title={prop.mortgaged ? `Pay $${unmortCost}` : mortCheck.reason || `Mortgage for $${Math.floor((space.price || 0) / 2)}`}
                      onClick={() => onToggleMortgage(space.id)}
                      className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition-colors"
                    >
                      {prop.mortgaged ? `Unmort $${unmortCost}` : `Mort +$${Math.floor((space.price || 0) / 2)}`}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};
