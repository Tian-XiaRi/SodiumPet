/** 运行宿主判定与资源地址解析：Electron 用 pet://，Android WebView 用同源路径。 */

export type HostPlatform = 'electron' | 'android' | 'web'

export function hostPlatform(): HostPlatform {
  if (typeof window === 'undefined') return 'web'
  if ((window as unknown as { AndroidPet?: unknown }).AndroidPet) return 'android'
  if (window.pet?.platform === 'win32' || window.pet?.platform === 'linux' || window.pet?.platform === 'darwin') {
    return 'electron'
  }
  return 'web'
}

/**
 * 把 pet:// 资源地址换到当前宿主的实际路径。
 * Android 的 WebViewAssetLoader 把下面这些路径映射到 APK 资源或应用私有目录。
 */
export function petAsset(url: string): string {
  if (!url.startsWith('pet://') || hostPlatform() !== 'android') return url
  const m = /^pet:\/\/([^/]+)\/?(.*)$/.exec(url)
  if (!m) return url
  const host = m[1]
  const rest = m[2]
  switch (host) {
    case 'skins':
      return '/skins/' + rest
    case 'lib':
      return '/lib/' + rest
    case 'stickers':
      return '/stickers/' + rest
    case 'photos':
      return '/photos/' + rest
    case 'data':
      return '/userdata/' + rest
    default:
      return '/userdata/' + host + '/' + rest
  }
}
