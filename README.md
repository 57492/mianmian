# 绵绵

绵绵 Desktop 0.1.0

基于 [Petex 1.1.0](https://github.com/iebb/petex) 的独立桌面测试项目。保留原有 Codex V2 精灵表播放及基础交互；角落窥视和鱼眼贴脸保存在本地候选库，不进入软件构建。

**Windows x64 安装包已构建成功，Windows 实机安装与桌面交互仍待验收。** [下载私有测试安装包](https://github.com/57492/mianmian/actions/runs/42499340055/artifacts/13624542682)，校验与安装步骤见 [Windows测试步骤.md](Windows测试步骤.md)。

## 角色和首次运行

本地角色包在 `assets/pets/xingxun/`，精灵表与原件一致，副本显示名为“绵绵”，原始角色 ID 为 `xingxun`。应用首次运行时导入这个随包副本到独立用户数据目录并选中；Petex 的库会生成自己的 UUID。已有本应用设置时不会覆盖用户选择或迁移 UUID。新设备不需要原 Mac 的 Codex 目录。该首次运行流程尚未在 Windows 安装包中验证。

角色与动作候选素材的授权边界见 [ASSET-RIGHTS.md](ASSET-RIGHTS.md)。用户已确认两份正式角色副本可供本私有仓库和 Actions 测试构建使用；候选动作和参考图仍只保留本地。构建会先检查素材与 SHA256，缺失或不一致时明确失败。

## 开发运行

Node.js 22.12 及以上。macOS 需要 Xcode Command Line Tools；Windows x64 需要 Visual Studio C++ Build Tools（含 MSVC 和 Windows SDK）。在项目根目录执行：

```sh
npm ci
node scripts/check-mianmian-assets.cjs
npm run check
npm start
```

Windows 原生构建：`npm run dist:win -- --x64`。产物预期在 `release/`，生成 EXE 以及在目标机测试前不能视为通过。GitHub Actions 的手动 Windows 工作流从本私有仓库取得已授权的角色副本，并在打包后再次检查精灵表及原生依赖。Actions 仅保存私有构建产物 14 天，不自动公开发布。Windows 构建细节见 [Windows测试步骤.md](Windows测试步骤.md)。

默认数据目录为系统应用数据目录中的 `Mianmian Desktop`（Windows 通常为 `%APPDATA%\Mianmian Desktop`），与上游 Petex 分开；`PEDEX_DATA_DIR` 可用于隔离测试。路径由 Electron 在目标机器解析，不依赖原 Mac 的绝对路径。

## 许可

Petex 原作者和 Apache-2.0 许可见 [NOTICE](NOTICE)、[LICENSE](LICENSE)；上游说明保存在 [PETEX-UPSTREAM-README.md](PETEX-UPSTREAM-README.md)。角色和参考素材的权利单独处理，不随代码许可证自动授予。
