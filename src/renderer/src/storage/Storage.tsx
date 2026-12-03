import { useEffect, useState } from 'react'
import { api } from '../api'
import PhotoGrid, { PHOTO_CATS } from './PhotoGrid'
import { applyAppTheme } from '../platform/theme'
import type { FileMeta, PhotoMeta } from '../../../shared/media'
import '../panel/panel.css'
import './storage.css'

const FILE_ICONS: Array<[RegExp, string]> = [
  [/\.(png|jpe?g|gif|webp|bmp|ico)$/i, '🖼️'],
  [/\.(md|txt|docx?|pdf|pptx?)$/i, '📄'],
  [/\.(mp3|wav|ogg|flac)$/i, '🎵'],
  [/\.(mp4|mkv|avi|mov)$/i, '🎬'],
  [/\.(zip|rar|7z)$/i, '📦'],
  [/\.(xlsx?|csv)$/i, '📊'],
  [/\.(exe|msi)$/i, '⚙️'],
  [/\.(js|ts|py|c|cpp|java|json)$/i, '🧾']
]

function fileIcon(name: string): string {
  for (const [re, icon] of FILE_ICONS) if (re.test(name)) return icon
  return '📁'
}

export default function Storage(): React.ReactElement {
  const isAndroid = api()?.platform === 'android'
  const [photos, setPhotos] = useState<PhotoMeta[]>([])
  const [files, setFiles] = useState<FileMeta[]>([])
  const [kbList, setKbList] = useState<Array<{ name: string; chars: number }>>([])
  const [cat, setCat] = useState('全部')
  const [page, setPage] = useState(0)
  const [ws, setWs] = useState<Array<{ name: string; size: number }>>([])
  const [petName, setPetName] = useState('')

  useEffect(() => {
    const a = api()
    const applyTheme = (c: { theme: string; accent: string }): void => {
      applyAppTheme(c as never)
    }
    void a?.getConfig().then(applyTheme)
    const offCfg = a?.onConfig(applyTheme)
    api()?.setPanelTitle('资料库')
    void a?.getPhotos().then(setPhotos)
    void a?.getFiles().then(setFiles)
    void a?.getKb().then(setKbList)
    void a?.getWs().then(setWs)
    void a?.getState().then((s) => setPetName(s.name))
    const offState = a?.onState((s) => setPetName(s.name))
    const offP = a?.onPhotos(setPhotos)
    const offF = a?.onFiles(setFiles)
    return () => {
      offP?.()
      offF?.()
      offCfg?.()
      offState?.()
    }
  }, [])

  const filtered = photos.filter((p) => cat === '全部' || p.category === cat)
  const PAGE = 12
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(page, pages - 1)
  const shown = filtered.slice(cur * PAGE, cur * PAGE + PAGE)

  return (
    <div className="storage">
      <header className="storage-head">
        <div className="storage-title">资料库</div>
        <div className="storage-actions">
          <button className="mini" onClick={() => void api()?.capturePhoto()}>
            拍照
          </button>
          <button className="mini" onClick={() => void api()?.importPhotos()}>
            导入照片
          </button>
          {isAndroid && (
            <button className="mini" onClick={() => void api()?.importFiles?.()}>
              导入文件
            </button>
          )}
          <button className="icon-btn" onClick={() => window.close()} title="关闭">
            ✕
          </button>
        </div>
      </header>

      <section className="storage-section">
        <div className="storage-section-head">
          <span>照片图库（{photos.length}）</span>
          <div className="chips">
            {['全部', ...PHOTO_CATS].map((c) => (
              <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => { setCat(c); setPage(0) }}>
                {c}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 && <div className="empty">{cat === '全部' ? '还没有照片，可以拍照或导入照片。' : '这个分类还没有照片'}</div>}
        {pages > 1 && (
          <div className="pager">
            <button className="mini" disabled={cur === 0} onClick={() => setPage(cur - 1)}>
              上一页
            </button>
            <span className="muted">
              {cur + 1} / {pages}
            </span>
            <button className="mini" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>
              下一页
            </button>
          </div>
        )}
        <PhotoGrid photos={shown} />
      </section>

      <section className="storage-section">
        <div className="storage-section-head">
          <span>文件袋（{files.length}）{!isAndroid && ` · 把文件拖到${petName || '角色'}身上`}</span>
        </div>
        {files.length === 0 && <div className="empty">还没有文件</div>}
        <div className="list">
          {files.map((f) => (
            <div className="row" key={f.name}>
              <div className="row-main">
                <div className="row-title file-name" onClick={() => void api()?.openFile(f.name)}>
                  {fileIcon(f.name)} {f.name.replace(/^\d+-/, '')}
                </div>
                <div className="row-sub">{f.original}</div>
              </div>
              {/\.(md|txt)$/i.test(f.name) && (
                <button className="mini" onClick={() => void api()?.addKb(f.name).then(setKbList)}>
                  存知识库
                </button>
              )}
              <button className="mini" onClick={() => {
                  if (window.confirm(`删除文件「${f.name}」？删除后无法恢复。`)) void api()?.delFile(f.name)
                }}>
                删除
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="storage-section">
        <div className="storage-section-head">
          <span>知识库（{kbList.length}）· 聊天时自动查阅</span>
        </div>
        {kbList.length === 0 && (
          <div className="empty">{isAndroid ? '导入 .md 或 .txt 文件' : `把 .md/.txt 拖给${petName || '角色'}`}，在文件袋里点「存知识库」</div>
        )}
        <div className="list">
          {kbList.map((k) => (
            <div className="row" key={k.name}>
              <div className="row-main">
                <div className="row-title">📚 {k.name}</div>
                <div className="row-sub">{k.chars} 字</div>
              </div>
              <button className="mini" onClick={() => {
                  if (window.confirm(`从知识库删除「${k.name}」？`)) void api()?.delKb(k.name).then(setKbList)
                }}>
                删除
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="storage-section">
        <div className="storage-section-head">
          <span>工作区（{ws.length}）· 对话里说「保存 xxx.md」就会写到这里</span>
          {api()?.platform !== 'android' && <button className="mini" onClick={() => void api()?.openWs()}>
            打开文件夹
          </button>}
        </div>
        {ws.length === 0 && <div className="empty">还没有文件</div>}
        <div className="list">
          {ws.map((f) => (
            <div className="row" key={f.name}>
              <div className="row-main">
                <div className="row-title">📄 {f.name}</div>
                <div className="row-sub">{f.size} 字节</div>
              </div>
              <button className="mini" onClick={() => {
                  if (window.confirm(`删除工作区文件「${f.name}」？删除后无法恢复。`)) void api()?.delWs(f.name).then(setWs)
                }}>
                删除
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
