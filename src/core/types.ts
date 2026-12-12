import type { CapabilityId } from '../capabilities/detect'
import type { MediaEngine } from '../engines/types'

export type ToolCategory = 'video' | 'audio' | 'subtitle' | 'creator'

export type OptionField = { key: string; label: string } & (
  | { type: 'number'; default: number; min?: number; max?: number }
  | { type: 'select'; default: string; choices: readonly string[] }
  | { type: 'boolean'; default: boolean }
  | { type: 'text'; default: string }
)

export type Options = Record<string, string | number | boolean>

export interface InputRules {
  mode: 'none' | 'each' | 'combined'
  extensions: readonly string[]
  minFiles?: number
  maxBytes?: number
}

export interface OutputFile {
  name: string
  blob: Blob
}

export interface ToolResult {
  files: OutputFile[]
  data?: unknown
}

export interface RunContext {
  media: MediaEngine
  signal: AbortSignal
  progress: (fraction: number) => void
}

export type ToolRunner = (files: File[], options: Options, context: RunContext) => Promise<ToolResult>

export interface ToolDefinition {
  id: string
  name: string
  category: ToolCategory
  description: string
  input: InputRules
  outputTypes: readonly string[]
  fields: readonly OptionField[]
  requires: readonly CapabilityId[]
  execution: 'main' | 'worker'
  validate?: (options: Options) => string | undefined
  load: () => Promise<ToolRunner>
}

export interface ExecuteControls {
  signal?: AbortSignal
  onProgress?: (fraction: number) => void
}

export type Executor = (tool: ToolDefinition, files: File[], options: Options, controls?: ExecuteControls) => Promise<ToolResult>
