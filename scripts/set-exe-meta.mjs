// 打包后给 SodiumPet.exe 写「图标 + 版本信息」。
// 为什么要自己做：electron-builder 的 rcedit 需要从 GitHub 下 winCodeSign，
// 国内经常连不上；winCodeSign 里还有 macOS 的符号链接，非管理员解压会失败。
// 这里直接用随仓库带的 rcedit-x64.exe，离线可用。
//
// 用法：
//   node scripts/set-exe-meta.mjs          # 处理 release/win-unpacked 与 release/win-ia32-unpacked（存在哪个处理哪个）
//   node scripts/set-exe-meta.mjs ia32     # 只处理 release/win-ia32-unpacked
//   PET_OUT_DIR=xxx node scripts/set-exe-meta.mjs   # 处理自定义输出目录（单目录打包时用）
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = pkg.version
const ico = path.join(root, 'assets', 'app.ico')

// rcedit 自身是 x64 可执行文件，运行在 64 位 Windows 上即可处理任何目标 exe。
// 若宿主为 32 位，则回退到 rcedit-ia32.exe（存在时）。
const rceditName = process.arch === 'ia32' ? 'rcedit-ia32.exe' : 'rcedit-x64.exe'
const rcedit = path.join(root, 'scripts', rceditName)

if (!fs.existsSync(ico)) {
  console.error('[exe-meta] 找不到 assets/app.ico')
  process.exit(1)
}
if (!fs.existsSync(rcedit)) {
  console.error('[exe-meta] 找不到 ' + rceditName + '，检查 scripts/ 目录')
  process.exit(1)
}

// 输出目录：PET_OUT_DIR 优先；否则按架构分别处理
const outBase = process.env.PET_OUT_DIR || ''
const OUT_DIRS = outBase
  ? { custom: path.join(root, outBase) }
  : {
      x64: path.join(root, 'release', 'win-unpacked'),
      ia32: path.join(root, 'release', 'win-ia32-unpacked')
    }

const only = process.argv[2]
const targets = only && OUT_DIRS[only] ? [[only, OUT_DIRS[only]]] : Object.entries(OUT_DIRS)

let done = 0
for (const [arch, dir] of targets) {
  const exe = path.join(dir, 'SodiumPet.exe')
  if (!fs.existsSync(exe)) {
    console.log('[exe-meta] 跳过 ' + arch + '（未打包：' + path.relative(root, dir) + '）')
    continue
  }

  const before = fs.statSync(exe).size
  const r = spawnSync(
    rcedit,
    [
      exe,
      '--set-icon', ico,
      '--set-version-string', 'FileDescription', '小钠 · 化学元素拟人桌宠',
      '--set-version-string', 'ProductName', 'SodiumPet',
      '--set-version-string', 'CompanyName', 'EL-Cross-Lab',
      '--set-version-string', 'LegalCopyright', 'Copyright © 2026 EL-Cross-Lab',
      '--set-version-string', 'InternalName', 'SodiumPet',
      '--set-version-string', 'OriginalFilename', 'SodiumPet.exe',
      '--set-file-version', version,
      '--set-product-version', version
    ],
    { stdio: 'inherit' }
  )
  if (r.status !== 0) {
    console.error('[exe-meta] rcedit 失败（' + arch + '），退出码 ' + r.status)
    process.exit(1)
  }
  const after = fs.statSync(exe).size
  console.log(`[exe-meta] ${arch}: 已写入图标 + 版本信息 v${version}（${before} → ${after} bytes）`)
  done++
}

if (done === 0) {
  console.error('[exe-meta] 没有找到任何可处理的产物，先跑 electron-builder --win dir')
  process.exit(1)
}
