---
aside: false
layout: doc
---

<script setup>
import { useRouter } from 'vitepress'
import { onMounted } from 'vue'

const router = useRouter()

onMounted(() => {
  router.go('/antdv-next-mobile-pro/guide/introduction')
})
</script>
