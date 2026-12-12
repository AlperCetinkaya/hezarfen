# Roadmap and gates
00 Foundation: design, specs, skills, reference manifest, first prompt. No game code. Owner reviews PR.
01 Flight Lab: scaffold strict TS/Vite/Three/Vitest/Playwright, simple terrain and plane, launch, controls, flight sim, wind/thermal, debug telemetry, chase camera, reset and pause. Gate F01–F07 and T01. No city, cargo, economy or missions.
02 Core gameplay: cargo visuals/COM/drop, damage, landing and scoring, retry, persistent records. Gate G01–G05.
03 Vertical slice: Çamlıca + Bosphorus stylized region, readable HUD, collectible routes, mobile controls, sound and performance. Gate V01–V04. Validate art and fun before expanding.
04 Workshop: models, parts, points purchases, cosmetic patterns, versioned progression. Gate E01.
05 Open world: streamed compressed Istanbul, five launch sites, discoveries. Gate W01.
06 Missions/weather: progression, first-person/cinematic cameras, weather, final Efsanenin İzinde. Gate M01.
07 Polish/release: accessibility, audio, regression, Pages CI/deploy, license/name check. Gate R01.
Each phase separate PR, review and manual playtest; adjust tuning based on evidence. Do not start next phase on failing gate. No global backend/leaderboard planned for initial release.
