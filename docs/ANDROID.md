# Android 版（SodiumPet for Android）

Android 版把桌宠搬到了手机上：**悬浮在其他 App 之上**的小钠，加上一套原生 WebView 承载的完整界面。
界面与玩法逻辑直接复用现有的 React + `src/shared` 代码，桌面版（Electron）行为不受影响。

## 功能范围

| 模块 | Android 版 |
|---|---|
| Live2D 桌宠悬浮窗（可拖动、轻点摸头、长按菜单） | ✅ |
| 状态数值 / 离线结算 / 等级 / 任务 / 商店 / 每日礼包 / 成就 | ✅ |
| AI 对话（OpenAI 兼容接口、流式气泡、知识库注入） | ✅ 独立的聊天页 + 气泡同步 |
| 多存档 / 皮肤切换 / 导入 Live2D zip | ✅ |
| 资料库（照片、文件袋、知识库、工作区） | ✅ 系统文件选择器导入 |
| 本地音乐 / 歌词浮窗 / 编辑模式 / MOD | ❌ 仅桌面版 |

## 架构

```
android/app/src/main/java/lab/elcross/sodiumpet/
  MainActivity.kt      启动页：申请悬浮窗权限、启动/停止服务
  OverlayService.kt    前台服务：桌宠悬浮窗 + 气泡窗口（独立不可触摸）
  PetOverlayView.kt    悬浮层容器：拖动、长按菜单、触摸透传
  UiActivity.kt        全屏 WebView：面板 / 详情 / 资料库 / 聊天
  PickerActivity.kt    透明文件选择中转：复制文件、解压皮肤 zip
  PetBridge.kt         window.AndroidPet（文件系统、HTTP、文件选择、窗口控制）
  PetRuntime.kt        引擎 WebView 与界面 WebView 的请求/事件中转
  PetAssets.kt         WebViewAssetLoader 路径映射 + WebView 初始化
```

- **一份逻辑，两种宿主**：`src/renderer/src/platform/` 新增宿主适配层。
  Electron 下 `window.pet` 由 preload 提供；Android 下由 `bridge.ts` 注入，
  引擎 WebView（桌宠窗口）直接运行状态机（`engine.ts`），界面 WebView 通过原生桥转发请求。
- **资源路径**：渲染层统一走 `petAsset()`。Android 把 `pet://skins/...` 映射到
  `https://appassets.androidplatform.net/skins/...`，由 `WebViewAssetLoader` 从 APK
  资源或应用私有目录读取，因此 `fetch` / `<img>` / Live2D 加载都不用改。
- **数据目录**：`/data/data/lab.elcross.sodiumpet/files/pet/`
  （`skins/`、`photos/`、`files/`、`kb/`、`workspace/`），存档与配置在 WebView 的 localStorage。
- **网络**：AI 请求在原生侧用 `HttpURLConnection` 流式读取再转给引擎，避免 WebView 的 CORS 与流式限制。

## 构建

前置：JDK 21、Android SDK（platform 35、build-tools 34+）。不要求安装 Android Studio。

```bash
npm install
npm run android:apk          # 产物：android/app/build/outputs/apk/debug/app-debug.apk
npm run android:apk:release  # 未签名 release 包
```

脚本会：

1. `vite build` 生成渲染层产物；
2. 同步 `out/renderer` 与 `assets/{skins,lib,stickers}` 到 `android/app/src/main/assets/`；
3. 自动寻找本机 Gradle（优先 `android/gradlew`）和 JDK 21，执行 `assembleDebug`。

也可以直接用 Android Studio 打开 `android/` 目录，或使用仓库内的 Gradle Wrapper：

```bash
cd android && ./gradlew assembleDebug
```
自定义路径：`JAVA_HOME`、`ANDROID_SDK_ROOT`、`GRADLE_BIN`。

## 安装与使用

1. 安装 APK（首次需要允许「安装未知来源应用」）。
2. 打开「小钠桌宠」→「启动桌宠」→ 授予**显示在其他应用上层**权限。
3. 桌宠出现后：
   - 拖动 = 移动位置（松手自动贴边）
   - 轻点 = 摸头
   - 双指捏合 = 调整大小（松手后写回配置）
   - 长按 = 悬浮菜单（放大/缩小、聊天、投喂、面板、互动、商店、设置、资料库、睡觉、退出）；
     菜单打开时桌宠保持可见，点空白处或按返回键关闭
4. 尺寸还可以在「设置 → 图形 → 缩放等级」里调；Android 端会把窗口按 200×470dp 等比缩放，
   默认 0.75 倍（150×352dp），并自动限制在当前屏幕能容纳的最大倍率。
5. 通知栏常驻：可收起/显示桌宠、退出。

## 界面外观（Material 3）

- **跟随系统**：设置 → 图形 → 外观（跟随系统 / 日间 / 夜间），默认跟随系统深浅色；
- **三套配色**：白（中性浅色）、黑（小钠原色）、天蓝（默认），对应 M3 色板，
  由 `--m3-bg / --m3-surface / --m3-on-surface` 等变量驱动（[theme-m3.css](../src/renderer/src/theme-m3.css)）；
- 卡片、弹层、胶囊按钮、按压反馈都按 M3 规范调整，并保留原来的黄色/自定义主色（黑配色下可选）；
- 主题覆盖面板、聊天、资料库、长按菜单以及原生启动页，切换后所有已打开界面即时生效；
- **手机窄屏适配**：互动页/设置页的侧栏自动折叠成横向标签；设置项里桌面专属的
  鼠标穿透、全屏游戏自动收起、开机自启、歌词浮窗、裁边等选项在 Android 上不再显示。

## 性能

- 每个界面只加载自己的代码分包（面板 ~41KB、编辑器 ~28KB、引擎 ~47KB），
  不再为一个面板解析整包；
- 资源缺失时立即返回 404（此前会让 WebView 去请求网络并等 15 秒超时）；
- 实测 Android 15：面板从点击到可交互约 **0.7 秒**，数据加载完成约 **1 秒**。

## 已知限制

- 部分国产 ROM 会杀掉前台服务：需要在系统设置里允许自启动、关闭电池优化。
- 悬浮窗在不同 ROM 上对负坐标（气泡伸出屏幕）处理不一致，气泡可能贴边显示。
- 缩放上限取决于屏幕高度（例如 1080p 手机上约 1.3 倍），超过会被限制。
- 「拍照」是把桌宠窗口画面存进图库，不是截取整屏。
- 本地音乐、歌词浮窗、编辑模式、MOD 未在 Android 版实现。
- 未做代码签名；release 构建需要自行配置 keystore。
