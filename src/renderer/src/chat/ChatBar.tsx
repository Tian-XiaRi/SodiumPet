import { useEffect, useState } from 'react'
import { api } from '../api'
import { applyAppTheme } from '../platform/theme'
import { petAsset } from '../platform/host'
import { suggestions } from '../../../shared/dialogue'
import type { PetSave } from '../../../shared/petState'
import './chat.css'

const PRESETS_CHEM = ['今天在做什么？', '讲个化学小知识吧', '你饿不饿？', '被夸会脸红吗？', '你喜欢小氯吗？', '带我看看你的记录本']
const PRESETS_NORMAL = ['今天在做什么？', '给我讲个笑话吧', '你饿不饿？', '被夸会脸红吗？', '你最喜欢什么？', '今天心情怎么样？']

export default function ChatBar(): React.ReactElement {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<PetSave | null>(null)
  const [flavor, setFlavor] = useState<'chemistry' | 'normal'>('chemistry')
  useEffect(() => {
    const load = (): void => {
      void api()
        ?.getChatPresets()
        .then((r) => {
          setPresetList(r.presets)
          setNextAt(r.nextAt)
        })
    }
    load()
    const t = window.setInterval(load, 60_000)
    return () => window.clearInterval(t)
  }, [flavor])
  const [feedback, setFeedback] = useState('')
  const [presetList, setPresetList] = useState<
    Array<{ id: string; text: string; textNormal: string; kind: string }>
  >([])
  const [nextAt, setNextAt] = useState(0)

  useEffect(() => {
    const applyTheme = (c: { theme: string; accent: string; currentSkin?: string; flavorMode?: string }): void => {
      applyAppTheme(c as never)
      const mode = c.flavorMode || 'auto'
      if (mode === 'chemistry') setFlavor('chemistry')
      else if (mode === 'normal') setFlavor('normal')
      else {
        void fetch(petAsset('pet://skins/' + (c.currentSkin || 'xiaona') + '/skin.json'))
          .then((r) => (r.ok ? r.json() : null))
          .then((m) => setFlavor(m && m.flavor === 'normal' ? 'normal' : 'chemistry'))
          .catch(() => setFlavor('chemistry'))
      }
    }
    void api()?.getConfig().then(applyTheme)
    const offCfg = api()?.onConfig(applyTheme)
    const a = api()
    void a?.getState().then(setState)
    const offState = a?.onState(setState)
    return () => {
      offState?.()
      offCfg?.()
    }
  }, [])

  const list = state
    ? suggestions(state, flavor)
    : flavor === 'normal'
      ? PRESETS_NORMAL
      : PRESETS_CHEM

  async function send(): Promise<void> {
    const t = text.trim()
    if (!t || busy) return
    setText('')
    setOpen(false)
    setBusy(true)
    try {
      await api()?.chat(t)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="chat-bar"
      onContextMenu={(e) => {
        e.preventDefault()
        api()?.toggleMenu()
      }}
    >
      <button
        className="chat-more"
        onClick={() => {
          const next = !open
          setOpen(next)
          api()?.setChatExpanded(next)
        }}
        title="预设话题"
      >
        ▾
      </button>
      <input
        className="chat-input"
        value={text}
        placeholder={'和' + (state?.name ?? '她') + '说…'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void send()
          if (e.key === 'Escape') (e.currentTarget as HTMLInputElement).blur()
        }}
      />
      <button className="chat-send" disabled={busy || !text.trim()} onClick={() => void send()}>
        {busy ? '…' : '发送'}
      </button>

      {feedback && <div className="chat-feedback">{feedback}</div>}
      {open && (
        <div className="chat-suggest">
          {presetList.map((p) => (
            <button
              key={p.id}
              className="chat-suggest-item"
              onClick={() => {
                setOpen(false)
                void api()
                  ?.chatPreset(p.id)
                  .then((r) => {
                    if (r?.presets) setPresetList(r.presets)
                    if (r?.message) {
                      setFeedback(r.message)
                      window.setTimeout(() => {
                        setFeedback('')
                        api()?.setChatExpanded(false)
                      }, 2800)
                    } else {
                      api()?.setChatExpanded(false)
                    }
                  })
              }}
            >
              🎲 {flavor === 'normal' ? p.textNormal : p.text}
            </button>
          ))}
          {presetList.length === 0 && (
            <div className="chat-suggest-empty">
              （这批预设都选完啦，约{' '}
              {Math.max(1, Math.round((nextAt - Date.now()) / 60000))} 分钟后刷新）
            </div>
          )}
          {list.map((s) => (
            <button
              key={s}
              className="chat-suggest-item"
              onClick={() => {
                setText(s)
                setOpen(false)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
