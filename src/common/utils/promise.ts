/**
 * @description 包装异步函数：并发调用时复用同一个进行中的 Promise，
 *              结束后（无论成功失败）自动重置，允许下次重新发起
 * @param fn 需要去重的异步函数
 */
export function singleFlight<T>(fn: () => Promise<T>) {
  let inFlight: Promise<T> | undefined
  return () => {
    inFlight ??= fn().finally(() => {
      inFlight = undefined
    })
    return inFlight
  }
}
