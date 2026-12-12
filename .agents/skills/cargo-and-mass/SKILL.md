---
name: cargo-and-mass
description: Implement collectible attachment, mass distribution or discard. Use only when the current phase includes this scope.
---
# cargo-and-mass
Read docs/PHYSICS_SPEC.md and GAME_DESIGN.md before editing. Inspect existing implementation and phase gate. Use stable slot IDs and shared physical/visual transforms; COM and inertia recompute atomically; no double collect or drop reward. Test symmetry, asymmetric torque, mass/drag removal and G01.
Keep changes local; report evidence, regressions and open tuning questions. Do not expand phase scope.
