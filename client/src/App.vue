<template>
  <RouterView/>
  <ToastContainer/>
</template>

<script>
import ToastContainer from '@/components/Notifications/ToastContainer.vue'

export default {
  components: {ToastContainer}
}
</script>
