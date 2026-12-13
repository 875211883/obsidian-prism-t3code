# Obsidian Prism for T3 Code

将 Antigravity **Obsidian Prism** 全套光学 UI、动态特效、桌宠羁绊与 1:1 Pulse 额度面板内置到 **T3 Code** 的独立安装包。

- **打开 T3 Code 即自动生效**：原生注入 Electron `app.asar` 主进程与预加载桥，**无需后台守护进程、无需开机自启、无需 CDP 端口、无需启动器、完全不依赖 Antigravity**。
- **零第三方依赖**：无需 `npm install`，仅需 **Node.js >= 22**。
- **自动备份 & 一键还原**：安装前自动备份原始 `app.asar.obsidian-prism.bak`，双击 `remove.bat` 即可无损恢复原版。
- **账号隔离额度**：额度面板直连 **T3 Code 自己登录的 Antigravity 账号**，不串读桌面端 Antigravity IDE 账号。

## 核心特性

- **光学主题与材质**：Obsidian Noir / Daylight Crystal / Warm / Alabaster，支持自动跟随 T3 Code 明暗切换。
- **底部 Antigravity 对话框 + 动态特效**：底部锚定输入框、300Hz GPU 棱镜光边（闲时自动零显存休眠）、WebGL2 ASCII 涟漪与底部呼吸极光、流式输出涌升光效。
- **1:1 Antigravity Pulse 遥测与额度面板**：
  - 底部磨砂遥测条：实时显示 `上下文占用`、`tok/s 实时速率`、`轮数/步数`、`缓存命中率`、`5h / 周剩余额度`。
  - 点击即开 Shadow DOM Pulse 面板：512K 物理水瓶、当前 T3 Code 登录账号与订阅档位、5 小时 / 周额度进度条与重置倒计时、一键 `/compact` 与即时刷新。
- **桌宠与羁绊**：Quad-Minis 四叠像素桌宠编队（自动跟随模型阵营与流式状态）、点击互动积累羁绊等级。
- **效率增强套件**：行内思考强度切换（`L/M/H/X`）、周期表模型选择器（`Ctrl+Shift+M`）、提示词增强（`✦`）、思考过程翻译（`译`）、上下文守卫、防丢草稿、5 标签 Studio 设置中心（侧栏左下角菱形按钮或 `Ctrl+Shift+Alt+P`）。

## 快速安装（Windows）

1. **前置条件**：已安装 [Node.js 22+](https://nodejs.org/) 与 T3 Code（Windows 桌面版）。
2. **先关闭 T3 Code**：确保 T3 Code 未在运行（避免 `app.asar` 被占用）。
3. **下载并安装**：点本页 `Code` → `Download ZIP` 解压后，双击根目录 **`install.bat`**（或运行 `npm run install:t3`）。
   - 自动将原始 `app.asar` 备份为 `app.asar.obsidian-prism.bak`。
   - 将运行库安装到 `%USERPROFILE%\.t3\obsidian-prism\app`（之后可随意移动或删除下载目录）。
4. **直接使用**：像平时一样从桌面、开始菜单或任务栏直接打开 T3 Code 即可自动加载。

> 提示：T3 Code 每次大版本自动更新会覆盖 `app.asar`，更新后只需重新双击一次 `install.bat` 即可恢复。

## 常用命令

| 操作 | 快捷脚本 | 命令行 |
| --- | --- | --- |
| 一键安装（内置 `app.asar`） | 双击 `install.bat` | `npm run install:t3` |
| 查看安装状态 | 双击 `status.bat` | `npm run status` |
| 彻底卸载并无损还原 | 双击 `remove.bat` | `npm run remove` |
| 运行单元测试 | — | `npm test` |

## 卸载与回滚

先关闭 T3 Code，双击运行 **`remove.bat`**（或执行 `npm run remove`），自动将 `app.asar.obsidian-prism.bak` 还原回原版 `app.asar` 并清理 `%USERPROFILE%\.t3\obsidian-prism\app`。

## 开源协议与致谢

- 本项目基于 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)（GPL-3.0-only）与 [ATtacK030130/antigrative-dashboard](https://github.com/ATtacK030130/antigrative-dashboard)（MIT）适配移植，遵循 **GPL-3.0-only** 协议发布，详见 [LICENSE](./LICENSE)。
