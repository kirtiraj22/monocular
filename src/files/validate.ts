import { ToolError } from '../core/errors'
import type { InputRules } from '../core/types'

export const extensionOf = (name: string) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '')

export const outputName = (source: string, suffix: string, extension: string) =>
  `${source.replace(/\.[^.]+$/, '')}-${suffix}.${extension}`

export function validateFiles(rules: InputRules, files: readonly File[]) {
  const fail = (message: string) => {
    throw new ToolError('invalid-input', message)
  }
  if (rules.mode === 'none') return
  if (files.length < (rules.minFiles ?? 1)) fail(`Select at least ${rules.minFiles ?? 1} file(s)`)
  for (const file of files) {
    if (!file.size) fail(`${file.name} is empty`)
    if (!rules.extensions.includes(extensionOf(file.name))) fail(`${file.name} is not a supported file type`)
    if (rules.maxBytes && file.size > rules.maxBytes) fail(`${file.name} is too large`)
  }
}
