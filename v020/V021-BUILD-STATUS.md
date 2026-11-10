# 绵绵 V0.2.1 Windows 构建与验收状态

## 交付物

- 安装包：`v020-installer/Mianmian-Setup-0.2.1-x64.exe`
- 大小：`120449219` 字节
- SHA-256：`AEC587D04395526884007489976F0C96D10C4457360A4467F9B23D383E8DCC1F`
- 应用版本：`0.2.1`
- 显示名称：`绵绵`
- 平台：Windows x64
- 安装包未签名，不含自动更新。

## 已包含

- 修复调整尺寸后 Canvas 擦除但未重画当前帧的问题。
- 保留 80–300px 尺寸调节；80–199px 使用 B 精灵表，200–300px 使用已人工验收的 300px 候选。
- 移除未验收的 Alt+滚轮缩放入口。
- 自动眨眼继续关闭；未合入任何眨眼实验素材或代码。
- 原始 `spritesheet.webp` 与 `pet.json` 保持不变：
  - `spritesheet.webp`: `4E3081930637B04A48A6051D079F3FEFFA8F324E24BC5A6E8B8958E47F06DC4D`
  - `pet.json`: `F0C9A9172ACEFD2917374AD33603F52810F138B719D725E11F51BDED93EAA3BF`
  - `spritesheet-B.webp`: `FC1114A76CA2FFB4950E302F60BBDAA82CB4595FD9F97900074D98C328B2AF00`
  - `spritesheet-300.webp`: `FE9F20276395904ADBDBE006AB1D768EBBFC040DC1A224ABA91EBBF27DF41C23`

## 验证结果

- `resize-check.cjs` 覆盖 80–300px 共 221 个档位；确认每个尺寸都会重画，199px 使用 160px 单帧网格，200px 起使用 300px 单帧网格。
- 在 Windows 11 x64 隔离安装目录完成 V0.2.0 → V0.2.1 升级；安装退出码为 0，主程序版本为 `0.2.1.0`。
- 升级前后隔离用户设置文件哈希一致，证明升级没有覆盖已保存的尺寸、模式和窗口位置数据。
- 打包应用经 DevTools 实测：160px 为 160×173、199px 为 199×216、200px 为 200×217、300px 为 300×325；各档均有可见角色像素，返回 160px 后恢复为 160×173。
- 隔离用户设置中的窗口坐标在启动时被正确读取；关闭应用后设置仍保留。多显示器、显示器拔插和分辨率变化后的恢复仍需真机验证。
- 静默卸载退出码为 0，安装目录被移除，隔离用户数据仍保留，未发现卸载误删用户设置。
- 旧 V0.2 安装包和便携 ZIP 均保持不变。

上述安装、升级、启动和卸载检查在本机隔离目录中执行；不等同于完整人工点击安装向导或跨电脑验收。

## 构建说明

- 依赖：Electron `44.9.1`、electron-builder `26.15.3`。
- 构建命令在 `v020/` 中执行：
  `./node_modules/.bin/electron-builder.cmd --win nsis --x64 --publish never --config.directories.output=<独立可写输出目录>`
- 首次构建在 Electron 解压后重命名 `win-unpacked.tmp` 时遇到 `EPERM`；复用运行时后，在写入中文主程序 ASAR 完整性信息时遇到 `UNKNOWN`。
- 在 `C:\Users\xAfei\Documents\MianmianBuildTest` 的独立英文路径中，复制、重命名、英文及中文 EXE 写入均单独成功；未发现 Defender 拦截日志，也未修改安全策略或系统权限。
- 使用独立输出目录后完整构建成功。现有证据指向构建瞬间的临时文件占用，但不能据此排除其他系统级偶发因素。

## 安装、升级与恢复

1. 运行 `Mianmian-Setup-0.2.1-x64.exe`，按向导选择当前用户安装。
2. 安装后可从开始菜单启动；安装器配置允许创建桌面快捷方式。
3. V0.2.1 与 V0.2 共用隔离目录 `%APPDATA%\mianmian-v020`，卸载器不会主动删除该目录。
4. 回退时优先使用未改动的 V0.2 安装包或便携 ZIP；回退前先备份 `%APPDATA%\mianmian-v020\poc-settings.json`。
5. 旧 V0.2 安装包 SHA-256：`4AEF91522B26E4FA58C95A0BD686E4F04D7113963D6335D9D1669AAC639E5F32`
6. 旧便携 ZIP SHA-256：`020E0D7993784D6D6404ACE85782DF099C34C02695BCCEB97643B7F3F0469025`

## 已知限制

- Windows 10 尚未验证。
- 安装包未签名，其他电脑可能显示未知发布者或 SmartScreen 提示。
- 不包含自动更新。
- 自然眨眼暂时关闭。
- 多显示器、显示器拔插、分辨率变化及跨电脑快捷方式和卸载行为仍待验证。
