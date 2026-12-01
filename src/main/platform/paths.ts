import { app } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'

function resolveHome(): string {
  const appData = path.join(app.getPath('appData'), 'SodiumPet')
  const defaults = process.platform === 'darwin'
    ? [appData]
    : [
        ...(process.platform === 'win32' ? ['E:\\SodiumPet'] : []),
        path.dirname(app.getPath('exe')),
        appData,
        path.join(app.getAppPath(), '.devdata')
      ]

  for (const candidate of [process.env.SODIUM_PET_HOME, ...defaults]) {
    if (!candidate) continue
    const home = path.resolve(candidate)
    const data = path.join(home, 'data')
    try {
      fs.mkdirSync(data, { recursive: true })
      const probe = fs.mkdtempSync(path.join(data, '.write-test-'))
      fs.rmdirSync(probe)
      return home
    } catch {
      // 尝试下一个可写目录。
    }
  }
  return app.getPath('userData')
}

export function configureAppPaths(): string {
  const home = resolveHome()
  const paths = { userData: 'data', sessionData: 'cache', logs: 'logs' }
  for (const [name, relativePath] of Object.entries(paths)) {
    const directory = path.join(home, relativePath)
    try {
      fs.mkdirSync(directory, { recursive: true })
      app.setPath(name, directory)
    } catch {
      // 该目录不可用时，Electron 继续使用自己的默认路径。
    }
  }
  return home
}
