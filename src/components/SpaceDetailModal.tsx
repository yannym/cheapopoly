import React from 'react';
import { X } from 'lucide-react';
import { COLOR_HEX, SPACES } from '../game/constants';
import { getPlayerById } from '../game/engine';
import { MonopolyGameState } from '../game/types';
import { PixelToken } from './PixelToken';

interface Props {
  spaceId: number | null;
  state: MonopolyGameState;
  onClose: () => void;
}

export const SpaceDetailModal: React.FC<Props> = ({ spaceId, state, onClose }) => {
  if (spaceId === null) return null;
  const space = SPACES[spaceId];
  if (!space) return null;

  const prop = state.properties[String(space.id)];
  const owner = prop?.owner ? getPlayerById(state, prop.owner) : undefined;
  const headerBg = space.color ? COLOR_HEX[space.color] : '#1e293b';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm liquid-glass-strong rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 text-white relative text-center" style={{ backgroundColor: headerBg }}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deed"
            className="absolute top-3 right-3 min-w-[36px] min-h-[36px] rounded-lg bg-black/25 hover:bg-black/40 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-widest opacity-85">Title Deed</p>
          <h3 className="font-display text-2xl font-bold mt-1">{space.name}</h3>
          {space.price && (
            <p className="font-mono-num text-sm font-bold mt-1">Purchase Price: ${space.price}</p>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="text-center text-sm font-semibold">
            {owner ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span>Owned by</span>
                <PixelToken tokenId={owner.token} color={owner.color} className="w-4 h-4" />
                <span>{owner.name}</span>
                {prop?.mortgaged ? ' · Mortgaged' : ''}
              </span>
            ) : space.price ? (
              <span className="text-slate-300">Unowned · Available from Bank</span>
            ) : (
              <span className="text-slate-300">{space.sub || 'Board Action Space'}</span>
            )}
          </div>

          {space.type === 'property' && space.rents && (
            <div className="bg-[#0b141a] rounded-xl p-3.5 space-y-1.5 text-xs border border-slate-800">
              <div className="flex justify-between text-slate-300">
                <span>Base Rent (2× with full color set)</span>
                <span className="font-mono-num font-bold text-white">${space.rents[0]}</span>
              </div>
              {[1, 2, 3, 4].map((h) => (
                <div key={h} className="flex justify-between text-slate-300">
                  <span>With {h} {h === 1 ? 'House' : 'Houses'}</span>
                  <span className="font-mono-num font-bold text-white">${space.rents![h]}</span>
                </div>
              ))}
              <div className="flex justify-between text-amber-300 pt-1 border-t border-slate-800">
                <span>With Hotel</span>
                <span className="font-mono-num font-bold">${space.rents[5]}</span>
              </div>
              <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800">
                <span>House / Hotel Cost</span>
                <span className="font-mono-num">${space.houseCost}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Mortgage Value</span>
                <span className="font-mono-num">${Math.floor((space.price || 0) / 2)}</span>
              </div>
            </div>
          )}

          {space.type === 'railroad' && (
            <div className="bg-[#0b141a] rounded-xl p-3.5 space-y-1.5 text-xs border border-slate-800 text-slate-300">
              <div className="flex justify-between"><span>1 Railroad Owned</span><span className="font-mono-num font-bold text-white">$25</span></div>
              <div className="flex justify-between"><span>2 Railroads Owned</span><span className="font-mono-num font-bold text-white">$50</span></div>
              <div className="flex justify-between"><span>3 Railroads Owned</span><span className="font-mono-num font-bold text-white">$100</span></div>
              <div className="flex justify-between"><span>4 Railroads Owned</span><span className="font-mono-num font-bold text-white">$200</span></div>
              <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800"><span>Mortgage Value</span><span className="font-mono-num">$100</span></div>
            </div>
          )}

          {space.type === 'utility' && (
            <div className="bg-[#0b141a] rounded-xl p-3.5 space-y-1.5 text-xs border border-slate-800 text-slate-300">
              <p>If 1 Utility is owned, rent is <strong>4×</strong> the dice roll.</p>
              <p>If both Utilities are owned, rent is <strong>10×</strong> the dice roll.</p>
              <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800"><span>Mortgage Value</span><span className="font-mono-num">$75</span></div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
