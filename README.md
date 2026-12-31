# SpaceTheme · 流光中文混搭

[English](README.en.md)

基于 **SpaceTheme for Steam** 的独立混搭主题：保留 SpaceTheme 布局、按钮和面板材质，使用并适配 **[Lumina 1.3.3](https://github.com/Fisnetia/lumina/releases/tag/v1.3.3)** 的极光、菜单动画、胶囊地址栏和启动窗口代码，提供简体中文设置。**无需再安装或启用 Lumina，无液态玻璃折射。**

## 1.7.1 窗口模式账户菜单修复

- 修复浮动侧边栏的账户菜单收起时跳到左下角：保留关闭前的原生窗口位置及尺寸，不接受关闭过程中 Steam 重发的旧定位，也不跟随侧边栏滑动。
- 快速重开时重新使用当前用户面板的靠右位置，旧的异步定位回调不能覆盖新位置；原生窗口隐藏后仍可正常准备下一次显示。
- 只处理账户原生弹窗，不改库里的菜单宿主、其他下拉菜单或主窗口定位；界面卸载时恢复窗口 API。未增加持续轮询。
- 隔离测试覆盖窗口模式、最大化、副屏负坐标、收起中重开及卸载清理；实际 Steam 显示效果需重新加载界面后确认。

## 1.7.0 独立运行与菜单修复

- 将 Lumina 相关模块纳入 `src/lumina-mix/vendor/`，不再在安装时提取另一个主题。代码来源、固定版本、修改范围及许可证状态见 [THIRD-PARTY.md](THIRD-PARTY.md)。不包含 Lumina 默认插画或用户壁纸。
- 下载页面的外层背景与内部统计区域统一圆角和裁切，避免内圆外方。
- 修复移动到底部用户面板后的通知按钮事件路径，调用 Steam 原生通知处理函数，不替换通知数据或未读逻辑。
- Steam、查看、好友等标题栏菜单支持移出关闭、点击外部关闭和 Escape；跨商店网页/原生弹窗的关闭状态同步。
- 菜单窗口重新显示前取消旧的延迟隐藏；重新加载界面时释放旧菜单宿主，减少残留窗口显示/隐藏闪烁。不会自动重启 Steam 或游戏。
- 账户菜单关闭动画固定在打开的位置，不再跟随正在收回的侧边栏重新定位；清除原生弹窗外层的方形底色。
- **移除自动检测壁纸亮度、自动改变文字/图标颜色功能**，包括设置项、采样器和消息传递。原有壁纸、播放列表及其他设置保持不变。

> 验证以隔离浏览器、原生窗口 API 模拟和本地壁纸播放回归为主。Steam 实际界面的显示结果仍需重新加载后确认；Steam/Millennium 自身导致的重载闪烁不保证全部消除。

## 安装 / 更新

1. 安装 [Millennium](https://steambrew.app/)。**不需要安装 Lumina。**
2. 下载并解压本仓库 ZIP，或克隆仓库。
3. 在完整源码目录运行：

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Install.ps1
   ```

4. 在 Millennium 主题列表选择 **SpaceTheme · 流光中文混搭**。脚本更新后，在方便时重新加载一次 Steam 界面，以替换内存中的旧事件处理器。

Steam 安装在其他位置时，使用 `-SteamPath 'D:\Steam'`。默认安装目录为 `millennium/themes/SpaceTheme-Lumina-CN`。覆盖前备份到 `millennium/data/SpaceTheme-Lumina-CN/backups`；可用 `-BackupRoot` 指定其他位置。安装器不退出 Steam、不退出游戏，不改全局 Millennium 偏好。

运行资源已内置。`Build-Theme.ps1` 可离线重新生成扁平早期样式和菜单入口，不需要另一主题或网络。运行目录不复制开发工程、用户配置或连接令牌。不提供 Millennium 自动覆盖更新源，更新时重新运行安装脚本即可。

## 本地动态壁纸（可选插件）

仅用默认极光无需插件。要自动识别 Steam 下载的 Wallpaper Engine 壁纸，在完整源码目录另外运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\Install-WallpaperService.ps1 -StartNow
```

这会安装 **SpaceTheme 背景服务**，备份原文件后加入 Millennium 启用插件列表。`-StartNow` 为当前会话启动服务；已有健康服务会复用，不会终止 Steam。插件在下次 Steam 启动后正常载入。

进入 Millennium → 本主题设置 → **背景设置**：

- 默认极光；壁纸默认静音、渲染比例 100%、模糊度 0%。默认极光不主动扫描库或加载播放器。
- 自动识别本机 Wallpaper Engine 的 Scene、网页和视频壁纸；搜索、筛选、刷新、按实际路径去重；同名不同文件不合并。未支持的格式会提示或回退极光。
- 多个播放列表；固定间隔、随机间隔、每次启动 Steam 切换；随机或顺序播放；新壁纸就绪后淡入淡出。界面重载不会被当作又一次 Steam 启动。
- 默认只读使用 Wallpaper Engine 已保存的壁纸参数与音量，主题静音优先。修改原软件配置后刷新列表，下次加载壁纸应用；不修改原壁纸和配置。
- “非活动窗口时继续播放壁纸”默认关闭；最小化或隐藏仍暂停，减少消耗。
- 内置 **WebWallGL 3.1.0（MIT）**，固定版本用于已有的鼠标花瓣/粒子兼容修复。它独立于 Lumina；没有把兼容性尚未验证的渲染器更新替换进来。可用 `-RendererPath` 明确指定经过检查的兼容构建。

网页壁纸与 Scene 使用兼容播放器，并非 Wallpaper Engine 官方运行时，不能保证支持其全部原生效果、外部文件或音频响应。缺失、不兼容或无法解码的壁纸会提示并保留上一张/回退极光。

## 其他主题功能

下拉菜单、库与其他界面的侧边栏、通知面板分别可调不透明度。菜单自动避让窗口边缘，文本宽度高亮平滑移动，导航下划线随标签和文字长度移动。库与浮动侧边栏共用原生游戏列表、底部下载布局和一致留白。下载/设置/好友图标统一风格；左上角 Steam 菜单保持左对齐，其他导航菜单居中。

汉化只修改中文环境中的显示文字，不更改原条件键和已保存设置值。地址栏隐藏开关继续有效。

## 隐私与安全边界

仓库不包含用户壁纸、截图、账号、Steam 配置、Wallpaper Engine 配置、绝对本机路径或服务连接令牌。运行时连接清单通过 `.gitignore` 排除，安装器也不会复制它们。

壁纸服务仅监听本机 loopback，使用随机路径令牌，只读提供允许目录内的媒体及资源。所选壁纸仍可能运行其自身网页脚本；仅使用可信壁纸。不上传画面、不采集亮度或自动修改文字颜色。

## 版本控制与回退

修改前先用 Git 提交或打标签。当前修复前回退点：`before-account-close-windowed-v1.7.1`，完成版：`account-close-windowed-v1.7.1`。独立运行版本另保留 `before-standalone-menus-v1.7.0` / `standalone-menus-v1.7.0`。可比较标签或从旧标签恢复文件；回退前先保存自己的更改。安装器自动备份与 Git 历史相互独立。旧版需要其当时的 Lumina 依赖条件。

在 Millennium 直接切回其他主题也可停用本主题。卸载背景插件前先在背景设置选回极光；不要删除自己的 Wallpaper Engine 内容。

## 来源与许可

- [SpaceTheme](https://github.com/SpaceTheme/Steam)，作者 SpaceEnergy / SpaceTheme：MIT，保留 [LICENSE](LICENSE) 和图标声明。
- [Lumina](https://github.com/Fisnetia/lumina)，作者 **Fina / Fisnetia**：本主题**使用并修改了其代码**（1.3.3，提交 `bbf88dcfd2e2ffcb6b4ddb65160585ecc0527e83`）。所用模块见 [THIRD-PARTY.md](THIRD-PARTY.md)。核对该发布版本时上游没有单独的 LICENSE；不将这些代码声称为本项目 MIT 授权，原作者权利保留。署名并不代替授权，后续使用或再分发须自行确认上游授权。
- [WebWallGL](https://github.com/oneincase/webwallgl) 3.1.0，作者 oneincase：MIT，随附完整许可。
- 本项目新增汉化、布局适配、设置、服务和安装脚本：MIT，不扩张第三方许可。

这是独立社区修改，与 Valve、Steam、Millennium、SpaceTheme、Lumina 或 Wallpaper Engine 原作者无官方隶属关系。
