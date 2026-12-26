import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { customerAccount } from './server/customer-account'
import { omsCheckout } from './server/oms-checkout'
// The /flash page: esptool-js imports its JSON loaders with import attributes, which the production build leaves unresolved.
const esptoolJson = {
  name: 'esptool-json-imports',
  transform: (code: string, id: string) => id.includes('/esptool-js/lib/stubFlasher') ? code.replace(/, \{ with: \{ type: "json" \} \}/g, '') : undefined,
}
export default defineConfig(({mode}) => ({
  ssr: { noExternal: ['vue-toastification'] },
  plugins: [esptoolJson, vue(), tailwindcss(), customerAccount(loadEnv(mode, process.cwd(), 'OMS_')), omsCheckout(loadEnv(mode, process.cwd(), 'OMS_'))],
}))
