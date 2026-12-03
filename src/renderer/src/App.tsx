import { useEffect, useRef, useState } from 'react'
import type { SkinManifest } from '../../shared/types'
import { DESIGN_H, DESIGN_W, DEFAULT_CONFIG, moodOf, type PetConfig } from '../../shared/petState'
import { createAvatar } from './pet/createAvatar'
import type { AvatarAdapter } from './pet/types'
import { api } from './api'
import { hostPlatform, petAsset } from './platform/host'
import { applyAppTheme } from './platform/theme'
import { Icon } from './ui/Icon'
import './toast.css'

const TAP_SLOP = 4

export default function App(): React.ReactElement {
  const stageRef = useRef<HTMLDivElement>(null)
  const adapterRef = useRef<AvatarAdapter | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState(true)
  const [cfg, setCfg] = useState<PetConfig>(DEFAULT_CONFIG)
  const [toast, setToast] = useState('')
  const [eventInfo, setEventInfo] = useState<{ id: string; type: string; until: number; label?: string; icon?: string } | null>(null)
  const [eventNow, setEventNow] = useState(Date.now())
  const cfgRef = useRef<PetConfig>(DEFAULT_CONFIG)
  const loadedSkinRef = useRef('')

  const dragRef = useRef({ active: false, moved: false, sx: 0, sy: 0 })
  const draggingRef = useRef(false)
  const lastMoodRef = useRef<string>('')
  const previewSkin = new URLSearchParams(window.location.search).get('skin')
  const android = hostPlatform() === 'android'

  useEffect(() => {
    let disposed = false

    async function boot(): Promise<void> {
      try {
        const a = api()
        const latest = (await a?.getConfig()) ?? cfgRef.current
        cfgRef.current = latest
        setCfg(latest)
        const skinId = previewSkin || latest.currentSkin || 'xiaona'
        const baseUrl = petAsset(`pet://skins/${skinId}/`)
        let res = await fetch(`${baseUrl}skin.json`)
        if (!res.ok) {
          // 皮肤文件缺失/被杀软吞了：先让主进程自愈一次再重试
          const fix = await a?.repairSkins?.()
          if (fix) res = await fetch(`${baseUrl}skin.json`)
          if (!res.ok) {
            throw new Error(
              `皮肤文件不完整（HTTP ${res.status}）。已尝试自动修复，请检查杀毒软件是否隔离了 skins 目录，或重新解压安装包。`
            )
          }
        }
        const skin = (await res.json()) as SkinManifest

        const adapter = await createAvatar({ skin, baseUrl })
        if (disposed) {
          adapter.destroy()
          return
        }
        if (!stageRef.current) throw new Error('舞台节点未就绪')

        const stage = stageRef.current
        const size = () => ({
          w: android ? stage.clientWidth : DESIGN_W * cfgRef.current.scale,
          h: android ? stage.clientHeight : DESIGN_H * cfgRef.current.scale
        })
        await adapter.mount(stage, size())
        if (disposed) {
          adapter.destroy()
          return
        }
        adapterRef.current = adapter
        const { w, h } = size()
        adapter.resize(w, h)
        void adapter.play(skin.motions?.idle ?? 'Idle', true)
        loadedSkinRef.current = cfgRef.current.currentSkin || 'xiaona'
        {
          const calAny = skin.avatar.calibration as { v?: number } | undefined
          const imported = (skin as { flavor?: string }).flavor === 'normal'
          const needCal = !calAny || (imported && (calAny.v ?? 0) < 2)
          if (needCal) {
            window.setTimeout(() => adapterRef.current?.tryAutoCalibrate?.(), 900)
          }
        }
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? `${err.message}` : String(err))
      }
    }

    void boot()

    const a = api()
    void a?.getConfig().then(setCfg)
    const offCfg = a?.onConfig(setCfg)

    void a?.getState().then((s) => applyMood(moodOf(s.stats)))
    const offState = a?.onState((s) => applyMood(moodOf(s.stats)))
    const offToast = a?.onToast((t) => showToast(t))
    const offEvent = a?.onEvent(setEventInfo)
    const offMotion = a?.onMotion((name) => {
      void adapterRef.current?.play(name)
    })
    const offLook = a?.onLook((p) => {
      adapterRef.current?.lookAt?.(p.x, p.y)
    })
    const eventTimer = window.setInterval(() => setEventNow(Date.now()), 500)

    const onBlur = (): void => {
      if (!draggingRef.current) return
      dragRef.current.active = false
      draggingRef.current = false
      api()?.dragEnd()
      document.getElementById('root')?.classList.remove('dragging')
    }
    window.addEventListener('blur', onBlur)

    return () => {
      disposed = true
      window.removeEventListener('blur', onBlur)
      offCfg?.()
      offState?.()
      offToast?.()
      offEvent?.()
      offMotion?.()
      offLook?.()
      window.clearInterval(eventTimer)
      adapterRef.current?.destroy()
      adapterRef.current = null
    }
  }, [])

  // 配置变化（缩放/裁剪）后按设计尺寸重排
  useEffect(() => {
    cfgRef.current = cfg
    applyAppTheme(cfg)
    const w = DESIGN_W * cfg.scale
    const h = DESIGN_H * cfg.scale
    if (!android) adapterRef.current?.resize(w, h)
    if (!cfg.eyeFollow) adapterRef.current?.lookAt?.(-1, -1)
    // 只有模型已经挂载完成（记录过皮肤）且皮肤确实变了才重载，避免启动时的无限重载循环
    if (loadedSkinRef.current && (cfg.currentSkin || 'xiaona') !== loadedSkinRef.current) {
      window.location.reload()
    }
  }, [cfg])

  useEffect(() => {
    const stage = stageRef.current
    if (!android || !stage) return
    const observer = new ResizeObserver(() => {
      if (stage.clientWidth && stage.clientHeight) adapterRef.current?.resize(stage.clientWidth, stage.clientHeight)
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [android])

  function showToast(text: string): void {
    setToast(text)
    window.setTimeout(() => setToast(''), 1800)
  }

  function applyMood(mood: string): void {
    if (mood === lastMoodRef.current) return
    lastMoodRef.current = mood
    adapterRef.current?.expression(mood)
  }

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 4000)
    return () => clearTimeout(t)
  }, [])

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>): void {
    if (previewSkin) return
    if (e.button !== 0) return
    if (android && cfg.eyeFollow) adapterRef.current?.lookAt?.(e.clientX, e.clientY)
    // 遇水危机：点击 = 擦干
    if (eventInfo) {
      api()?.eventResolve(eventInfo.id)
      setEventInfo(null)
      return
    }
    dragRef.current = { active: true, moved: false, sx: e.clientX, sy: e.clientY }
    draggingRef.current = true
    api()?.dragStart()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>): void {
    if (android && cfg.eyeFollow && e.buttons) adapterRef.current?.lookAt?.(e.clientX, e.clientY)
    const d = dragRef.current
    if (!d.active) return
    if (e.buttons === 0) {
      endDrag()
      return
    }
    if (Math.abs(e.clientX - d.sx) > TAP_SLOP || Math.abs(e.clientY - d.sy) > TAP_SLOP) {
      d.moved = true
      document.getElementById('root')?.classList.add('dragging')
    }
  }

  function endDrag(): void {
    const d = dragRef.current
    if (!d.active) return
    d.active = false
    draggingRef.current = false
    api()?.dragEnd()
    document.getElementById('root')?.classList.remove('dragging')

    if (d.moved) return

    const adapter = adapterRef.current
    if (!adapter) return
    // 先看这次摸头有没有成功（冷却中不加数值、不弹加成提示）
    void api()
      ?.action('pet')
      .then((r) => {
        if (!r) return
        if (r.ok) {
          api()?.bark('click')
          showToast('心情 +4 · 好感度 +1')
          adapter.expression('happy')
          void adapter.play('nod')
        } else {
          showToast(r.message)
        }
        setTimeout(() => {
          lastMoodRef.current = ''
          adapter.expression(null)
        }, 1600)
      })
  }

  const stageW = DESIGN_W * cfg.scale
  const stageH = DESIGN_H * cfg.scale

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={() => {
        dragRef.current.moved = true
        endDrag()
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        for (const f of Array.from(e.dataTransfer.files)) api()?.dropFile(f)
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        // 鼠标穿透时不该有任何交互
        if (cfg.clickThrough) return
        api()?.toggleMenu()
      }}
      style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}
    >
      <div
        ref={stageRef}
        className="pet-stage"
        style={android ? { width: '100%', height: '100%' } :
          { width: stageW, height: stageH, left: -cfg.cropLeft, top: -cfg.cropTop }}
      />
      {error && <div className="pet-error">加载失败：{error}</div>}
      {hint && !error && (
        <div className="pet-hint">
          {hostPlatform() === 'android' ? '拖动 · 轻点摸头 · 长按菜单' : '拖动 · 单击摸头 · 右键面板'}
        </div>
      )}
      {toast && <div className="pet-toast">{toast}</div>}
      {eventInfo && (
        <div className="water-event">
          <div className="water-droplet">
            {eventInfo.icon ? <Icon value={eventInfo.icon} /> : eventInfo.type === 'custom' ? '❗' : '💧'}
          </div>
          <div className="water-text">
            {eventInfo.label ? eventInfo.label + ' ' : '快擦干！'}
            {Math.max(0, Math.ceil((eventInfo.until - eventNow) / 1000))}s
          </div>
        </div>
      )}
    </div>
  )
}
