import React, { useState } from 'react';
import { X } from 'lucide-react';
import { COLOR_HEX, SPACES } from '../game/constants';
import { isTradableProperty } from '../game/engine';
import { MonopolyGameState, TradeOffer } from '../game/types';

interface BuilderProps {
  open: boolean;
  state: MonopolyGameState;
  currentPlayerId: string;
  onSendTrade: (offer: TradeOffer) => void;
  onClose: () => void;
}

export const TradeBuilderModal: React.FC<BuilderProps> = ({
  open,
  state,
  currentPlayerId,
  onSendTrade,
  onClose,
}) => {
  const others = state.players.filter((p) => !p.bankrupt && p.id !== currentPlayerId);
  const me = state.players.find((p) => p.id === currentPlayerId);

  const [targetId, setTargetId] = useState(others[0]?.id || '');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerGoojf, setOfferGoojf] = useState(0);
  const [requestGoojf, setRequestGoojf] = useState(0);

  if (!open || !me || others.length === 0) return null;

  const partner = others.find((p) => p.id === targetId) || others[0];
  const myTradables = SPACES.filter(
    (s) => state.properties[String(s.id)]?.owner === me.id && isTradableProperty(state, s.id)
  );
  const partnerTradables = SPACES.filter(
    (s) => state.properties[String(s.id)]?.owner === partner.id && isTradableProperty(state, s.id)
  );

  const toggleId = (list: number[], id: number, setter: (v: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSendTrade({
      id: `${Date.now()}`,
      fromId: me.id,
      fromName: me.name,
      toId: partner.id,
      toName: partner.name,
      offerCash: Math.min(Math.max(0, offerCash), Math.max(0, me.cash)),
      requestCash: Math.min(Math.max(0, requestCash), Math.max(0, partner.cash)),
      offerProps,
      requestProps,
      offerGoojf,
      requestGoojf,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#132029] border border-slate-700 rounded-2xl p-5 shadow-2xl max-h-[88vh] overflow-y-auto space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-white">Propose Trade</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trade builder"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Trade Partner</label>
          <select
            value={partner.id}
            onChange={(e) => {
              setTargetId(e.target.value);
              setRequestProps([]);
              setRequestGoojf(0);
            }}
            className="w-full min-h-[44px] bg-[#0b141a] border border-slate-700 rounded-xl px-3 text-sm text-white"
          >
            {others.map((o) => (
              <option key={o.id} value={o.id}>
                {o.emoji} {o.name} (${o.cash})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Your Offer */}
          <div className="bg-[#0b141a] border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-bold text-emerald-400">You Offer</div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Cash (Max ${Math.max(0, me.cash)})
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(0, me.cash)}
                value={offerCash}
                onChange={(e) => setOfferCash(Number(e.target.value) || 0)}
                className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-sm font-mono-num text-white"
              />
            </div>
            {me.goojfCards > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={offerGoojf > 0}
                  onChange={(e) => setOfferGoojf(e.target.checked ? 1 : 0)}
                />
                Include Get Out of Jail Free Card
              </label>
            )}
            <div className="space-y-1 max-h-36 overflow-y-auto">
              <div className="text-[11px] text-slate-400">Unimproved Properties</div>
              {myTradables.length === 0 ? (
                <p className="text-xs text-slate-500">None available</p>
              ) : (
                myTradables.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-slate-200 py-0.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offerProps.includes(s.id)}
                      onChange={() => toggleId(offerProps, s.id, setOfferProps)}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: s.color ? COLOR_HEX[s.color] : '#475569' }}
                    />
                    <span className="truncate">{s.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Your Request */}
          <div className="bg-[#0b141a] border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-bold text-amber-300">You Request</div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Cash (Max ${Math.max(0, partner.cash)})
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(0, partner.cash)}
                value={requestCash}
                onChange={(e) => setRequestCash(Number(e.target.value) || 0)}
                className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-sm font-mono-num text-white"
              />
            </div>
            {partner.goojfCards > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={requestGoojf > 0}
                  onChange={(e) => setRequestGoojf(e.target.checked ? 1 : 0)}
                />
                Request Get Out of Jail Free Card
              </label>
            )}
            <div className="space-y-1 max-h-36 overflow-y-auto">
              <div className="text-[11px] text-slate-400">Their Unimproved Properties</div>
              {partnerTradables.length === 0 ? (
                <p className="text-xs text-slate-500">None available</p>
              ) : (
                partnerTradables.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-slate-200 py-0.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requestProps.includes(s.id)}
                      onChange={() => toggleId(requestProps, s.id, setRequestProps)}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: s.color ? COLOR_HEX[s.color] : '#475569' }}
                    />
                    <span className="truncate">{s.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl"
          >
            Send Offer
          </button>
        </div>
      </form>
    </div>
  );
};

interface IncomingProps {
  trade: TradeOffer | null;
  currentUserId: string;
  onAccept: (trade: TradeOffer) => void;
  onDecline: () => void;
}

export const IncomingTradeModal: React.FC<IncomingProps> = ({
  trade,
  currentUserId,
  onAccept,
  onDecline,
}) => {
  if (!trade || trade.toId !== currentUserId) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#132029] border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4">
        <h3 className="font-display text-xl font-bold text-white">
          Trade Offer from {trade.fromName}
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-[#0b141a] border border-slate-800 rounded-xl p-3 space-y-1">
            <div className="font-bold text-emerald-400">You Receive</div>
            <div className="font-mono-num text-white">${trade.offerCash} cash</div>
            {trade.offerGoojf > 0 && <div className="text-slate-300">{trade.offerGoojf} Jail Free card</div>}
            {trade.offerProps.map((id) => (
              <div key={id} className="text-slate-200 font-medium">
                {SPACES[id]?.name}
              </div>
            ))}
          </div>
          <div className="bg-[#0b141a] border border-slate-800 rounded-xl p-3 space-y-1">
            <div className="font-bold text-amber-300">You Give</div>
            <div className="font-mono-num text-white">${trade.requestCash} cash</div>
            {trade.requestGoojf > 0 && <div className="text-slate-300">{trade.requestGoojf} Jail Free card</div>}
            {trade.requestProps.map((id) => (
              <div key={id} className="text-slate-200 font-medium">
                {SPACES[id]?.name}
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onDecline}
            className="flex-1 min-h-[44px] bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm rounded-xl"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => onAccept(trade)}
            className="flex-1 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl"
          >
            Accept Trade
          </button>
        </div>
      </div>
    </div>
  );
};
