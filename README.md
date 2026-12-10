# Patang Kapo Che (પતંગ કપો છે) — Unity 6 game + Django backend

Drop `Assets/Scripts` into a Unity 6 (URP, 3D) project. **Untested: written without Unity available.** Expect small fixes on first compile.

## Controls (v1)
| Input | Action |
|---|---|
| Right 60% of screen: press + drag | Virtual stick. Left/right steers, up/down changes angle of attack (climb/dive) |
| Left 40%: drag | Look around 360° (first person) |
| REEL IN / RELEASE (hold) | Shorten / lengthen string (tension ↑ when reeling against wind) |
| Editor | LMB drag = steer, RMB drag = look, `R` reel, `F` release |

Sensitivity, invert-Y and optional gyro are in `PlayerInput` / `FirstPersonCamera` (settings saved in PlayerPrefs).
Set **Project Settings > Player > Active Input Handling = Both**.

## Physics model
- Kite axes: `forward` = sail normal (faces incoming air), `up` = spine.
- Force = ½ρA·|v|·(v·n)·Cn · n  (flat-plate normal force) + ½ρA·|v|·v·Cd (drag) + gravity, with v = wind − kite velocity.
- Orientation is driven to a target (face the wind, + angle of attack, + steering yaw/pitch) with exponential smoothing, not torques. Steering tilts the sail so the force deflects.
- Tether: spring-damper to the hand when distance > string length. Tension = spring force. Reel/release changes string length.
- Wind: base + Perlin gusts + direction drift + altitude shear + thermals (`WindSystem`).

## Combat
- Strings are segments hand→kite. Within `contactRadius` they saw each other; damage ∝ attacker sharpness × (0.3 + tension/breakTension) × (0.5 + slide speed).
- Over-pulling (tension > breakTension) damages your own string.
- Health 0 → `CutString()` → kite goes loose, drifts, can be **caught** by touching it with your kite (+50) until it hits the ground or after 60 s.
- Cut an opponent +100. Cut all opponents = win; your string cut = loss.
- Match result sent to the backend contains **no coins/XP**; the server decides rewards.

## Scene setup (once)
1. Empty `Wind` → `WindSystem`.
2. `Player` empty on the rooftop; child `Eye` at head height (anchor = hand, can be the same transform).
3. Player kite: model with `forward` = sail normal, `Rigidbody`, `KiteController` (assign `KiteConfig`, anchor, wind), `StringCombat`, and a child `LineRenderer` + `StringLine`. Place ~30 m downwind and ~25 m up.
4. Enemy kite: same, plus `KiteAI` (assign `AIDifficulty`, target = player kite), anchor on another rooftop ~40 m away.
5. Main Camera: `FirstPersonCamera` (eye, playerKite) + `PlayerInput` (kite, cam) on any object.
6. `MatchManager` (player, opponents), `GameUI` (assign refs; builds Home/Shop/HUD/Pause/Result from code, no prefabs) and `BackendClient`. `DebugHud` is optional; disable it when using GameUI.
7. Create assets: Create > PatangKapoChe > Kite Config / AI Difficulty.

## Tuning order
Wind speed → `angleOfAttackDeg` → `normalCoeff` → `stringStiffness` → `maxYawDeg` / `turnResponsiveness` → combat `damageScale`.
If the kite won't climb: raise AoA or wind. If it flutters: lower `turnResponsiveness`. If string snaps jitter: lower `stringStiffness` or raise `stringDamping`.

## Project layout: backend and frontend are separate
| Folder | What it is |
|---|---|
| `backend/` | Django REST API only (see `backend/API.md`) |
| `frontend/` | The game: HTML5 canvas + plain JavaScript, no build step. `config.js` holds the API address |
| `Assets/` | Unity version (older, untested) |

Run both with `run_local.bat`, or by hand in two terminals:
```
cd backend && python manage.py runserver 127.0.0.1:8000
python tools/serve.py
```
Then open http://127.0.0.1:5173/. Opening `frontend/index.html` as a file works in demo mode (nothing is saved).

`frontend/js/`: `core` (words, settings), `api`, `game` (flying, cutting, opponents), `backdrop` (cities), `render` (kites, hands), `sound`, `input` (gestures), `ui` (screens, online rooms), `main`. They share one scope and load in that order.

## Fastest way to play in Unity 6 (URP or built-in)
1. Open the project in Unity 6, let it import.
2. Menu **Patang Kapo Che > Build Playable Scene** (creates data assets, rooftops, city, wind, kites, AI, camera, UI, managers; saves `Assets/Scenes/Game.unity`). If it says Active Input Handling changed, restart Unity once.
3. Press Play. Mouse: left-drag steers, right-drag looks, `R` reel, `F` release. Works offline; start the backend to get shop/missions/rewards.

## Testing done without Unity
`node tools/web_game_test.js` runs the web game with a stub DOM: screens, languages, shop, free fly, controls and 12 full battles (takes under 2 minutes).

`tools/physics_sim.py` and `tools/combat_sim.py` are Python ports of the flight and combat/AI code used to tune the numbers (run them: `python tools/physics_sim.py`). They found and fixed: kite falling when string was released (added camber lift), AI never engaging (string over-release, unreachable aim, no lateral authority). **The C# itself has never been compiled or run.**

## Also included
- **Localization:** English / हिन्दी / ગુજરાતી (`Loc.cs`, language button on Home). Assign a Noto Sans Devanagari/Gujarati TTF to `GameUI.indicFont`, since Unity's built-in font has no such glyphs.
- **Kite stats link:** add `KiteLoadout` (playerKite + entries: code `basic|chand|guddi|champion` -> a `KiteConfig` asset) and assign it in `GameUI`. The equipped kite then changes how you fly.
- **Missions + daily reward screen**, **AudioManager** (assign any clips; all optional).
- See `DEPLOY.md` for PythonAnywhere.

## Not built (needs things I can't do here)
- **Online multiplayer / private rooms / friends:** needs the Photon Fusion SDK + an app ID from your Photon account, and a Unity editor to integrate it.
- **3D art** (rooftops, kite models, skins, tails) and real sound assets: need to be modelled/sourced in Blender; scripts are ready to use them.
- Google Play billing client in Unity (the server side verification endpoint exists).

## Backend (`backend/`) — Django REST + JWT, tested
```
cd backend
pip install -r requirements.txt
python manage.py migrate && python manage.py seed_kites
python manage.py test        # 15 tests: auth, ledger, replay protection, purchase rules...
python manage.py runserver   # http://127.0.0.1:8000/api/v1/
```
Endpoints: `auth/{register,login,refresh,guest}/`, `player/me/`, `kites/`, `inventory/`, `inventory/equip/`, `shop/purchase/`, `matches/{start,complete,history}/`, `missions/`, `missions/claim/`, `rewards/daily/`, `shop/iap/verify/`, `leaderboard/`. `manage.py end_season` pays weekly prizes.

Security rules enforced server-side: rewards computed from match type/result (client sends no amounts); each match can be completed once; match duration capped by server wall-clock, matches under 15 s earn nothing; a "win" must cut every opponent; coin changes go through an append-only ledger with a unique (player, type, reference) key inside `select_for_update` transactions; rate limits on auth/economy scopes.

Production: set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `ALLOWED_HOSTS`, and for MySQL `DB_ENGINE=mysql DB_NAME DB_USER DB_PASSWORD DB_HOST`. Unity side: add `BackendClient` to the scene (guest login, match start/complete).
Not yet built: missions, purchase verification for real money (Google Play), seasons, multiplayer.
