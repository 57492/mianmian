# 下一版本：开机自动启动（0.2.2-dev.1）

> 源码收口说明（2026-11-10）：下文为早期开发记录；当前源码版本为0.2.2。后续安装开关、单实例、退出重开保持开启、脚本升级和独立卸载器清理已有证据，最新边界以 V022-ACCEPTANCE.md 为准。真实注销重新登录仍未验证，正式构建仍阻断。本文件中的「未提交」等表述描述当时状态，不代表当前 Git 同步状态。

这是下一版本的未提交源码功能。已有 V0.2.1 安装包未更改，也不包含本功能。

## 行为

- 设置中新增「开机自动启动」，默认关闭。读取设置不会注册任何启动项。
- 使用 Electron `setLoginItemSettings()` 写入、`getLoginItemSettings()` 的 `launchItems` 读回系统状态，不向 `poc-settings.json` 写入重复的自启动偏好。
- 登录启动值名固定为 `local.mianmian.desktop.v020.test.login`，路径为当前正式安装 EXE，参数为 `--mianmian-login-startup`。
- 部分 Electron 版本的 `openAtLogin` 只读取 AppUserModelID 对应值，不读取自定义名称。因此按 `launchItems` 的名称和当前用户作用域判断是否登记，并提示 Windows 在系统中禁用该条目的情况。
- 只有 Windows、已打包 ASAR、NSIS 正式身份标记、同目录卸载器全部匹配才允许更改。开发环境、无安装标记的 win-unpacked/Portable、隔离身份均不可用。Portable 环境变量存在时也拒绝。
- 正式安装进程在创建窗口和读取/保存设置前申请单实例锁；第二次启动直接退出，已有实例接到事件后显示窗口。
- NSIS 正式配置的 `customInstall` 创建安装标记。`customUnInstall` 在真实卸载时，仅清理与本安装目录完整命令匹配的 Run 和 StartupApproved 值；升级时保留用户选择。
- 沿用本机原有 `package.json` / `installer.nsh` 的向导设置；本轮只追加登录启动钩子和文件白名单。既有安装器候选差异尚在本地，未合入 GitHub。

## 本机验证（2026-11-10）

1. `node login-startup-check.cjs`：安装身份判定、开发/Portable/隔离拒绝、默认无写入、开启/关闭、读回及写入异常均通过。
2. `node resize-check.cjs`：80–300px 共 221 个尺寸重绘检查通过。
3. 使用本机缓存中的完整 Electron **44.9.1**，独立用户数据和唯一临时启动值名执行 `login-startup-native-check.cjs`：初始关闭 → 开启 → 系统读回当前用户启用 → 关闭成功；第二个 Electron 主进程被锁拦截；finally 清理后无测试启动项。
4. 原生测试证据：`C:\Users\xAfei\Documents\MianmianBuildTest\LoginStartupRuntime44-20261110-012225\test-data\result.json`。测试运行时由已有缓存解压，没有安装或下载依赖。
5. NSIS `/PPO` 对 `build/login-startup-preprocess.nsi` 进行正式安装/卸载钩子的展开检查；不产生安装包、不执行注册表操作。

曾因历史 runtime-copy 缺 ICU 依赖导致启动失败；改用完整运行时。也实际发现并修复了自定义名称与 `openAtLogin` 读回不一致的问题。失败记录与成功记录均保留在本机构建测试目录。

## 尚未验证

- **未注销、未重新登录、未重启：不能宣称实际登录自启动已通过。**
- 新版 NSIS 安装标记、安装后设置界面人工操作、真实升级保持开关、卸载钩子实际清理，仍需下一版打包后验收；当前仅完成逻辑及预处理验证。
- 不涉及全新设备、Windows 10 和跨电脑验收。

没有自动提交、推送或覆盖现有安装包。
