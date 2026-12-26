// Installs MOCHI firmware over USB (Web Serial, desktop Chrome and Edge).
export type Part = { path: string; address: number; size: number; sha256: string }
export type Manifest = { version: string; chip: string; parts: Part[] }

/** An error whose message is written for the customer. */
export class MochiError extends Error {}

export const ESPRESSIF_USB = { usbVendorId: 0x303a }
export const usbSupported = () => typeof navigator !== 'undefined' && 'serial' in navigator

export async function choosePort(): Promise<SerialPort> {
  try { return await navigator.serial.requestPort({ filters: [ESPRESSIF_USB] }) }
  catch (error) {
    if ((error as DOMException).name === 'NotFoundError') throw new MochiError('No board was chosen. Plug MOCHI in with a USB data cable and try again.')
    throw error
  }
}

export async function loadFirmware(name: string): Promise<{ manifest: Manifest; files: { data: Uint8Array; address: number }[] }> {
  const failed = new MochiError('The firmware could not be downloaded. Check your internet connection and try again.')
  const response = await fetch(`/firmware/${name}/manifest.json`, { cache: 'no-cache' }).catch(() => { throw failed })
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

export async function installFirmware(name: string, port: SerialPort, eraseAll: boolean, onStep: (text: string, percent: number) => void) {
  onStep('Downloading the firmware', 0)
  const [{ ESPLoader, Transport }, { manifest, files }] = await Promise.all([import('esptool-js'), loadFirmware(name)])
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
    if (chip !== manifest.chip) throw new MochiError(`This board has an ${chip} chip, but the MOCHI you chose needs an ${manifest.chip}. Choose the other MOCHI above. Nothing was changed.`)
    // esptool-js 0.8 reads the S3 revision from an ESP32-only address, which can crash the chip. The S3 loader does not need it.
    if (chip === 'ESP32-S3') loader.chip.getChipRevision = async () => 0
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
