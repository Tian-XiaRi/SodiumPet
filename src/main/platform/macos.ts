import { nativeImage, systemPreferences, type BrowserWindow, type NativeImage } from 'electron'

export const isMacOS = process.platform === 'darwin'

export function configureMacOverlay(window: BrowserWindow): void {
  if (!isMacOS) return
  window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
}

export function createMacMenuBarIcon(icon: NativeImage): NativeImage {
  const result = nativeImage.createFromBuffer(icon.toPNG(), { scaleFactor: 2 })
  result.addRepresentation({ scaleFactor: 1, buffer: icon.resize({ width: 16, height: 16 }).toPNG() })
  return result
}

export function needsScreenRecordingPermission(): boolean {
  return isMacOS && systemPreferences.getMediaAccessStatus('screen') !== 'granted'
}
