import { ToolError } from './errors'
import type { ToolCategory, ToolDefinition } from './types'

export function createRegistry(definitions: readonly ToolDefinition[]) {
  const tools = new Map<string, ToolDefinition>()
  for (const tool of definitions) {
    if (tools.has(tool.id)) throw new Error(`Duplicate tool id: ${tool.id}`)
    tools.set(tool.id, tool)
  }
  return {
    list: (category?: ToolCategory) => [...tools.values()].filter((tool) => !category || tool.category === category),
    get(id: string) {
      const tool = tools.get(id)
      if (!tool) throw new ToolError('unknown-tool', `Unknown tool: ${id}`)
      return tool
    },
  }
}

export type Registry = ReturnType<typeof createRegistry>
