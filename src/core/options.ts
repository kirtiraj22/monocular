import { ToolError } from './errors'
import type { OptionField, Options, ToolDefinition } from './types'

function isValid(field: OptionField, value: unknown): boolean {
  switch (field.type) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) && value >= (field.min ?? -Infinity) && value <= (field.max ?? Infinity)
    case 'select':
      return typeof value === 'string' && field.choices.includes(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'text':
      return typeof value === 'string'
  }
}

export function resolveOptions(tool: ToolDefinition, raw: Partial<Options> = {}): Options {
  const options: Options = {}
  for (const field of tool.fields) {
    const value = raw[field.key] ?? field.default
    if (!isValid(field, value)) throw new ToolError('invalid-options', `Invalid value for ${field.label}`)
    options[field.key] = value
  }
  const problem = tool.validate?.(options)
  if (problem) throw new ToolError('invalid-options', problem)
  return options
}
