# Design Thinking & Key Decisions

This document explains **why** the Livwell Health API is built the way it is: the problems we're solving, options we considered, trade-offs, and how tests and documentation support those choices. It is intended to show design thinking, not just code.

---

## 1. Context & constraints

- **Domain**: Health activity data (steps, exercise, sleep) for a health insurance + wellness platform launching in **Vietnam**.
- **Requirements**: Security, healthcare-adjacent compliance (GDPR-style principles, Vietnam data residency), production-ready quality, and clear testability.
- **Scope**: Single API service; no front-end. Focus on API design, data model, auth, validation, and tests.

These constraints drove choices below: e.g. field-level encryption for health metadata, RBAC for admin oversight, and documentation that explains compliance and deployment.

---

## 2. Architecture: layered and testable

**Decision**: Routes → Controllers → Services → Repositories, with shared middleware (auth, validation, error handling).

**Why**:  
- Each layer has one responsibility. Controllers only orchestrate HTTP; services hold business rules; repositories only talk to the DB.  
- This makes **unit testing** straightforward (mock repositories, test services) and **integration testing** clear (hit HTTP, assert responses).  
- Swapping the database or adding a new auth provider stays localized to config and one layer.

**Alternatives considered**:  
- Fat controllers: rejected because business logic would be hard to test without HTTP.  
- Serverless functions: not chosen for this assignment to keep a single, easy-to-run codebase and clear layering.

**Where it shows up**:  
- `src/services/`, `src/repositories/`, `src/controllers/`; unit tests mock repos (e.g. `tests/unit/authService.test.js`, `activityService.test.js`).  
- Documented in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 3. Authentication: JWT + refresh, stateless

**Decision**: Access token (short-lived, 15 min) + refresh token (7 days), both JWTs, no DB-backed session or token store.

**Why**:  
- JWTs keep the API stateless and easy to scale horizontally.  
- Short-lived access tokens limit damage if a token leaks; refresh tokens allow re-issue without re-login.  
- Separate secrets for access vs refresh allow rotating one without the other and future revocation (e.g. refresh blacklist) without changing the access flow.

**Trade-off**:  
- Refresh tokens are not revocable in this version (no blacklist). We documented this in ARCHITECTURE; adding a revocation table or Redis would be the next step for production.

**Where it shows up**:  
- `src/services/authService.js`, `src/middleware/auth.js`; integration tests in `tests/integration/auth.test.js` (register, login, refresh); security tests in `tests/security/security.test.js` (invalid/expired token, wrong secret).

---

## 4. Authorization: role-based, user vs admin

**Decision**: Two roles—`user` and `admin`. Users see only their own activities; admins can list/get/delete any user’s activities via `?userId=` on list and by resource id.

**Why**:  
- Matches the assignment (RBAC) and a realistic need: support agents or internal tools need to view user activity for support/compliance.  
- Scoping by `userId` for admins keeps a single list endpoint instead of separate “my activities” vs “admin list” URLs.

**Where it shows up**:  
- `activityService.js` (target user id for list/get/delete); integration test “returns 403 when user tries to access another user activity”; security test for role escalation.  
- Documented in README (API) and ARCHITECTURE.

---

## 5. Health data: encrypted metadata, strict validation

**Decision**:  
- Activity `value` and `unit` stored in plaintext (needed for querying/aggregation); optional **metadata** (e.g. notes, quality) encrypted at rest with AES-256-GCM.  
- Validation: type-specific ranges (e.g. steps ≤ 200k, sleep ≤ 24h), `recordedAt` not in future and not older than 1 year.

**Why**:  
- “Encryption at rest” is satisfied for the most sensitive free-form data (metadata) without blocking simple queries on `type`/`value`/`recorded_at`.  
- Strict validation and sanitization (express-validator) reduce bad data and injection risk; security tests assert that injection-like inputs return 422.

**Alternatives considered**:  
- Encrypting everything: would prevent indexing and simple queries.  
- No encryption: would not meet the “encryption at rest” requirement for health data.

**Where it shows up**:  
- `src/utils/encryption.js`, `activityService.js`; unit tests `encryption.test.js`; validation in `activity.validators.js` and integration/security tests.  
- Documented in ARCHITECTURE (Health data & encryption, Security).

---

## 6. Database: SQLite by default, Knex for portability

**Decision**: SQLite (single file) by default, with Knex for migrations, seeds, and queries. Production path documented for PostgreSQL.

**Why**:  
- SQLite keeps the project runnable and testable with zero external services; good for assignment submission and local dev.  
- Knex gives one query API and migration story; switching to PostgreSQL is a config and client change, not a rewrite.  
- Indexes on `(user_id, recorded_at)` and `(user_id, type)` match how we list and filter activities.

**Where it shows up**:  
- `knexfile.js`, `migrations/`, `seeds/`; integration tests use a test DB file.  
- ARCHITECTURE describes production DB swap and indexing.

---

## 7. Compliance: GDPR-style + Vietnam residency

**Decision**:  
- Data minimization (only necessary fields); right to deletion via existing DELETE and documented path for “purge my data”; structured logging for audit; `DATA_REGION` config (e.g. Vietnam) and explicit note that residency is enforced by deployment, not code alone.

**Why**:  
- Assignment calls out GDPR and Vietnam data residency. We address them in design and docs rather than with a single “compliance module.”  
- Right to deletion is implementable with current auth and RBAC; we documented how a purge endpoint would fit in.

**Where it shows up**:  
- ARCHITECTURE “Compliance (GDPR & Vietnam)” and “Deployment notes”; error and access logging in middleware; no PII in logs beyond what’s needed for audit.

---

## 8. Testing: unit, integration, security, coverage

**Decision**:  
- Unit tests for services (mocked repos), validators, middleware, encryption.  
- Integration tests for full auth and activity flows (happy path and error cases).  
- Security tests for auth bypass, invalid/expired JWT, role escalation, and injection-style inputs.  
- Target ≥ 85% coverage; current suite reaches ~90%.

**Why**:  
- Assignment requires tests, including security. This split shows we test both “does the logic work?” (unit) and “does the API behave correctly end-to-end?” (integration), and that we explicitly test security properties.  
- Test documentation in README and ARCHITECTURE explains what each layer tests and how to run them.

**Where it shows up**:  
- `tests/unit/`, `tests/integration/`, `tests/security/`; README “Testing” section; ARCHITECTURE “Testing” section.

---

## 9. Documentation and “explanation of decisions”

**Decision**:  
- **README.md**: Setup, scripts, API overview, error format, testing, link to deeper docs.  
- **ARCHITECTURE.md**: Technical design, security, compliance, deployment, assumptions.  
- **DESIGN_DECISIONS.md** (this file): Design thinking—context, options, trade-offs, and where each decision appears in code and tests.

**Why**:  
- Reviewers can run the app and tests from README, then read ARCHITECTURE for “how it’s built” and this file for “why it’s built this way.”  
- Together they satisfy “include tests, documentation, and an explanation of your decisions” and “show your design thinking, not just code.”

---

## Summary checklist (assignment alignment)

| Requirement | How it’s addressed |
|-------------|---------------------|
| **Design thinking** | This document + ARCHITECTURE: context, options, trade-offs, and rationale for architecture, auth, data, compliance, and tests. |
| **Tests** | Unit (services, validators, middleware, encryption), integration (auth + activities), security (JWT, RBAC, injection); README and ARCHITECTURE describe them; coverage ≥ 85%. |
| **Documentation** | README (setup, API, scripts, testing), ARCHITECTURE (design, security, compliance, deployment), DESIGN_DECISIONS (design thinking and explanation of decisions). |
| **Explanation of decisions** | Each major decision above states the choice, why it was made, alternatives/trade-offs, and where it appears in code and tests. |
