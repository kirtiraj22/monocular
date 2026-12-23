import { createLocalExecutor } from './core/execute'
import { createRegistry } from './core/registry'
import type { Executor } from './core/types'
import { providers } from './engines/providers'
import { createMediaService } from './engines/service'
import { definitions } from './tools'
import { createWorkerExecutor } from './workers/client'

export function createToolkit() {
  const local = createLocalExecutor(createMediaService(providers))
  let worker: Executor | undefined
  const execute: Executor = (tool, files, options, controls) => {
    if (tool.execution === 'main') return local(tool, files, options, controls)
    worker ??= createWorkerExecutor(new Worker(new URL('./workers/tool.worker.ts', import.meta.url), { type: 'module' }))
    return worker(tool, files, options, controls)
  }
  return { registry: createRegistry(definitions), execute }
}

export { runBatch, type Job } from './core/batch'
export type * from './core/types'
