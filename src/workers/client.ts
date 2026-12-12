import { ToolError } from '../core/errors'
import type { Executor } from '../core/types'
import type { Port, Request, Response } from './protocol'

export function createWorkerExecutor(port: Port<Response, Request>): Executor {
  return (tool, files, options, controls = {}) =>
    new Promise((resolve, reject) => {
      if (controls.signal?.aborted) return reject(new ToolError('cancelled', 'Cancelled'))
      const jobId = crypto.randomUUID()
      const cancel = () => port.postMessage({ type: 'cancel', jobId })
      const receive = ({ data }: { data: Response }) => {
        if (data.jobId !== jobId) return
        if (data.type === 'progress') return controls.onProgress?.(data.fraction)
        port.removeEventListener('message', receive)
        controls.signal?.removeEventListener('abort', cancel)
        if (data.type === 'done') resolve(data.result)
        else reject(new ToolError(data.code, data.message))
      }
      port.addEventListener('message', receive)
      controls.signal?.addEventListener('abort', cancel, { once: true })
      port.postMessage({ type: 'run', jobId, toolId: tool.id, files, options })
    })
}
