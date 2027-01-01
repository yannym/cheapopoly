import React from 'react';
import { COLOR_HEX, SPACES } from '../game/constants';
import { getPlayerById } from '../game/engine';
import { MonopolyGameState } from '../game/types';
import { PixelToken } from './PixelToken';

interface Props {
  state: MonopolyGameState;
  viewerId: string;
  isLocalMode: boolean;
  onBid: (bidderId: string, amount: number) => void;
  onPass: (bidderId: string) => void;
}

export const AuctionModal: React.FC<Props> = ({ state, viewerId, isLocalMode, onBid, onPass }) => {
  const auc = state.activeAuction;
  if (!auc || state.turnPhase !== 'auction') return null;

  const space = SPACES[auc.spaceId];
  const activeBidder = getPlayerById(state, auc.activeBidderId);
  const highestBidder = getPlayerById(state, auc.highestBidderId);
  const minBid = auc.highestBidderId ? auc.currentBid + 10 : 10;
  const canAct = Boolean(activeBidder && !activeBidder.isBot && (isLocalMode || activeBidder.id === viewerId));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md liquid-glass-strong rounded-2xl overflow-hidden">
        <div
          className="p-4 text-center text-white"
          style={{ backgroundColor: space.color ? COLOR_HEX[space.color] : '#334155' }}
        >
          <p className="text-[11px] font-bold uppercase tracking-widest opacity-85">Live Property Auction</p>
          <h3 className="font-display text-2xl font-bold mt-0.5">{space.name}</h3>
          <p className="font-mono-num text-xs mt-0.5 opacity-90">List Price: ${space.price}</p>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-black/35 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-xs text-slate-300">Current Highest Bid</p>
            <p className="font-mono-num text-3xl font-bold text-amber-300 mt-1">
              ${auc.currentBid}
            </p>
            <p className="text-xs text-slate-200 mt-1 flex items-center justify-center gap-1.5">
              {highestBidder ? (
                <>
                  <span>Held by</span>
                  <PixelToken tokenId={highestBidder.token} color={highestBidder.color} className="w-4 h-4" />
                  <span>{highestBidder.name}</span>
                </>
              ) : (
                'Opening bid starts at $10'
              )}
            </p>
          </div>

          <div className="text-center text-sm font-semibold text-slate-100 flex items-center justify-center gap-1.5">
            {activeBidder ? (
              <>
                <span>Bidding Turn:</span>
                <PixelToken tokenId={activeBidder.token} color={activeBidder.color} className="w-4 h-4" />
                <span>{activeBidder.name} (Cash: ${activeBidder.cash})</span>
              </>
            ) : (
              'Resolving auction...'
            )}
          </div>

          {canAct && activeBidder ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {[minBid, minBid + 20, minBid + 50].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={activeBidder.cash < amt}
                    onClick={() => onBid(activeBidder.id, amt)}
                    className="min-h-[44px] bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-mono-num font-bold text-sm rounded-xl transition-colors"
                  >
                    Bid ${amt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onPass(activeBidder.id)}
                className="w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl transition-colors"
              >
                Pass Auction
              </button>
            </div>
          ) : (
            <p className="text-xs text-center text-slate-400">
              Waiting for {activeBidder?.name || 'other player'} to bid or pass...
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
