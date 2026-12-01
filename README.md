# 小钠 · 化学元素拟人桌宠（SodiumPet）

一个跑在 Windows 和 macOS 桌面上的 Live2D 桌宠：化学元素拟人世界观、经济与任务系统、本地音乐播放器、成就、知识库、MOD 支持，以及可自定义的界面图标。

> 内置角色「小钠」= 钠（Na）拟人，来自 EL-Cross-Lab。也支持导入任意 Live2D 模型，并按「普通桌宠」风格使用。

## 功能一览

- **Live2D 立绘**：透明置顶窗口、拖动、摸头、视线跟随、双击/右键菜单
- **状态系统**：饱食 / 石蜡油 / 电子 / 心情 / 氧化 / 亲和（化学风格），普通风格自动替换为饱食/口渴/精力/清洁度等
- **等级**：化学风格 = 118 个元素（含电子排布与超 118 循环），普通风格 = 300 级
- **经济**：试剂店（商店）、每日特价、每日礼包、物品使用与喜好加成、事故表、翻车免罚
- **任务**：工作 / 学习 / 玩耍，等级跨度递增，单任务倍率调整（1~10×）
- **成就**：39 个成就，每个存档独立
- **详细面板**：统计表（完整零填充）、统计总结、生日祝福、活动日志、等级预览（周期表 + 元素特征）
- **本地音乐**：选择文件夹自动扫描（支持子目录）、分组折叠、我的列表、音量、循环/随机、同名 `.lrc` 歌词
- **歌词浮窗**：置顶透明、可拖动、可关闭，底色/字色/描边/字号可调
- **资料库**：照片（分类/收藏/导入）、文件袋、知识库、工作区
- **AI 对话**：OpenAI 兼容接口（流式）、识图 / 看屏幕、联网搜索、本地知识库注入、工作区写文件
- **多存档**：每份存档独立状态、皮肤、图鉴与生日；支持新建/切换/重命名/删除
- **编辑器**：改物品/活动（名称、图标、简介、价格、等级、奖励）、改等级描述与图标、周期表配色（可视化格子上取色、另存自定义方案）、底栏按钮图标（内置表情包或导入图片）
- **MOD**：外挂 JSON 增加/覆盖物品与活动

## 下载与运行

### Windows 10/11 x64

从 [Releases](../../releases) 下载 `SodiumPet-*-win64.zip`，解压后双击 `SodiumPet.exe`。Windows 版优先使用 `E:\SodiumPet`，该位置不可写时会尝试可执行文件所在目录和用户数据目录。部分游戏全屏独占模式下可能遮挡桌宠。

### macOS 11 或更新版本

Apple Silicon 选 `mac-arm64`，Intel 选 `mac-x64`。如果 [Releases](../../releases) 暂未提供对应版本，可以在 Mac 上按下文从源码打包。打开 DMG 后将 `SodiumPet.app` 拖入「应用程序」，或从 ZIP 解压后启动。

点击屏幕右上方的小钠菜单栏图标，可以打开面板、显示或隐藏桌宠，以及退出。存档、皮肤、缓存和日志位于 `~/Library/Application Support/SodiumPet/`。可用环境变量 `SODIUM_PET_HOME` 指定其他数据目录。

对话中的「看屏幕」需要在「系统设置 → 隐私与安全性」中授予屏幕录制权限，授权后重新启动应用。普通桌宠功能和文件识图无需此权限。

右键桌宠 → 设置 → AI，填接口地址 / 模型 / 密钥即可对话（不填则用本地台词）。

## 从源码构建

使用 Node.js 22.12 或更新版本。

```bash
npm ci
npm run build  # 编译主进程 + 渲染进程
npm start      # 本地运行
```

在 Windows 上构建后可以打包 Windows x64 版。

```bash
npm run pack   # 打包解压版（release/win-unpacked）
npm run dist   # 打包单文件 portable exe（需要系统允许创建符号链接/管理员权限）
```

在 macOS 上可以直接构建并打包。

```bash
npm run pack:mac  # 在 release/ 下生成当前架构的 SodiumPet.app
npm run dist:mac  # 在 release/ 下生成 arm64 和 x64 的 DMG 和 ZIP
```

本地 macOS 构建使用临时签名。供他人下载的版本需要 Developer ID 签名和 Apple 公证，才能通过 Gatekeeper 的默认检查。

## 目录结构

```
src/
  main/        主进程（窗口、协议、IPC、状态存储、LLM、音乐服务）
    platform/  平台相关的数据路径与 macOS 桌面集成
  preload/     contextBridge 暴露的 pet API
  renderer/    React 界面（桌宠、面板、气泡、菜单、对话条、资料库、详情、编辑、音乐、歌词）
  shared/      共享逻辑（状态模型、元素表、成就、对话、目录、MOD）
assets/skins    内置皮肤（xiaona）
assets/stickers 表情包（可用于底栏图标/应用图标）
```

## MOD

把 `*.json` 放进 `data/mods/` 或 设置 → 存档 → 添加 MOD，重启生效：

```json
{
  "name": "我的扩展",
  "items": [
    { "id": "mytea", "icon": "🧋", "name": "特调溶液", "nameNormal": "特调奶茶",
      "category": "drink", "price": 18, "desc": "实验级甜度", "descNormal": "甜度刚好",
      "effects": { "electron": 12, "mood": 6 } }
  ],
  "jobs": [
    { "id": "mylab", "icon": "🔬", "name": "整理样品柜", "nameNormal": "整理书柜",
      "kind": "work", "minutes": 12, "coin": 60, "exp": 14, "electron": 10,
      "satiety": 5, "mood": 1, "level": 2, "desc": "按编号排好", "descNormal": "按颜色排好" }
  ],
  "removeItems": [],
  "removeJobs": []
}
```

## 致谢 / 素材说明

- 内置表情包与「小钠」立绘为本项目自制素材（见 `assets/`）。
- Live2D Cubism Core 版权归 Live2D Inc.，使用需遵守其许可。
- 参考了「虚拟桌宠模拟器（VPet）」的部分玩法设计（数值、任务倍率、成就、音乐等思路），代码为独立实现。
- 元素特征文案结合真实化学性质与 EL-Cross-Lab 世界观撰写。

## License

MIT（第三方资源除外，详见 NOTICE）

