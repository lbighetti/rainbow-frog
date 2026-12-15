# Rainbow Frog: notes for Claude

The game is one file: `game/index.html` (Phaser 3 from a CDN, no build step).

## Testing

**The main playing devices are an iPhone 11 and an iPhone 16e, held sideways.** Check every change on both.

- Playwright has both as built-in presets: `iPhone 11 landscape` (800x364, 2x) and `iPhone 16e landscape` (726x340, 3x).
- `tests/phones.py` loads stages on both and saves a screenshot per phone and stage:
  ```
  cd game && python3 -m http.server 8000 --bind 127.0.0.1 &
  python tests/phones.py 2-4 2-3      # stages to check; default 1-1 2-1 2-3 2-4
  ```
  (needs `pip install playwright`; it uses the system Chrome.)
- Two things the phone presets get wrong, both handled in `tests/phones.py`:
  - The emulated phone reports itself as upright, so the game shows "Turn your phone sideways". Set the screen orientation to landscape over CDP (`Emulation.setDeviceMetricsOverride` with `screenOrientation`).
  - `page.screenshot()` resets that orientation. Take screenshots with CDP `Page.captureScreenshot` instead.
- Add `&debug` to the URL to get `window.scene` for scripted checks; `&nopick` skips the frog picker.
- Headless game time runs several times slower than real time: give movement checks plenty of time.
- **Two players:** `tests/coop/` runs two phones (iPhone 11 hosts, iPhone 16e joins with its code) in one Chrome, linked through a local PeerJS server, with Phaser and PeerJS served from npm, so it needs no internet:
  ```
  cd tests/coop && npm install && cd ../..
  node tests/coop/checkpoints.js        # level 13 in co-op: shared checkpoints, out of hearts
  node tests/coop/checkpoints-solo.js   # every checkpoint in every level, one player
  node tests/coop/sewer-roach.js        # Sewers (rainbow wings, sinking crates) and the Giant Cockroach (x2 stomps, phases) in co-op
  ```
  `require('./coop')()` gives you `{ A, B, close }` (host and guest pages, both in the level) for new co-op checks. Menus want the phone upright, so the guest presses Go from script.
- Emulation is Chrome, not real iPhone Safari. Safari-only behaviour (zooming into text boxes under 16px, ignoring `user-scalable=no`, double-tap zoom) can only be confirmed on the phones themselves.

## Deploys

- `main` is the live game: https://lbighetti.github.io/rainbow-frog/game/
- `dev` deploys to Netlify: https://rainbowfrog.netlify.app/ (GitHub Pages only serves `main`, the live game).
