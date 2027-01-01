export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'railroad'
  | 'utility';

export type SpaceType =
  | 'go'
  | 'property'
  | 'chest'
  | 'tax'
  | 'railroad'
  | 'chance'
  | 'jail'
  | 'utility'
  | 'parking'
  | 'gotojail';

export interface BoardSpace {
  id: number;
  name: string;
  shortName: string;
  type: SpaceType;
  color?: ColorGroup;
  price?: number;
  houseCost?: number;
  rents?: number[];
  amount?: number;
  sub?: string;
}

export interface TokenOption {
  id: string;
  emoji: string;
  label: string;
  color: string;
}

export type CardAction =
  | { type: 'move'; target: number }
  | { type: 'nearest'; targetType: 'railroad' | 'utility' }
  | { type: 'back'; steps: number }
  | { type: 'cash'; amount: number }
  | { type: 'collect_all'; amount: number }
  | { type: 'pay_all'; amount: number }
  | { type: 'repairs'; house: number; hotel: number }
  | { type: 'goojf' }
  | { type: 'jail' };

export interface GameCard {
  id: number;
  deck: 'chance' | 'chest';
  text: string;
  action: CardAction;
}

export interface PlayerState {
  id: string;
  name: string;
  token: string;
  emoji: string;
  color: string;
  isBot?: boolean;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  goojfCards: number;
  bankrupt: boolean;
}

export interface PropertyState {
  owner: string | null;
  houses: number; // 0-4 houses, 5 = hotel
  mortgaged: boolean;
}

export interface TradeOffer {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  offerCash: number;
  requestCash: number;
  offerProps: number[];
  requestProps: number[];
  offerGoojf: number;
  requestGoojf: number;
}

export interface AuctionState {
  spaceId: number;
  currentBid: number;
  highestBidderId: string | null;
  passedIds: string[];
  activeBidderId: string;
}

export interface DrawnCardInfo {
  id: string;
  deck: 'chance' | 'chest';
  text: string;
  playerName: string;
}

export interface HouseRules {
  freeParkingJackpot: boolean;
  doubleOnGo: boolean;
  auctionsEnabled: boolean;
  startingCash: number;
}

export type TurnPhase =
  | 'pre_roll'
  | 'action'
  | 'debt'
  | 'auction'
  | 'end_turn'
  | 'finished';

export interface LogEntry {
  id: string;
  msg: string;
  ts: number;
}

export interface MonopolyGameState {
  code: string;
  status: 'waiting' | 'playing' | 'finished';
  hostId: string;
  memberIds: string[];
  players: PlayerState[];
  playerOrder: string[];
  currentTurnIndex: number;
  dice: [number, number];
  doublesCount: number;
  hasRolled: boolean;
  canRollAgain: boolean;
  turnPhase: TurnPhase;
  owedToId?: string | null;
  properties: Record<string, PropertyState>;
  activeTrade: TradeOffer | null;
  activeAuction: AuctionState | null;
  lastCard: DrawnCardInfo | null;
  freeParkingPot: number;
  bankHouses: number;
  bankHotels: number;
  chanceDeck: number[];
  chestDeck: number[];
  chanceIndex: number;
  chestIndex: number;
  rules: HouseRules;
  winnerId: string | null;
  log: LogEntry[];
  lastToast: LogEntry | null;
}
