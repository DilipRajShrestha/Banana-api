# 🔔 Doraemon 4D Pocket Lab — Banana API Monorepo

A Doraemon 22nd-Century Gadget Lab themed full-stack puzzle & 1v1 multiplayer platform built on **npm workspaces** (`client/`, `server/`, `shared/`).

## Architecture & Academic Competencies
- **Theme 1 — Version Control (Gitflow & Monorepo)**: `main` (release), `develop` (primary integration), `feature/*` branches, Conventional Commits (`feat(...)`, `fix(...)`, `docs(...)`, `test(...)`), and shared contract validation in `@doraemon-banana/shared`.
- **Theme 2 — Event-Driven Architecture (EDA)**: Hand-crafted `CustomEventBus` (`client/src/eda/CustomEventBus.js`) decoupling gameplay, `WebAudioSoundEngine` polyphonic synthesizer, reactive avatar mood, and telemetry; plus Server-Sent Events (`/api/rooms/:id/stream`) for real-time 1v1 duels.
- **Theme 3 — Interoperability & Distributed Systems**: Live consumption of Marc Conrad's Banana API (`https://marcconrad.com/uob/banana/api.php?out=json`), fault-tolerant procedural Doraemon SVG fallback generator, and **HMAC-SHA256** cryptographic solution sealing with replay nonce protection.
- **Theme 4 — Virtual Identity & Information Security**: Google OAuth 2.0 / OpenID Connect (`google-auth-library`), cryptographic random Guest session tokens, `bcryptjs` (`saltRounds = 10`), stateless JWT in `HttpOnly` cookies, `express-rate-limit`, `helmet`, and RBAC (`admin` vs `player`).

## Quick Start

1. Copy `.env.example` to `.env` and adjust secrets or optional `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`.
2. Install workspace dependencies:
   ```bash
   npm install
   ```
3. Run tests & production client build:
   ```bash
   npm test
   npm run build
   ```
4. Launch both backend (`:4000`) and Vite frontend (`:5173`):
   ```bash
   npm run dev
   ```
