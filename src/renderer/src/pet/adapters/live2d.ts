import { petAsset } from '../../platform/host'
import type { AvatarAdapter, AvatarContext } from '../types'

/**
 * Live2D（Cubism 4/5）渲染器。
 *
 * 注意：Cubism 的「画布尺寸」不等于角色实际占用的范围（顶点可以超出画布），
 * 所以这里渲染一帧后读像素，量出角色真实包围盒，再据此缩放与对齐。
 */
export class Live2DAdapter implements AvatarAdapter {
  readonly kind = 'live2d'
  private pixi: any = null
  private app: any = null
  private model: any = null
  private host: HTMLElement | null = null
  private baseSize = { w: 1, h: 1 }
  private scaleOverride?: number
  private lastLayout = { scale: 0, h: 0 }

  constructor(private readonly ctx: AvatarContext) {}

  async mount(host: HTMLElement, size: { w: number; h: number }): Promise<void> {
    this.host = host

    // Cubism Core 必须先于 live2d 插件加载
    await loadScriptOnce(petAsset('pet://lib/live2dcubismcore.min.js'))

    const PIXI = await import('pixi.js')
    const { Live2DModel } = await import('pixi-live2d-display/cubism4')
    this.pixi = PIXI
    ;(Live2DModel as any).registerTicker(PIXI.Ticker)

    const app = new PIXI.Application({
      width: Math.max(1, size.w),
      height: Math.max(1, size.h),
      backgroundAlpha: 0,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
      powerPreference: 'high-performance'
    })
    this.app = app
    host.appendChild(app.view as unknown as HTMLCanvasElement)

    const url = `${this.ctx.baseUrl}${this.ctx.skin.avatar.entry}`
    const model = await Live2DModel.from(url, { autoInteract: false })
    this.model = model

    const im = model.internalModel
    this.baseSize = {
      w: Number(im?.originalWidth) || Number(model.width) || 1,
      h: Number(im?.originalHeight) || Number(model.height) || 1
    }

    model.anchor.set(0, 0)
    app.stage.addChild(model)

    // 先停掉动作再量：动作会整体位移，导致包围盒不准
    try {
      model.internalModel?.motionManager?.stopAllMotions?.()
    } catch {
      /* 忽略 */
    }

    {
      const cal0 = this.ctx.skin.avatar.calibration as { v?: number } | undefined
      const imported0 = (this.ctx.skin as { flavor?: string }).flavor === 'normal'
      if (imported0 && (!cal0 || (cal0.v ?? 0) < 2)) this.ignoreCal = true
    }

    this.layout()

    console.log(
      `[live2d] loaded canvas=${this.baseSize.w}x${this.baseSize.h}`
    )

    // 调试钩子：运行时改缩放
    ;(window as any).__pet = {
      setFit: (s: number, cx = 2151, bottom = 5730) => {
        const { width, height } = this.app.renderer.screen
        this.model.scale.set(s)
        this.model.x = width / 2 - cx * s
        this.model.y = height - bottom * s
        console.log('[debug] fit ->', s, this.model.x.toFixed(0), this.model.y.toFixed(0))
      },
      play: (m: string) => this.play(m),
      expression: (e: string | null) => this.expression(e)
    }
  }

  private ignoreCal = false

  private layout(): void {
    if (!this.app || !this.model) return
    const { width, height } = this.app.renderer.screen
    const factor = this.scaleOverride ?? this.ctx.skin.avatar.scale ?? 1
    const cal = this.ctx.skin.avatar.calibration as
      | (NonNullable<typeof this.ctx.skin.avatar.calibration> & { v?: number })
      | undefined
    const imported = (this.ctx.skin as { flavor?: string }).flavor === 'normal'
    const calUsable =
      !!cal && cal.refHeight > 0 && !this.ignoreCal && (!imported || (cal.v ?? 0) >= 2)

    let scale: number
    if (calUsable && cal) {
      // 有校准值：按窗口高度等比缩放，水平居中、脚底贴底
      scale = cal.scale * (height / cal.refHeight)
      this.model.scale.set(scale)
      this.model.x = width / 2 - cal.centerX * scale
      this.model.y = height - cal.bottom * scale
    } else {
      scale = (height * factor) / (this.baseSize.h || 1)
      this.model.scale.set(scale)
      this.model.x = width / 2 - (this.baseSize.w / 2) * scale
      this.model.y = height - this.baseSize.h * scale
    }

    if (this.lastLayout.scale !== scale || this.lastLayout.h !== height) {
      this.lastLayout = { scale, h: height }
      console.log(`[live2d] layout scale=${scale.toFixed(4)} h=${height} w=${width}`)
    }
  }

  resize(width: number, height: number): void {
    if (!this.app) return
    this.app.renderer.resize(Math.max(1, width), Math.max(1, height))
    this.layout()
  }

  async play(motion: string, _loop = true): Promise<void> {
    const group = this.ctx.skin.motions?.[motion] ?? motion
    try {
      await this.model?.motion(group, 0, 3)
    } catch (err) {
      console.warn(`[live2d] 动作播放失败：${group}`, err)
    }
  }

  expression(name: string | null): void {
    const target = name ? (this.ctx.skin.expressions?.[name] ?? name) : null
    try {
      if (target) this.model?.expression(target)
      else this.model?.expression()
    } catch (err) {
      console.warn('[live2d] 表情切换失败', err)
    }
  }

  setMood(mood: string): void {
    this.expression(mood)
  }

  private autoCalibrated = false

  /** 读一帧像素，返回内容包围盒（CSS 坐标），空则 null */
  private readBBox(res: number, w: number, h: number): { x0: number; y0: number; x1: number; y1: number } | null {
    const gl = this.app.renderer.gl
    const buf = new Uint8Array(w * h * 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    let minX = 1e9
    let minY = 1e9
    let maxX = -1
    let maxY = -1
    for (let y = 0; y < h; y++) {
      const row = (h - 1 - y) * w * 4
      for (let x = 0; x < w; x++) {
        if (buf[row + x * 4 + 3] > 16) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) return null
    return { x0: minX / res, y0: minY / res, x1: maxX / res, y1: maxY / res }
  }

  /**
   * 导入模型自动校准：先把模型缩放到画布放得下（贴边就再缩），
   * 量出内容包围盒后换算成校准值并写回 skin.json。
   */
  tryAutoCalibrate(): void {
    if (this.autoCalibrated) return
    try {
      const renderer = this.app.renderer
      const res = renderer.resolution || 1
      const wCss = renderer.screen.width
      const hCss = renderer.screen.height
      const w = Math.floor(wCss * res)
      const h = Math.floor(hCss * res)
      try {
        this.model.internalModel?.motionManager?.stopAllMotions?.()
      } catch {
        /* 忽略 */
      }

      let s = hCss / (this.baseSize.h || 1)
      let found: { x0: number; y0: number; x1: number; y1: number } | null = null
      for (let attempt = 0; attempt < 7; attempt++) {
        this.model.scale.set(s)
        this.model.x = wCss / 2 - (this.baseSize.w / 2) * s
        this.model.y = hCss - this.baseSize.h * s
        renderer.render(this.app.stage)
        const bb = this.readBBox(res, w, h)
        if (!bb) {
          s *= 0.6
          continue
        }
        const clipped = bb.x0 <= 1 || bb.y0 <= 1 || bb.x1 >= wCss - 2 || bb.y1 >= hCss - 1
        if (clipped) {
          s *= 0.65
          continue
        }
        found = bb
        break
      }

      if (!found) {
        this.ignoreCal = true
        this.layout()
        console.warn('[live2d] 自动校准失败：内容始终贴边，退化为画布适配')
        return
      }

      const s0 = this.model.scale.x || 1
      const ly0 = (found.y0 - this.model.y) / s0
      const ly1 = (found.y1 - this.model.y) / s0
      const cx = ((found.x0 + found.x1) / 2 - this.model.x) / s0
      const H = Math.max(1, ly1 - ly0)
      const refHeight = 470
      const cal = {
        scale: (0.92 * refHeight) / H,
        centerX: cx,
        bottom: ly1,
        refHeight,
        v: 2
      }

      this.ctx.skin.avatar.calibration = cal as never
      this.ignoreCal = false
      this.autoCalibrated = true
      this.layout()
      console.log('[live2d] 自动校准完成', JSON.stringify(cal))
      try {
        ;(window as unknown as { pet?: { saveCalibration?: (id: string, c: unknown) => void } }).pet?.saveCalibration?.(
          this.ctx.skin.id,
          cal
        )
      } catch {
        /* 忽略 */
      }
    } catch (err) {
      console.warn('[live2d] 自动校准异常', err)
    }
  }

  lookAt(x: number, y: number): void {
    try {
      // 只有显式的 (-1,-1) 才复位；光标在窗口左侧/上方时坐标本来就是负数，
      // 以前这个判断会让"窗口外的光标"被当成复位，所以看起来只在桌宠范围内生效
      if (x === -1 && y === -1) {
        // 复位：直接把 FocusController 归零（正视前方）
        const fc = this.model?.internalModel?.focusController
        if (fc && typeof fc.focus === 'function') {
          fc.focus(0, 0, true)
        }
        return
      }
      // 以「头部」为中心（小钠按 16% 身高标定）：方向永远跟随光标，
      // 距离只影响偏转幅度，所以光标在头下方时是向下看，不会反过来仰头
      const HEAD_RATIO = 0.16
      const s = this.model.scale.x || 1
      const cx = this.model.x + (this.baseSize.w / 2) * s
      const cy = this.model.y + this.baseSize.h * HEAD_RATIO * s
      const dx = x - cx
      const dy = y - cy
      const dist = Math.hypot(dx, dy)
      if (dist < 0.5) {
        this.model?.focus(cx, cy)
        return
      }
      // 620 约等于"一个窗口外两三屏"的距离；超出后只保留最大偏转
      const eased = Math.min(1, Math.pow(dist / 420, 0.55))
      const R = 80 + 340 * eased
      this.model?.focus(cx + (dx / dist) * R, cy + (dy / dist) * R)
    } catch {
      /* 某些模型没有视线参数，忽略 */
    }
  }

  lipSync(value: number): void {
    try {
      const core = this.model?.internalModel?.coreModel
      if (core) core.setParameterValueById('ParamMouthOpenY', Math.max(0, Math.min(1, value)))
    } catch {
      /* 忽略 */
    }
  }

  destroy(): void {
    try {
      this.model?.destroy()
    } catch {
      /* 忽略 */
    }
    try {
      this.app?.destroy(true, { children: true })
    } catch {
      /* 忽略 */
    }
    this.model = null
    this.app = null
  }
}

function loadScriptOnce(src: string): Promise<void> {
  const w = window as unknown as { Live2DCubismCore?: unknown }
  if (w.Live2DCubismCore) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.async = false
    el.onload = () => resolve()
    el.onerror = () => reject(new Error(`Cubism Core 加载失败：${src}`))
    document.head.appendChild(el)
  })
}

