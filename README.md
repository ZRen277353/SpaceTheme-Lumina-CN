# SpaceTheme · 流光中文混搭

[English](README.en.md)

基于 **SpaceTheme for Steam** 的本地混搭主题：保留 SpaceTheme 的布局、按钮与面板材质，增加 Lumina 的极光动态背景、菜单动画和胶囊地址栏，并汉化主题设置。

## 功能

- 汉化 58 个设置项、说明文字、分组、选项以及 17 个颜色设置。
- 保留内部配置键，已有设置不会因为汉化而重置。
- Lumina 极光动态背景，隐藏窗口时暂停，并遵循系统减少动态效果设置。
- 商店、库、社区、Steam 等菜单的形变与展开收起动画。
- 不透明深色菜单，修复左上角 Steam 菜单背景过度透明的问题。
- 居中胶囊地址栏、自动宽度动画、地址编辑按钮，库页面显示 `steam://` 路径。
- **不启用液态玻璃或折射，不替换 SpaceTheme 的通用按钮材质。**

## 安装

1. 在 Windows 上安装 [Millennium](https://steambrew.app/)。
2. 在 Millennium 中安装 [Lumina](https://github.com/Fisnetia/lumina)。当前提取规则针对 **Lumina 1.3.1**；其他版本会先检查所需文件及标记。
3. 下载本仓库 ZIP 并解压，或克隆本仓库。
4. 在仓库目录打开 PowerShell，运行：

   ```powershell
   .\Install.ps1
   ```

   Steam 不在默认位置时：

   ```powershell
   .\Install.ps1 -SteamPath 'D:\Steam'
   ```

5. 脚本生成 `millennium/themes/SpaceTheme-Lumina-CN`，然后在 Millennium 的主题页面选择 **SpaceTheme · 流光中文混搭**。

安装脚本不会结束 Steam 或游戏进程，也不会修改全局 Millennium 配置。覆盖已有同名主题前，会先在当前用户的本地应用数据目录保存副本。安装完成后可能需要重新加载主题。

**请运行安装脚本，不要直接将下载的源码目录当作完整主题使用。** 本仓库不包含生成的 `vendor/` 文件；脚本只从本机已安装的 Lumina 提取必要模块，不下载壁纸、图片或二进制渲染器。主题更新也需要重新运行安装脚本，因此此版本不提供 Millennium 自动覆盖更新源。

## 汉化与设置兼容

`src/lumina-mix/settings-zh-cn.js` 只修改中文环境中的显示文字，英文条件名、选项值与已保存配置保持不变。菜单选项只在本主题的设置上下文中翻译。

地址栏的“隐藏链接地址栏”开关仍然有效。开启后隐藏地址栏，关闭后显示 Lumina 胶囊地址栏。

## 撤销

在 Millennium 中切换回原来的主题即可。原版 SpaceTheme 文件夹不会被安装脚本覆盖。安装时产生的备份保存在本地应用数据目录下的 `SpaceTheme-Lumina-CN/Backups`。

本仓库仅保留可公开的干净发布历史，不包含开发电脑的还原快照、Steam 账号资料、配置文件、凭据、个人路径或截图。

## 来源与许可

- [SpaceTheme / Steam](https://github.com/SpaceTheme/Steam)：原主题，作者 SpaceEnergy，MIT 许可，保留原版权及第三方声明。
- [Lumina](https://github.com/Fisnetia/lumina)：背景、菜单及地址栏模块，作者 Fina / Fisnetia。本仓库不重新发布其源码；使用者从自己安装的 Lumina 在本机生成依赖。
- 本仓库新增的汉化、适配样式与安装脚本使用 MIT 许可。详见 [LICENSE](LICENSE) 与 [THIRD-PARTY.md](THIRD-PARTY.md)。

本项目为独立社区修改，与 Valve、Steam、Millennium、SpaceTheme 和 Lumina 的原作者没有官方隶属关系。
