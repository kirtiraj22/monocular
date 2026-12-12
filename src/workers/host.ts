import { toToolError } from '../core/errors'
import type { Registry } from '../core/registry'
import type { Executor } from '../core/types'
import type { Port, Request, Response } from './protocol'

export function attachHost(port: Port<Request, Response>, registry: Registry, execute: Executor) {
  const running = new Map<string, AbortController>()
  port.addEventListener('message', async ({ data }) => {
    if (data.type === 'cancel') return running.get(data.jobId)?.abort()
    const { jobId, toolId, files, options } = data
    const controller = new AbortController()
    running.set(jobId, controller)
    try {
      const result = await execute(registry.get(toolId), files, options, {
        signal: controller.signal,
        onProgress: (fraction) => port.postMessage({ type: 'progress', jobId, fraction }),
      })
      port.postMessage({ type: 'done', jobId, result })
    } catch (caught) {
      const { code, message } = toToolError(caught, controller.signal)
      port.postMessage({ type: 'error', jobId, code, message })
    } finally {
      running.delete(jobId)
    }
  })
}
