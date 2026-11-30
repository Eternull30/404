# THE LAST LIGHT — The Unclaimed Estate

> Every broken URL becomes a sealed room in a haunted estate.

A custom 404 error page built for the **haX.baby 404 Hackathon** (Transmission #002).

## Quick Start

```bash
npm install
npm run build
npm start
```

Then visit [http://localhost:3000/any-missing-path](http://localhost:3000/any-missing-path).

## Development

```bash
npm run dev
```

## Architecture

- **Stack:** Next.js 15 (App Router) + TypeScript + plain CSS
- **Routing:** `app/not-found.tsx` serves true HTTP 404 for all missing routes
- **State:** Typed reducer state machine (`lib/estate-machine.ts`)
- **Audio:** Web Audio API synthesis — no external audio files
- **Storage:** Optional localStorage for visit memory — graceful fallback

### File Structure

```
app/
  layout.tsx          # Root layout
  page.tsx            # Homepage (200)
  not-found.tsx       # Custom 404 (true HTTP 404)
  globals.css         # All styles — Victorian dark palette
components/estate/
  EstateExperience.tsx  # Main client orchestrator
  PersistentControls.tsx # Home, Sound, Calm mode
  BulbRoom.tsx          # Dark room + bulb interaction
  BurnoutTransition.tsx # Bulb failure transition
  KeeperChoice.tsx      # Keeper + mercy/defiance choice
  Watcher.tsx           # Portrait anomaly game
  WatcherClue.tsx       # Clue reveal
  ThirdKnock.tsx        # Three knocks game
  FinalReveal.tsx       # Peephole reveal
  EscapeEnding.tsx      # Door opens + return home
lib/
  estate-machine.ts   # Scene state machine (reducer)
  audio.ts            # Central audio controller
  visit-memory.ts     # localStorage visit tracking
```

## Game Mechanics

### Scene Flow
1. **Dark Room** — 404 error with a hanging bulb. Tap 8 times (or use "Restore light") to reach 80% charge
2. **Burnout** — Bulb extinguishes, room shifts to deep red
3. **Keeper Choice** — Victorian estate keeper appears. Choose:
   - **Blue/Mercy** — Return home safely (real link to `/`)
   - **Red/Defiance** — Challenge the house with two trials
4. **The Watcher** — Four portraits in a hallway. Find the one that changed
5. **Clue** — The portrait whispers: "The first two knocks are invitations. Never answer the third."
6. **The Third Knock** — Three knocks at a door. Answer the first two, ignore the third
7. **Final Reveal** — The Keeper appears at the peephole
8. **Escaped** — The door opens toward warm light. Return home

### Repeat Visits
- Visit 2: "Back again?"
- Visit 3+: Keeper recognizes prior choices. Bulb appearance may differ

## Accessibility

- **Return home** link available from first paint (before JS loads)
- Keyboard navigable throughout (Enter/Space activates controls)
- Screen reader announcements via `aria-live` regions
- Focus managed on scene transitions
- `prefers-reduced-motion` automatically enables calm mode
- Manual calm mode toggle always available
- Sound muted by default; explicit opt-in required
- Horror warning before first interaction
- No strobe effects, loud screams, or forced interactions
- 44px minimum tap targets
- WCAG AA contrast targets

## Performance

- No external images or audio files — all CSS/SVG art
- Web Audio API synthesis for sound effects
- No 3D engine, heavy animation library, or external CDN
- Lazy scene rendering via state machine
- Audio resources only loaded after explicit user opt-in

## Deployment (Vercel)

```bash
# Standard Next.js deployment — no special config needed
vercel
```

No `vercel.json` catch-all rewrites or redirects. Standard Next.js framework detection handles 404 routing correctly.

### Verify 404 Status

```bash
curl -I https://your-domain.vercel.app/nope-404-test
# Should return: HTTP/2 404

curl -I https://your-domain.vercel.app/deep/missing/route
# Should return: HTTP/2 404

curl -I https://your-domain.vercel.app/
# Should return: HTTP/2 200
```

## Known Limitations

- Portrait game uses emoji as placeholder art (original SVG character art recommended for production)
- Final reveal uses a simple peephole effect (could be enhanced with more sophisticated CSS animation)
- No Playwright automated tests yet (manual testing described in QA_REPORT.md)

## Credits

See [ASSET_CREDITS.md](./ASSET_CREDITS.md) and [AI_DISCLOSURE.md](./AI_DISCLOSURE.md).
