# 构建与验证

[返回首页](../README.md) · [English](../README.en.md)

## 从源码开始

使用 Node.js 22.15+ 和 npm。以下命令在仓库根目录执行。生成公开主题不需要额外图片、字体包或系统指针权限。

```bash
npm ci
npm test
npm run build -- --theme 08 --size 48
```

单套输出位于 `dist/Cursors/08-Frost-Pure/48px/`。同一目录下有 19 个 `.ani`、一份 `manifest.json` 和放在 `Static/` 里的 19 个 `.cur`。清单按状态记录点击位置、每帧时长、静态帧编号和两种文件的 SHA-256。

以下命令生成全部五套、七个尺寸、安装脚本、离线预览和下载包。打包前需要完整构建。单独运行 `npm run preview` 可以只刷新试用页。

```bash
npm run svg
npm run build
npm run package
python -B tests/release.py
```

- `dist/Apply-or-Restore.cmd` 用于本地多尺寸合集。输入 `8` 或 `S8` 选择默认 48 px，输入 `8-64` 或 `S8-64` 选择 64 px。
- `dist/release/` 包含七个单尺寸 ZIP、SVG ZIP、离线 HTML 和 `SHA256SUMS.txt`。每个单尺寸包只使用文件名指定的尺寸。
- `node scripts/gallery.cjs` 重画首页的静态和动态图。此步会使用本机字体，字体回退可能改变标题字形。五套总览每秒采样 20 帧，青龙与蓝龙对照图每秒采样 30 帧。Windows 文件每秒 60 帧，三者都是两秒一轮。
- 所有构建和测试命令均可在不应用指针的情况下运行。只有主动使用安装菜单或调用应用命令才会修改当前用户设置。

## 编辑图案或动画

绘图函数共用一个 32 × 32 的设计坐标系。SVG 是可独立编辑的矢量帧。重新运行 `npm run svg` 会用绘图函数覆盖默认 SVG，所以请先另存手工改过的文件。要批量改变颜色或形状，请修改下表中的源文件。

| 位置 | 用途 |
| --- | --- |
| [catalog.cjs](../src/catalog.cjs) | 主题编号、公开集合和输出目录 |
| [collection.cjs](../src/collection.cjs) | 状态分发、不同角色的点击位置与对称方式 |
| [optics.cjs](../src/optics.cjs) · [frost.cjs](../src/frost.cjs) | 青绿、粉紫与霜羽的调色、箭头路径和光效 |
| [center.cjs](../src/center.cjs) · [glyphs.cjs](../src/glyphs.cjs) · [tools.cjs](../src/tools.cjs) | 中心点选、手形、忙碌、调整大小等形状 |
| [dragon.cjs](../src/dragon.cjs) | 青龙、蓝龙、方形宝石和小尺寸龙首的矢量路径 |
| [magnifier.cjs](../src/magnifier.cjs) | 两个放大镜及镜片中心 |
| [raster.cjs](../src/raster.cjs) · [encoder.cjs](../src/encoder.cjs) | 分尺寸采样、边缘处理、透明蒙版和 CUR/ANI 编码 |
| [studio.js](../src/studio.js) · [studio.template.html](../src/studio.template.html) | 离线交互、屏幕像素对照和热点试用 |
| [Apply.ps1](../windows/Apply.ps1) · [setup.cjs](../scripts/setup.cjs) | Windows 验证、安装、备份与恢复 |

```bash
npm run svg -- --theme 08 --role Arrow --frame 30
npm run build -- --theme 08 --size 40,48,60
```

帧号从 0 到 119。默认静态图为第 6 号帧，输出到 [svg](../svg)。其他帧在 `dist/svg/frame-30/` 等子目录中。SVG 根元素保存 `data-hotspot` 设计坐标和 `data-frame` 帧号。Windows 热点用目标像素坐标表示，以该档清单为准。

「忙碌」对应 `Wait`，「后台运行」对应 `AppStarting`。流萤两种状态共用 [dragonLoop](../src/dragon.cjs)。龙身与龙首顺时针旋转，方形宝石在旋转变换外单独绘制。龙环按目标宽度和局部缩放计算绘制尺寸，低于 37 px 时简化角、眼睛和鳞片。龙首仅有一个，所以这两种状态不做对称合成。昔涟继续使用花瓣。

每一种尺寸都独立绘制。箭尖对齐目标像素中心，透明像素采用预乘色彩积分。桌面版以 24 位 RGB 和独立的 1 位 AND 蒙版保存外形。除旋转的忙碌和后台运行外，动画使用整轮多数帧确定的固定轮廓。精确选择的热点位于准星中间的留空处。试用区和尺寸对照直接解码各档 ANI，放大的示意图由矢量代码实时绘制。

## 验证

**跨平台**。运行 `npm test` 检查 95 张矢量图、单图导出的稳定性、渲染一致性、热点、轮廓与放大镜。[衔尾龙测试](../tests/dragon.test.cjs) 还会逐帧核对旋转方向、龙眼数量、小图箭尖与宝石朝向。完整打包后运行 `python -B tests/release.py`。该脚本仅用 Python 标准库，核对所有下载文件、压缩包路径、内容摘要、预览主题和帧条尺寸。

**Windows**。在已安装 NumPy 的 Python 3 环境中运行以下测试。不要给 Python 加 `-O`，以免停用断言。

```powershell
python -B tests/hold_qa.py --theme 08 --size 48
python -B tests/hold_qa.py
powershell.exe -NoProfile -NonInteractive -File tests/installer.ps1
powershell.exe -NoProfile -NonInteractive -File tests/installer.ps1 -Legacy
powershell.exe -NoProfile -NonInteractive -File dist/Setup/Apply.ps1 -Check
```

原生测试在内存里绘制每一帧，比较明暗背景、复制句柄、连续长按和切换状态。安装测试用模拟注册表和模拟刷新函数检查尺寸、输入、首次备份、旧备份、回滚与恢复。`-Check` 用 Windows 自身的加载器读取文件并检查摘要。测试不注入桌面鼠标事件，具体软件对拖拽指针的处理仍需实测。

如果已主动应用了 08 霜羽 48 px 动画，可运行 `python -B tests/active.py --theme 08 --size 48`。它只读出当前系统指针，在内存中逐帧核对大小、颜色和热点。若实际主题或系统缩放后的尺寸不同，测试会报告不匹配。静态版另加 `--static`。

**浏览器**。预览测试另需 Playwright 和 Chromium。可设置 `CHROMIUM_PATH` 指向现有 Chromium 可执行文件。

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/browser-hold.cjs
node tests/dpi.cjs
```

测试逐个切换五套主题的 665 个尺寸和状态组合，比较像素与热点。在离线页内长按并拖动指针，核对三套衔尾龙主题两种状态的帧和落点，并用 100% 至 200% 的五种缩放核对 08 霜羽的屏幕截图。

## 可选的本地人物图

03、06、07 只提供叠图、眨眼等绘制逻辑。请自行准备有权使用的三个 1448 × 1086 透明图集，分别命名为 `Firefly-HD.png`、`Cyrene-HD.png`、`Frost-HD.png`。切片区域见 [bounds.json](../src/bounds.json)，布局入口在 [portraits.cjs](../src/portraits.cjs)。保持公开主题已完整构建，并把图集放进本地 `artwork/`。

```bash
node scripts/build.cjs --local-art artwork
node scripts/preview.cjs --local-art artwork
node scripts/local.cjs
python -B tests/hold_qa.py --local
```

本地结果位于 `private/`。`scripts/local.cjs` 默认生成独立的八套目录，旧合集才使用 `--update` 指定已有目录。更新前会检查旧版清单和文件，留存被替换文件的副本。若某个状态的单尺寸文件有变化，更新脚本会从各档原始帧重建该状态的多尺寸文件，保留各自的点击位置和蒙版。原图目录、个人成品和备份均被 Git 忽略。公开包只从 `01`、`02`、`04`、`05`、`08` 五个明确编号读取文件并重建公开预览。
