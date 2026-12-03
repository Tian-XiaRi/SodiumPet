import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { applyAppTheme } from '../platform/theme'
import { suggestions } from '../../../shared/dialogue'
import type { PetSave } from '../../../shared/petState'
import './mobilechat.css'

interface Msg {
  role: 'user' | 'assistant'
  text: string
  streaming?: boolean
}

export default function MobileChat(): React.ReactElement {
  const [messages, setMessages] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<PetSave | null>(null)
  const [flavor, setFlavor] = useState<'chemistry' | 'normal'>('chemistry')
  const listRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef<HTMLDialogElement>(null)
  const followLatest = useRef(true)
  const streamingRef = useRef(false)

  useEffect(() => {
    const a = api()
    const applyTheme = (c: { theme: string; accent: string }): void => {
      applyAppTheme(c as never)
    }
    void a?.getConfig().then(applyTheme)
    const offCfg = a?.onConfig(applyTheme)
    void a?.getState().then(setState)
    const offState = a?.onState(setState)
    void a?.getFlavor?.().then((f) => setFlavor(f === 'normal' ? 'normal' : 'chemistry'))
    const offFlavor = a?.onFlavor?.((f) => setFlavor(f === 'normal' ? 'normal' : 'chemistry'))
    void a?.getChatLog?.().then((log) => {
      setMessages(log.map((m) => ({ role: m.role, text: m.text })))
    })

    const offChat = a?.onChat?.((m) => {
      if (m.event === 'user') {
        setMessages((prev) => [...prev, { role: 'user', text: m.text ?? '' }])
        streamingRef.current = false
        return
      }
      if (m.event === 'start') {
        streamingRef.current = true
        setMessages((prev) => [...prev, { role: 'assistant', text: '', streaming: true }])
        return
      }
      if (m.event === 'chunk') {
        setMessages((prev) => {
          if (!streamingRef.current) return prev
          const next = [...prev]
          const last = next[next.length - 1]
          if (last && last.role === 'assistant' && last.streaming) {
            next[next.length - 1] = { ...last, text: last.text + (m.text ?? '') }
          }
          return next
        })
        return
      }
      if (m.event === 'end' || m.event === 'error') {
        streamingRef.current = false
        setMessages((prev) => {
          const next = [...prev]
          const last = next[next.length - 1]
          if (last && last.role === 'assistant' && last.streaming) {
            next[next.length - 1] = { role: 'assistant', text: m.text ?? last.text }
          }
          return next
        })
        setBusy(false)
        return
      }
      if (m.event === 'clear') setMessages([])
    })

    return () => {
      offCfg?.()
      offState?.()
      offFlavor?.()
      offChat?.()
    }
  }, [])

  useEffect(() => {
    const el = listRef.current
    if (el && followLatest.current) el.scrollTop = el.scrollHeight
  }, [messages])

  async function send(value?: string): Promise<void> {
    const t = (value ?? text).trim()
    if (!t || busy) return
    followLatest.current = true
    setText('')
    setBusy(true)
    try {
      await api()?.chat(t)
    } finally {
      streamingRef.current = false
      setBusy(false)
    }
  }

  const quick = state ? suggestions(state, flavor) : []

  return (
    <div className="mchat">
      <header className="mchat-head">
        <div className="mchat-title">
          💬 和{state?.name ?? '小钠'}聊天
          <span className="mchat-sub">AI 对话 · 回复也会冒泡</span>
        </div>
        <div className="mchat-actions">
          <button
            className="mchat-icon"
            aria-label="更多聊天操作"
            onClick={() => actionsRef.current?.showModal()}
          >
            ⋯
          </button>
          <button className="mchat-icon" title="关闭" onClick={() => api()?.closePanel()}>
            ✕
          </button>
        </div>
      </header>

      <dialog className="mchat-menu" ref={actionsRef} aria-label="聊天操作">
        <button onClick={() => {
          actionsRef.current?.close()
          api()?.openPanelAt('settings', 'ai')
        }}>AI 设置</button>
        <button disabled={busy || !messages.length} onClick={async () => {
          if (!window.confirm('清空当前存档的所有聊天记录？清空后无法恢复。')) return
          actionsRef.current?.close()
          await api()?.clearChat?.()
          setMessages([])
        }}>清空聊天记录</button>
        <button onClick={() => actionsRef.current?.close()}>取消</button>
      </dialog>

      <div className="mchat-list" ref={listRef} onScroll={(event) => {
        const el = event.currentTarget
        followLatest.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
      }}>
        {messages.length === 0 && (
          <div className="mchat-empty">
            <div className="mchat-empty-emoji">🧪</div>
            <div>还没有聊天记录。打个招呼吧~</div>
            <div className="mchat-empty-hint">
              现在可以聊本地台词，也可以连接 AI。
              <button onClick={() => api()?.openPanelAt('settings', 'ai')}>配置 AI 对话</button>
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'mchat-msg ' + m.role}>
            <div className="mchat-bubble">
              {m.text}
              {m.streaming && <span className="mchat-cursor">▍</span>}
            </div>
          </div>
        ))}
      </div>

      {quick.length > 0 && !busy && (
        <div className="mchat-quick">
          {quick.slice(0, 3).map((q) => (
            <button key={q} onClick={() => void send(q)}>
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="mchat-inputbar">
        <input
          value={text}
          placeholder={`和${state?.name ?? '她'}说…`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) void send()
          }}
        />
        <button disabled={busy || !text.trim()} onClick={() => void send()}>
          {busy ? '…' : '发送'}
        </button>
      </div>
    </div>
  )
}
