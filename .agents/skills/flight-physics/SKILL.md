---
name: flight-physics
description: Implement or tune flight, launch, wind, stall, integration. Use only when the current phase includes this scope.
---
# flight-physics
Read docs/PHYSICS_SPEC.md before editing. Inspect existing implementation and phase gate. Keep SI and fixed tick; compute air-relative forces, bounded control moments and smooth stall. No thrust, frame-dependent updates or hidden velocity boosts. Test F01–F05 and finite state/replay.
Keep changes local; report evidence, regressions and open tuning questions. Do not expand phase scope.
