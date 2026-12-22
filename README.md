# 萤晶与花信 · Silk & Starlight Cursors

[English](README.en.md) · [下载 48 px 动态与静态版](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-48px.zip) · [离线试用](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-Preview.html) · [371 个 SVG](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-SVG.zip)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/overview.png">
  <img src="docs/motion.webp" alt="五套 Windows 指针从左到右为翠星、青珀翼、绮星、琉璃花信和霜羽。下排展示链接、忙碌、精确选择和放大镜。" width="100%">
</picture>

五套 Windows 指针，三种配色，两种点击方式。喜欢把星芒对准目标，可以先试 **01 翠星**。习惯用箭尖点选，可以先试 **08 霜羽**。每套可选 **111 种状态**，其中 17 种对应 Windows 系统指针，另有 2 枚放大镜和 92 种应用扩展。所有图标都提供静态版和 120 帧、2 秒一轮的动画。

**衔尾龙**在「忙碌」和「后台运行」时出现。01 翠星和 02 青珀翼用青龙，08 霜羽用蓝龙。龙衔着自己的尾尖，绕方形宝石顺时针转动，宝石始终朝上。04 绮星和 05 琉璃花信保留花瓣动画。

<details>
<summary>对比青龙和蓝龙的两种动画</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/dragons.png">
  <img src="docs/dragons.webp" alt="青龙与蓝龙围绕方形宝石旋转。每组左侧为忙碌，右侧为带箭头的后台运行。" width="100%">
</picture>

</details>

## 演示、绘图和文字工具

![箭头点准星、箭头带精确选择、四向移动、手指点准星，以及激光笔、格式刷等扩展](docs/tools.png)

在试用页搜 **PPT** 或 **准星**。箭尖指着十字中心的是 `ArrowCrosshair`，箭头旁带准星的是 `ArrowPrecision`，旁边带四向移动标记的是 `ArrowMove`。选好尺寸后，可单独保存当前指针。

扩展按青绿、粉紫、冰蓝三种配色共用。在每个 ZIP 的 `Extras` 下找对应配色和尺寸，例如 `Extras/Jade/48px/ArrowCrosshair.ani`。同目录的 `Static` 文件夹放静态版。[完整清单和网页 CSS 用法](docs/EXTRAS.md) · [扩展 SVG](svg/Extras)

### 自动跟随 PowerPoint

[下载 PowerPoint 适配包](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-PowerPoint.zip) · [安装、回退与兼容范围](docs/POWERPOINT.md)

![PowerPoint 的箭头准星、裁剪和列宽示例，以及新增的 15 种专用工具](docs/powerpoint.png)

先应用下面任意一套 Windows 方案，再完整解压独立适配包，双击 `PowerPoint.cmd` 按 **1**。在桌面版 PowerPoint 中会跟随当前主题、像素和动静态。按 **C** 看状态，**2** 暂停，**R** 注销并恢复原生工具指针。这些操作不更改 Windows 的 17 个系统指针。

在 Windows 11 和 PowerPoint 2021 中文 64 位版上核对了 138 个资源编号，对应 74 种图形。激光、墨迹粗细预览、自绘控件和其他版本可能保留原样。适配包随附本机编译的源码和 45 个专用 SVG，普通尺寸包仍可独立使用。

## 选择尺寸

[32 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-32px.zip) · [40 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-40px.zip) · **[48 px（默认）](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-48px.zip)** · [60 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-60px.zip) · [64 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-64px.zip) · [72 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-72px.zip) · [96 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-96px.zip)

每个尺寸 ZIP 都有五套主题、动态 `.ani` 和静态 `.cur`。每档从矢量路径单独绘制，按该尺寸计算点击位置。第一次使用建议选 48 px。Windows 的显示缩放、辅助功能和应用自带的指针仍可能影响实际大小。

想先比较尺寸，可以下载 [离线试用页](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-Preview.html)（约 129 MiB），用 Edge 或 Chrome 打开。切换尺寸后把鼠标移到右侧，点击圆心测试落点。点击左侧大图，能同时查看七档动画在深浅底色上的原始帧。试用页不修改系统设置。

## 安装和恢复

1. 完整解压选好的 ZIP，双击 `Apply-or-Restore.cmd`。
2. 输入下表中的编号并回车。比如输入 `2` 应用青珀翼动画，输入 `S2` 应用青珀翼静态版。
3. 以后可重新运行同一入口，输入 `C` 只检查各套的 19 项基础文件，输入 `R` 恢复首次应用前备份的指针和尺寸。

| 主题 | 动画 | 静态 | 常规指针的点击位置 | 图稿 |
| --- | --- | --- | --- | --- |
| 01 翠星 | `1` | `S1` | 翠绿星芒的正中心 | [SVG](svg/01-Firefly-Center) |
| 02 青珀翼 | `2` | `S2` | 青绿色箭尖 | [SVG](svg/02-Firefly-Pure) |
| 04 绮星 | `4` | `S4` | 粉紫星芒的正中心 | [SVG](svg/04-Cyrene-Center) |
| 05 琉璃花信 | `5` | `S5` | 花瓣装饰的箭尖 | [SVG](svg/05-Cyrene-Pure) |
| 08 霜羽 | `8` | `S8` | 冰蓝晶翼的箭尖 | [SVG](svg/08-Frost-Pure) |

安装脚本只修改当前用户的指针设置。它先检查文件，再把本次选择复制到 `%LOCALAPPDATA%\AstralCursors\Silk-and-Starlight-V4`。请保留其中的 `previous.json` 和 `previous-size.json`。换主题或尺寸会沿用首次备份。若本机策略限制脚本，可在「鼠标属性 → 指针」中手动浏览相应文件。

**切换尺寸**时，安装程序按所选像素重新加载指针，并读回 17 个状态的实际宽高和点击位置。若不符，会尝试恢复切换前的设置。安装程序不常驻后台。Windows 或其他程序日后若重载了另一档尺寸，重新应用对应包即可。

**放大与缩小**使用镜片中央点选。Windows 常规方案没有这两个独立槽位，`ZoomIn` 和 `ZoomOut` 可在预览页或支持自定义缩放指针的软件里使用。

**长按或拖动**时，常规指针的外轮廓保持稳定，高光在轮廓内变化。桌面文件使用独立的透明蒙版，减少应用复制指针后出现杂色的机会。若某个应用仍有异常，欢迎[提交问题](https://github.com/ffdm12138/silk-starlight-cursors/issues)，附上主题编号、尺寸、显示缩放、应用名称和触发动作。

## 修改与构建

使用 Node.js 22.15 或更高版本。只想改一张静态图，可以直接编辑 [svg](svg) 中的文件。要让改动反映到所有动画帧和尺寸，请修改 [src](src) 下的绘制代码，再导出 SVG 和 Windows 文件。

```bash
npm ci
npm test
npm run build -- --theme 08 --size 48
```

完整发行包可按以下顺序生成。

```bash
npm run svg
npm run build
npm run extras
npm run package
python -B tests/release.py
```

[构建与测试说明](docs/BUILD.md) 介绍了路径、渐变、点击点、逐帧导出、Windows 校验和离线试用页。[发布页](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest) 提供预编译文件与 [SHA-256 校验清单](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/SHA256SUMS.txt)。

## 许可与素材

仓库代码和随附的五套矢量图稿按 [MIT 许可证](LICENSE) 发布。主题保留原编号。03、06、07 的人物图、相关成品及外部参考素材均未收录。可选的人物图绘制代码可配合自行准备且有权使用的图稿在本地构建。
