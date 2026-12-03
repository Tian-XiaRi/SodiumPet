/**
 * 把渲染层产物和内置素材同步到 Android 工程：
 *   out/renderer            -> android/app/src/main/assets/web
 *   assets/skins            -> android/app/src/main/assets/skins
 *   assets/lib              -> android/app/src/main/assets/lib
 *   assets/stickers         -> android/app/src/main/assets/stickers
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const androidAssets = join(root, 'android', 'app', 'src', 'main', 'assets')

const copies = [
  ['out/renderer', 'web'],
  ['assets/skins', 'skins'],
  ['assets/lib', 'lib'],
  ['assets/stickers', 'stickers']
]

mkdirSync(androidAssets, { recursive: true })
for (const [from, to] of copies) {
  const src = join(root, from)
  const dst = join(androidAssets, to)
  if (!existsSync(src)) {
    console.error(`[android] 缺少 ${from}，先运行一次构建`)
    process.exit(1)
  }
  rmSync(dst, { recursive: true, force: true })
  cpSync(src, dst, { recursive: true })
  console.log(`[android] ${from} -> assets/${to}`)
}
console.log('[android] 资源已同步')
