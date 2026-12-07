import type { Router } from "vue-router"
import { getCurrentUserApi } from "@@/apis/users"
import { removeToken, setToken } from "@@/utils/cache/cookies"
import { createPinia, setActivePinia } from "pinia"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createMemoryHistory, createRouter } from "vue-router"
import { registerNavigationGuard } from "@/router/guard"

vi.mock("@@/apis/users", () => ({
  getCurrentUserApi: vi.fn()
}))

function createTestRouter(): Router {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", name: "Home", component: {}, meta: {} },
      { path: "/login", name: "Login", component: {}, meta: {} },
      { path: "/403", name: "403", component: {}, meta: {} },
      { path: "/admin-only", name: "AdminOnly", component: {}, meta: { roles: ["SuperAdmin"] } }
    ]
  })
  registerNavigationGuard(router)
  return router
}

describe("路由守卫 - 页面刷新时的权限判断", () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    removeToken()
    vi.mocked(getCurrentUserApi).mockReset()
  })

  it("有 Token 但用户信息未加载时，应先获取用户详情再校验权限（模拟手动刷新页面）", async () => {
    // 模拟刷新页面：只有 Cookie 中的 Token，内存中的 roles 为空
    setToken("token-admin")
    vi.mocked(getCurrentUserApi).mockResolvedValue({
      code: 0,
      message: "",
      data: { username: "admin", roles: ["SuperAdmin"] }
    })
    const router = createTestRouter()
    await router.push("/admin-only")
    expect(getCurrentUserApi).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.path).toBe("/admin-only")
  })

  it("用户信息加载后角色不匹配，仍应进入 403", async () => {
    setToken("token-editor")
    vi.mocked(getCurrentUserApi).mockResolvedValue({
      code: 0,
      message: "",
      data: { username: "editor", roles: ["editor"] }
    })
    const router = createTestRouter()
    await router.push("/admin-only")
    expect(router.currentRoute.value.path).toBe("/403")
  })

  it("无角色限制的页面不额外请求用户详情", async () => {
    setToken("token-admin")
    const router = createTestRouter()
    await router.push("/")
    expect(getCurrentUserApi).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe("/")
  })

  it("获取用户详情失败时不阻塞导航（保留原有 403 兜底）", async () => {
    setToken("token-admin")
    vi.mocked(getCurrentUserApi).mockRejectedValue(new Error("network error"))
    const router = createTestRouter()
    await router.push("/admin-only")
    expect(router.currentRoute.value.path).toBe("/403")
  })
})
