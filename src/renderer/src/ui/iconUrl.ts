import { petAsset } from '../platform/host'

/** 把配置里的图标值转成可访问 URL */
export function iconUrl(value?: string): string {
  if (!value) return ''
  if (value.startsWith('sticker:')) return petAsset('pet://stickers/' + encodeURIComponent(value.slice(8)))
  if (value.startsWith('img:')) {
    return petAsset('pet://data/' + value.slice(4).split('/').map(encodeURIComponent).join('/'))
  }
  return ''
}
