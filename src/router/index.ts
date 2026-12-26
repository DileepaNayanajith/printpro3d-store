import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import ProductsPage from '../pages/ProductsPage.vue'
import ProductDetailsPage from '../pages/ProductDetailsPage.vue'
const CartPage = () => import('../pages/CartPage.vue')
const CheckoutPage = () => import('../pages/CheckoutPage.vue')
const OrderSuccessPage = () => import('../pages/OrderSuccessPage.vue')
const WishlistPage = () => import('../pages/WishlistPage.vue')
const AboutPage = () => import('../pages/AboutPage.vue')
const TermsPage = () => import('../pages/TermsPage.vue')
const WarrantyPage = () => import('../pages/WarrantyPage.vue')
const ComparePage = () => import('../pages/ComparePage.vue')
const ContactPage = () => import('../pages/ContactPage.vue')
import NotFoundPage from '../pages/NotFoundPage.vue'
const AdminPage = () => import('../pages/AdminPage.vue')
const AdminLoginPage = () => import('../pages/AdminLoginPage.vue')

export function createStoreRouter(server=false) {
const router = createRouter({
  history: server ? createMemoryHistory() : createWebHistory(),
  routes: [
    {path:'/privacy',component:()=>import('../pages/PrivacyPage.vue')},
    { path: '/account', component: () => import('../pages/AccountPage.vue') },
    {
      path: '/',
      component: HomePage,
    },
    {
      path: '/products',
      component: ProductsPage,
    },
    {
      path: '/about',
      component: AboutPage,
    },
    {
      path: '/terms',
      component: TermsPage,
    },
    {
      path: '/warranty',
      component: WarrantyPage,
    },
    {
      path: '/compare',
      component: ComparePage,
    },
    {
      path: '/contact',
      component: ContactPage,
    },
    {
      path: '/custom-print',
      component: () => import('../pages/CustomPrintPage.vue'),
    },
    {
      path: '/flash',
      component: () => import('../pages/FlashPage.vue'),
    },
    {
      path: '/admin',
      component: AdminPage,
      meta: { requiresAdmin: true },
    },
    {
      path: '/admin/login',
      component: AdminLoginPage,
    },
    {
      path: '/products/:id',
      component: ProductDetailsPage,
    },
    {
    path: '/cart',
    component: CartPage,
    },
    {
        path: '/checkout',
        component: CheckoutPage
            },
            {
  path: '/success',
  component: OrderSuccessPage,
},
{
  path: '/wishlist',
  component: WishlistPage,
},
{
  path: '/:pathMatch(.*)*',
  component: NotFoundPage,
},
  ],
})

router.beforeEach((to) => {
  if (server) return
  if (!to.meta.requiresAdmin && to.path !== '/admin/login') return
  const isAdmin = localStorage.getItem('printpro3d_admin_session') === 'authenticated'
  if (to.meta.requiresAdmin && !isAdmin) return { path: '/admin/login', query: { redirect: to.fullPath } }
  if (to.path === '/admin/login' && isAdmin) return '/admin'
})

return router
}
export default createStoreRouter(typeof window === 'undefined')
