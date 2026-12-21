<script setup lang="ts">
import { computed } from 'vue'
import { stockLabel } from '../data/catalog'
const props = defineProps<{ stock: number | null | undefined }>()
const state = computed(() => props.stock === 0 ? 'is-out' : props.stock != null && props.stock <= 5 ? 'is-low' : '')
const label = computed(() => props.stock != null && props.stock > 0 && props.stock <= 5 ? `Only ${props.stock} left` : stockLabel(props.stock))
</script>
<template><span :class="['stock', state]">{{ label }}</span></template>
