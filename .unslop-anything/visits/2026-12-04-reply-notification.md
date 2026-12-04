# Reply notification treatment

Scope: discover a developer reply and open feedback without a full-width strip over screen content. React web app, mobile and desktop. Light treatment authorized by the user's request to improve the notification and continue.

Code diagnosis: the previous sticky strip lived inside `.main-content`, whose screens are absolutely positioned. It overlaid their header instead of occupying normal page flow. It had no dismiss control and remained visible on the destination page.

Changed `ReplyNotification.jsx`, `ReplyNotification.css`, and its mount in `Layout.jsx`. Compact floating notice follows existing toast surfaces and safe-area placement, uses a readable two-line link, and provides a 44px dismiss button. Closing hides the current unread count locally; it does not mark replies read. The notice is hidden on feedback and while a regular toast is visible. Existing API, push delivery, and navigation destinations remain in use.

Verified: Docker frontend build succeeded, scoped ESLint succeeded, detector scanned two files with zero findings, whitespace check succeeded, and running preview returned HTTP 200.

Not checked: browser screenshots, touch/keyboard interactions, light/dark rendering, zoom, physical devices, and performance profiling. Browser automation packages are not available in the running frontend container; visual/accessibility claims are based on source inspection. No whole-product score assigned to this focused change.
