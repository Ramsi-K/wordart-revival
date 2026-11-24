# Task 5 review
Warp (stretch, curve, wave, slant) and Placement (bounce, gap) match the prototype `applyShape` order. Bounce and gap are pure translations applied after slant, so outlines are identical. Both stages return the input object at defaults. Warp ignores waveLength at defaults, as the prototype did. The playground and golden files are untouched (only 3 untracked files). Recorded evidence: 219 tests and the build pass.
Tests cover defaults identity for 6 fonts, integer and non-negative advances for extreme settings, and wave and curve bending the Poppins I stem. Nothing was weakened or deleted.
The possible 1-unit advance difference from the prototype is documented and follows R4.3, so it is not a blocker.
No blockers.
