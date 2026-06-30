# EnglishYaari — Session Booking REST API

A REST API for a platform where **users** book **sessions** with **teachers**.
Teachers publish available sessions, users book them, sessions can be marked
complete, and each user's history is split into upcoming and completed sessions.

Built with **Node.js, TypeScript, Express.js, MongoDB and Mongoose**.

---

## Features

- Layered architecture (routes → controllers → services → models).
- Centralized error handling with a custom `ApiError` and proper HTTP status codes.
- `async/await` throughout; controllers wrapped with an `asyncHandler` (no try/catch noise).
- Manual, dependency-free input validation.
- Two endpoints implemented with the **MongoDB Aggregation Pipeline** (mandatory):
  - `GET /sessions/available` (date window match + `$lookup`)
  - `GET /users/:id/sessions` (`$facet` split into upcoming / completed)
- Race-safe booking and completion via atomic, status-guarded `findOneAndUpdate`.
- Configuration via environment variables.

---

## Tech Stack

| Layer        | Choice                              |
| ------------ | ----------------------------------- |
| Runtime      | Node.js (v18+; tested on v24)       |
| Language     | TypeScript (strict)                 |
| Framework    | Express.js                          |
| Database     | MongoDB (Atlas)                     |
| ODM          | Mongoose                            |
| Dev runner   | tsx (watch mode)                    |
| Hardening    | helmet, cors; morgan request logs   |

---

## Project Structure

```
src/
├── config/        env loading/validation + Mongoose connection
├── controllers/   HTTP layer: parse/validate input, shape responses
├── services/      business logic, aggregation pipelines, atomic updates
├── models/        Mongoose schemas (User, Teacher, Session)
├── routes/        Express routers, mounted in routes/index.ts
├── middlewares/   notFound + centralized errorHandler
├── utils/         ApiError, ApiResponse, asyncHandler, validators
├── types/         SessionStatus enum + shared types
├── app.ts         Express app assembly
└── server.ts      bootstrap: connect DB then listen
```

---

## Prerequisites

- **Node.js v18 or newer** (`node --version`).
- A **MongoDB connection string**. The steps below use a free MongoDB Atlas cluster.

### Get a MongoDB Atlas connection string

1. Create a free account and cluster at <https://www.mongodb.com/cloud/atlas>.
2. **Database Access** → add a database user (username + password).
3. **Network Access** → add your IP (or `0.0.0.0/0` for local testing only).
4. **Database** → **Connect** → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Replace `<user>` / `<password>` and add a database name before the `?`, e.g.
   `.../englishyaari?retryWrites=true&w=majority`.

> Prefer a local MongoDB? Install MongoDB Community and use
> `MONGO_URI=mongodb://127.0.0.1:27017/englishyaari` instead — no other change needed.

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env
#    then open .env and paste your MONGO_URI

# 3. Run in development (auto-reload)
npm run dev

# --- or production-style ---
npm run build      # compiles to dist/
npm start          # runs dist/server.js
```

The server starts on `http://localhost:5000` (override with `PORT`).
Verify it's up: `GET http://localhost:5000/health` → `200 OK`.

### Environment variables (`.env`)

| Variable    | Required | Default       | Description                          |
| ----------- | -------- | ------------- | ------------------------------------ |
| `PORT`      | no       | `5000`        | HTTP port                            |
| `NODE_ENV`  | no       | `development` | `development` / `production`         |
| `MONGO_URI` | **yes**  | —             | MongoDB connection string (fails fast if missing) |

---

## API Reference

Base URL: `http://localhost:5000`

All successful responses use the envelope:
```json
{ "success": true, "message": "...", "data": <payload> }
```
Errors use:
```json
{ "success": false, "message": "...", "errors": ["..."] }
```

### Helper — Create Teacher  `POST /teachers`
Not in the original spec, but required so sessions (which need an existing teacher)
can be created and the flow tested end-to-end.

Request:
```json
{ "fullName": "Jane Doe", "email": "jane@example.com", "specialization": "IELTS Speaking", "experience": 6 }
```
→ **201 Created**

---

### API 1 — Create User  `POST /users`
```json
{ "fullName": "Ravi Kumar", "email": "ravi@example.com", "phone": "+91-9000000000" }
```
- **201** created.
- **400** missing/invalid fields.
- **409** email already exists (unique).

---

### API 2 — Create Session  `POST /sessions`
`startTime` and `endTime` are **epoch milliseconds**.
```json
{ "teacherId": "<teacherId>", "startTime": 1767225600000, "endTime": 1767229200000 }
```
- Default status is `AVAILABLE`; `userId` is `null`.
- **201** created.
- **400** invalid body, or `endTime <= startTime`.
- **404** teacher does not exist.

---

### API 3 — Available Sessions for a Date  `GET /sessions/available?dateTimestamp={ms}`
**Implemented with the MongoDB Aggregation Pipeline.**
Returns all `AVAILABLE` sessions whose `startTime` falls on the supplied date,
sorted ascending, each enriched with a teacher summary via `$lookup`.

- `dateTimestamp` is **epoch milliseconds**; the day window is computed in **UTC**
  as `[startOfDayUTC, startOfDayUTC + 24h)`.
- Example: `GET /sessions/available?dateTimestamp=1767225600000`
- **200** array of sessions.
- **400** missing/invalid `dateTimestamp`.

---

### API 4 — Book Session  `POST /sessions/:id/book`
```json
{ "userId": "<userId>" }
```
- **200** booked; status → `BOOKED`, `userId` associated.
- **404** user or session not found.
- **409** session is not `AVAILABLE` (already booked/completed — race-safe).

---

### API 5 — Mark Session Complete  `PATCH /sessions/:id/complete`
- **200** completed; status → `COMPLETED`, `completedAt` set.
- **404** session not found.
- **409** session is not `BOOKED`.

---

### API 6 — User Session List  `GET /users/:id/sessions`
**Implemented with the MongoDB Aggregation Pipeline** (`$facet`).
Returns the user's sessions split into two buckets:
```json
{
  "success": true,
  "message": "User sessions retrieved successfully",
  "data": {
    "upcoming": [ /* status BOOKED, sorted by startTime asc */ ],
    "completed": [ /* status COMPLETED, sorted by completedAt desc */ ]
  }
}
```
- A user only owns sessions they have booked, so **Upcoming = BOOKED** and
  **Completed = COMPLETED**. `AVAILABLE` sessions have `userId: null` and never appear here.
- **200** ok.
- **404** user not found.

---

## HTTP Status Codes Used

| Code | Meaning                                                        |
| ---- | ------------------------------------------------------------- |
| 200  | OK — successful read/update                                   |
| 201  | Created — user/teacher/session created                       |
| 400  | Bad Request — validation failed / bad ObjectId / time order  |
| 404  | Not Found — missing user/teacher/session/route               |
| 409  | Conflict — duplicate email / session not in required status  |
| 500  | Internal Server Error — unexpected                           |

---

## Notes on the Aggregation Pipelines

- **API 3** uses `$match` on a UTC day window + indexed `status`, then `$lookup`
  + `$unwind` to attach the teacher, `$sort`, and a `$project` for a clean shape.
  Backed by the compound index `{ status: 1, startTime: 1 }`.
- **API 6** uses a single `$facet` so both `upcoming` and `completed` buckets are
  produced in one database round-trip. Backed by `{ userId: 1, status: 1 }`.

## Concurrency / Correctness

Booking and completion use atomic `findOneAndUpdate` filtered by both `_id` **and**
the required current `status`. This makes the state transition race-safe without
multi-document transactions: two simultaneous booking requests for the same session
cannot both succeed — the second matches no document and receives `409`.

---

## Testing with Postman

Import `postman/EnglishYaari.postman_collection.json`. It includes a `baseUrl`
variable and chained requests that capture `teacherId`, `userId`, and `sessionId`
into collection variables, so you can run the full happy path top to bottom:

1. Create Teacher → 2. Create User → 3. Create Session → 4. Available Sessions →
5. Book Session → 6. Complete Session → 7. User Sessions (upcoming/completed).

Negative-case requests (duplicate email, book unavailable, complete non-booked)
are included in a separate folder.
