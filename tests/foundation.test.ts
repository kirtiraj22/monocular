import { describe, expect, it } from 'vitest'
import { runBatch } from '../src/core/batch'
import { createLocalExecutor } from '../src/core/execute'
import { createRegistry } from '../src/core/registry'
import type { ToolDefinition } from '../src/core/types'
import { providers } from '../src/engines/providers'
import { createMediaService } from '../src/engines/service'

const media = createMediaService(providers)
const execute = createLocalExecutor(media)

function wav(seconds: number, rate = 8000) {
  const size = seconds * rate * 2
  const view = new DataView(new ArrayBuffer(44 + size))
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); view.setUint32(4, 36 + size, true); text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  text(36, 'data'); view.setUint32(40, size, true)
  return new File([view.buffer], 'a.wav')
}

const tool: ToolDefinition = {
  id: 'echo', name: 'Echo', category: 'audio', description: 'Fixture', execution: 'worker',
  input: { mode: 'each', extensions: ['wav'] }, outputTypes: ['audio/wav'], requires: [],
  fields: [{ key: 'times', label: 'Times', type: 'number', default: 1, min: 1 }],
  load: async () => async (files, _, { signal }) => {
    if (files[0]!.name === 'bad.wav') throw new Error('boom')
    await new Promise((r) => setTimeout(r, 20))
    signal.throwIfAborted()
    return { files: files.map((f) => ({ name: f.name, blob: f })) }
  },
}

describe('core', () => {
  it('registers tools and rejects duplicates', () => {
    expect(createRegistry([tool]).list('audio')).toHaveLength(1)
    expect(() => createRegistry([tool, tool])).toThrow('Duplicate')
    expect(() => createRegistry([]).get('echo')).toThrow('Unknown')
  })

  it('validates files, options and capabilities', async () => {
    await expect(execute(tool, [new File(['x'], 'a.txt')], {})).rejects.toMatchObject({ code: 'invalid-input' })
    await expect(execute(tool, [wav(1)], { times: 0 })).rejects.toMatchObject({ code: 'invalid-options' })
    await expect(execute({ ...tool, requires: ['video-encode'] }, [wav(1)], {})).rejects.toMatchObject({ code: 'unsupported' })
  })

  it('isolates batch failures', async () => {
    const jobs = await runBatch(tool, [wav(1), new File([wav(1)], 'bad.wav'), wav(1)], {}, execute, { concurrency: 2 })
    expect(jobs.map((j) => j.status)).toEqual(['done', 'failed', 'done'])
  })
})

describe('mediabunny provider', () => {
  it('probes and trims a real WAV', async () => {
    expect(await media.probe(wav(3))).toMatchObject({ duration: 3, audio: { sampleRate: 8000, channels: 1 } })
    const out = await media.convert({ source: wav(3), container: 'wav', trim: { start: 1, end: 2 } })
    expect((await media.probe(out)).duration).toBeCloseTo(1, 2)
  })

  it('rejects unreadable input', async () => {
    await expect(media.probe(new Blob(['nonsense']))).rejects.toMatchObject({ code: 'unsupported' })
  })
})
