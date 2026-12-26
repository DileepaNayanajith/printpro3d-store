// Installs MOCHI firmware and sends its Wi-Fi settings over USB (Web Serial, desktop Chrome and Edge).
// Everything stays between this browser and the board; nothing here is sent to our server.
export type Part = { path: string; address: number; size: number; sha256: string }
export type Manifest = { version: string; chip: string; parts: Part[] }
export type SetupState = { fw: string; ssid: string; gemini: boolean; wifi: boolean; saved?: boolean; error?: string }

/** An error whose message is written for the customer. */
export class MochiError extends Error {}

export const ESPRESSIF_USB = { usbVendorId: 0x303a }
export const usbSupported = () => typeof navigator !== 'undefined' && 'serial' in navigator
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export async function choosePort(): Promise<SerialPort> {
  try { return await navigator.serial.requestPort({ filters: [ESPRESSIF_USB] }) }
  catch (error) {
    if ((error as DOMException).name === 'NotFoundError') throw new MochiError('No board was chosen. Plug MOCHI in with a USB data cable and try again.')
    throw error
  }
}

export async function loadFirmware(): Promise<{ manifest: Manifest; files: { data: Uint8Array; address: number }[] }> {
  const failed = new MochiError('The firmware could not be downloaded. Check your internet connection and try again.')
  const response = await fetch('/firmware/mochi-s3/manifest.json', { cache: 'no-cache' }).catch(() => { throw failed })
  if (!response.ok) throw failed
  const manifest = await response.json() as Manifest
  const files = await Promise.all(manifest.parts.map(async part => {
    const file = await fetch(part.path).catch(() => { throw failed })
    if (!file.ok) throw failed
    const data = new Uint8Array(await file.arrayBuffer())
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('')
    if (hash !== part.sha256) throw failed
    return { data, address: part.address }
  }))
  return { manifest, files }
}

export async function installFirmware(port: SerialPort, eraseAll: boolean, onStep: (text: string, percent: number) => void) {
  onStep('Downloading the firmware', 0)
  const [{ ESPLoader, Transport }, { manifest, files }] = await Promise.all([import('esptool-js'), loadFirmware()])
  const transport = new Transport(port)
  try {
    onStep('Connecting to the board', 0)
    // Native USB ignores the baud rate; one rate avoids reopening the port halfway.
    const loader = new ESPLoader({ transport, baudrate: 115200, romBaudrate: 115200 })
    const silent = (error: unknown) => {
      console.error(error)
      return new MochiError('The board did not answer. Hold BOOT, tap RESET, release BOOT, then try again. Close Arduino or any other program that uses the board.')
    }
    try { await loader.detectChip() } catch (error) { throw silent(error) }
    const chip = loader.chip.CHIP_NAME
    if (chip !== manifest.chip) throw new MochiError(`This board has an ${chip} chip. This firmware is only for MOCHI S3 (${manifest.chip}), so nothing was changed.`)
    // esptool-js 0.8 reads the S3 revision from an ESP32-only address, which can crash the chip. The S3 loader does not need it.
    loader.chip.getChipRevision = async () => 0
    try { await loader.chip.postConnect?.(loader); await loader.runStub() } catch (error) { throw silent(error) }
    const flash = parseInt(await loader.detectFlashSize() || '4')
    if (flash < 4) throw new MochiError('This board has less than 4 MB of memory, so the firmware does not fit. Nothing was changed.')
    const total = files.reduce((sum, file) => sum + file.data.length, 0)
    if (eraseAll) onStep('Erasing the board', 0)
    await loader.writeFlash({
      fileArray: files, flashMode: 'keep', flashFreq: 'keep', flashSize: 'keep', eraseAll, compress: true,
      reportProgress(index, written, size) {
        const before = files.slice(0, index).reduce((sum, file) => sum + file.data.length, 0)
        onStep('Installing. Keep the cable plugged in', Math.floor((before + files[index]!.data.length * written / size) / total * 100))
      },
    })
    onStep('Restarting MOCHI', 100)
    await loader.after('hard_reset')
    return manifest.version
  } finally { await transport.disconnect().catch(() => {}) }
}

/** Reads the setup reply inside a log line; null for any other line. */
export function parseSetup(line: string): SetupState | null {
  if (!line.startsWith('SETUP {')) return null
  try { return JSON.parse(line.slice(6)) as SetupState } catch { return null }
}

/** Log connection that survives the board restarting, which makes USB disappear for a moment. */
export class MochiLink {
  private port: SerialPort
  private reader?: ReadableStreamDefaultReader<Uint8Array>
  private closed = false
  private running?: Promise<void>
  private onLine: (line: string) => void
  constructor(port: SerialPort, onLine: (line: string) => void) { this.port = port; this.onLine = onLine }

  start() { this.running = this.run() }
  private async run() {
    while (!this.closed) {
      try {
        await this.port.open({ baudRate: 115200 })
        const decoder = new TextDecoder()
        let buffer = ''
        this.reader = this.port.readable!.getReader()
        for (;;) {
          const { value, done } = await this.reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop()!.slice(-4096)
          for (const line of lines) this.onLine(line.trim())
        }
      } catch { /* unplugged or restarting: look for the board again below */ }
      this.reader?.releaseLock(); this.reader = undefined
      await this.port.close().catch(() => {})
      if (this.closed) return
      await wait(500)
      const ports = await navigator.serial.getPorts()
      if (!ports.includes(this.port)) this.port = ports.find(p => p.getInfo().usbVendorId === ESPRESSIF_USB.usbVendorId) || this.port
    }
  }
  /** False when the board is not connected right now. */
  async send(line: string) {
    if (!this.reader || !this.port.writable) return false
    const writer = this.port.writable.getWriter()
    try { await writer.write(new TextEncoder().encode(line + '\n')); return true }
    catch { return false }
    finally { writer.releaseLock() }
  }
  async stop(): Promise<SerialPort> {
    this.closed = true
    await this.reader?.cancel().catch(() => {})
    await this.running
    return this.port
  }
}
