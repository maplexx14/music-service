// Keep lazy player modules lazy at runtime, but include their files in the
// service worker's self-contained shell before committing a new index.html.
export function offlineUiAssets(bundle) {
  const roots = [
    'main.jsx',
    'pages/Home.jsx',
    'pages/Playlists.jsx',
    'pages/PlaylistDetail.jsx',
    'pages/ExternalPlaylist.jsx',
    'pages/LinkPlaylist.jsx',
    'pages/Track.jsx',
    'pages/LikedSongs.jsx',
    'pages/Search.jsx',
    'pages/Artist.jsx',
    'pages/Album.jsx',
    'pages/Profile.jsx',
    'pages/Settings.jsx',
    'pages/UploadTrack.jsx',
    'pages/Login.jsx',
    'pages/Register.jsx',
    'pages/VerifyEmail.jsx',
    'pages/ForgotPassword.jsx',
    'pages/ResetPassword.jsx',
    'pages/PreferencesOnboarding.jsx',
    'pages/PlayerSetup.jsx',
    'pages/ProfileSetupPrompt.jsx',
    'components/FullScreenPlayer.jsx',
    'components/CdPlayerAppearance.jsx',
    'components/ArtistSelect.jsx',
    'utils/cdDeckScene.js',
    'components/Grainient.jsx',
  ]
  const files = new Set(['/cd-player-frames/manifest.json'])
  const visited = new Set()
  const visit = (name) => {
    if (visited.has(name)) return
    visited.add(name)
    const chunk = bundle[name]
    if (!chunk || chunk.type !== 'chunk') return
    files.add(`/${chunk.fileName}`)
    for (const file of chunk.viteMetadata?.importedCss || []) files.add(`/${file}`)
    for (const file of chunk.viteMetadata?.importedAssets || []) files.add(`/${file}`)
    for (const file of chunk.imports) visit(file)
  }
  for (const chunk of Object.values(bundle)) {
    if (chunk.type === 'chunk' && roots.some((root) => chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(`/src/${root}`))) visit(chunk.fileName)
    // Vite emits a self-contained worker as an asset rather than a chunk
    // dependency. The gzip decoder is lazy and needed on older WebKit.
    if (/^assets\/cdGeometry\.worker-.*\.js$/.test(chunk.fileName)) files.add(`/${chunk.fileName}`)
    if (chunk.type === 'chunk' && /^assets\/fflate\.module-.*\.js$/.test(chunk.fileName)) visit(chunk.fileName)
  }
  return [...files].sort()
}

export function offlineUiManifest() {
  return {
    name: 'bolt-offline-player-assets',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      this.emitFile({ type: 'asset', fileName: 'offline-ui.json', source: JSON.stringify(offlineUiAssets(bundle)) })
    },
  }
}
