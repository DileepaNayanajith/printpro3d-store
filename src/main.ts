import { startStockUpdates } from './data/live-products'
import { createApp, createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './router/index'
import { installSeo } from './lib/seo-client'
import { installGa4 } from './lib/ga4'
import { installMetaPixel } from './lib/meta-pixel'
import { useCartStore } from './stores/cartStore'
import { startAnalytics } from './lib/analytics'
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'

const pinia = createPinia()
installSeo(router)
startAnalytics(router)

// The server serves the base listing for searches and department filters.
const root = document.querySelector<HTMLElement>('#app')!
const query = new URLSearchParams(location.search)
const filtered = location.pathname.replace(/\/$/, '') === '/products' &&
  (query.has('group') || query.has('q') || query.getAll('category').length > 1)
const hydrate = root.hasChildNodes() && !filtered && !root.hasAttribute('data-missing')
const app = (hydrate ? createSSRApp : createApp)(App)
  .use(router)
  .use(pinia)
  .use(Toast, { position: 'bottom-center', timeout: 3200, hideProgressBar: true, closeButton: false, maxToasts: 3, transition: 'Vue-Toastification__fade' })

void router.isReady().then(() => {
  app.mount(root)
  startStockUpdates()
  installGa4(router, () => useCartStore(pinia).items)
  installMetaPixel(router, () => useCartStore(pinia).items)
})
