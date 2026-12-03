/**
 * 无需 Android Studio：用本机 Gradle + JDK 21 直接构建 APK。
 * 依次寻找：
 *   1. 环境变量 GRADLE_BIN / JAVA_HOME
 *   2. android/gradlew(.bat)
 *   3. ~/.gradle/wrapper/dists 下的 gradle-8.14.5
 *   4. PATH 里的 gradle
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const androidDir = join(root, 'android')
const isWin = process.platform === 'win32'

function firstFile(dir, names) {
  for (const name of names) {
    const p = join(dir, name)
    if (existsSync(p)) return p
  }
  return null
}

function findGradle() {
  if (process.env.GRADLE_BIN && existsSync(process.env.GRADLE_BIN)) return process.env.GRADLE_BIN
  const wrapper = firstFile(androidDir, isWin ? ['gradlew.bat', 'gradlew'] : ['gradlew'])
  if (wrapper) return wrapper
  // 优先使用与 gradle-wrapper.properties 同版本的发行版，避免拿到 Gradle 9 导致 AGP 不兼容
  let wanted = ''
  try {
    const props = readFileSync(join(androidDir, 'gradle', 'wrapper', 'gradle-wrapper.properties'), 'utf8')
    wanted = /gradle-([\d.]+)-bin/.exec(props)?.[1] ?? ''
  } catch {
    wanted = ''
  }
  const dists = join(homedir(), '.gradle', 'wrapper', 'dists')
  if (existsSync(dists)) {
    const candidates = []
    for (const name of readdirSync(dists)) {
      if (!name.startsWith('gradle-')) continue
      const base = join(dists, name)
      for (const hash of readdirSync(base)) {
        const dist = join(base, hash)
        for (const sub of readdirSync(dist)) {
          const bin = join(dist, sub, 'bin', isWin ? 'gradle.bat' : 'gradle')
          if (existsSync(bin) && statSync(bin).isFile()) candidates.push({ name, bin })
        }
      }
    }
    const exact = candidates.find((c) => wanted && c.name.includes(`gradle-${wanted}-`))
    if (exact) return exact.bin
    const v8 = candidates
      .filter((c) => /gradle-8\./.test(c.name))
      .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }))
    if (v8.length > 0) return v8[0].bin
  }
  return 'gradle'
}

function findJdk() {
  const pf = process.env.ProgramFiles || 'C:\\Program Files'
  const candidates = [
    process.env.JDK21_HOME,
    join(pf, 'Zulu', 'zulu-21'),
    join(pf, 'Eclipse Adoptium', 'jdk-21'),
    join(pf, 'Microsoft', 'jdk-21'),
    join(homedir(), '.jdks', 'temurin-21'),
    join(pf, 'Android', 'Android Studio', 'jbr'),
    join(pf, 'JetBrains', 'RustRover 2025.3.1', 'jbr'),
    process.env.JAVA_HOME
  ].filter(Boolean)
  for (const dir of candidates) {
    if (dir && existsSync(join(dir, 'bin', isWin ? 'java.exe' : 'java'))) return dir
  }
  return null
}

const gradle = findGradle()
const jdk = findJdk()
const task = process.argv[2] || 'assembleDebug'
console.log(`[android] gradle: ${gradle}`)
console.log(`[android] jdk: ${jdk ?? '(使用系统默认)'}`)

const env = { ...process.env }
if (jdk) {
  env.JAVA_HOME = jdk
  env.PATH = join(jdk, 'bin') + (isWin ? ';' : ':') + (env.PATH ?? '')
}
env.ANDROID_SDK_ROOT = env.ANDROID_SDK_ROOT || join(homedir(), 'AppData', 'Local', 'Android', 'Sdk')
env.ANDROID_HOME = env.ANDROID_HOME || env.ANDROID_SDK_ROOT

const res = spawnSync(gradle, [task, '--no-daemon', '--console=plain'], {
  cwd: androidDir,
  env,
  stdio: 'inherit',
  shell: isWin
})
process.exit(res.status ?? 1)
