# Monopoly Tabletop

Cross-platform Monopoly board game built with React, TypeScript, Tailwind CSS, and Firebase Firestore.

## Modes & Gameplay
- **Local & AI Bots**: Pass-and-play or solo play against AI opponents offline with no sign-in required.
- **Online Multiplayer**: Real-time 2–6 player rooms synced via Firebase Firestore with shareable `?room=CODE` invite links.
- **Full Classic Rules**: 40-space board, 16 Chance & 16 Community Chest cards (including nearest railroad 2× rent, nearest utility 10× roll, repairs, and multi-player collections), live property auctions, even-building/selling across color sets, 32-house / 12-hotel bank supply, mortgaging (+10% unmortgage), jail mechanics, multi-item trading, debt resolution, bankruptcy asset transfers, and optional house rules.

## GitHub Pages Deployment
The repository includes `.github/workflows/deploy.yml` for automated GitHub Pages deployment:
1. Push to `main` (or `master`).
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. If using **Online Multiplayer** on your GitHub Pages URL, add `<your-username>.github.io` under **Firebase Console → Authentication → Settings → Authorized domains**.
