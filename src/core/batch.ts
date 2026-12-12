import { toToolError, type ToolError } from './errors'
import type { Executor, Options, ToolDefinition, ToolResult } from './types'

export interface Job {
  id: string
  files: File[]
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'
  progress: number
  result?: ToolResult
  error?: ToolError
}

export interface BatchControls {
  signal?: AbortSignal
  concurrency?: number
  onChange?: (job: Job) => void
}

export async function runBatch(tool: ToolDefinition, files: File[], options: Options, execute: Executor, controls: BatchControls = {}): Promise<Job[]> {
  const groups = tool.input.mode === 'each' ? files.map((file) => [file]) : [files]
  const jobs: Job[] = groups.map((group) => ({ id: crypto.randomUUID(), files: group, status: 'queued', progress: 0 }))
  const update = (job: Job, patch: Partial<Job>) => {
    Object.assign(job, patch)
    controls.onChange?.({ ...job })
  }
  const queue = [...jobs]
  const drain = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const current = job
      if (controls.signal?.aborted) {
        update(current, { status: 'cancelled' })
        continue
      }
      update(current, { status: 'running' })
      try {
        const result = await execute(tool, current.files, options, {
          signal: controls.signal,
          onProgress: (progress) => update(current, { progress }),
        })
        update(current, { status: 'done', result })
      } catch (caught) {
        const error = toToolError(caught, controls.signal)
        update(current, { status: error.code === 'cancelled' ? 'cancelled' : 'failed', error })
      }
    }
  }
  const workers = Math.max(1, Math.min(controls.concurrency ?? 1, jobs.length))
  await Promise.all(Array.from({ length: workers }, drain))
  return jobs
}
