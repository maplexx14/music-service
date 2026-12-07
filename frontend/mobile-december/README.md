# Mobile version as of 1 December 2026

Source snapshot: `b3725e2063975501bc9b170cb5147515bea61d95` (27 November
2026), the last commit before 2 December in the Europe/Moscow timezone.

This snapshot is retained for reference. The responsive app in `frontend/src`
is the entry point on both mobile and desktop.

The snapshot comes from `frontend/src` in that commit. The only source
adjustment is converting `@/` imports to relative imports, keeping them inside
the snapshot. Dependencies, runtime API configuration and public assets remain
shared with the current build.
