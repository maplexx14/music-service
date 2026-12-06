// Match the mobile breakpoint used by Layout and Player. Choose once at boot
// so rotating a device or resizing a window does not restart audio playback.
if (window.matchMedia('(max-width: 768px)').matches) {
  import('../mobile-december/src/main.jsx')
} else {
  import('./main.jsx')
}
