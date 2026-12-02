# 小钠 · 化学元素拟人桌宠（SodiumPet）
[![GitHub](https://img.shields.io/badge/GitHub-Tian--XiaRi%2FSodiumPet-181717?logo=github)](https://github.com/Tian-XiaRi/SodiumPet)
[![Gitee](https://img.shields.io/badge/Gitee-TianXiaRi%2Fsodium--pet-C71D23?logo=gitee)](https://gitee.com/TianXiaRi/sodium-pet)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)


一个跑在 Windows 桌面上的 Live2D 桌宠：化学元素拟人世界观、经济与任务系统、本地音乐播放器、成就、知识库、MOD 支持，以及可自定义的界面图标。

> 内置角色「小钠」= 钠（Na）拟人，来自 EL-Cross-Lab。也支持导入任意 Live2D 模型，并按「普通桌宠」风格使用。
> **仓库**：GitHub（主）<https://github.com/Tian-XiaRi/SodiumPet> · Gitee 国内镜像 <https://gitee.com/TianXiaRi/sodium-pet> · 欢迎 PR / issue

## 平台支持

| 平台 | 状态 | 仓库 |
|---|---|---|
| Windows 10/11 | 官方版本，本仓库 | 就是这里 |
| Linux（X11 / Wayland） | 社区移植版（XWayland + KDE 全局光标桥接 + 安装脚本） | [git.hinomori-minori.com/deepseek/SodiumPet](https://git.hinomori-minori.com/deepseek/SodiumPet) |

> **Linux 版说明**：由社区基于本仓库移植，新增 Linux 桌面支持——默认通过 XWayland 保留透明置顶 / 拖拽 / 鼠标穿透，KDE Plasma 下用 KWin 脚本桥接全局光标，附 `scripts/linux/install.sh` 一键安装与自启动。本仓库保持 Windows 官方版本；Linux 相关问题请到该移植仓库提 issue。
>
> 欢迎把自己的移植 / 分支告诉我，我会加进这张表（请注明基于的 commit 与许可）。

## 下载（Windows 直接可运行）

> ⚠️ **不要点仓库右上角的 "Code → Download ZIP"**：那是**源代码**，里面没有 exe（`out/`、`release/` 都不入库）。要能直接运行的版本，请从 **Releases** 下载。

- **GitHub（推荐）**：<https://github.com/Tian-XiaRi/SodiumPet/releases/latest>
  - 下载 `SodiumPet-0.1.0-win64.zip`（约 171MB）→ 解压 → 双击里面的 `SodiumPet.exe`
- **Gitee 国内镜像**：<https://gitee.com/TianXiaRi/sodium-pet/releases>
  - 下载 `SodiumPet-0.1.0-win64.7z.001` 和 `.002` **两个分卷**（单个附件限 100MB）→ 放在同一个文件夹 → 用 [7-Zip](https://www.7-zip.org/) 右键 `.001` → 解压 → 双击 `SodiumPet.exe`

运行环境：Windows 10/11 x64。首次启动若弹出 SmartScreen「Windows 已保护你的电脑」，点「更多信息 → 仍要运行」（未做代码签名，正常现象）。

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

1. 从 [Releases](../../releases) 下载 `SodiumPet-*-win64.zip`，解压后双击 `SodiumPet.exe` 即可运行（数据会生成在 exe 同级的 `data/`、`skins/` 目录）。
2. 首次启动会在可执行文件旁或用户数据目录创建 `data/`（存档、皮肤、图库、知识库等）。
3. 右键桌宠 → 设置 → AI，填接口地址 / 模型 / 密钥即可对话（不填则用本地台词）。

> 需要 Windows 10/11 x64。桌宠窗口使用透明置顶，部分游戏全屏独占模式下可能被遮挡。

## 从源码构建

```bash
pnpm install   # 或 npm install
npm run build  # 编译主进程 + 渲染进程
npm start      # 本地运行
npm run pack   # 打包解压版（release/win-unpacked）
npm run dist   # 打包单文件 portable exe（需要系统允许创建符号链接/管理员权限）
```

## 目录结构

```
src/
  main/        主进程（窗口、协议、IPC、状态存储、LLM、音乐服务）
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

