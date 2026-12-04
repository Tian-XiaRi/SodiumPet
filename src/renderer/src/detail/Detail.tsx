import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { petAsset } from '../platform/host'
import { applyAppTheme, resolveTheme } from '../platform/theme'
import { ITEMS, JOBS, expProgress, jobMaxMult, levelOf, statCapForLevel } from '../../../shared/petState'
import type { PetSave } from '../../../shared/petState'
import { LEVEL_CAP_NORMAL } from '../../../shared/petState'
import { ELEMENT_FLAVOR } from '../../../shared/elementFlavor'
import { ACHIEVEMENTS } from '../../../shared/achievements'
import {
  CATEGORY_COLORS,
  ELEMENT_GRID_POS,
  ELEMENT_CATEGORY_LABEL,
  DEFAULT_PERIODIC_STYLE,
  ELEMENTS,
  elementName,
  levelLabelWrapped,
  MAX_LEVEL,
  periodicCellColor,
  periodicZoneList,
  PERIODIC_PRESETS,
  type PeriodicStyle
} from '../../../shared/elements'
import { getCatalogLevels, type CatalogLevels, type SavedPeriodicScheme } from '../../../shared/catalog'
import { FLAVOR_LABELS, NORMAL_ITEM_NAMES, NORMAL_JOB_NAMES, type Flavor } from '../../../shared/flavor'
import { Icon } from '../ui/Icon'
import '../panel/panel.css'
import './detail.css'

type Tab = 'stat' | 'summary' | 'birthday' | 'log' | 'levels'


const DEFAULT_NORMAL_DESC: Record<number, string> = {
  1: '一切的开始',
  2: '第一次自己站起来',
  3: '学会了一点点新东西',
  4: '还会更好',
  5: '小有起色',
  6: '手感来了',
  7: '慢慢变得可靠',
  8: '我们都在长大',
  9: '离两位数只差一步',
  10: '两位数了！',
  15: '渐渐熟练',
  20: '半个大人',
  25: '能独当一面了',
  30: '熟悉的味道',
  40: '开始被人依赖',
  50: '值得纪念的一半',
  75: '走得比想象中远',
  100: '三位数！',
  150: '还在一路往上',
  200: '两百级，故事还在继续',
  250: '很久很久以后',
  300: '终点？不，是新的起点'
}


export default function Detail(): React.ReactElement {
  const [state, setState] = useState<PetSave | null>(null)
  const [flavor, setFlavor] = useState<Flavor>('chemistry')
  const [theme, setTheme] = useState('night')
  const [tab, setTab] = useState<Tab>('stat')
  const [query, setQuery] = useState('')
  const [birthday, setBirthday] = useState('')
  // 正在输入生日时，别让每秒一次的状态推送把输入框冲掉
  const birthdayEditing = useRef(false)
  const [levels, setLevels] = useState<CatalogLevels>({})
  const [selZ, setSelZ] = useState(1)
  const [elementQuery, setElementQuery] = useState('')
  const infoRequest = useRef(0)
  const [info, setInfo] = useState('')
  const [infoLoading, setInfoLoading] = useState(false)
  const [normalSel, setNormalSel] = useState(1)
  const [lvMode, setLvMode] = useState<'auto' | 'chemistry' | 'normal'>('auto')
  const [periodic, setPeriodic] = useState<PeriodicStyle>(DEFAULT_PERIODIC_STYLE)
  const [schemes, setSchemes] = useState<SavedPeriodicScheme[]>([])
  const [toast, setToast] = useState('')

  useEffect(() => {
    const a = api()
    api()?.setPanelTitle('统计面板')
    void a?.getState().then((s) => {
      setState(s)
      setBirthday(s.birthday || '')
    })
    const off = a?.onState((s) => {
      setState(s)
      if (!birthdayEditing.current) setBirthday(s.birthday || '')
    })
    void a?.getCatalog().then((cat) => {
      try {
        setLevels(((cat as { levels?: CatalogLevels }).levels ?? {}) as CatalogLevels)
        const catPeriodic = (cat as { periodic?: PeriodicStyle }).periodic
        setPeriodic((catPeriodic ?? DEFAULT_PERIODIC_STYLE) as PeriodicStyle)
        setSchemes((cat as { periodicSchemes?: SavedPeriodicScheme[] }).periodicSchemes ?? [])
      } catch {
        setLevels({})
      }
    })
    void a?.getConfig().then((c) => {
      applyAppTheme(c)
      setTheme(resolveTheme(c))
      const mode = c.flavorMode || 'auto'
      if (mode === 'chemistry') return setFlavor('chemistry')
      if (mode === 'normal') return setFlavor('normal')
      void fetch(petAsset('pet://skins/' + (c.currentSkin || 'xiaona') + '/skin.json'))
        .then((r) => (r.ok ? r.json() : null))
        .then((m) => setFlavor(m && m.flavor === 'normal' ? 'normal' : 'chemistry'))
        .catch(() => setFlavor('chemistry'))
    })
    const offConfig = a?.onConfig(c => {
      applyAppTheme(c)
      setTheme(resolveTheme(c))
    })
    const offFlavor = a?.onFlavor(f => setFlavor(f === 'normal' ? 'normal' : 'chemistry'))
    const offCat = a?.onCatalogChanged(() => window.location.reload())
    return () => {
      off?.()
      offCat?.()
      offConfig?.()
      offFlavor?.()
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const itemName = (id: string): string => {
    const item = ITEMS.find((i) => i.id === id)
    if (!item) return id
    return flavor === 'normal'
      ? (item.nameNormal ?? NORMAL_ITEM_NAMES[id] ?? item.name)
      : item.name
  }
  const jobName = (id: string): string => {
    const job = JOBS.find((j) => j.id === id)
    if (!job) return id
    return flavor === 'normal'
      ? (job.nameNormal ?? NORMAL_JOB_NAMES[id] ?? job.name)
      : job.name
  }

  const rows = useMemo(() => {
    if (!state) return []
    const out: Array<{ name: string; count: number; group: string }> = []
    for (const item of ITEMS) {
      out.push({
        name: '购买次数_' + itemName(item.id),
        count: state.counters['buy:' + item.id] ?? 0,
        group: 'buy'
      })
    }
    for (const item of ITEMS) {
      out.push({
        name: '使用次数_' + itemName(item.id),
        count: state.counters['use:' + item.id] ?? 0,
        group: 'use'
      })
    }
    for (const job of JOBS) {
      out.push({
        name: '完成次数_' + jobName(job.id),
        count: state.counters['job:' + job.id] ?? 0,
        group: 'job'
      })
    }
    return out
  }, [state, flavor])

  const filtered = rows.filter((r) => !query || r.name.includes(query))
  const search = elementQuery.trim().toLowerCase()
  const elementMatches = search ? ELEMENTS.filter((el) =>
    String(el.z) === search || el.symbol.toLowerCase().startsWith(search) || elementName(el.z).includes(search)
  ) : []

  function selectElement(z: number): void {
    infoRequest.current++
    setSelZ(z)
    setInfo('')
    setInfoLoading(false)
  }

  if (!state) return <div className="detail">加载中…</div>

  const level = levelOf(state.exp)
  const cap = statCapForLevel(level)
  const prog = expProgress(state.exp)

  const playH = Math.floor(state.playtimeMs / 3600000)
  const playM = Math.floor((state.playtimeMs % 3600000) / 60000)
  const unlocked = Object.keys(state.achievements || {}).length

  async function saveBirthday(): Promise<void> {
    const r = await api()?.setBirthday(birthday)
    if (r) {
      setToast(r.message)
      window.setTimeout(() => setToast(''), 1800)
    }
  }

  return (
    <div className="detail">
      <header className="detail-head">
        <div className="detail-title">面板 · {state.name}</div>
        <button className="icon-btn" onClick={() => window.close()} title="关闭">
          ✕
        </button>
      </header>

      <nav className="detail-tabs">
        {([
          ['stat', '统计面板'],
          ['summary', '统计总结'],
          ['birthday', '生日祝福'],
          ['log', '活动日志'],
          ['levels', '等级预览']
        ] as const).map(([id, label]) => (
          <button
            key={id}
            className={'set-tab' + (tab === id ? ' on' : '')}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'stat' && (
        <>
          <input
            className="text-input"
            placeholder="搜索统计"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="stat-table">
            <div className="stat-row stat-head">
              <span>名称</span>
              <span>数量</span>
            </div>
            {filtered.map((r) => (
              <div className="stat-row" key={r.group + r.name}>
                <span>{r.name}</span>
                <span className={r.count > 0 ? 'stat-num on' : 'stat-num'}>{r.count}</span>
              </div>
            ))}
            {filtered.length === 0 && <div className="empty">没有匹配的统计项</div>}
          </div>
        </>
      )}

      {tab === 'summary' && (
        <>
          <div className="summary">
            <div className="summary-cell">
              <span className="summary-label">累计在线</span>
              <span className="summary-value">
                {playH}h {playM}m
              </span>
            </div>
            <div className="summary-cell">
              <span className="summary-label">经费</span>
              <span className="summary-value">{state.money}￥</span>
            </div>
            <div className="summary-cell">
              <span className="summary-label">等级</span>
              <span className="summary-value">
                Lv.{level}（{prog.cur}/{prog.need}）
              </span>
            </div>
            <div className="summary-cell">
              <span className="summary-label">完成任务</span>
              <span className="summary-value">{state.jobsDone} 次</span>
            </div>
            <div className="summary-cell">
              <span className="summary-label">成就</span>
              <span className="summary-value">
                {unlocked}/{ACHIEVEMENTS.length}
              </span>
            </div>
          </div>
          <div className="summary-grid">
            {(Object.keys(FLAVOR_LABELS[flavor]) as Array<keyof typeof FLAVOR_LABELS[typeof flavor]>).map(
              (k) => (
                <div className="summary-cell" key={k}>
                  <span className="summary-label">{FLAVOR_LABELS[flavor][k]}</span>
                  <span className="summary-value">
                    {Math.round(state.stats[k])}/{cap}
                  </span>
                </div>
              )
            )}

          </div>
          <div className="section-title" style={{ marginTop: 12 }}>
            各任务当前倍率
          </div>
          <div className="stat-table">
            {JOBS.map((j) => {
              const locked = level < j.level
              const m = jobMaxMult(j.level, level)
              return (
                <div className="stat-row" key={j.id}>
                  <span>
                    {jobName(j.id)}
                    {locked ? '（需 Lv.' + j.level + '）' : ''}
                  </span>
                  <span className={locked ? 'stat-num' : 'stat-num on'}>×{locked ? 0 : m}</span>
                </div>
              )
            })}
          </div>
        </>
      )}

      {tab === 'birthday' && (
        <>
          <div className="birthday-card">
            <div className="birthday-title">主人生日</div>
            <div className="birthday-date">{state.birthday || '还没有设置'}</div>
            <div className="birthday-note">
              设置后，到那天她会给你庆祝生日。一个月只能修改一次。
            </div>
          </div>
          <div className="new-profile">
            <input
              className="text-input"
              placeholder="MM-DD，例如 08-15"
              value={birthday}
              onFocus={() => {
                birthdayEditing.current = true
              }}
              onBlur={() => {
                birthdayEditing.current = false
              }}
              onChange={(e) => setBirthday(e.target.value)}
            />
            <button className="mini" onClick={() => void saveBirthday()}>
              保存生日
            </button>
          </div>
          {toast && <p className="tips">{toast}</p>}
        </>
      )}

      {tab === 'levels' && (
        <>
          <div className="periodic-presets">
            {!PERIODIC_PRESETS.some(
              (ps) =>
                ps.scheme === periodic.scheme &&
                JSON.stringify(ps.colors) === JSON.stringify(periodic.colors ?? {})
            ) &&
              schemes.every((s) => JSON.stringify(s.style) !== JSON.stringify(periodic)) && (
                <span className="preset-custom-tag">当前：自定义</span>
              )}
            {PERIODIC_PRESETS.map((ps) => (
              <button
                key={ps.id}
                className={
                  'set-tab' +
                  (periodic.scheme === ps.scheme &&
                  JSON.stringify(periodic.colors ?? {}) === JSON.stringify(ps.colors)
                    ? ' on'
                    : '')
                }
                onClick={() =>
                  setPeriodic({ ...periodic, scheme: ps.scheme, colors: { ...ps.colors } })
                }
              >
                {ps.name}
              </button>
            ))}
            {schemes.map((s) => (
              <button
                key={s.id}
                className={'set-tab' + (JSON.stringify(s.style) === JSON.stringify(periodic) ? ' on' : '')}
                onClick={() => setPeriodic(JSON.parse(JSON.stringify(s.style)) as PeriodicStyle)}
              >
                {s.name}
              </button>
            ))}
          </div>
          <div className="level-mode">
            {([
              ['auto', '跟随当前文本风格'],
              ['chemistry', '化学（元素周期表）'],
              ['normal', '普通（纯数字等级）']
            ] as const).map(([k, label]) => (
              <button
                key={k}
                className={'set-tab' + (lvMode === k ? ' on' : '')}
                onClick={() => setLvMode(k)}
              >
                {label}
              </button>
            ))}
          </div>
          {(lvMode === 'auto' ? flavor === 'normal' : lvMode === 'normal') ? (
            <div className="level-list">
              {Array.from({ length: LEVEL_CAP_NORMAL }, (_, i) => i + 1)
                .filter((n) => {
                  const meta = levels.normal?.[String(n)]
                  const hasUnlock = JOBS.some((j) => j.level === n)
                  return n === level || n % 10 === 0 || !!meta?.desc || hasUnlock
                })
                .map((n) => {
                  const meta = levels.normal?.[String(n)]
                  const unlocked = JOBS.filter((j) => j.level === n)
                  return (
                    <div
                      className={'level-row' + (n === level ? ' on' : '')}
                      key={n}
                      onClick={() => setNormalSel(n)}
                    >
                      <div className="level-row-head">
                        <b className={normalSel === n ? 'level-now' : ''}>Lv.{n}</b>
                        <Icon value={meta?.icon} />
                        <span className="level-row-desc">
                          {meta?.desc ?? DEFAULT_NORMAL_DESC[n] ?? ''}
                        </span>
                      </div>
                      {unlocked.length > 0 && (
                        <div className="level-row-unlocks">
                          {unlocked.map((j) => (
                            <span key={j.id} className="unlock-chip">
                              {j.icon} {jobName(j.id)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              <p className="tips">普通文本的等级上限是 {LEVEL_CAP_NORMAL}，当前 Lv.{level}。</p>
            </div>
          ) : (
            <>
              <input type="search" className="text-input element-search" aria-label="查找元素"
                placeholder="查找元素名称、符号或序号" value={elementQuery}
                onChange={(e) => setElementQuery(e.target.value)} />
              {search ? (
                <div className="element-results">
                  {elementMatches.map((el) => (
                    <button className="mini" key={el.z} aria-pressed={el.z === selZ}
                      onClick={() => selectElement(el.z)}>{el.z} · {elementName(el.z)} {el.symbol}</button>
                  ))}
                  {!elementMatches.length && <span className="empty">没有匹配的元素</span>}
                </div>
              ) : (
              <div className="periodic-scroll" aria-label="元素周期表" tabIndex={0}><div
                className="periodic"
                style={{
                  background:
                    theme === 'day' && (!periodic.bg || periodic.bg === '#0e1420')
                      ? '#f2f6fc'
                      : periodic.bg
                }}
              >
                {ELEMENTS.map((el) => {
                  const [row, col] = ELEMENT_GRID_POS[el.z - 1] ?? [1, 1]
                  return (
                    <button
                      key={el.z}
                      className={
                        'pt-cell block-' +
                        el.block +
                        (selZ === el.z ? ' on' : '') +
                        ((level - 1) % MAX_LEVEL + 1 === el.z ? ' cur' : '')
                      }
                      style={{
                        gridRow: row,
                        gridColumn: col,
                        background: periodicCellColor(el, periodic)
                      }}
                      onClick={() => selectElement(el.z)}
                      aria-pressed={el.z === selZ}
                      aria-label={`${el.z} ${elementName(el.z)} ${el.symbol}`}
                      title={elementName(el.z)}
                    >
                      <span className="pt-z">{el.z}</span>
                      <span className="pt-sym">{el.symbol}</span>
                    </button>
                  )
                })}
              </div></div>
              )}

              <div className="periodic-legend">
                {periodicZoneList(periodic).map((z) => (
                  <span key={z.id} className="legend-item">
                    <i style={{ background: z.color }} />
                    {z.label}
                  </span>
                ))}
              </div>

              <div className="element-panel">
                <div className="element-head">
                  <b>
                    {selZ} {elementName(selZ)} {ELEMENTS[selZ - 1].symbol}
                  </b>
                  <span className="muted">{ELEMENTS[selZ - 1].configSuper}</span>
                  <span className="muted">当前 Lv.{level}</span>
                  <button
                    className="mini"
                    disabled={infoLoading}
                    onClick={() => {
                      const request = ++infoRequest.current
                      setInfoLoading(true)
                      void api()
                        ?.getElementInfo(selZ, elementName(selZ), ELEMENTS[selZ - 1].symbol)
                        .then((r) => {
                          if (request === infoRequest.current) setInfo(r.text)
                        }).catch(() => {
                          if (request === infoRequest.current) setInfo('查询失败，请重试。')
                        }).finally(() => {
                          if (request === infoRequest.current) setInfoLoading(false)
                        })
                    }}
                  >
                    {infoLoading ? '查询中…' : api()?.platform === 'android' ? '查看元素特征' : '联网查元素特征'}
                  </button>
                </div>
                <div className="element-desc">
                  {levels.chemistry?.[String(selZ)]?.desc ?? ELEMENT_FLAVOR[selZ] ?? ''}
                </div>
                {info && <div className="element-online">🔎 {info}</div>}
                <div className="element-unlocks">
                  {JOBS.filter((j) => j.level === selZ).map((j) => (
                    <span key={j.id} className="unlock-chip">
                      {j.icon} {jobName(j.id)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="level-rows">
                {JOBS.reduce<number[]>((acc, j) => (acc.includes(j.level) ? acc : [...acc, j.level]), [])
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <div
                      className={'level-row' + (n === level ? ' on' : '')}
                      key={n}
                      onClick={() => selectElement(((n - 1) % MAX_LEVEL) + 1)}
                    >
                      <div className="level-row-head">
                        <b>
                          Lv.{n} {levelLabelWrapped(n).symbol}
                        </b>
                        <span className="muted">{levelLabelWrapped(n).config}</span>
                        <span className="level-row-desc">
                          {levels.chemistry?.[String(n)]?.desc ??
                            ELEMENT_FLAVOR[((n - 1) % MAX_LEVEL) + 1] ??
                            ''}
                        </span>
                      </div>
                      <div className="level-row-unlocks">
                        {JOBS.filter((j) => j.level === n).map((j) => (
                          <span key={j.id} className="unlock-chip">
                            {j.icon} {jobName(j.id)}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'log' && (
        <div className="list">
          {(state.log || []).length === 0 && <div className="empty">还没有活动记录</div>}
          {(state.log || []).map((line: string, i: number) => (
            <div className="row" key={i}>
              <div className="row-title">{line}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
