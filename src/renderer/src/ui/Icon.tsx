import React from 'react'
import { petAsset } from '../platform/host'

/** 图标渲染：普通 emoji 直接显示，img:xxx 显示图片 */
export function Icon({ value, className }: { value?: string; className?: string }): React.ReactElement | null {
  if (!value) return null
  if (value.startsWith('img:')) {
    return (
      <img
        className={(className ? className + ' ' : '') + 'icon-img'}
        src={petAsset('pet://data/' + value.slice(4))}
        alt=""
      />
    )
  }
  return <span className={className}>{value}</span>
}
