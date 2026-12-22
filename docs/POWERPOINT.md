# 萤晶与花信 · PowerPoint 指针

**适用于 Windows 桌面版 PowerPoint。** 已在 Windows 11、64 位 PowerPoint 2021 中文版验证。独立安装包同时包含 32、40、48、60、64、72、96 px 七档的动态和静态指针。

[下载独立适配包](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-PowerPoint.zip) · [查看指针示例](https://github.com/ffdm12138/silk-starlight-cursors/blob/main/docs/powerpoint.png) · [浏览加载项源码](https://github.com/ffdm12138/silk-starlight-cursors/tree/main/windows/powerpoint)

## 使用和回退

1. 先用[项目的 Windows 方案](https://github.com/ffdm12138/silk-starlight-cursors#选择尺寸)启用喜欢的主题、尺寸和动静态模式。已经在用本项目的 V4 方案时可跳过这一步。
2. 完整解压 PowerPoint 包，保留 `PowerPoint.cmd` 和旁边的 `PowerPoint` 目录。双击 `PowerPoint.cmd`，按 **1**。安装程序用本机 .NET Framework 编译并注册当前用户的 COM 加载项。
3. 打开桌面版 PowerPoint，再按 **C** 确认当前主题、宽度与模式。新建一个矩形，试试悬停矩形中部和上方旋转柄，再试表格分隔线和图片裁剪。切换 Windows 方案后，留出约一秒钟给加载项刷新。

| 按键 | 命令行 | 操作 |
| --- | --- | --- |
| 1 | `PowerPoint.cmd 1` | 安装或重新启用，之后随 PowerPoint 加载 |
| 2 | `PowerPoint.cmd 2` | 立即暂停，保留安装文件，以后也保持暂停 |
| C | `PowerPoint.cmd C` | 查看注册状态、运行中的版本是否一致、主题、实际文件尺寸和模式 |
| R | `PowerPoint.cmd R` | 断开并注销加载项，恢复 PowerPoint 自带的工具指针 |
| T | `PowerPoint.cmd T` | 校验图标包并试编译，保持注册状态不变 |
| Q | 仅菜单 | 退出菜单 |

**2 和 R 只影响这个加载项。** 使用 Windows 系统角色的箭头、调整大小等仍会沿用当前桌面方案。需要回退 Windows 方案时，单独使用原主题 CMD 的恢复选项。PowerPoint 正在占用的旧 DLL 可能会暂时保留。想清理时先保存并退出 PowerPoint，再按一次 R。升级后如果 C 提示当前会话使用旧版，也请保存并重新打开 PowerPoint。

## 跟随规则

切换工具时会先显示同一图形的静态帧，再接上动画。加载项为当前配色和尺寸预备 74 个图形，最多保留 5 个近期使用的完整动画。静态方案全程使用静态帧。更换主题或暂停后，旧动画即使加载完成也不会重新显示。

编辑画布会在处理完鼠标消息后复查一次指针，防止 Office 稍后换回原图。仅当 PowerPoint 位于前台、鼠标停在适配画布内，才会启用更快的定时复查。PowerPoint 长时间占用界面线程时，复查仍可能延迟。

- 读取当前用户的系统箭头路径，识别本项目安装的 V4 目录和原生指针头。多尺寸兼容模式取 Windows 实际加载的宽度对应的单尺寸图层。普通模式直接用所选文件的宽度，避免把 DPI 调整过的 `CursorBaseSize` 当作像素。
- 标准图形和放大镜从正在使用的本地方案读取。扩展按青绿、粉紫、冰蓝三种配色共用。切换到非本项目方案、手动散装文件或不支持的尺寸时，加载项进入待机。程序不会更改桌面指针配置。
- 在本机 PowerPoint 的编辑画布上，先由 Office 选择原生指针，再按资源模块和编号查表。未知、隐藏和普通系统指针直接保留。只有同一界面线程里的适用画布会启用替换。放映窗口、演示者视图、第三方工具和不同 Office 版本可能使用其他线程或自行绘制，无法保证覆盖。激光笔、实际笔迹和显示笔触大小的预览应保留原样。
- 目前包含 **138 个资源映射，74 种目标图形**。同一图形可能有多个 Office 编号。对应 11 种方案内图形与 63 种独立扩展，其中有 15 种为 PowerPoint 专门绘制。配套的 45 个 SVG 位于本包 `Vector` 目录。没有复制或分发 Office 原图。

| 使用场景 | 示例 |
| --- | --- |
| 指向、移动和旋转 | 箭头点准星、对象移动、旋转柄、抓取 |
| 图片 | 八向裁剪、平移、放大 |
| 形状与顶点 | 绘制准星、插入顶点、调整控制点、编辑笔 |
| 表格 | 选行、选列、调行高和列宽、绘制表格、橡皮擦 |
| 文字与绘图 | 横竖文本框、格式刷、取色、连接线 |

## 安装范围和排查

- 需要 Windows PowerShell 5.1、.NET Framework 4.x 的 C# 编译器以及 Office 的 .NET 可编程性支持（Extensibility）。不适用于网页版、macOS 或移动版。其他版本、32 位 Office 和多显示器不同缩放比例尚需更多实机测试。
- 当前用户文件夹为 `%LOCALAPPDATA%\AstralCursors\SilkPowerPoint`。注册名称为 `SilkStarlight.PptCursors.1`，注册位置为当前用户的 `Software\Microsoft\Office\PowerPoint\Addins` 及相应的 `Software\Classes`。无需管理员权限、VBA 文稿、后台服务或联网。加载项只查询指针和自身画布，不读取演示文稿内容，不记录鼠标轨迹。
- 若 C 报告待机，先确认主题由本项目安装程序应用。若提示未连接，请在 PowerPoint 中查看「文件 → 选项 → 加载项 → COM 加载项」。仅在核验来源、哈希并确认组织策略允许后启用。安装程序不会修改脚本策略或 Office 信任设置。
- [资源映射表](https://github.com/ffdm12138/silk-starlight-cursors/blob/main/windows/powerpoint/Map.txt)列出模块名、目标图形和编号。若某个指针保持原样或方向不对，欢迎[报告问题](https://github.com/ffdm12138/silk-starlight-cursors/issues)，说明 Office 版本、缩放比例、主题、尺寸和触发步骤。可以用空白测试页重现，无需提供实际文稿。
