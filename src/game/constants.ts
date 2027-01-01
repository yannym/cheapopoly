import { BoardSpace, ColorGroup, GameCard, HouseRules, TokenOption } from './types';

export const TOKENS: TokenOption[] = [
  { id: 'car', emoji: '🚗', label: 'Roadster', color: '#ef4444' },
  { id: 'hat', emoji: '🎩', label: 'Top Hat', color: '#3b82f6' },
  { id: 'ship', emoji: '🚢', label: 'Battleship', color: '#10b981' },
  { id: 'dog', emoji: '🐕', label: 'Scottie', color: '#a855f7' },
  { id: 'boot', emoji: '👢', label: 'Boot', color: '#f59e0b' },
  { id: 'thimble', emoji: '🧵', label: 'Thimble', color: '#ec4899' },
  { id: 'cart', emoji: '🛒', label: 'Wheelbarrow', color: '#06b6d4' },
  { id: 'cat', emoji: '🐈', label: 'Cat', color: '#f97316' },
];

export const COLOR_HEX: Record<ColorGroup, string> = {
  brown: '#8b4513',
  lightblue: '#38bdf8',
  pink: '#db2777',
  orange: '#f97316',
  red: '#dc2626',
  yellow: '#eab308',
  green: '#16a34a',
  darkblue: '#1d4ed8',
  railroad: '#334155',
  utility: '#475569',
};

export const COLOR_LABELS: Record<ColorGroup, string> = {
  brown: 'Brown',
  lightblue: 'Light Blue',
  pink: 'Magenta',
  orange: 'Orange',
  red: 'Red',
  yellow: 'Yellow',
  green: 'Green',
  darkblue: 'Dark Blue',
  railroad: 'Railroad',
  utility: 'Utility',
};

export const DEFAULT_RULES: HouseRules = {
  freeParkingJackpot: false,
  doubleOnGo: false,
  auctionsEnabled: true,
  startingCash: 1500,
};

export const SPACES: BoardSpace[] = [
  { id: 0, name: 'GO', shortName: 'GO', type: 'go', sub: 'Collect $200' },
  { id: 1, name: 'Mediterranean Ave', shortName: 'Med. Ave', type: 'property', color: 'brown', price: 60, houseCost: 50, rents: [2, 10, 30, 90, 160, 250] },
  { id: 2, name: 'Community Chest', shortName: 'Chest', type: 'chest', sub: 'Draw a card' },
  { id: 3, name: 'Baltic Ave', shortName: 'Baltic Ave', type: 'property', color: 'brown', price: 60, houseCost: 50, rents: [4, 20, 60, 180, 320, 450] },
  { id: 4, name: 'Income Tax', shortName: 'Income Tax', type: 'tax', amount: 200, sub: 'Pay $200' },
  { id: 5, name: 'Reading Railroad', shortName: 'Reading RR', type: 'railroad', color: 'railroad', price: 200, rents: [25, 50, 100, 200] },
  { id: 6, name: 'Oriental Ave', shortName: 'Oriental', type: 'property', color: 'lightblue', price: 100, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 7, name: 'Chance', shortName: 'Chance', type: 'chance', sub: 'Draw a card' },
  { id: 8, name: 'Vermont Ave', shortName: 'Vermont', type: 'property', color: 'lightblue', price: 100, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 9, name: 'Connecticut Ave', shortName: 'Conn. Ave', type: 'property', color: 'lightblue', price: 120, houseCost: 50, rents: [8, 40, 100, 300, 450, 600] },
  { id: 10, name: 'Jail / Just Visiting', shortName: 'Jail', type: 'jail', sub: 'Just Visiting' },
  { id: 11, name: 'St. Charles Place', shortName: 'St. Charles', type: 'property', color: 'pink', price: 140, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 12, name: 'Electric Company', shortName: 'Electric Co.', type: 'utility', color: 'utility', price: 150 },
  { id: 13, name: 'States Ave', shortName: 'States Ave', type: 'property', color: 'pink', price: 140, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 14, name: 'Virginia Ave', shortName: 'Virginia', type: 'property', color: 'pink', price: 160, houseCost: 100, rents: [12, 60, 180, 500, 700, 900] },
  { id: 15, name: 'Pennsylvania Railroad', shortName: 'Penn. RR', type: 'railroad', color: 'railroad', price: 200, rents: [25, 50, 100, 200] },
  { id: 16, name: 'St. James Place', shortName: 'St. James', type: 'property', color: 'orange', price: 180, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 17, name: 'Community Chest', shortName: 'Chest', type: 'chest', sub: 'Draw a card' },
  { id: 18, name: 'Tennessee Ave', shortName: 'Tennessee', type: 'property', color: 'orange', price: 180, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 19, name: 'New York Ave', shortName: 'New York', type: 'property', color: 'orange', price: 200, houseCost: 100, rents: [16, 80, 220, 600, 800, 1000] },
  { id: 20, name: 'Free Parking', shortName: 'Parking', type: 'parking', sub: 'Rest Stop' },
  { id: 21, name: 'Kentucky Ave', shortName: 'Kentucky', type: 'property', color: 'red', price: 220, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 22, name: 'Chance', shortName: 'Chance', type: 'chance', sub: 'Draw a card' },
  { id: 23, name: 'Indiana Ave', shortName: 'Indiana', type: 'property', color: 'red', price: 220, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 24, name: 'Illinois Ave', shortName: 'Illinois', type: 'property', color: 'red', price: 240, houseCost: 150, rents: [20, 100, 300, 750, 925, 1100] },
  { id: 25, name: 'B. & O. Railroad', shortName: 'B&O RR', type: 'railroad', color: 'railroad', price: 200, rents: [25, 50, 100, 200] },
  { id: 26, name: 'Atlantic Ave', shortName: 'Atlantic', type: 'property', color: 'yellow', price: 260, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 27, name: 'Ventnor Ave', shortName: 'Ventnor', type: 'property', color: 'yellow', price: 260, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 28, name: 'Water Works', shortName: 'Water Co.', type: 'utility', color: 'utility', price: 150 },
  { id: 29, name: 'Marvin Gardens', shortName: 'Marvin Gdn', type: 'property', color: 'yellow', price: 280, houseCost: 150, rents: [24, 120, 360, 850, 1025, 1200] },
  { id: 30, name: 'Go To Jail', shortName: 'Go To Jail', type: 'gotojail', sub: 'Direct to Jail' },
  { id: 31, name: 'Pacific Ave', shortName: 'Pacific', type: 'property', color: 'green', price: 300, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 32, name: 'North Carolina Ave', shortName: 'N. Carolina', type: 'property', color: 'green', price: 300, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 33, name: 'Community Chest', shortName: 'Chest', type: 'chest', sub: 'Draw a card' },
  { id: 34, name: 'Pennsylvania Ave', shortName: 'Penn. Ave', type: 'property', color: 'green', price: 320, houseCost: 200, rents: [28, 150, 450, 1000, 1200, 1400] },
  { id: 35, name: 'Short Line Railroad', shortName: 'Short Line', type: 'railroad', color: 'railroad', price: 200, rents: [25, 50, 100, 200] },
  { id: 36, name: 'Chance', shortName: 'Chance', type: 'chance', sub: 'Draw a card' },
  { id: 37, name: 'Park Place', shortName: 'Park Place', type: 'property', color: 'darkblue', price: 350, houseCost: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  { id: 38, name: 'Luxury Tax', shortName: 'Luxury Tax', type: 'tax', amount: 100, sub: 'Pay $100' },
  { id: 39, name: 'Boardwalk', shortName: 'Boardwalk', type: 'property', color: 'darkblue', price: 400, houseCost: 200, rents: [50, 200, 600, 1400, 1700, 2000] },
];

export const CHANCE_CARDS: GameCard[] = [
  { id: 0, deck: 'chance', text: 'Advance to GO. Collect $200.', action: { type: 'move', target: 0 } },
  { id: 1, deck: 'chance', text: 'Advance to Illinois Ave. If you pass GO, collect $200.', action: { type: 'move', target: 24 } },
  { id: 2, deck: 'chance', text: 'Advance to St. Charles Place. If you pass GO, collect $200.', action: { type: 'move', target: 11 } },
  { id: 3, deck: 'chance', text: 'Advance to nearest Utility. If owned, pay owner 10× a fresh dice roll.', action: { type: 'nearest', targetType: 'utility' } },
  { id: 4, deck: 'chance', text: 'Advance to nearest Railroad. If owned, pay owner twice the rental.', action: { type: 'nearest', targetType: 'railroad' } },
  { id: 5, deck: 'chance', text: 'Advance to nearest Railroad. If owned, pay owner twice the rental.', action: { type: 'nearest', targetType: 'railroad' } },
  { id: 6, deck: 'chance', text: 'Bank pays you dividend of $50.', action: { type: 'cash', amount: 50 } },
  { id: 7, deck: 'chance', text: 'Get Out of Jail Free. Keep until needed or traded.', action: { type: 'goojf' } },
  { id: 8, deck: 'chance', text: 'Go back 3 spaces.', action: { type: 'back', steps: 3 } },
  { id: 9, deck: 'chance', text: 'Go directly to Jail. Do not pass GO, do not collect $200.', action: { type: 'jail' } },
  { id: 10, deck: 'chance', text: 'Make general repairs on all your property: $25 per house, $100 per hotel.', action: { type: 'repairs', house: 25, hotel: 100 } },
  { id: 11, deck: 'chance', text: 'Speeding fine: pay $15.', action: { type: 'cash', amount: -15 } },
  { id: 12, deck: 'chance', text: 'Take a trip to Reading Railroad. If you pass GO, collect $200.', action: { type: 'move', target: 5 } },
  { id: 13, deck: 'chance', text: 'Take a walk on the Boardwalk. Advance to Boardwalk.', action: { type: 'move', target: 39 } },
  { id: 14, deck: 'chance', text: 'You have been elected Chairman of the Board. Pay each player $50.', action: { type: 'pay_all', amount: 50 } },
  { id: 15, deck: 'chance', text: 'Your building loan matures. Collect $150.', action: { type: 'cash', amount: 150 } },
];

export const CHEST_CARDS: GameCard[] = [
  { id: 0, deck: 'chest', text: 'Advance to GO. Collect $200.', action: { type: 'move', target: 0 } },
  { id: 1, deck: 'chest', text: 'Bank error in your favor. Collect $200.', action: { type: 'cash', amount: 200 } },
  { id: 2, deck: 'chest', text: 'Doctor’s fee. Pay $50.', action: { type: 'cash', amount: -50 } },
  { id: 3, deck: 'chest', text: 'From sale of stock you get $50.', action: { type: 'cash', amount: 50 } },
  { id: 4, deck: 'chest', text: 'Get Out of Jail Free. Keep until needed or traded.', action: { type: 'goojf' } },
  { id: 5, deck: 'chest', text: 'Go directly to Jail. Do not pass GO, do not collect $200.', action: { type: 'jail' } },
  { id: 6, deck: 'chest', text: 'Grand Opera Night. Collect $50 from every player.', action: { type: 'collect_all', amount: 50 } },
  { id: 7, deck: 'chest', text: 'Holiday fund matures. Collect $100.', action: { type: 'cash', amount: 100 } },
  { id: 8, deck: 'chest', text: 'Income tax refund. Collect $20.', action: { type: 'cash', amount: 20 } },
  { id: 9, deck: 'chest', text: 'It is your birthday! Collect $10 from every player.', action: { type: 'collect_all', amount: 10 } },
  { id: 10, deck: 'chest', text: 'Life insurance matures. Collect $100.', action: { type: 'cash', amount: 100 } },
  { id: 11, deck: 'chest', text: 'Pay hospital fees of $100.', action: { type: 'cash', amount: -100 } },
  { id: 12, deck: 'chest', text: 'Pay school fees of $50.', action: { type: 'cash', amount: -50 } },
  { id: 13, deck: 'chest', text: 'Receive $25 consultancy fee.', action: { type: 'cash', amount: 25 } },
  { id: 14, deck: 'chest', text: 'Assessed for street repairs: $40 per house, $115 per hotel.', action: { type: 'repairs', house: 40, hotel: 115 } },
  { id: 15, deck: 'chest', text: 'You won second prize in a beauty contest. Collect $10.', action: { type: 'cash', amount: 10 } },
];

export function getGridPosition(index: number): { row: number; col: number } {
  if (index === 0) return { row: 11, col: 11 };
  if (index > 0 && index < 10) return { row: 11, col: 11 - index };
  if (index === 10) return { row: 11, col: 1 };
  if (index > 10 && index < 20) return { row: 11 - (index - 10), col: 1 };
  if (index === 20) return { row: 1, col: 1 };
  if (index > 20 && index < 30) return { row: 1, col: 1 + (index - 20) };
  if (index === 30) return { row: 1, col: 11 };
  return { row: 1 + (index - 30), col: 11 };
}
