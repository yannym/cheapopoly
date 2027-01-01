import { CHANCE_CARDS, CHEST_CARDS, DEFAULT_RULES, SPACES } from './constants';
import {
  BoardSpace,
  HouseRules,
  MonopolyGameState,
  PlayerState,
  PropertyState,
  TradeOffer,
} from './types';

export function cloneState(state: MonopolyGameState): MonopolyGameState {
  return JSON.parse(JSON.stringify(state)) as MonopolyGameState;
}

export function shuffleIndices(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function addLog(state: MonopolyGameState, message: string) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    msg: message,
    ts: Date.now(),
  };
  state.log = [entry, ...(state.log || [])].slice(0, 40);
  state.lastToast = entry;
}

export function createInitialProperties(): Record<string, PropertyState> {
  const properties: Record<string, PropertyState> = {};
  for (const space of SPACES) {
    if (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') {
      properties[String(space.id)] = { owner: null, houses: 0, mortgaged: false };
    }
  }
  return properties;
}

export function createGameState(
  code: string,
  players: PlayerState[],
  rules: HouseRules = DEFAULT_RULES,
  status: 'waiting' | 'playing' = 'waiting'
): MonopolyGameState {
  const normalizedPlayers = players.map((p) => ({
    ...p,
    cash: rules.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    goojfCards: 0,
    bankrupt: false,
  }));
  const playerOrder = normalizedPlayers.map((p) => p.id);
  const hostId = normalizedPlayers[0].id;
  const firstMsg =
    status === 'playing'
      ? `Game started. ${normalizedPlayers[0].name} rolls first.`
      : `${normalizedPlayers[0].name} opened room ${code}.`;

  return {
    code,
    status,
    hostId,
    memberIds: [...playerOrder],
    players: normalizedPlayers,
    playerOrder,
    currentTurnIndex: 0,
    dice: [1, 1],
    doublesCount: 0,
    hasRolled: false,
    canRollAgain: false,
    turnPhase: 'pre_roll',
    owedToId: null,
    properties: createInitialProperties(),
    activeTrade: null,
    activeAuction: null,
    lastCard: null,
    freeParkingPot: 0,
    bankHouses: 32,
    bankHotels: 12,
    chanceDeck: shuffleIndices(16),
    chestDeck: shuffleIndices(16),
    chanceIndex: 0,
    chestIndex: 0,
    rules: { ...rules },
    winnerId: null,
    log: [{ id: `${Date.now()}-init`, msg: firstMsg, ts: Date.now() }],
    lastToast: null,
  };
}

export function getActivePlayer(state: MonopolyGameState): PlayerState | undefined {
  const pid = state.playerOrder[state.currentTurnIndex];
  return state.players.find((p) => p.id === pid);
}

export function getPlayerById(state: MonopolyGameState, pid: string | null | undefined): PlayerState | undefined {
  if (!pid) return undefined;
  return state.players.find((p) => p.id === pid);
}

export function getColorGroupSpaces(color: string): BoardSpace[] {
  return SPACES.filter((s) => s.type === 'property' && s.color === color);
}

export function hasFullColorSet(state: MonopolyGameState, playerId: string, color: string): boolean {
  const group = getColorGroupSpaces(color);
  return group.length > 0 && group.every((s) => state.properties[String(s.id)]?.owner === playerId);
}

export function hasAnyBuildingsInGroup(state: MonopolyGameState, color: string): boolean {
  return getColorGroupSpaces(color).some((s) => (state.properties[String(s.id)]?.houses || 0) > 0);
}

export function canBuildHouse(state: MonopolyGameState, playerId: string, spaceId: number): { ok: boolean; reason?: string } {
  const space = SPACES[spaceId];
  const prop = state.properties[String(spaceId)];
  const player = getPlayerById(state, playerId);
  if (!space || space.type !== 'property' || !space.color || !space.houseCost || !prop || !player) {
    return { ok: false, reason: 'Not buildable' };
  }
  if (prop.owner !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.mortgaged) return { ok: false, reason: 'Mortgaged' };
  if (!hasFullColorSet(state, playerId, space.color)) return { ok: false, reason: 'Need full color set' };

  const group = getColorGroupSpaces(space.color);
  if (group.some((s) => state.properties[String(s.id)]?.mortgaged)) {
    return { ok: false, reason: 'Group has mortgaged property' };
  }
  if (prop.houses >= 5) return { ok: false, reason: 'Hotel already built' };

  const minHouses = Math.min(...group.map((s) => state.properties[String(s.id)]?.houses || 0));
  if (prop.houses > minHouses) {
    return { ok: false, reason: 'Must build evenly across color set' };
  }

  if (prop.houses < 4 && state.bankHouses <= 0) return { ok: false, reason: 'Bank out of houses' };
  if (prop.houses === 4 && state.bankHotels <= 0) return { ok: false, reason: 'Bank out of hotels' };
  if (player.cash < space.houseCost) return { ok: false, reason: `Need $${space.houseCost}` };

  return { ok: true };
}

export function canSellHouse(state: MonopolyGameState, playerId: string, spaceId: number): { ok: boolean; reason?: string } {
  const space = SPACES[spaceId];
  const prop = state.properties[String(spaceId)];
  if (!space || space.type !== 'property' || !space.color || !prop || prop.owner !== playerId) {
    return { ok: false, reason: 'Cannot sell' };
  }
  if (prop.houses <= 0) return { ok: false, reason: 'No buildings' };
  const group = getColorGroupSpaces(space.color);
  const maxHouses = Math.max(...group.map((s) => state.properties[String(s.id)]?.houses || 0));
  if (prop.houses < maxHouses) {
    return { ok: false, reason: 'Must sell evenly across color set' };
  }
  return { ok: true };
}

export function canMortgage(state: MonopolyGameState, playerId: string, spaceId: number): { ok: boolean; reason?: string } {
  const space = SPACES[spaceId];
  const prop = state.properties[String(spaceId)];
  if (!space || !prop || prop.owner !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.mortgaged) return { ok: false, reason: 'Already mortgaged' };
  if (space.type === 'property' && space.color && hasAnyBuildingsInGroup(state, space.color)) {
    return { ok: false, reason: 'Sell all buildings in color set first' };
  }
  return { ok: true };
}

export function isTradableProperty(state: MonopolyGameState, spaceId: number): boolean {
  const space = SPACES[spaceId];
  if (!space) return false;
  if (space.type === 'property' && space.color) {
    return !hasAnyBuildingsInGroup(state, space.color);
  }
  return space.type === 'railroad' || space.type === 'utility';
}

export function calculateRent(
  state: MonopolyGameState,
  space: BoardSpace,
  diceTotal: number,
  multiplier = 1
): number {
  const prop = state.properties[String(space.id)];
  if (!prop || !prop.owner || prop.mortgaged) return 0;

  if (space.type === 'railroad' && space.rents) {
    const ownedCount = SPACES.filter(
      (s) => s.type === 'railroad' && state.properties[String(s.id)]?.owner === prop.owner && !state.properties[String(s.id)]?.mortgaged
    ).length;
    return (space.rents[Math.max(0, ownedCount - 1)] || 25) * multiplier;
  }

  if (space.type === 'utility') {
    if (multiplier === 10) return diceTotal * 10;
    const ownedCount = SPACES.filter(
      (s) => s.type === 'utility' && state.properties[String(s.id)]?.owner === prop.owner && !state.properties[String(s.id)]?.mortgaged
    ).length;
    return diceTotal * (ownedCount >= 2 ? 10 : 4);
  }

  if (space.type === 'property' && space.rents && space.color) {
    if (prop.houses > 0) {
      return space.rents[prop.houses];
    }
    const monopoly = hasFullColorSet(state, prop.owner, space.color);
    return monopoly ? space.rents[0] * 2 : space.rents[0];
  }
  return 0;
}

export function calculateNetWorth(state: MonopolyGameState, playerId: string): number {
  const p = getPlayerById(state, playerId);
  if (!p || p.bankrupt) return 0;
  let total = p.cash;
  for (const space of SPACES) {
    const prop = state.properties[String(space.id)];
    if (prop?.owner === playerId) {
      total += prop.mortgaged ? Math.floor((space.price || 0) / 2) : (space.price || 0);
      if (prop.houses > 0 && space.houseCost) {
        total += prop.houses * Math.floor(space.houseCost / 2);
      }
    }
  }
  return total;
}

function finalizePostLandingPhase(state: MonopolyGameState, player: PlayerState) {
  if (player.cash < 0) {
    state.turnPhase = 'debt';
    return;
  }
  const space = SPACES[player.position];
  const prop = state.properties[String(space.id)];
  const isBuyable =
    (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') &&
    prop &&
    !prop.owner &&
    !player.inJail;

  if (isBuyable) {
    if (player.cash >= (space.price || 0)) {
      state.turnPhase = 'action';
    } else if (state.rules.auctionsEnabled) {
      startAuctionOnSpace(state, space.id);
    } else {
      state.turnPhase = state.canRollAgain ? 'pre_roll' : 'end_turn';
    }
  } else {
    state.turnPhase = state.canRollAgain ? 'pre_roll' : 'end_turn';
  }
}

export function startAuctionOnSpace(state: MonopolyGameState, spaceId: number) {
  const activeBidders = state.playerOrder.filter((id) => {
    const p = getPlayerById(state, id);
    return p && !p.bankrupt;
  });
  if (activeBidders.length === 0) {
    state.turnPhase = state.canRollAgain ? 'pre_roll' : 'end_turn';
    return;
  }
  state.activeAuction = {
    spaceId,
    currentBid: 0,
    highestBidderId: null,
    passedIds: [],
    activeBidderId: activeBidders[0],
  };
  state.turnPhase = 'auction';
  addLog(state, `Auction started for ${SPACES[spaceId].name}.`);
}

function chargePlayer(
  state: MonopolyGameState,
  payer: PlayerState,
  amount: number,
  creditorId: string | null,
  reason: string
) {
  payer.cash -= amount;
  if (creditorId) {
    const creditor = getPlayerById(state, creditorId);
    if (creditor && !creditor.bankrupt) {
      creditor.cash += amount;
    }
  } else if (state.rules.freeParkingJackpot) {
    state.freeParkingPot += amount;
  }
  if (payer.cash < 0) {
    state.owedToId = creditorId;
    addLog(state, `${payer.name} owes $${Math.abs(payer.cash)} (${reason}) and must raise funds.`);
  }
}

function sendToJail(state: MonopolyGameState, player: PlayerState) {
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.canRollAgain = false;
  state.doublesCount = 0;
}

function drawDeckCard(state: MonopolyGameState, deckType: 'chance' | 'chest') {
  if (deckType === 'chance') {
    const idx = state.chanceDeck[state.chanceIndex % 16];
    state.chanceIndex += 1;
    if (state.chanceIndex >= 16) {
      state.chanceDeck = shuffleIndices(16);
      state.chanceIndex = 0;
    }
    return CHANCE_CARDS[idx];
  } else {
    const idx = state.chestDeck[state.chestIndex % 16];
    state.chestIndex += 1;
    if (state.chestIndex >= 16) {
      state.chestDeck = shuffleIndices(16);
      state.chestIndex = 0;
    }
    return CHEST_CARDS[idx];
  }
}

function movePlayerTo(
  state: MonopolyGameState,
  player: PlayerState,
  targetPos: number,
  collectGo: boolean,
  diceTotal: number,
  rentMultiplier = 1
) {
  const oldPos = player.position;
  if (collectGo && (targetPos < oldPos || targetPos === 0)) {
    const goReward = targetPos === 0 && state.rules.doubleOnGo ? 400 : 200;
    player.cash += goReward;
    addLog(state, `${player.name} ${targetPos === 0 ? 'landed on GO' : 'passed GO'} and collected $${goReward}.`);
  }
  player.position = targetPos;
  resolveLanding(state, player, SPACES[targetPos], diceTotal, rentMultiplier);
}

export function resolveLanding(
  state: MonopolyGameState,
  player: PlayerState,
  space: BoardSpace,
  diceTotal: number,
  rentMultiplier = 1
) {
  if (space.type === 'gotojail') {
    sendToJail(state, player);
    addLog(state, `${player.name} was sent directly to Jail.`);
    return;
  }

  if (space.type === 'parking') {
    if (state.rules.freeParkingJackpot && state.freeParkingPot > 0) {
      const pot = state.freeParkingPot;
      player.cash += pot;
      state.freeParkingPot = 0;
      addLog(state, `${player.name} collected $${pot} from the Free Parking jackpot.`);
    }
    return;
  }

  if (space.type === 'tax' && space.amount) {
    addLog(state, `${player.name} paid $${space.amount} for ${space.name}.`);
    chargePlayer(state, player, space.amount, null, space.name);
    return;
  }

  if (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') {
    const prop = state.properties[String(space.id)];
    if (prop?.owner && prop.owner !== player.id && !prop.mortgaged) {
      const rent = calculateRent(state, space, diceTotal, rentMultiplier);
      const owner = getPlayerById(state, prop.owner);
      addLog(state, `${player.name} paid $${rent} rent to ${owner?.name || 'owner'} on ${space.name}.`);
      chargePlayer(state, player, rent, prop.owner, `rent on ${space.name}`);
    }
    return;
  }

  if (space.type === 'chance' || space.type === 'chest') {
    const card = drawDeckCard(state, space.type);
    state.lastCard = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      deck: space.type,
      text: card.text,
      playerName: player.name,
    };
    addLog(state, `${player.name} drew ${space.type === 'chance' ? 'Chance' : 'Community Chest'}: ${card.text}`);

    const act = card.action;
    if (act.type === 'cash') {
      if (act.amount >= 0) {
        player.cash += act.amount;
      } else {
        chargePlayer(state, player, Math.abs(act.amount), null, card.text);
      }
    } else if (act.type === 'move') {
      movePlayerTo(state, player, act.target, true, diceTotal);
    } else if (act.type === 'nearest') {
      const targets = act.targetType === 'railroad' ? [5, 15, 25, 35] : [12, 28];
      const nextTarget = targets.find((t) => t > player.position) ?? targets[0];
      const mult = act.targetType === 'railroad' ? 2 : 10;
      const freshRoll =
        act.targetType === 'utility'
          ? Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1
          : diceTotal;
      movePlayerTo(state, player, nextTarget, true, freshRoll, mult);
    } else if (act.type === 'back') {
      const targetPos = (player.position - act.steps + 40) % 40;
      player.position = targetPos;
      resolveLanding(state, player, SPACES[targetPos], diceTotal);
    } else if (act.type === 'jail') {
      sendToJail(state, player);
    } else if (act.type === 'goojf') {
      player.goojfCards += 1;
    } else if (act.type === 'repairs') {
      let houses = 0;
      let hotels = 0;
      Object.values(state.properties).forEach((pr) => {
        if (pr.owner === player.id) {
          if (pr.houses === 5) hotels += 1;
          else houses += pr.houses;
        }
      });
      const fee = houses * act.house + hotels * act.hotel;
      if (fee > 0) {
        addLog(state, `${player.name} paid $${fee} for property repairs.`);
        chargePlayer(state, player, fee, null, 'property repairs');
      }
    } else if (act.type === 'collect_all') {
      let collected = 0;
      for (const other of state.players) {
        if (!other.bankrupt && other.id !== player.id) {
          const paid = Math.min(Math.max(0, other.cash), act.amount);
          other.cash -= act.amount;
          collected += paid;
        }
      }
      player.cash += collected;
    } else if (act.type === 'pay_all') {
      const others = state.players.filter((o) => !o.bankrupt && o.id !== player.id);
      const total = others.length * act.amount;
      others.forEach((o) => {
        o.cash += act.amount;
      });
      player.cash -= total;
      if (player.cash < 0) state.owedToId = null;
    }
  }
}

export function performRollDice(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getActivePlayer(next);
  if (!player || player.id !== actorId || next.status !== 'playing') return next;
  if (next.turnPhase !== 'pre_roll') return next;

  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const total = d1 + d2;
  const isDoubles = d1 === d2;

  next.dice = [d1, d2];
  next.hasRolled = true;
  next.canRollAgain = false;

  if (player.inJail) {
    if (isDoubles) {
      player.inJail = false;
      player.jailTurns = 0;
      addLog(next, `${player.name} rolled doubles (${d1}+${d2}) and escaped Jail.`);
    } else {
      player.jailTurns += 1;
      if (player.jailTurns >= 3) {
        player.inJail = false;
        player.jailTurns = 0;
        addLog(next, `${player.name} rolled ${d1}+${d2}, paid $50 on 3rd turn, and exited Jail.`);
        chargePlayer(next, player, 50, null, 'Jail fine');
        if (player.cash < 0) {
          next.turnPhase = 'debt';
          return next;
        }
      } else {
        addLog(next, `${player.name} rolled ${d1}+${d2} — remains in Jail (${player.jailTurns}/3).`);
        next.turnPhase = 'end_turn';
        return next;
      }
    }
  } else {
    if (isDoubles) {
      next.doublesCount += 1;
      if (next.doublesCount >= 3) {
        sendToJail(next, player);
        addLog(next, `${player.name} rolled 3 consecutive doubles and went to Jail.`);
        next.turnPhase = 'end_turn';
        return next;
      }
      next.canRollAgain = true;
    } else {
      next.doublesCount = 0;
    }
  }

  const oldPos = player.position;
  const newPos = (oldPos + total) % 40;
  if (newPos < oldPos || newPos === 0) {
    const reward = newPos === 0 && next.rules.doubleOnGo ? 400 : 200;
    player.cash += reward;
    addLog(next, `${player.name} ${newPos === 0 ? 'landed on GO' : 'passed GO'} (+$${reward}).`);
  }
  player.position = newPos;
  const space = SPACES[newPos];
  addLog(next, `${player.name} rolled ${d1}+${d2}=${total}${isDoubles ? ' (Doubles)' : ''} → ${space.name}`);

  resolveLanding(next, player, space, total);
  finalizePostLandingPhase(next, player);
  return next;
}

export function performBuyProperty(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getActivePlayer(next);
  if (!player || player.id !== actorId || next.turnPhase !== 'action') return next;
  const space = SPACES[player.position];
  const prop = next.properties[String(space.id)];
  if (!prop || prop.owner || !space.price || player.cash < space.price) return next;

  player.cash -= space.price;
  prop.owner = player.id;
  addLog(next, `${player.name} bought ${space.name} for $${space.price}.`);
  next.turnPhase = next.canRollAgain ? 'pre_roll' : 'end_turn';
  return next;
}

export function performDeclineProperty(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getActivePlayer(next);
  if (!player || player.id !== actorId || next.turnPhase !== 'action') return next;

  if (next.rules.auctionsEnabled) {
    startAuctionOnSpace(next, player.position);
  } else {
    addLog(next, `${player.name} declined to buy ${SPACES[player.position].name}.`);
    next.turnPhase = next.canRollAgain ? 'pre_roll' : 'end_turn';
  }
  return next;
}

function advanceAuctionBidder(state: MonopolyGameState) {
  const auc = state.activeAuction;
  if (!auc) return;
  const eligible = state.playerOrder.filter((id) => {
    const p = getPlayerById(state, id);
    return p && !p.bankrupt && !auc.passedIds.includes(id);
  });

  if (eligible.length === 0 || (eligible.length === 1 && auc.highestBidderId === eligible[0])) {
    const space = SPACES[auc.spaceId];
    if (auc.highestBidderId && auc.currentBid > 0) {
      const winner = getPlayerById(state, auc.highestBidderId);
      if (winner) {
        winner.cash -= auc.currentBid;
        state.properties[String(auc.spaceId)].owner = winner.id;
        addLog(state, `${winner.name} won ${space.name} at auction for $${auc.currentBid}.`);
      }
    } else {
      addLog(state, `Auction for ${space.name} ended with no bids.`);
    }
    state.activeAuction = null;
    const activePlayer = getActivePlayer(state);
    if (activePlayer && activePlayer.cash < 0) {
      state.turnPhase = 'debt';
    } else {
      state.turnPhase = state.canRollAgain ? 'pre_roll' : 'end_turn';
    }
    return;
  }

  const curIdx = eligible.indexOf(auc.activeBidderId);
  const nextIdx = curIdx === -1 ? 0 : (curIdx + 1) % eligible.length;
  auc.activeBidderId = eligible[nextIdx];
}

export function performAuctionBid(state: MonopolyGameState, bidderId: string, amount: number): MonopolyGameState {
  const next = cloneState(state);
  const auc = next.activeAuction;
  const bidder = getPlayerById(next, bidderId);
  if (!auc || next.turnPhase !== 'auction' || !bidder || bidder.bankrupt) return next;
  if (auc.activeBidderId !== bidderId) return next;
  const minBid = auc.highestBidderId ? auc.currentBid + 10 : 10;
  if (amount < minBid || amount > bidder.cash) return next;

  auc.currentBid = amount;
  auc.highestBidderId = bidderId;
  addLog(next, `${bidder.name} bid $${amount} for ${SPACES[auc.spaceId].name}.`);
  advanceAuctionBidder(next);
  return next;
}

export function performAuctionPass(state: MonopolyGameState, bidderId: string): MonopolyGameState {
  const next = cloneState(state);
  const auc = next.activeAuction;
  const bidder = getPlayerById(next, bidderId);
  if (!auc || next.turnPhase !== 'auction' || !bidder) return next;
  if (auc.activeBidderId !== bidderId) return next;

  if (!auc.passedIds.includes(bidderId)) {
    auc.passedIds.push(bidderId);
    addLog(next, `${bidder.name} passed on the auction.`);
  }
  advanceAuctionBidder(next);
  return next;
}

export function performPayJailFine(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getPlayerById(next, actorId);
  if (!player || !player.inJail || next.turnPhase !== 'pre_roll' || player.cash < 50) return next;
  player.inJail = false;
  player.jailTurns = 0;
  chargePlayer(next, player, 50, null, 'Jail bail');
  addLog(next, `${player.name} paid $50 bail to leave Jail.`);
  return next;
}

export function performUseJailCard(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getPlayerById(next, actorId);
  if (!player || !player.inJail || next.turnPhase !== 'pre_roll' || player.goojfCards <= 0) return next;
  player.goojfCards -= 1;
  player.inJail = false;
  player.jailTurns = 0;
  addLog(next, `${player.name} used a Get Out of Jail Free card.`);
  return next;
}

export function performBuildHouse(state: MonopolyGameState, actorId: string, spaceId: number): MonopolyGameState {
  const check = canBuildHouse(state, actorId, spaceId);
  if (!check.ok) return state;
  const next = cloneState(state);
  const player = getPlayerById(next, actorId)!;
  const space = SPACES[spaceId];
  const prop = next.properties[String(spaceId)];

  player.cash -= space.houseCost!;
  if (prop.houses === 4) {
    prop.houses = 5;
    next.bankHotels -= 1;
    next.bankHouses += 4;
    addLog(next, `${player.name} built a Hotel on ${space.name}.`);
  } else {
    prop.houses += 1;
    next.bankHouses -= 1;
    addLog(next, `${player.name} built house #${prop.houses} on ${space.name}.`);
  }
  return next;
}

export function performSellHouse(state: MonopolyGameState, actorId: string, spaceId: number): MonopolyGameState {
  const check = canSellHouse(state, actorId, spaceId);
  if (!check.ok) return state;
  const next = cloneState(state);
  const player = getPlayerById(next, actorId)!;
  const space = SPACES[spaceId];
  const prop = next.properties[String(spaceId)];
  const refund = Math.floor((space.houseCost || 0) / 2);

  if (prop.houses === 5) {
    if (next.bankHouses >= 4) {
      prop.houses = 4;
      next.bankHotels += 1;
      next.bankHouses -= 4;
      player.cash += refund;
      addLog(next, `${player.name} sold Hotel on ${space.name} (+$${refund}).`);
    } else {
      const soldCount = 5 - next.bankHouses;
      prop.houses = next.bankHouses;
      next.bankHotels += 1;
      next.bankHouses = 0;
      player.cash += refund * soldCount;
      addLog(next, `${player.name} liquidated buildings on ${space.name} (+$${refund * soldCount}).`);
    }
  } else {
    prop.houses -= 1;
    next.bankHouses += 1;
    player.cash += refund;
    addLog(next, `${player.name} sold a house on ${space.name} (+$${refund}).`);
  }

  if (next.turnPhase === 'debt' && getActivePlayer(next)?.id === actorId && player.cash >= 0) {
    next.owedToId = null;
    next.turnPhase = next.canRollAgain ? 'pre_roll' : 'end_turn';
  }
  return next;
}

export function performToggleMortgage(state: MonopolyGameState, actorId: string, spaceId: number): MonopolyGameState {
  const next = cloneState(state);
  const player = getPlayerById(next, actorId);
  const space = SPACES[spaceId];
  const prop = next.properties[String(spaceId)];
  if (!player || !space || !space.price || !prop || prop.owner !== actorId) return state;

  if (!prop.mortgaged) {
    if (!canMortgage(next, actorId, spaceId).ok) return state;
    const val = Math.floor(space.price / 2);
    prop.mortgaged = true;
    player.cash += val;
    addLog(next, `${player.name} mortgaged ${space.name} (+$${val}).`);
  } else {
    const cost = Math.ceil((space.price / 2) * 1.1);
    if (player.cash < cost) return state;
    prop.mortgaged = false;
    player.cash -= cost;
    addLog(next, `${player.name} unmortgaged ${space.name} (-$${cost}).`);
  }

  if (next.turnPhase === 'debt' && getActivePlayer(next)?.id === actorId && player.cash >= 0) {
    next.owedToId = null;
    next.turnPhase = next.canRollAgain ? 'pre_roll' : 'end_turn';
  }
  return next;
}

export function performAcceptTrade(state: MonopolyGameState, trade: TradeOffer): MonopolyGameState {
  const next = cloneState(state);
  const fromP = getPlayerById(next, trade.fromId);
  const toP = getPlayerById(next, trade.toId);
  if (!fromP || !toP || fromP.bankrupt || toP.bankrupt) return state;
  if (fromP.cash < trade.offerCash || toP.cash < trade.requestCash) return state;
  if (fromP.goojfCards < trade.offerGoojf || toP.goojfCards < trade.requestGoojf) return state;

  for (const sid of trade.offerProps) {
    if (next.properties[String(sid)]?.owner !== fromP.id || !isTradableProperty(next, sid)) return state;
  }
  for (const sid of trade.requestProps) {
    if (next.properties[String(sid)]?.owner !== toP.id || !isTradableProperty(next, sid)) return state;
  }

  fromP.cash -= trade.offerCash;
  toP.cash += trade.offerCash;
  toP.cash -= trade.requestCash;
  fromP.cash += trade.requestCash;
  fromP.goojfCards -= trade.offerGoojf;
  toP.goojfCards += trade.offerGoojf;
  toP.goojfCards -= trade.requestGoojf;
  fromP.goojfCards += trade.requestGoojf;

  trade.offerProps.forEach((sid) => {
    next.properties[String(sid)].owner = toP.id;
  });
  trade.requestProps.forEach((sid) => {
    next.properties[String(sid)].owner = fromP.id;
  });

  next.activeTrade = null;
  addLog(next, `${toP.name} accepted trade with ${fromP.name}.`);

  const activeP = getActivePlayer(next);
  if (next.turnPhase === 'debt' && activeP && activeP.cash >= 0) {
    next.owedToId = null;
    next.turnPhase = next.canRollAgain ? 'pre_roll' : 'end_turn';
  }
  return next;
}

export function performEndTurn(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const active = getActivePlayer(next);
  if (!active || active.id !== actorId) return next;
  if (active.cash < 0) {
    next.turnPhase = 'debt';
    return next;
  }

  let idx = next.currentTurnIndex;
  for (let i = 0; i < next.playerOrder.length; i++) {
    idx = (idx + 1) % next.playerOrder.length;
    const candidate = getPlayerById(next, next.playerOrder[idx]);
    if (candidate && !candidate.bankrupt) break;
  }

  next.currentTurnIndex = idx;
  next.hasRolled = false;
  next.canRollAgain = false;
  next.doublesCount = 0;
  next.owedToId = null;

  const nextP = getActivePlayer(next)!;
  if (nextP.cash < 0) {
    next.turnPhase = 'debt';
    addLog(next, `${nextP.name}'s turn — must resolve $${Math.abs(nextP.cash)} debt first.`);
  } else {
    next.turnPhase = 'pre_roll';
    addLog(next, `${nextP.name}'s turn.`);
  }
  return next;
}

export function performBankruptcy(state: MonopolyGameState, actorId: string): MonopolyGameState {
  const next = cloneState(state);
  const player = getPlayerById(next, actorId);
  if (!player || player.bankrupt) return next;

  const creditor = next.owedToId ? getPlayerById(next, next.owedToId) : undefined;
  let liquidatedCash = Math.max(0, player.cash);

  // Liquidate all buildings to the bank first
  for (const space of SPACES) {
    const prop = next.properties[String(space.id)];
    if (prop && prop.owner === player.id) {
      if (prop.houses > 0) {
        const refund = Math.floor((space.houseCost || 0) / 2) * prop.houses;
        liquidatedCash += refund;
        if (prop.houses === 5) next.bankHotels = Math.min(12, next.bankHotels + 1);
        else next.bankHouses = Math.min(32, next.bankHouses + prop.houses);
        prop.houses = 0;
      }
      if (creditor && !creditor.bankrupt) {
        prop.owner = creditor.id;
      } else {
        prop.owner = null;
        prop.mortgaged = false;
      }
    }
  }

  if (creditor && !creditor.bankrupt) {
    creditor.cash += liquidatedCash;
    creditor.goojfCards += player.goojfCards;
    addLog(next, `${player.name} went bankrupt. Assets transferred to ${creditor.name}.`);
  } else {
    addLog(next, `${player.name} declared bankruptcy. Properties returned to Bank.`);
  }

  player.cash = 0;
  player.goojfCards = 0;
  player.inJail = false;
  player.bankrupt = true;

  const survivors = next.players.filter((p) => !p.bankrupt);
  if (survivors.length <= 1) {
    next.status = 'finished';
    next.turnPhase = 'finished';
    next.winnerId = survivors[0]?.id || null;
    next.activeAuction = null;
    next.activeTrade = null;
    if (survivors[0]) {
      addLog(next, `🏆 ${survivors[0].name} wins the game!`);
    }
    return next;
  }

  if (getActivePlayer(next)?.id === player.id) {
    let idx = next.currentTurnIndex;
    for (let i = 0; i < next.playerOrder.length; i++) {
      idx = (idx + 1) % next.playerOrder.length;
      const cand = getPlayerById(next, next.playerOrder[idx]);
      if (cand && !cand.bankrupt) break;
    }
    next.currentTurnIndex = idx;
    next.hasRolled = false;
    next.canRollAgain = false;
    next.doublesCount = 0;
    next.owedToId = null;
    next.turnPhase = 'pre_roll';
    next.activeAuction = null;
  }
  return next;
}

// ==================== AI BOT LOGIC (LOCAL / SOLO TABLETOP) ====================
export function executeBotStep(state: MonopolyGameState): MonopolyGameState {
  if (state.status !== 'playing') return state;

  // 1. Handle active auction if it's a bot's turn to bid
  if (state.turnPhase === 'auction' && state.activeAuction) {
    const auc = state.activeAuction;
    const bidder = getPlayerById(state, auc.activeBidderId);
    if (!bidder || !bidder.isBot) return state;

    const space = SPACES[auc.spaceId];
    const baseVal = space.price || 100;
    const completesColor =
      space.type === 'property' &&
      space.color &&
      getColorGroupSpaces(space.color).filter((s) => state.properties[String(s.id)]?.owner === bidder.id).length >=
        getColorGroupSpaces(space.color).length - 1;
    const maxWilling = Math.min(bidder.cash - 50, Math.floor(baseVal * (completesColor ? 1.35 : 0.95)));
    const nextBid = auc.highestBidderId ? auc.currentBid + 10 : 10;

    if (auc.highestBidderId !== bidder.id && nextBid <= maxWilling && bidder.cash >= nextBid) {
      return performAuctionBid(state, bidder.id, nextBid);
    }
    return performAuctionPass(state, bidder.id);
  }

  // 2. Handle incoming trade for a bot
  if (state.activeTrade) {
    const trade = state.activeTrade;
    const target = getPlayerById(state, trade.toId);
    if (target?.isBot) {
      // Bot evaluates net asset value
      const offerVal =
        trade.offerCash +
        trade.offerGoojf * 50 +
        trade.offerProps.reduce((sum, sid) => sum + (SPACES[sid]?.price || 0), 0);
      const reqVal =
        trade.requestCash +
        trade.requestGoojf * 50 +
        trade.requestProps.reduce((sum, sid) => sum + (SPACES[sid]?.price || 0), 0);
      if (offerVal >= reqVal * 1.1 && target.cash >= trade.requestCash) {
        return performAcceptTrade(state, trade);
      }
      const next = cloneState(state);
      addLog(next, `${target.name} declined the trade offer.`);
      next.activeTrade = null;
      return next;
    }
  }

  const active = getActivePlayer(state);
  if (!active || !active.isBot) return state;

  // 3. Debt resolution
  if (state.turnPhase === 'debt') {
    // Try selling houses first
    for (const space of SPACES) {
      if (canSellHouse(state, active.id, space.id).ok) {
        return performSellHouse(state, active.id, space.id);
      }
    }
    // Try mortgaging
    for (const space of SPACES) {
      if (canMortgage(state, active.id, space.id).ok) {
        return performToggleMortgage(state, active.id, space.id);
      }
    }
    return performBankruptcy(state, active.id);
  }

  // 4. Pre-roll: Escape jail if smart, otherwise roll
  if (state.turnPhase === 'pre_roll') {
    if (active.inJail) {
      if (active.goojfCards > 0) {
        return performUseJailCard(state, active.id);
      }
      if (active.cash >= 250 && active.jailTurns >= 1) {
        return performPayJailFine(state, active.id);
      }
    }
    return performRollDice(state, active.id);
  }

  // 5. Action phase: buy or auction
  if (state.turnPhase === 'action') {
    const space = SPACES[active.position];
    const price = space.price || 0;
    if (active.cash >= price + 60 || (active.cash >= price && price <= 200)) {
      return performBuyProperty(state, active.id);
    }
    return performDeclineProperty(state, active.id);
  }

  // 6. End turn: build houses if flush with cash, then end turn
  if (state.turnPhase === 'end_turn') {
    if (active.cash > 450) {
      for (const space of SPACES) {
        const check = canBuildHouse(state, active.id, space.id);
        if (check.ok && active.cash - (space.houseCost || 0) >= 220) {
          return performBuildHouse(state, active.id, space.id);
        }
      }
    }
    return performEndTurn(state, active.id);
  }

  return state;
}
