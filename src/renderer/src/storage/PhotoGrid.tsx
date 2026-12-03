import { useRef, useState } from 'react'
import type { PhotoMeta } from '../../../shared/media'
import { api } from '../api'
import { petAsset } from '../platform/host'
import './photo-grid.css'

export const PHOTO_CATS = ['默认', '表情', '纪念']

export default function PhotoGrid({ photos }: { photos: PhotoMeta[] }): React.ReactElement {
  const [selected, setSelected] = useState<PhotoMeta | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  // 更换分类后照片可能移出当前列表，预览继续显示刚选的照片。
  const photo = photos.find((p) => p.id === selected?.id) ?? selected

  return (
    <div className="pet-photos">
      {photos.map((p) => (
        <button key={p.id} className="pet-photo-thumb" aria-label={`查看照片 ${p.file}`}
          onClick={() => {
            setSelected(p)
            dialog.current?.showModal()
          }}>
          <img loading="lazy" src={petAsset(`pet://photos/${p.file}`)} alt="" />
          {p.favorite && <span aria-label="已收藏">★</span>}
        </button>
      ))}
      <dialog ref={dialog} className="pet-photo-dialog" aria-label="照片详情"
        onClose={() => setSelected(null)}>
        {photo && <>
          <header>
            <strong>照片详情</strong>
            <button className="mini" onClick={() => dialog.current?.close()}>关闭</button>
          </header>
          <img className="pet-photo-large" src={petAsset(`pet://photos/${photo.file}`)} alt="所选照片" />
          <div className="pet-photo-tools">
            <label>分类
              <select value={photo.category || '默认'} onChange={async (e) => {
                const updated = await api()?.setPhotoCat(photo.id, e.target.value)
                setSelected(updated?.find((p) => p.id === photo.id) ?? photo)
              }}>
                {Array.from(new Set([...PHOTO_CATS, photo.category].filter(Boolean))).map((c) =>
                  <option value={c} key={c}>{c}</option>)}
              </select>
            </label>
            <button className="mini" aria-pressed={photo.favorite} onClick={async () => {
              const updated = await api()?.favPhoto(photo.id)
              setSelected(updated?.find((p) => p.id === photo.id) ?? photo)
            }}>{photo.favorite ? '已收藏' : '收藏'}</button>
            <button className="mini" onClick={() => void api()?.openPhoto(photo.id)}>打开原图</button>
          </div>
          <button className="mini pet-photo-delete" onClick={() => {
            if (!window.confirm('删除这张照片？删除后无法恢复。')) return
            void api()?.delPhoto(photo.id)
            dialog.current?.close()
          }}>删除照片</button>
        </>}
      </dialog>
    </div>
  )
}
