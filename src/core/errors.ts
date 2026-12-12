export type ToolErrorCode = 'unknown-tool' | 'invalid-input' | 'invalid-options' | 'unsupported' | 'cancelled' | 'failed'

export class ToolError extends Error {
  constructor(readonly code: ToolErrorCode, message: string) {
    super(message)
    this.name = 'ToolError'
  }
}

export function toToolError(error: unknown, signal?: AbortSignal): ToolError {
  if (signal?.aborted) return new ToolError('cancelled', 'Cancelled')
  if (error instanceof ToolError) return error
  return new ToolError('failed', error instanceof Error ? error.message : String(error))
}
