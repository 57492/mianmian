# Windows V0.2 NSIS 安装包

- 构建来源：Private 仓库 `57492/mianmian` 的 `codex/v020-hermes-windows` 分支，以提交 `2fbe0f46025d92792a2d1f5dff2de22792d8ecf0` 为基线，加入本目录的打包配置、图标和锁文件。原始角色素材与 `sprite.js` 未改动。
- 环境：Windows 11 x64，Node.js 24，Electron 44.9.1，electron-builder 26.15.3。图标 `build/icon.ico` 来自现有 `assets/tray.png`（绵绵本体），没有使用旧版的灰猫图标。
- 构建：在 `v020/` 执行 `npm ci --ignore-scripts`，然后执行 `./node_modules/.bin/electron-builder.cmd --win nsis --x64 --publish never --config.directories.output=<可写的独立输出目录>`。本机工作树内的默认 `release/` 路径曾在 Electron 解压目录重命名时遇到 `EPERM`；改用本机临时输出目录后成功。安装包文件名为 `Mianmian-Setup-0.2.0-x64.exe`。
- 安装设置：应用名称「绵绵」，当前用户安装、允许选择安装目录，创建开始菜单和桌面快捷方式。安装版用户数据在 `%APPDATA%/mianmian-v020/`，与 V0.1 和便携版分离；卸载时不会删除此数据目录。
- 本机实测：Windows 11 x64 当前用户静默安装到独立测试目录，安装后启动、透明显示、B 清晰度、稳定睁眼待机、左右行走、自由漫游、视线跟随、拖动、置顶、右键菜单及退出正常；开始菜单快捷方式可重新启动，位置恢复；静默卸载后安装目录和快捷方式移除，V0.1 与便携版保留。
- 本机安装包 SHA-256：`4AEF91522B26E4FA58C95A0BD686E4F04D7113963D6335D9D1669AAC639E5F32`。安装包未签名，Windows 安全提示的交互表现未验证；Windows 10 和交互式安装界面尚未验证。自然眨眼与尺寸调整仍待修复，不能据此声明完整 V0.2 发布验收通过。
