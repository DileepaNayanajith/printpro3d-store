import { ref } from 'vue'
// One quick-view dialog for the whole store, opened from any product card.
export const quickViewId = ref<number | null>(null)
export const openQuickView = (id: number) => { quickViewId.value = id }
export const closeQuickView = () => { quickViewId.value = null }
