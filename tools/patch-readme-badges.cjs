const fs = require('fs')
const p = 'C:/Users/ASUS/Documents/deepseek-harness/default-workspace/desktop-pet/README.md'
const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/)

const badges = [
  '[![GitHub](https://img.shields.io/badge/GitHub-Tian--XiaRi%2FSodiumPet-181717?logo=github)](https://github.com/Tian-XiaRi/SodiumPet)',
  '[![Gitee](https://img.shields.io/badge/Gitee-TianXiaRi%2Fsodium--pet-C71D23?logo=gitee)](https://gitee.com/TianXiaRi/sodium-pet)',
  '[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)',
  ''
]
if (!lines.join('\n').includes('img.shields.io/badge/Gitee')) {
  lines.splice(1, 0, ...badges)
}
const mirror = '> **仓库**：GitHub（主）<https://github.com/Tian-XiaRi/SodiumPet> · Gitee 国内镜像 <https://gitee.com/TianXiaRi/sodium-pet> · 欢迎 PR / issue'
if (!lines.join('\n').includes('Gitee 国内镜像')) {
  const i = lines.findIndex((l) => l.startsWith('> 内置角色'))
  lines.splice(i + 1, 0, mirror)
}
fs.writeFileSync(p, lines.join('\n'), 'utf8')
console.log('README patched')
