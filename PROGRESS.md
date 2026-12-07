# Progress

**Branch:** `feature/phase1-color-match` · **Milestone aktif:** M0 — Hardening & fondasi kualitas · Rencana lengkap: [`docs/ROADMAP.md`](docs/ROADMAP.md)

## Selesai
- Phase 0: repo, Vite + React + TS + Tailwind + WebGL2 skeleton; paket deploy Docker/Nginx/Unraid/Cloudflare.
- Phase 1A: loader multi-pass D5 (auto-suffix, validasi resolusi, solo pass), AO Multiply + Cool Sky Tint live, viewport (zoom berpusat kursor, Fit, 1:1, loupe 1:1, split Before/After).
- **2026-12-07 — M0 hardening (Claude):**
  - Decode sekali via `createImageBitmap` tanpa konversi ICC; `LoadedPass` memegang `bitmap` + `id`.
  - `loadFiles()` di store + toast error load; validasi `MAX_TEXTURE_SIZE`.
  - Render rAF-coalesced, uniform location di-cache, selector `useShallow`.
  - Wheel non-passive, WebGL context loss/restore, radius loupe × devicePixelRatio.
  - Migrasi dokumentasi: `AGENTS.md`/`.agents/` → `CLAUDE.md` + `.claude/skills/archviz-color-match`; `docs/BLUEPRINT.md` & `docs/CONTEXT_HANDOFF.md` digantikan `docs/ROADMAP.md` + `context/`.
  - typecheck ✅ · test 10/10 ✅ · build ✅ (belum diuji manual di browser setelah refactor).

## Berikutnya
1. Uji manual di Chrome/Edge: drop render 8K + passes, zoom/pan, loupe, Before/After, solo pass.
2. Commit & push, buka PR ke `main`.
3. Sisa M0: ESLint + Prettier, GitHub Actions CI, fixture uji, panel performa.
4. M1: Worker analisa MaterialID + sunlit face.
