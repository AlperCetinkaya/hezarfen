# HEZARFEN agent contract
Read docs/ROADMAP.md first. Implement only the requested phase; do not silently expand scope. Read only the relevant specification and skill below; do not load every document or asset. Inspect git status and existing code before editing; preserve unrelated changes.
- TypeScript strict, Vite, Three.js, pure fixed-step flight simulation, Vitest, Playwright. No backend in MVP.
- Turkish-first UI; no weapons, paid currency or historical claims presented as verified when uncertain.
- Keep simulation independent of rendering and input. SI units, seeded randomness, configuration-driven tuning; never fake telemetry or tests.
- Route: physics → flight-physics; cargo → cargo-and-mass; collision → structural-damage; environment → istanbul-world; visual/UI → game-art-direction; input/camera → camera-and-controls; rewards → gameplay-economy; audio → game-audio; optimization → web-performance; verification → gameplay-qa. Skills live in .agents/skills/<name>/SKILL.md.
- Before coding identify phase, acceptance IDs and relevant files. After coding run applicable checks, report commands/results, limitations and changed files. Never claim a check passed if not run. Keep summaries compact; avoid unrelated refactors, redundant dependencies and large generated assets.
- No merge/deployment without owner approval. Use small PRs; stop at each phase gate.
- docs/GAME_DESIGN.md is product truth; PHYSICS_SPEC.md owns simulation; ART_DIRECTION.md owns visuals; ARCHITECTURE.md owns interfaces; ACCEPTANCE_CRITERIA.md owns gates. Resolve conflicts explicitly. Numbers marked provisional are tuning baselines, not validated results.
