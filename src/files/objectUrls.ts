export function createObjectUrlScope() {
  const urls = new Set<string>()
  return {
    create(blob: Blob) {
      const url = URL.createObjectURL(blob)
      urls.add(url)
      return url
    },
    dispose() {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    },
  }
}
