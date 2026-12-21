<script setup lang="ts">
import SearchBox from '../components/SearchBox.vue'
</script>
<template>
  <div class="nf wrap">
    <p class="nf-code tabular" aria-hidden="true">404</p>
    <h1 class="t-h1">This page doesn’t exist</h1>
    <p class="t-lead mt-3 max-w-md">The link may be old or mistyped. Search the store or head back to the shop.</p>
    <div class="mt-6 max-w-md"><SearchBox id="nf-search" /></div>
    <div class="mt-6 flex flex-wrap gap-2"><router-link to="/products" class="btn btn-ink">Shop products</router-link><router-link to="/" class="btn btn-line">Home</router-link></div>
  </div>
</template>
<style scoped>
.nf { padding-block: clamp(56px, 10vw, 128px); }
.nf-code { margin: 0 0 8px; font-size: .9rem; font-weight: 600; color: var(--accent-ink); }
</style>
