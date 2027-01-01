import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { addLog, createGameState, generateRoomCode, shuffleIndices } from '../game/engine';
import { HouseRules, MonopolyGameState, PlayerState, TokenOption } from '../game/types';
import { auth, db, handleFirestoreError, OperationType } from './config';

const COLLECTION = 'monopoly_rooms';

function roomRef(code: string) {
  return doc(db, COLLECTION, code.toUpperCase());
}

export async function createOnlineRoom(
  playerName: string,
  token: TokenOption,
  rules: HouseRules
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required to create an online room.');

  const code = generateRoomCode();
  const hostPlayer: PlayerState = {
    id: user.uid,
    name: playerName.trim().slice(0, 20) || 'Player 1',
    token: token.id,
    emoji: token.emoji,
    color: token.color,
    cash: rules.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    goojfCards: 0,
    bankrupt: false,
  };

  const state = createGameState(code, [hostPlayer], rules, 'waiting');
  const path = `${COLLECTION}/${code}`;
  try {
    await setDoc(roomRef(code), {
      ...state,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinOnlineRoom(
  rawCode: string,
  playerName: string,
  preferredToken: TokenOption,
  allTokens: TokenOption[]
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required to join an online room.');

  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(code)) {
    throw new Error('Enter a valid 4-character room code.');
  }

  const path = `${COLLECTION}/${code}`;
  let snap;
  try {
    snap = await getDoc(roomRef(code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    throw new Error(`Room "${code}" was not found.`);
  }

  const data = snap.data() as MonopolyGameState;
  if (data.memberIds.includes(user.uid)) {
    return;
  }

  if (data.status !== 'waiting') {
    throw new Error('This match has already started.');
  }
  if (data.players.length >= 6) {
    throw new Error('This room is full (6 players maximum).');
  }

  const usedTokens = new Set(data.players.map((p) => p.token));
  const chosenToken = usedTokens.has(preferredToken.id)
    ? allTokens.find((t) => !usedTokens.has(t.id)) || preferredToken
    : preferredToken;

  const newPlayer: PlayerState = {
    id: user.uid,
    name: playerName.trim().slice(0, 20) || 'Player',
    token: chosenToken.id,
    emoji: chosenToken.emoji,
    color: chosenToken.color,
    cash: data.rules.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    goojfCards: 0,
    bankrupt: false,
  };

  const next: MonopolyGameState = {
    ...data,
    memberIds: [...data.memberIds, user.uid],
    players: [...data.players, newPlayer],
    playerOrder: [...data.playerOrder, user.uid],
  };
  addLog(next, `${newPlayer.name} joined the table (${chosenToken.emoji}).`);

  try {
    await updateDoc(roomRef(code), {
      memberIds: next.memberIds,
      players: next.players,
      playerOrder: next.playerOrder,
      log: next.log,
      lastToast: next.lastToast,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveWaitingRoom(state: MonopolyGameState): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `${COLLECTION}/${state.code}`;

  if (state.status === 'waiting' && state.hostId === user.uid) {
    try {
      await deleteDoc(roomRef(state.code));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return;
  }

  if (state.status === 'waiting' && state.memberIds.includes(user.uid)) {
    const leaving = state.players.find((p) => p.id === user.uid);
    const next: MonopolyGameState = {
      ...state,
      memberIds: state.memberIds.filter((id) => id !== user.uid),
      players: state.players.filter((p) => p.id !== user.uid),
      playerOrder: state.playerOrder.filter((id) => id !== user.uid),
    };
    addLog(next, `${leaving?.name || 'A player'} left the waiting room.`);
    try {
      await updateDoc(roomRef(state.code), {
        memberIds: next.memberIds,
        players: next.players,
        playerOrder: next.playerOrder,
        log: next.log,
        lastToast: next.lastToast,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function startOnlineRoom(state: MonopolyGameState): Promise<void> {
  const user = auth.currentUser;
  if (!user || state.hostId !== user.uid || state.players.length < 2) return;
  const path = `${COLLECTION}/${state.code}`;
  const next: MonopolyGameState = {
    ...state,
    status: 'playing',
    currentTurnIndex: 0,
    hasRolled: false,
    canRollAgain: false,
    turnPhase: 'pre_roll',
    chanceDeck: shuffleIndices(16),
    chestDeck: shuffleIndices(16),
    chanceIndex: 0,
    chestIndex: 0,
    freeParkingPot: 0,
    bankHouses: 32,
    bankHotels: 12,
  };
  addLog(next, `Match started! ${next.players[0].name} rolls first.`);

  try {
    await updateDoc(roomRef(state.code), {
      status: next.status,
      currentTurnIndex: next.currentTurnIndex,
      hasRolled: next.hasRolled,
      canRollAgain: next.canRollAgain,
      turnPhase: next.turnPhase,
      chanceDeck: next.chanceDeck,
      chestDeck: next.chestDeck,
      chanceIndex: next.chanceIndex,
      chestIndex: next.chestIndex,
      freeParkingPot: next.freeParkingPot,
      bankHouses: next.bankHouses,
      bankHotels: next.bankHotels,
      log: next.log,
      lastToast: next.lastToast,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncOnlineMove(next: MonopolyGameState): Promise<void> {
  const path = `${COLLECTION}/${next.code}`;
  try {
    await updateDoc(roomRef(next.code), {
      status: next.status,
      players: next.players,
      currentTurnIndex: next.currentTurnIndex,
      dice: next.dice,
      doublesCount: next.doublesCount,
      hasRolled: next.hasRolled,
      canRollAgain: next.canRollAgain,
      turnPhase: next.turnPhase,
      owedToId: next.owedToId ?? null,
      properties: next.properties,
      activeTrade: next.activeTrade ?? null,
      activeAuction: next.activeAuction ?? null,
      lastCard: next.lastCard ?? null,
      freeParkingPot: next.freeParkingPot,
      bankHouses: next.bankHouses,
      bankHotels: next.bankHotels,
      chanceDeck: next.chanceDeck,
      chestDeck: next.chestDeck,
      chanceIndex: next.chanceIndex,
      chestIndex: next.chestIndex,
      winnerId: next.winnerId ?? null,
      log: next.log,
      lastToast: next.lastToast ?? null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOnlineRoomOnce(code: string): Promise<MonopolyGameState | null> {
  const upper = code.toUpperCase();
  const path = `${COLLECTION}/${upper}`;
  try {
    const snap = await getDoc(roomRef(upper));
    return snap.exists() ? (snap.data() as MonopolyGameState) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToOnlineRoom(
  code: string,
  onData: (state: MonopolyGameState | null) => void,
  onError?: (err: Error) => void
) {
  const upper = code.toUpperCase();
  const path = `${COLLECTION}/${upper}`;
  return onSnapshot(
    roomRef(upper),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as MonopolyGameState);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function listMyActiveRooms(): Promise<MonopolyGameState[]> {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const q = query(
      collection(db, COLLECTION),
      where('memberIds', 'array-contains', user.uid),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as MonopolyGameState)
      .filter((r) => r.status !== 'finished');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}
