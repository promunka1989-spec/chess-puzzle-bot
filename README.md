# chess-puzzle-bot

A Telegram bot with "mate in 2", "mate in 3" and "mate in 4" chess puzzles. It runs on Cloudflare Workers.

- Players move the pieces on a touch board (a Telegram Mini App). Any move that really forces mate in time counts. Hint shows the answer.
- "My progress" shows how many puzzles each person has solved.

## Files

- `src/index.js`: the bot, progress and web address
- `src/app.html`: the touch board
- `src/puzzles.js`: the 5,000 puzzles

## Setup

1. Import this repository in Cloudflare (Workers & Pages > Create application) and keep the project name `chess-puzzle-bot`.
2. In the Worker's Settings, add a **secret** named `TELEGRAM_TOKEN` with the token from @BotFather. Never put the token in this repository.
3. Open `https://<your-worker-address>/setup` once.

If the repository is linked in the Worker's Settings > Builds, every change pushed to `main` is deployed automatically.

## Credits

Puzzles: Lichess puzzle database (CC0), via cocodedk/chess-puzzles, plus positions played on from those with Stockfish.
Piece drawings: Colin M.L. Burnett, via python-chess.
