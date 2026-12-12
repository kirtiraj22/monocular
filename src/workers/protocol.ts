import type { ToolErrorCode } from '../core/errors'
import type { Options, ToolResult } from '../core/types'

export type Request =
  | { type: 'run'; jobId: string; toolId: string; files: File[]; options: Options }
  | { type: 'cancel'; jobId: string }

export type Response =
  | { type: 'progress'; jobId: string; fraction: number }
  | { type: 'done'; jobId: string; result: ToolResult }
  | { type: 'error'; jobId: string; code: ToolErrorCode; message: string }

export interface Port<In, Out> {
  postMessage(message: Out): void
  addEventListener(type: 'message', listener: (event: { data: In }) => void): void
  removeEventListener(type: 'message', listener: (event: { data: In }) => void): void
}
