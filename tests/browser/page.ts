import { BufferTarget, CanvasSource, Output, WebMOutputFormat } from 'mediabunny'
import { createWorkerExecutor } from '../../src/workers/client'
import { resize } from './fixture'

async function sample() {
  const canvas = new OffscreenCanvas(320, 180)
  const paint = canvas.getContext('2d')!
  const target = new BufferTarget()
  const output = new Output({ format: new WebMOutputFormat(), target })
  const source = new CanvasSource(canvas, { codec: 'vp8', bitrate: 500_000 })
  output.addVideoTrack(source)
  await output.start()
  for (let i = 0; i < 60; i++) {
    paint.fillStyle = `hsl(${i * 6} 80% 50%)`
    paint.fillRect(0, 0, 320, 180)
    await source.add(i / 30, 1 / 30)
  }
  await output.finalize()
  return new File([target.buffer!], 'sample.webm')
}

async function main() {
  const execute = createWorkerExecutor(new Worker('/worker.js', { type: 'module' }))
  const file = await sample()
  let progress = 0
  const result = await execute(resize, [file], {}, { onProgress: (value) => (progress = value) })
  const video = document.createElement('video')
  video.muted = true
  video.src = URL.createObjectURL(result.files[0]!.blob)
  await video.play()
  const controller = new AbortController()
  const pending = execute(resize, [file], {}, { signal: controller.signal })
  controller.abort()
  const cancelled = await pending.then(() => 'not cancelled', (error) => error.code)
  return { info: result.data, progress, playedWidth: video.videoWidth, cancelled }
}

Object.assign(window, { result: main() })
