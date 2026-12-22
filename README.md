# chess-puzzle-bot

A Telegram bot with "mate in 2", "mate in 3" and "mate in 4" chess puzzles. It runs on Cloudflare Workers.

- Players answer with buttons. The Hint button shows the answer.
- "My progress" shows how many puzzles each person has solved.

## Setup

1. Import this repository in Cloudflare (Workers & Pages > Create application) and keep the project name `chess-puzzle-bot`.
2. In the Worker's Settings, add a **secret** named `TELEGRAM_TOKEN` with the token from @BotFather. Never put the token in this repository.
3. Open `https://<your-worker-address>/setup` once.

Every change pushed to `main` is deployed automatically.

## Credits

Puzzles: Lichess puzzle database (CC0), via cocodedk/chess-puzzles, plus positions played on from those with Stockfish.
Piece drawings: Colin M.L. Burnett, via python-chess.
