# Paoyao frontend
React client for a four-player card game (刨幺). Backend: junanz225/Paoyao-Backend.

- Run: start the backend (port 9090), then `npm start` and open http://localhost:3000/paoyao in four tabs. Add `?fast=1` to skip the 22-second deal.
- Play-test: `pip install playwright && playwright install chromium`, then `python playtest/full_game.py` with both servers running and the room empty. It plays three games with four browsers and saves screenshots to `/tmp/paoyao_*.png`. Look at them.
- Deploy: a push to `main` builds and syncs to S3 at zhaojunan.com/paoyao. GitHub treats lint warnings as errors, so check with `CI=true npm run build`.

Traps
- The server sends whole hands at once. The slow deal is animated in `useDealing.ts`, and the server rejects plays until it ends.
- `player_list` means "not in a game"; it sends the client back to the waiting room.
- Message changes usually need a matching backend change; push both.
