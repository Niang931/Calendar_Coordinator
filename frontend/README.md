# Timeslot — React frontend for FastAPI

A responsive calendar and group scheduling frontend covering:

- user registration and login;
- personal task creation, viewing, modification, and deletion;
- personal monthly calendar;
- group creation, joining by code, and adding a user;
- shared free-window lookup by date and duration;
- meeting proposal creation, voting, counter-proposals, and status;
- confirmed meetings appearing in personal calendars after a majority vote.

## Open the working demo

Open `index.html` directly in a browser. The delivered `app.js` is a bundled React 19 application; it needs no build step and makes no network requests while demo mode is enabled.

Demo login:

- Email: `demo@timeslot.app`
- Password: `demo123`

Demo data is stored in `localStorage`. To reset it, remove `timeslot_mock_db` from browser storage.

## Connect to FastAPI

1. Open **Settings** in the application.
2. Enter the FastAPI base URL (default: `http://localhost:8000`).
3. Turn off **Interactive demo mode** and save.
4. Sign out and log in against the API.

The API adapter is intentionally centralized in `src/api.js`. Align the `ENDPOINTS` object and the normalization functions with your actual router prefixes and Pydantic models.

### Default endpoint contract

| Capability | Method | Default path | Request body |
|---|---:|---|---|
| Register | POST | `/user/register` | `{ name, email, password }` |
| Login | POST | `/user/login` | `{ email, password }` |
| List tasks | GET | `/tasks` | — |
| Create task | POST | `/tasks` | `{ title, start, end, notes }` |
| Modify task | PUT | `/tasks/{id}` | `{ title, start, end, notes }` |
| Delete task | DELETE | `/tasks/{id}` | — |
| List groups* | GET | `/groups` | — |
| Create group | POST | `/groups` | `{ name }` |
| Join group | POST | `/groups/join` | `{ code }` |
| Add user | POST | `/groups/{id}/users` | `{ email }` |
| Check availability | POST | `/avail/check` | `{ group_id, date, duration_minutes }` |
| Propose meeting | POST | `/avail/propose` | `{ group_id, title, slots: [{ start, end }] }` |
| List statuses | GET | `/avail/status` | — |
| Get one status | GET | `/avail/status/{id}` | — |
| Accept / vote | POST | `/avail/{id}/accept` | `{ slot_id }` |
| Counter-propose | POST | `/avail/{id}/propose` | `{ start, end }` |

`*` The UI needs a way to retrieve the current user's groups after login. If your current router does not expose this, add a `GET /groups` membership endpoint or adapt `listGroups()` to the route that does.

### Accepted response variations

The adapter already tolerates common alternatives:

- access token: `access_token`, `token`, or `jwt`;
- task collections: a bare array, `{ tasks }`, or `{ items }`;
- task dates: `start` / `end`, `start_time` / `end_time`, or `starts_at` / `ends_at`;
- group collections: a bare array, `{ groups }`, or `{ items }`;
- availability: a bare array, `{ windows }`, `{ available_periods }`, or `{ slots }`;
- proposals: a bare array, `{ proposals }`, `{ meetings }`, or `{ items }`.

All real API requests include `Authorization: Bearer <token>` after login.

## FastAPI CORS

During local development, allow the frontend origin in FastAPI. A typical configuration is:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

If opening the built file directly and calling a live API, browser `file://` origin rules vary. For reliable live integration, serve the folder with `python -m http.server 5173` and include `http://localhost:5173` in CORS.

## Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

The repository includes source under `src/` and a pre-bundled root `app.js` for direct opening.

## Backend responsibility for majority confirmation

The frontend reflects meeting status and refreshes calendars. The atomic decision should remain in FastAPI: when a vote is recorded, calculate the winning slot, mark the proposal confirmed when your majority rule is met, and create the meeting task/event for every group member in one transaction. Return the updated proposal from the accept endpoint so the UI can display confirmation immediately.
