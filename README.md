# Obsidian Prism for T3 Code

将 Antigravity **Obsidian Prism** 全套光学 UI、动态特效、桌宠羁绊与 1:1 Pulse 额度面板移植到 **T3 Code** 的独立即用包。

- **零侵入**：不修改 T3 Code 的 `app.asar` / `server.asar`，仅通过本机回环 CDP（`127.0.0.1:9333`）实时挂载。
- **零第三方依赖**：无需 `npm install`，仅需 **Node.js >= 22**。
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
2. **下载本项目**：点击本页右上角 `Code` → `Download ZIP` 并解压到任意英文路径（或 `git clone`）。
3. **一键安装**：双击运行根目录的 **`install.bat`**（或在终端执行 `npm run install:t3`）。
   - 自动为桌面与开始菜单的 T3 Code 快捷方式追加 `--remote-debugging-port=9333`（原快捷方式自动备份）。
   - 注册开机自启守护进程并立即注入当前打开的 T3 Code 窗口。
4. **启动使用**：通过桌面或开始菜单快捷方式打开 T3 Code 即可生效。

## 常用命令

| 操作 | 快捷脚本 | 命令行 |
| --- | --- | --- |
| 一键安装并启用 | 双击 `install.bat` | `npm run install:t3` |
| 查看运行状态 | 双击 `status.bat` | `npm run status` |
| 彻底卸载并还原 | 双击 `remove.bat` | `npm run remove` |
| 仅手动注入一次 | — | `npm run inject` |
| 运行单元测试 | — | `npm test` |

## 卸载与回滚

双击运行 **`remove.bat`**（或执行 `npm run remove`），将自动：
1. 停止后台守护进程并移除注入样式与脚本；
2. 删除开机自启项；
3. 将桌面与开始菜单的 T3 Code 快捷方式恢复为安装前原样。

## 开源协议与致谢

- 本项目基于 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)（GPL-3.0-only）与 [ATtacK030130/antigrative-dashboard](https://github.com/ATtacK030130/antigrative-dashboard)（MIT）适配移植，遵循 **GPL-3.0-only** 协议发布，详见 [LICENSE](./LICENSE)。
