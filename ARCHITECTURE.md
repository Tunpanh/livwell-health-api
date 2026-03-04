# Livwell Health API – Architecture & Design

This document explains design decisions, compliance considerations, and deployment notes for the Livwell health data API.

## High-level architecture

```
Client → Express (Helmet, CORS, rate limit, HTTPS check)
       → Routes (auth, activities)
       → Middleware (JWT auth, validate, RBAC)
       → Controllers → Services → Repositories → Knex → SQLite
       → Services use encryption util for health metadata
       → Central error handler → JSON response
```

- **Layers**: Routes → Controllers → Services → Repositories. Clear separation for testability and future swaps (e.g. DB, auth provider).
- **Config**: `src/config/env.js` (env loading), `src/config/db.js` (Knex + migrations/seeds). Test and production use different DB files via `NODE_ENV`.

## Database

- **Default**: SQLite (single file under `./data/`) for simplicity and portability.
- **Schema**: `users` (id, email, password_hash, role, full_name, timestamps), `activities` (id, user_id, type, value, unit, metadata, recorded_at, timestamps). Indexes on `(user_id, recorded_at)` and `(user_id, type)` for list/filter performance.
- **Production**: For scale and multi-instance deployment, switch to PostgreSQL (or MySQL): change `knexfile.js` and `package.json` client to `pg`, set `connection` from env (e.g. `DATABASE_URL`). No application code changes needed beyond config.

## Authentication & authorization

- **JWT**: Access token (15 min) and refresh token (7 d), signed with separate secrets. Payload: `sub` (user id), `role`. Refresh payload includes `type: 'refresh'` and `jti` for future revocation schemes.
- **Passwords**: bcrypt with cost 12. No plaintext storage.
- **RBAC**: `user` can only access own activities; `admin` can list/get/delete any user’s activities. Admin list supports `?userId=` to scope by user.
- **Middleware**: `authenticate` (Bearer token, verify access JWT, set `req.user`); `authorizeRoles(...roles)` for route-level checks.

## Health data & encryption

- **Activity types**: steps (count), exercise (minutes), sleep (hours). Validation enforces type-specific ranges and `recordedAt` (not future, not older than 1 year).
- **Metadata**: Optional JSON (e.g. exercise_type, sleep_quality, notes) stored in `activities.metadata` as **AES-256-GCM** encrypted text. Key derived from `HEALTH_DATA_ENCRYPTION_PASSPHRASE` via PBKDF2 (100k iterations, SHA-256). Encryption/decryption in `src/utils/encryption.js`; used in activity service layer only, so repositories stay unaware.
- **At-rest**: This field-level encryption satisfies “encryption at rest” for sensitive health metadata in the context of this API. Production deployments should also use encrypted volumes and restrict DB file access.

## Security

- **Helmet**: Default security headers.
- **CORS**: Configured for API (e.g. GET, POST, DELETE). Restrict `origin` in production to known front-ends.
- **Rate limiting**: Global (e.g. 100/15 min per IP), auth routes (e.g. 5/15 min per IP), activity routes (e.g. 60/15 min per user). Uses `express-rate-limit`; in production, use a store (e.g. Redis) if running multiple instances.
- **HTTPS**: In production (`NODE_ENV=production`), requests must be `req.secure` or `x-forwarded-proto: https`; otherwise 426 with a clear message.
- **Input**: express-validator on all auth and activity inputs; centralized `validate` middleware returns 422 with structured `errors`. Sanitization (trim, escape) applied where defined. Knex parameterization prevents SQL injection.

## Compliance (GDPR & Vietnam)

- **Data minimization**: Only fields necessary for auth and health activities are stored.
- **Right to deletion**: Users can delete their own activities (`DELETE /activities/:id`). Admins can delete any activity. A future “purge my data” endpoint could delete all activities for a user and optionally anonymize/delete the account; same patterns (auth + RBAC) apply.
- **Data residency**: For Vietnam (e.g. PDPD), production **must** run on infrastructure that keeps data in Vietnam. The API supports a `DATA_REGION` (or similar) config for documentation and tooling; actual residency is enforced by deployment (region choice, contracts), not by this codebase alone.
- **Audit**: Structured logging (e.g. pino) includes request/response and errors. Log access to health data (e.g. GET /activities, GET /activities/:id) in production for audit trails; exact format can be extended in middleware or logging layer.

## Error handling

- **AppError**: Custom class with `message`, `statusCode`, `code`, optional `details`. Used for validation, auth, and business rules.
- **Central handler**: All errors go through one middleware; responses are JSON `{ status, code, message, errors? }`. Unhandled errors become 500 and are logged without exposing internals.

## Testing

- **Unit**: Jest; ESM via `node --experimental-vm-modules`. Mocks used for repositories (e.g. `jest.unstable_mockModule`) so services are tested in isolation. Coverage target ≥ 85%.
- **Integration**: Supertest against the real app; DB initialized with migrations + seeds. Seed users have a known password for test login. Tests cover happy paths, validation errors, 401/403/404, and cross-user access.
- **Security**: Dedicated suite for missing/invalid/expired JWT, wrong secret, role escalation (e.g. user accessing another user’s activity), and injection-style inputs (validation rejects invalid type/query).

## Deployment notes

1. **Secrets**: Set `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `HEALTH_DATA_ENCRYPTION_PASSPHRASE` from a secure secret store; rotate periodically. Do not commit `.env`.
2. **Database**: Ensure `./data` (or the configured DB path) exists and is writable. For SQLite in production, consider WAL mode and backups. For PostgreSQL, use connection pooling and env-based `connection`.
3. **Proxy**: Run behind a reverse proxy (e.g. nginx) that terminates TLS and sets `X-Forwarded-Proto` so HTTPS enforcement works.
4. **Logging**: In production, use JSON logs (e.g. pino without pretty) and ship to a logging/audit platform.
5. **Region**: Deploy app and DB in the target region (e.g. Vietnam) to meet data residency requirements.

## Assumptions (documented)

- Refresh tokens are stateless (no DB store/blacklist in this version). Revocation would require storing tokens or a revocation list.
- Admin users are created out-of-band (e.g. seed or separate admin tool); no self-service admin signup.
- Single region per deployment; `DATA_REGION` is informational.
- Rate limits are per process unless an external store is added.
