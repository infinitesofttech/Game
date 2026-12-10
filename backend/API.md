# Patang Kapo Che — REST API

Any frontend can use this: web, React Native, Flutter, Unity, native Android/iOS.

- Base URL: `http://127.0.0.1:8000/api/v1/` while developing.
- Send and receive JSON (`Content-Type: application/json`). Keep the trailing `/` on every address.
- Browser apps on another address must be listed in the server's `CORS_ORIGINS`. Native apps need nothing.

## Login
Every call except the four `auth/` ones needs `Authorization: Bearer <access>`.

| Call | Send | Reply |
|---|---|---|
| `POST auth/guest/` | `{}` | `201 {access, refresh}` |
| `POST auth/register/` | `{username, password}` (name 3–30, password 8+) | `201 {access, refresh}` |
| `POST auth/login/` | `{username, password}` | `200 {access, refresh}` |
| `POST auth/refresh/` | `{refresh}` | `200 {access}` |

`access` lasts 30 minutes and `refresh` 30 days. Store `refresh` safely; on a `401`, call `auth/refresh/` and repeat the request once.

## Player, shop, rewards
| Call | Send | Reply |
|---|---|---|
| `GET player/me/` | | `{username, display_name, level, experience, coins, season_points, equipped_kite}` |
| `PATCH player/me/` | `{display_name}` (the only editable field) | the player |
| `GET kites/` | | `[{code, name, rarity, price, unlock_level, stats}]` |
| `GET inventory/` | | `{kites: [code], equipped, coins}` |
| `POST inventory/equip/` | `{kite}` | `{equipped}` |
| `POST shop/purchase/` | `{kite}` | `201 {purchased, coins}` |
| `GET leaderboard/` | | `[{rank, name, points, level}]` (top 50) |
| `GET missions/` | | `[{mission, target, progress, reward_coins, claimed, claimable}]` |
| `POST missions/claim/` | `{mission}` | `{reward_coins, coins}` |
| `GET rewards/daily/` | | `{claimed_today, streak, next_reward}` |
| `POST rewards/daily/` | `{}` | `{reward_coins, streak, coins}` |
| `POST shop/iap/verify/` | `{product_id, purchase_token}` | `{coins, credited}` (`503` until Google Play is set up) |

Mission codes: `play_3`, `win_1`, `cut_3`, `catch_1`.

## Matches against the computer
1. `POST matches/start/` `{opponents: 1–12, tier: 1–5}` → `201 {match_id, opponents, tier}`
2. Play on the device.
3. `POST matches/complete/` `{match_id, result: "win"|"loss", duration_seconds, cuts, catches}` → `{result, score, reward_coins, reward_xp, coins, level}`

The server works out the rewards. Under 15 seconds earns nothing (`400 too_short`), and a win needs every opponent cut.
`GET matches/history/` returns past matches, 20 per page: `{count, next, previous, results}`.

## Online battles (up to 4 players)
There are no websockets: each player calls `sync` about 8 times a second (every 700 ms while waiting).

| Call | Send | Notes |
|---|---|---|
| `POST rooms/` | `{design: 0–23, line: 0–2, env: 0–7, quick}` | `quick: true` joins an open public room or makes one; `false` makes a private room |
| `POST rooms/{code}/join/` | `{design, line}` | |
| `POST rooms/{code}/start/` | | host only, needs 2+ players. Public rooms start by themselves |
| `POST rooms/{code}/sync/` | `{state: {x, y, h, hp, m}, dead, by}` | send `{}` while waiting |
| `POST rooms/{code}/leave/` | | |

All except `leave` reply with the room:

```json
{"code": "K7PQ2", "status": "waiting|playing|finished", "public": false, "env": 3,
 "you": 0, "host": true, "winner": null, "reward": 0,
 "seats": [{"slot": 0, "name": "Asha", "design": 3, "line": 0, "alive": true, "state": {}, "by": null}]}
```

`state`: `x`, `y` are the kite's place as a fraction of the screen (0–1 from the top left); `h` is where its nose points in radians (0 = up, clockwise); `hp` 0–1; `m` is `pull`, `release` or `idle`.
Each device decides when its own kite is cut: send `dead: true` and `by: <slot that cut you>`.

So that every device sees the same crossings, all must use the same hand positions (fraction of screen, by slot):
`0: (0.68, 0.76)`, `1: (0.30, 0.76)`, `2: (0.90, 0.69)`, `3: (0.10, 0.69)`, and shift each sideways by `(kite_x − 0.5) × 0.12`.

## Errors
Game rules answer `{"error": code}`, for example `insufficient_coins`, `level_too_low`, `already_owned`, `not_owned`, `already_claimed`, `not_complete`, `username_taken`, `weak_password`, `no_room`, `room_closed`, `need_players`.
Login, input-format and rate-limit errors answer `{"detail": ...}` with `401`, `400` or `429`.

Limits per player: login calls 20/min, shop/match/reward calls 60/min, room calls 900/min.

## What the API does not do
Flying, string crossing, computer opponents and drawing all happen in the frontend (`frontend/js/game.js` is the reference).
Which stages are unlocked and the settings are saved on the device, not on the server.
