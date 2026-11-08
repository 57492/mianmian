# Windows x64 安装与 30 分钟验收

前提：必须先取得实际构建成功的 Windows x64 EXE、对应 SHA256 和构建记录。从私有仓库的成功 Actions 记录下载 `Mianmian-Desktop-0.1.0-Windows-x64` 产物并解压；不要把源码压缩包当作安装包。

构建入口：https://github.com/57492/Mianmian-Desktop/actions/workflows/build.yml （需使用有仓库权限的账号登录）。产物保留 14 天。

1. 下载私有渠道提供的 EXE 和 SHA256 文件。在 PowerShell 运行 `Get-FileHash -Algorithm SHA256 "安装包路径"`，与提供的 SHA256 比较。
2. 双击安装，按安装器提示完成安装。未签名的测试版可能触发 Windows 的发布者或 SmartScreen 提示；先核对文件来源和哈希，遵循公司设备管理规定。
3. 启动应用：应直接显示“绵绵”，不要求安装 Codex 或连接 Mac。观察背景透明且无明显方块。
4. 观察待机、眨眼，并从设置预览行走、挥手、跳跃等基础动作；记录异常。
5. 用鼠标拖动宠物，打开普通应用窗口，检查置顶和其他应用是否仍可操作。
6. 正常退出后重新启动，确认宠物仍显示、进程正常结束。记录 Windows 版本、安装包哈希和遇到的问题。

本轮不测试特殊动作自动触发、鱼眼、Agent、手机端或大规模动画优化。Windows 安装包包含 Electron 运行时；最终是否还有额外运行时要求，必须在目标机实际安装后确认。
