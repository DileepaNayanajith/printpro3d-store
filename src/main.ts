import { startStockUpdates } from './data/live-products'
import { createApp } from 'vue'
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
startStockUpdates()
const pinia = createPinia()
installSeo(router)
startAnalytics(router)

createApp(App)
  .use(router)
  .use(pinia)
  .use(Toast, { position: 'bottom-center', timeout: 3200, hideProgressBar: true, closeButton: false, maxToasts: 3, transition: 'Vue-Toastification__fade' })
  .mount('#app')

void router.isReady().then(() => {
  installGa4(router, () => useCartStore(pinia).items)
  installMetaPixel(router, () => useCartStore(pinia).items)
})
