import React from 'react'
import { createRoot } from 'react-dom/client'
import DesktopCdPlayer from '../../src/components/DesktopCdPlayer'
import { usePlayerStore } from '../../src/store/playerStore'
import { useUiSettingsStore } from '../../src/store/uiSettingsStore'
import '../../src/index.css'
import '../../src/pages/Home.css'

const track = { id: 'motion-test', title: 'Motion', artist: 'Fixture', duration: 180 }
usePlayerStore.setState({ currentTrack: track, queue: [track], currentIndex: 0, isPlaying: true, duration: 180, currentTime: 1, audibleTrackId: track.id })
setInterval(() => usePlayerStore.setState(state => ({ currentTime: state.currentTime + 0.25 })), 250)
window.motionPlayer = usePlayerStore
window.motionSettings = useUiSettingsStore
createRoot(document.getElementById('root')).render(<div className="hero-section has-mobile-deck" style={{ width: '100vw', height: 600 }}><DesktopCdPlayer presentation="mobile" /></div>)
