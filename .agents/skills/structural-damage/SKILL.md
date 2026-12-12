---
name: structural-damage
description: Implement collision, wetness or regional damage. Use only when the current phase includes this scope.
---
# structural-damage
Read docs/PHYSICS_SPEC.md before editing. Inspect existing implementation and phase gate. Sweep fast motion, use normal impact speed, avoid repeated contact damage, model left/right lift and nose drag; reset on retry. Test G02/G03 and no terminal duplication.
Keep changes local; report evidence, regressions and open tuning questions. Do not expand phase scope.
