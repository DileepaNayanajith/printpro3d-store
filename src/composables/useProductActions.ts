import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useCartStore } from '../stores/cartStore'
import { useWishlistStore } from '../stores/wishlistStore'
import { useCompareStore } from '../stores/compareStore'
import { useBuyNow } from './useBuyNow'
import { isSoldOut } from '../data/catalog'

type CardProduct = { id: number; title: string; colors?: string[] | null; stock?: number | null }

// Shared card actions. Products with colour variants send shoppers to the product page to choose.
export function useProductActions() {
  const router = useRouter(), cart = useCartStore(), wishlist = useWishlistStore(), compare = useCompareStore(), toast = useToast()
  const { buyNow } = useBuyNow()
  const needsChoice = (product: CardProduct) => !!product.colors?.length
  const addToCart = (product: CardProduct, quantity = 1, color = '') => {
    if (isSoldOut(product)) return false
    if (needsChoice(product) && !color) { router.push(`/products/${product.id}#purchase`); return false }
    if (!cart.addToCart({ id: product.id, color }, quantity)) { toast.warning('Please check the available quantity.'); return false }
    toast.success(`${product.title} added to cart`)
    return true
  }
  const toggleWishlist = (product: CardProduct) => {
    if (wishlist.isInWishlist(product.id)) { wishlist.removeFromWishlist(product.id); toast.info('Removed from wishlist') }
    else { wishlist.addToWishlist(product); toast.success('Saved to wishlist') }
  }
  const toggleCompare = (product: CardProduct) => {
    if (!compare.has(product.id) && compare.items.length >= 3) return toast.warning('You can compare up to 3 products')
    const added = compare.toggle(product)
    toast.info(added ? 'Added to compare' : 'Removed from compare')
  }
  return { addToCart, buyNow, toggleWishlist, toggleCompare, needsChoice, isSoldOut, cart, wishlist, compare }
}
