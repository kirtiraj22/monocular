import type { ToolDefinition } from '../../src/core/types'

export const resize: ToolDefinition = {
  id: 'fixture-resize', name: 'Fixture', category: 'video', description: 'Fixture', execution: 'worker',
  input: { mode: 'each', extensions: ['webm'] }, outputTypes: ['video/webm'], fields: [],
  requires: ['video-decode', 'video-encode'],
  load: async () => async ([file], _, { media, signal, progress }) => {
    const blob = await media.convert({ source: file!, container: 'webm', video: { width: 160, height: 90 } }, { signal, progress })
    return { files: [{ name: file!.name, blob }], data: await media.probe(blob) }
  },
}
