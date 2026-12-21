import { defineStore } from 'pinia'

export const useRecentStore = defineStore('recent', {
  state: () => ({ items: [] as any[] }),
  actions: {
    load() {
      try {
        const saved = JSON.parse(localStorage.getItem('recently-viewed') || '[]')
        this.items = Array.isArray(saved) ? saved.filter(item => item && Number.isInteger(item.id)) : []
      } catch { this.items = [] }
    },
    add(product: any) {
      if (typeof window === 'undefined') return
      this.items = [product, ...this.items.filter(item => item.id !== product.id)].slice(0, 6)
      try { localStorage.setItem('recently-viewed', JSON.stringify(this.items)) } catch { /* In-memory history */ }
    },
  },
})
