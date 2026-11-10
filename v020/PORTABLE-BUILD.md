# Windows V0.2 便携测试版：构建与恢复

- 来源：Private 仓库 `57492/mianmian`，分支 `codex/v020-hermes-windows`，提交 `2408957a9d3c9bdeaca4784301fc3bd719b6cd5e`。
- 便携目录使用本机已有的 Electron Windows x64 运行时，应用文件来自该提交的 `v020/`。B 精灵表 SHA-256：`FC1114A76CA2FFB4950E302F60BBDAA82CB4595FD9F97900074D98C328B2AF00`。
- 运行：解压整个 `win-unpacked` 目录，双击其中的 `electron.exe`。程序从 `resources/app/` 加载，不需要 Hermes Agent 或 Petex 进程。
- 数据：首次运行会在 `resources/app/user-data/` 创建独立设置和缓存，与 V0.1 分离。分发 ZIP 不包含本机测试产生的 `user-data`；若需恢复本机 V0.2 设置，可在程序退出后自行备份并放回该目录的 `poc-settings.json`。
- Windows 实机已确认：透明显示、B 清晰度、稳定睁眼待机、左右行走、自由漫游、视线跟随、拖动、右键菜单，以及退出重启后的位置恢复。多显示器断开和分辨率变化尚未实机验证。
- 这是便携测试版，不是 NSIS 安装包。保留整个解压目录，不要只复制 EXE。
