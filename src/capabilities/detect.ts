const probes = {
  worker: ['Worker'],
  'video-decode': ['VideoDecoder'],
  'video-encode': ['VideoEncoder'],
  'audio-decode': ['AudioDecoder'],
  'audio-encode': ['AudioEncoder'],
  'offscreen-canvas': ['OffscreenCanvas'],
} as const

export type CapabilityId = keyof typeof probes

export function missingCapabilities(required: readonly CapabilityId[], scope: object = globalThis): CapabilityId[] {
  return required.filter((id) => !probes[id].every((name) => name in scope))
}

export async function canEncodeVideo(config: VideoEncoderConfig): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined') return false
  return VideoEncoder.isConfigSupported(config).then((r) => r.supported === true, () => false)
}

export async function canEncodeAudio(config: AudioEncoderConfig): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined') return false
  return AudioEncoder.isConfigSupported(config).then((r) => r.supported === true, () => false)
}
