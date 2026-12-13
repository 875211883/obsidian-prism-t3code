<div align="center">

<img src="assets/logo.svg" width="92" height="92" alt="Obsidian Prism Logo" />

# Obsidian Prism for T3 Code

**将 Antigravity Obsidian Prism 全套光学 UI、300Hz 动态光效、像素桌宠羁绊与 1:1 账号隔离 Pulse 额度面板原生内置到 T3 Code**

四套明暗光学主题 · 300Hz 棱镜光边与闲时零显存休眠 · 512K 物理水瓶与双窗口额度遥测 · Quad-Minis 像素桌宠 · 周期表模型选择器 · 零守护进程原生 `app.asar` 注入

[**核心优势**](#-为什么选择原生-appasar-注入) · [**视觉预览**](#-视觉预览) · [**注入架构**](#-原生无守护进程架构) · [**快速安装**](#-快速安装windows) · [**快捷键与命令**](#-快捷键与常用命令) · [**卸载回滚**](#-无损卸载与回滚) · [**致谢与协议**](#-开源协议与致谢)

<p>
  <img src="https://img.shields.io/badge/Version-1.0.9-0f172a?style=flat-square&logoColor=white" alt="Version 1.0.9" />
  <img src="https://img.shields.io/badge/Host-T3%20Code-2563eb?style=flat-square" alt="Host: T3 Code" />
  <img src="https://img.shields.io/badge/Injection-Native%20app.asar-0891b2?style=flat-square" alt="Native app.asar" />
  <img src="https://img.shields.io/badge/Daemon%20%2F%20CDP-Zero-10b981?style=flat-square" alt="Zero Daemon & Zero CDP" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D%2022.0.0-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 22" />
  <img src="https://img.shields.io/badge/Dependencies-0%20npm%20pkgs-8b5cf6?style=flat-square" alt="Zero Dependencies" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-ec4899?style=flat-square" alt="License: GPL-3.0" /></a>
</p>

<p align="center">
  <img src="assets/hero-banner.svg" width="100%" alt="Obsidian Prism for T3 Code Hero Showcase" />
</p>

</div>

---

## ✦ 为什么选择原生 `app.asar` 注入？

告别传统的快捷方式篡改、后台常驻进程与端口轮询 —— 一次双击注入，日常像原版一样直接打开 T3 Code 即可生效：

| 维度 | 传统外挂 / CDP 守护方案 | **Obsidian Prism for T3 Code（本项目）** |
| :--- | :--- | :--- |
| **启动方式** | 需专用启动器或篡改桌面快捷方式参数 | **原版图标直开**（桌面 / 开始菜单 / 任务栏任意入口即生效） |
| **后台驻留** | 需开机自启与后台守护进程轮询注入 | **0 守护进程 · 0 开机自启**，随 T3 Code 启停 |
| **端口占用** | 依赖 `--remote-debugging-port`（易与其他工具冲突） | **0 CDP 端口占用**，走 Electron 主进程与 Preload 原生桥接 |
| **依赖体积** | 需 `npm install` 大量第三方包 | **0 第三方依赖**，纯原生 Node.js `>= 22` 标准库即可完成解包与注入 |
| **额度读取** | 易串读桌面端 Antigravity IDE 登录账号 | **100% 账号隔离**，直连 T3 Code 自身登录账号的 5h / 周额度池 |
| **回滚安全性** | 手动清理残留脚本与快捷方式 | 安装前自动生成 `app.asar.obsidian-prism.bak`，双击 `remove.bat` **毫秒级无损还原** |

---

## ◈ 视觉预览

### 1. 四套明暗光学主题（自动跟随 T3 Code 明暗切换）

内置两套深色黑曜石主题与两套日光瓷感主题，统一重塑消息气泡、代码块粘性顶栏、磨砂侧栏与底栏材质：

<p align="center">
  <img src="assets/screenshots/palettes.webp" width="100%" alt="Four dark and daylight optical themes" />
</p>

| 主题预设 | 配置键 | 侧栏底色 | 画布底色 | 视觉定位 |
| :--- | :--- | :---: | :---: | :--- |
| **Obsidian Noir** | `obsidian` | `#09090B` | `#0E0E11` | 冷调高对比深色黑曜石，专为长时间代码阅读调校 |
| **Warm Charcoal** | `warm` | `#10100F` | `#141413` | 暖炭低蓝光暗色基底，夜间柔和不刺眼 |
| **Daylight Crystal** | `crystal` | `#E8EEF6` | `#F4F7FB` | 冷调冰晶侧栏 + 明亮画布，日间清爽通透 |
| **Warm Alabaster** | `alabaster` | `#EBE6DC` | `#F6F4EE` | 暖纸质感日光配色，近似纸质阅读体验 |

---

### 2. 1:1 Pulse 512K 遥测水瓶 · 思考强度滑杆 · 账号隔离额度

- **底部磨砂遥测胶囊条**：实时汇总 `上下文占用`、`tok/s 生成速率`、`轮数/步数`、`缓存命中率`、`5h / 周剩余额度`。
- **Shadow DOM Pulse 弹出面板**：点击遥测条即展开 512K 物理水瓶、当前 **T3 Code 独立登录账号与订阅档位**、5 小时与周度双窗口进度条及重置倒计时、一键 `/compact` 与即时刷新。
- **300Hz GPU 光学动效**：底部锚定输入框、300Hz 棱镜折射光边、WebGL2 ASCII 涟漪、底部呼吸极光与流式涌升光效，窗口失焦或空闲时自动进入 **`0fps` 零显存休眠**。

<p align="center">
  <img src="assets/screenshots/optics.webp" width="100%" alt="512K context vial, reasoning effort slider and cut crystal" />
</p>

---

### 3. Quad-Minis 像素桌宠编队与羁绊互动

桌宠驻留在底部输入框上方，自动感知当前模型阵营与流式输出状态；空闲时打盹休眠，点击互动可累积羁绊等级，也可随时在 Studio 设置中心一键开关：

<p align="center">
  <img src="assets/screenshots/companions.webp" width="100%" alt="Quad-Minis pixel companions and habitat props" />
</p>

---

## ⬡ 原生无守护进程架构

<p align="center">
  <img src="assets/architecture.svg" width="100%" alt="Native Electron app.asar Injection Architecture" />
</p>

---

## 🚀 快速安装（Windows）

> [!IMPORTANT]
> 安装或卸载前，**请先完全退出 T3 Code**（避免 Windows 锁定 `app.asar` 文件导致写入失败）。

1. **确认环境**：已安装 [Node.js 22+](https://nodejs.org/) 与 Windows 桌面版 **T3 Code**。
2. **获取本仓库**：
   - **方式 A（推荐）**：点击页面右上角绿色 **`Code` → `Download ZIP`** 解压到本地任意目录；
   - **方式 B（Git）**：
     ```bash
     git clone https://github.com/875211883/obsidian-prism-t3code.git
     cd obsidian-prism-t3code
     ```
3. **一键注入**：双击运行根目录 **`install.bat`**（或在终端执行 `npm run install:t3`）。
   - 自动将原始包备份至 `app.asar.obsidian-prism.bak`；
   - 将独立运行库同步至 `%USERPROFILE%\.t3\obsidian-prism\app`（安装完成后，下载的压缩包目录可随时移动或删除）。
4. **启动体验**：像平时一样直接打开 **T3 Code** 即可自动加载全套界面与遥测面板。

> [!TIP]
> T3 Code 每次大版本更新会替换原版 `app.asar`。更新后只需关闭客户端、重新双击一次 **`install.bat`** 即可在数秒内恢复。

---

## ⌨️ 快捷键与常用命令

### 工作台效率套件

| 功能 | 触发方式 / 快捷键 | 说明 |
| :--- | :---: | :--- |
| **Studio 设置中心（5 标签）** | 侧栏左下角 `◇` 菱形按钮 / `Ctrl + Shift + Alt + P` | 统一管理主题、壁纸、光学强度、桌宠与 AI 增强开关 |
| **周期表模型选择器** | `Ctrl + Shift + M` | 2D 扁平元素周期表快速选模，零常驻 WebGL 开销 |
| **行内思考强度切换** | 输入框底栏 `L / M / H / X` | 一键切换 Low / Medium / High / Max 推理档位 |
| **提示词增强 & 思考流翻译** | 输入框底栏 `✦` / `译` | 一键润色 Prompt、双语/沉浸式思考过程即时翻译 |
| **上下文守卫 & 防丢草稿** | 自动生效 | 高占用提醒 `/compact`，跨重启保留未发送草稿 |

### 脚本与维护命令

| 操作 | Windows 双击脚本 | 命令行等效指令 |
| :--- | :---: | :--- |
| **一键安装（注入 `app.asar`）** | 双击 `install.bat` | `npm run install:t3` |
| **检查当前安装与备份状态** | 双击 `status.bat` | `npm run status` |
| **彻底卸载并无损还原原版** | 双击 `remove.bat` | `npm run remove` |
| **运行宿主适配单元测试** | — | `npm test` |

---

## ♻️ 无损卸载与回滚

先关闭 T3 Code，双击根目录 **`remove.bat`**（或运行 `npm run remove`）：
- 自动将 `app.asar.obsidian-prism.bak` 完整还原为原版 `app.asar`；
- 自动清理 `%USERPROFILE%\.t3\obsidian-prism\app` 运行目录，不留任何注册表或自启残留。

---

## 📜 开源协议与致谢

- 本项目基于 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)（`GPL-3.0-only`）与 [ATtacK030130/antigrative-dashboard](https://github.com/ATtacK030130/antigrative-dashboard)（`MIT`）面向 T3 Code 宿主进行原生 `app.asar` 适配与账号隔离改造。
- 遵循 [**GPL-3.0-only**](./LICENSE) 开源协议发布。

<div align="center">
  <sub>Made with optical precision for T3 Code workflows ✦</sub>
</div>
