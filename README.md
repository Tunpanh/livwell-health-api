# Livwell Health Data API

Production-ready health activity API for **Livwell** (health insurance + wellness platform), with JWT auth, RBAC, SQLite, field-level encryption, rate limiting, and tests.

**Design thinking & decisions**: The project includes explicit documentation of design choices, trade-offs, and rationale (not just code):

- **[DESIGN_DECISIONS.md](DESIGN_DECISIONS.md)** – Why the API is built this way: context, options considered, trade-offs, and where each decision shows up in code and tests.
- **[ARCHITECTURE.md](ARCHITECTURE.md)** – Technical design, security, compliance (GDPR / Vietnam), deployment, and assumptions.

## Features

- **Authentication**: JWT access (15 min) + refresh (7 d), bcrypt password hashing
- **Authorization**: Role-based access (user, admin); admins can query any user's activities
- **Health activities**: Log and retrieve steps, exercise, sleep with validation and encrypted metadata
- **Security**: Helmet, CORS, rate limiting (global + per-route), HTTPS enforcement in production, input validation/sanitization
- **Compliance**: Data residency config (Vietnam), encryption at rest for health metadata, audit-friendly logging

## Requirements

- Node.js 18+ (tested on 22.x)
- npm (or yarn)

## Setup

1. **Clone and install**

   ```bash
   git clone https://github.com/Tunpanh/livwell-health-api.git
   cd livwell-health-api
   npm install
   ```

2. **Environment**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set at least:

   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (strong random strings)
   - `HEALTH_DATA_ENCRYPTION_PASSPHRASE` (for AES-256 metadata encryption)

   For local dev, defaults in code are used if omitted; **do not use defaults in production**.

3. **Database**

   SQLite is used by default. The app creates `./data` and the DB file on first run and runs migrations and seeds automatically.

   ```bash
   npm run dev
   ```

   Server listens on `PORT` (default 3000). Seed users (password `Password123!`):

   - `user@example.com` (role: user)
   - `admin@example.com` (role: admin)

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start in development |
| `npm start` | Start in production |
| `npm test` | Run all tests with coverage |
| `npm run test:unit` | Unit tests only |
| `npm run test:integration` | Integration tests only |

## API Overview

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register; body: `email`, `password`, `fullName` |
| POST | `/auth/login` | Login; body: `email`, `password` |
| POST | `/auth/refresh` | New tokens; body: `refreshToken` |

Responses include `data.user` and `data.tokens` (e.g. `accessToken`, `refreshToken`, `expiresIn`).

### Activities

All activity routes require header: `Authorization: Bearer <accessToken>`.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/activities` | Create activity; body: `type`, `value`, `unit`, `recordedAt`, optional `metadata` |
| GET | `/activities` | List current user's activities; query: `type`, `userId` (admin only), `limit`, `offset` |
| GET | `/activities/:id` | Get one activity (owner or admin) |
| DELETE | `/activities/:id` | Delete one activity (owner or admin) |

**Activity types**: `steps` (unit `count`, value ≤ 200000), `exercise` (unit `minutes`, ≤ 1440), `sleep` (unit `hours`, ≤ 24).  
`recordedAt` must be ISO 8601, not in the future, not older than 1 year.

**Example – create activity**

```bash
curl -X POST http://localhost:3000/activities \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"steps","value":8000,"unit":"count","recordedAt":"2025-03-05T10:00:00.000Z"}'
```

**Example – list activities (admin with userId filter)**

```bash
curl "http://localhost:3000/activities?userId=USER_UUID&type=steps" \
  -H "Authorization: Bearer ADMIN_ACCESS_TOKEN"
```

## Error responses

All errors return JSON:

```json
{
  "status": "error",
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "...", "value": "..." }]
}
```

Common codes: `AUTH_REQUIRED`, `AUTH_INVALID`, `VALIDATION_ERROR`, `ACTIVITY_NOT_FOUND`, `FORBIDDEN`, `EMAIL_IN_USE`, `INVALID_CREDENTIALS`.

## Testing

- **Unit**: services (auth, activity), encryption, validators, middleware (auth, errorHandler, validate), AppError
- **Integration**: Full auth and activity flows via Supertest
- **Security**: Auth bypass, invalid/expired JWT, wrong secret, role escalation, injection-style inputs

Target: **≥ 85% coverage**. Run:

```bash
npm test
```

(`NODE_ENV=test` is set automatically by the test setup.)

Test DB: `./data/livwell_test.sqlite3` (created and migrated automatically).

## Documentation

- [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) – **Design thinking & explanation of decisions**: context, options, trade-offs, and how tests/docs support each choice.
- [ARCHITECTURE.md](ARCHITECTURE.md) – Technical architecture, security, compliance (GDPR / Vietnam), deployment, and production considerations.

## License

ISC
