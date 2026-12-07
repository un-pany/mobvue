<script setup lang="ts">
import { useDark } from "@@/composables/useDark"
import Layout from "@/layout/index.vue"
import { useUserStore } from "@/pinia/stores/user"

const userStore = useUserStore()

const { isDark, initDark } = useDark()

const isLoading = computed(() => userStore.token && !userStore.username)

watch(
  () => userStore.token,
  (newVal) => {
    // 用户详情已由路由守卫获取时无需重复请求
    newVal && !userStore.username && userStore.getInfo()
  },
  {
    immediate: true
  }
)

initDark()
</script>

<template>
  <van-config-provider :theme="isDark ? 'dark' : 'light'" un-h-full>
    <van-loading v-if="isLoading" un-h-full un-flex-center>
      加载中...
    </van-loading>
    <Layout v-else />
  </van-config-provider>
</template>
