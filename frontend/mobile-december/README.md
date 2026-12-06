# Mobile version as of 1 December 2026

Source snapshot: `b3725e2063975501bc9b170cb5147515bea61d95` (27 November
2026), the last commit before 2 December in the Europe/Moscow timezone.

`src/deviceEntry.js` loads this application at the existing mobile breakpoint
of 768px or less. Desktop loads the current application. Selection happens
once at startup to preserve playback across orientation and window changes.
Each application loads its own styles, stores and player implementation.

The snapshot comes from `frontend/src` in that commit. The only source
adjustment is converting `@/` imports to relative imports, keeping them inside
the snapshot. Dependencies, runtime API configuration and public assets remain
shared with the current build.
