import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'
import MeterProfiler from './components/MeterProfiler'
import './index.css'
import './styles/controls.css'
import './styles/iconMotion.css'
// Стиль промо-ролика — пока выключен.
// import './styles/promo.css'
import { installImageFade } from './services/imageFade'
import { installFrameMeter } from './utils/frameMeter'
import { installPressFeedback } from './services/pressFeedback'
import { installIconMotion } from './services/iconMotion'
import { installTouchGuard } from './services/touchGuard'
import { installFastTap } from './services/fastTap'
import { applyGpuClass } from './utils/gpu'
import { installPowerSaveWatch } from './utils/powerSave'
import { diag, installPageDiagnostics } from './utils/playerDiag'
import { installInstallPromptCapture } from './services/installPrompt'
import { finishAppBoot, preloadInitialScreen } from './services/appBoot'
import { registerAppServiceWorker } from './services/serviceWorker'
import { startConnectivityMonitor } from './services/connectivity'

// До первого рендера: облегчённые эффекты должны действовать с первого кадра.
applyGpuClass()
// Enable Safari's immediate CSS :active feedback without blocking scrolling.
document.body.addEventListener('touchstart', () => {}, { passive: true })
installPageDiagnostics(import.meta.env.VITE_BUILD_TIME)
installPowerSaveWatch()
installPressFeedback()
installIconMotion()
installImageFade()
installFrameMeter()
installTouchGuard()
installFastTap()
installInstallPromptCapture()
startConnectivityMonitor()
preloadInitialScreen()

// WebKit на iOS решает, ждать ли главный поток перед прокруткой, по
// слушателям touch- и pointer-событий под пальцем: если среди них есть
// непассивный (может вызвать preventDefault), жест прокрутки откладывается до
// ответа страницы, и любая занятость главного потока — рендер, событие
// медиаэлемента — задерживает старт прокрутки и клик. React вешает на корень
// pointer-события и touchend непассивными (пассивны у него только touchstart,
// touchmove и wheel), и синхронным становилось всё приложение. preventDefault
// в pointer- и touchend-обработчиках у нас нигде не нужен — корневые
// слушатели этих событий делаем пассивными. Где жесту правда нужен
// preventDefault, слушатель вешается напрямую, на узкий элемент (см. полосу
// у кромки в useSwipeNavigation).
const PASSIVE_ROOT_EVENTS = new Set([
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointerover',
  'pointerout',
  'pointerenter',
  'pointerleave',
  'touchend',
])

function createRootWithPassiveTouch(container) {
  const add = container.addEventListener
  container.addEventListener = function addRootListener(type, listener, options) {
    if (!PASSIVE_ROOT_EVENTS.has(type)) return add.call(this, type, listener, options)
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture)
    return add.call(this, type, listener, { capture, passive: true })
  }
  // Слушатели корня React ставит синхронно, внутри createRoot.
  try {
    return ReactDOM.createRoot(container)
  } finally {
    delete container.addEventListener
  }
}

createRootWithPassiveTouch(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <MeterProfiler id="всё приложение">
        <App />
      </MeterProfiler>
    </ErrorBoundary>
  </React.StrictMode>,
)
// Сторож в index.html: бандл исполнился, восстанавливать нечего.
window.__boltBooted = true
// Keep the launch splash until the visible screen and CD player are ready.
finishAppBoot()

// Service worker: app-shell (см. public/sw.js). Он кэширует только каркас
// (HTML, /assets, шрифты, иконки) для мгновенного старта PWA; аудио, API и
// медиа-файлы проходят насквозь, БЕЗ перехвата — прошлый аудио-SW ломал
// Range-заголовки (пересобранный в SW Request теряет forbidden headers,
// плюс WebKit bug 189337), и iOS Safari ждал последний байт вместо старта
// с первых килобайт. register() сам вытесняет чужие/старые SW на своей
// scope; отдельного unregister-прохода больше не нужно.
registerAppServiceWorker()
