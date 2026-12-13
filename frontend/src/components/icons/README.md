# AnimateIcons

Navigation, playback, and music actions use the Bolt artwork in `BoltIcons.jsx`. The library uses the book-spine symbol, Favorites uses the original heart outline, and like buttons use the branded heart in `LikeHeart.jsx`. Other UI icons use the official [@animateicons/react](https://animateicons.in) package.

Both adapters use the shared `iconMotion` service for pointer clicks and fast taps. Keyboard activation, disabled controls, reduced motion, and lite mode skip playback. Full-screen player controls use Bolt icon effects. Existing loader CSS handles loading indicators.

Name mappings:

| App name | AnimateIcons component |
| --- | --- |
| AlertCircle | CircleAlertIcon |
| AlertTriangle | TriangleAlertIcon |
| CheckCircle2 | CircleCheckIcon |
| Link2 | LinkIcon |
| ListMusic | ListIcon |
| Loader2 | LoaderCircleIcon |
| Mic2 | MicVocalIcon |
| MoreHorizontal | EllipsisIcon |
| Settings2 | SlidersHorizontalIcon |

Brand marks and music-service logos are separate assets. AnimateIcons is MIT licensed; the dependency includes its license.
