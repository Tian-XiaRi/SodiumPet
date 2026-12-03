/** Android WebView 注入的原生桥。所有跨进程数据都用 JSON 字符串传递。 */
export interface AndroidNative {
  getMode(): 'engine' | 'ui'
  register(): void

  /** UI 视图向引擎发请求 */
  request(id: string, channel: string, argsJson: string): void
  /** 引擎回请求结果 */
  engineReply(id: string, resultJson: string): void
  /** 引擎向所有 UI 视图广播事件 */
  emit(type: string, payloadJson: string): void

  fsList(relDir: string): string
  fsRead(relFile: string, maxChars: number): string
  fsWriteText(relFile: string, text: string): boolean
  fsDelete(relFile: string): boolean
  fsStat(relFile: string): string

  /** 异步：结果通过 window.__androidPickResult(id, json) 返回 */
  pick(id: string, kind: string, mime: string): void
  /** 异步：截取桌宠画面，结果通过 window.__androidCaptureResult(id, json) 返回 */
  capturePet(id: string): void

  httpStream(id: string, url: string, headersJson: string, body: string): void
  httpAbort(id: string): void

  openPath(kind: string, rel: string): void
  openDir(kind: string): void
  openActivity(view: string, tab: string, arg: string): void
  finish(): void
  toast(msg: string): void
  restart(): void
  quit(): void
  showMenu(): void
  resizeOverlay(widthDp: number, heightDp: number): void
  getDataHome(): string
}

export function androidNative(): AndroidNative | undefined {
  return (window as unknown as { AndroidPet?: AndroidNative }).AndroidPet
}
