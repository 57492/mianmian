# V0.2.2 外部测试交付阻断记录（2026-11-10）

状态：停止交付，未产生可分发的正式0.2.2安装包。

## 本轮准备

- 功能冻结，没有修改素材、播放器或交互实现。
- package.json / package-lock.json的应用版本从0.2.2-dev.1更新为0.2.2。
- 产品名「绵绵」，内部可执行文件名固定Mianmian，沿用已验证的正式appId、用户数据和升级身份。
- 没有设置disableAsarIntegrity，也没有设置signAndEditExecutable:false；按electron-builder正常完整性/资源编辑流程构建。
- 从当前文件白名单复制至新的source目录；缓存Electron44.9.1ZIP解压至新的electron目录。没有复用旧win-unpacked或app.asar。

## 精确失败点

新工作目录：`C:\Users\xAfei\Documents\MianmianBuildTest\V022-Delivery-20261110-025709`

日志：`dir-build.log`。

写入目标：`output\win-unpacked\Mianmian.exe`。

错误：`UNKNOWN: unknown error, open 'C:\Users\xAfei\Documents\MianmianBuildTest\V022-Delivery-20261110-025709\output\win-unpacked\Mianmian.exe'`。

调用栈：`node:internal/fs/promises.writeFile` → `addWinAsarIntegrity`（electronWin.ts:40）→ `beforeCopyExtraFiles`（ElectronFramework.ts:62）。

这是将ASAR完整性资源写入新EXE时的失败，发生在最终图标/产品版本资源验收之前。尚未确定底层Windows文件写入错误的原因，不能据此归咎于安全防护。

## 停止与保留

没有进入NSIS阶段，没有安装或卸载，没有覆盖旧包，没有重新开展动画测试，没有创建对外测试交付包，也没有提交或推送GitHub。

本轮新source、运行时、失败产物和完整日志均保留；失败EXE不是可交付程序。既有A6FE00…诊断候选没有改名为正式包。现有运行程序、旧版本、用户设置和全部既有备份未改动。

只有在正常完整性写入及资源编辑构建成功、确认产品图标/版本和实际安装卸载安全后，才能继续正式0.2.2对外交付与GitHub收口。

## 定点诊断补充（2026-11-10）

- 实际工具版本：Node 24.19.0、Electron 44.9.1、electron-builder / app-builder-lib 26.15.3、resedit 1.7.2、@electron/asar 3.4.1。
- 已检查实际安装版本源码：失败点在 Electron EXE 重命名之后、afterPack 及最终图标/版本编辑之前。正式配置没有重复修改 EXE 的自定义资源编辑钩子；NSIS include 不参与此阶段。
- 历史日志只有 UNKNOWN 和 JavaScript 调用栈，没有保留底层 Windows 错误码。当前失败文件可独占读写打开；用户具有 FullControl，文件非只读，磁盘和临时目录正常。以上不能排除原失败时的瞬时占用，也不能证明安全防护介入。
- 独立临时运行时副本测试通过：普通读写、复制后重命名再调用实际 addWinAsarIntegrity（三次）、完整性写入后调用实际 editWindowsResources。最后一项确认完整性资源仍在，图标和版本资源可写入。未启动这些探针 EXE；其中使用占位完整性哈希，绝不是可交付应用。
- 诊断脚本和 JSON 证据保留在 `C:\Users\xAfei\Documents\MianmianBuildTest\AsarIntegrity-Probe-20261110`。
- 结论：尚未确认原 UNKNOWN 的底层原因；现有证据不支持重复钩子或必然的 resedit 顺序冲突。没有实施猜测性构建修复，没有触发本轮完整构建重试，没有更改依赖或关闭完整性/资源编辑。
- 后续若获准进一步复现，应在失败现场采集完整 Node 错误对象及 Windows 文件操作/占用证据，再决定修复；不要用成功的临时探针代替应用构建、启动或安装验收。
