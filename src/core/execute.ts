import { missingCapabilities } from '../capabilities/detect'
import { validateFiles } from '../files/validate'
import type { MediaEngine } from '../engines/types'
import { ToolError, toToolError } from './errors'
import { resolveOptions } from './options'
import type { Executor } from './types'

export function createLocalExecutor(media: MediaEngine, scope: object = globalThis): Executor {
  return async (tool, files, raw, controls = {}) => {
    const signal = controls.signal ?? new AbortController().signal
    try {
      signal.throwIfAborted()
      const missing = missingCapabilities(tool.requires, scope)
      if (missing.length) throw new ToolError('unsupported', `This browser lacks: ${missing.join(', ')}`)
      validateFiles(tool.input, files)
      const options = resolveOptions(tool, raw)
      const run = await tool.load()
      const progress = (fraction: number) => controls.onProgress?.(Math.min(1, Math.max(0, fraction)))
      const result = await run(files, options, { media, signal, progress })
      signal.throwIfAborted()
      progress(1)
      return result
    } catch (error) {
      throw toToolError(error, signal)
    }
  }
}
