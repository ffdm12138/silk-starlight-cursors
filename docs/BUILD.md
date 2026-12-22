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

以下命令生成五套主题、三组扩展、七个尺寸、安装脚本、离线预览和下载包。打包前需要完整构建。单独运行 `npm run preview` 可以只刷新试用页。

```bash
npm run svg
npm run build
npm run extras
npm run package
python -B tests/release.py
```

- `dist/Extras/` 中的 Jade、Rose、Frost 各有 92 个扩展状态，主题按配色共享。单独生成一套扩展可用 `npm run extras -- --palette Jade --size 48`。每个尺寸包包含 [文件索引](EXTRAS.md) 及五份 CSS。
- `dist/Apply-or-Restore.cmd` 用于本地多尺寸合集。输入 `8` 或 `S8` 选择默认 48 px，输入 `8-64` 或 `S8-64` 选择 64 px。
- `dist/release/` 包含七个单尺寸 ZIP、SVG ZIP、独立 PowerPoint ZIP、离线 HTML 和 `SHA256SUMS.txt`。每个单尺寸包只使用文件名指定的尺寸。
- `node scripts/gallery.cjs` 重画首页的总览和衔尾龙图。`node scripts/tool-gallery.cjs` 绘制扩展示例。`node scripts/powerpoint-gallery.cjs` 绘制 PowerPoint 工具示例。此步会使用本机字体，字体回退可能改变标题字形。五套总览每秒采样 20 帧，青龙与蓝龙对照图每秒采样 30 帧。Windows 文件每秒 60 帧，三者都是两秒一轮。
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
| [extra-catalog.cjs](../src/extra-catalog.cjs) · [extra-tools.cjs](../src/extra-tools.cjs) | 应用工具分组、配色、网页映射、路径和点击位置 |
| [extras.cjs](../scripts/extras.cjs) · [download.cjs](../src/download.cjs) | 生成扩展文件、校验摘要、从试用页保存指定尺寸的指针 |
| [raster.cjs](../src/raster.cjs) · [encoder.cjs](../src/encoder.cjs) | 分尺寸采样、边缘处理、透明蒙版和 CUR/ANI 编码 |
| [studio.js](../src/studio.js) · [studio.template.html](../src/studio.template.html) | 离线交互、屏幕像素对照和热点试用 |
| [Apply.ps1](../windows/Apply.ps1) · [setup.cjs](../scripts/setup.cjs) | Windows 验证、安装、备份与恢复 |

```bash
npm run svg -- --theme 08 --role Arrow --frame 30
npm run svg -- --theme 02 --role ArrowCrosshair
npm run build -- --theme 08 --size 40,48,60
```

帧号从 0 到 119。默认静态图为第 6 号帧，输出到 [svg](../svg)。其他帧在 `dist/svg/frame-30/` 等子目录中。SVG 根元素保存 `data-hotspot` 设计坐标和 `data-frame` 帧号。Windows 热点用目标像素坐标表示，以该档清单为准。

「忙碌」对应 `Wait`，「后台运行」对应 `AppStarting`。流萤两种状态共用 [dragonLoop](../src/dragon.cjs)。龙身与龙首顺时针旋转，方形宝石在旋转变换外单独绘制。龙环按目标宽度和局部缩放计算绘制尺寸，低于 37 px 时简化角、眼睛和鳞片。龙首仅有一个，所以这两种状态不做对称合成。昔涟继续使用花瓣。

每一种尺寸都独立绘制。箭尖对齐目标像素中心，透明像素采用预乘色彩积分。桌面版以 24 位 RGB 和独立的 1 位 AND 蒙版保存外形。除旋转的忙碌和后台运行外，动画使用整轮多数帧确定的固定轮廓。精确选择的热点位于准星中间的留空处。试用区和尺寸对照直接解码各档 ANI，放大的示意图由矢量代码实时绘制。

试用页将每个像素在 120 帧中的颜色排成一行，再用无损 WebP 压缩。只解码当前分组和尺寸，按需还原原始排列。导出动画时逐帧还原颜色和蒙版，导出静态指针时读取第 6 号帧。文件与同版本尺寸包中的对应文件字节一致。

安装程序先检查文件，在刷新 Windows 方案后按目标尺寸分别载入 17 个实际光标，读回宽、高和点击位置并比较。系统的基础尺寸设置只用作提示。若系统随后重新载入方案，可能需要重新应用。旧版单套目录的 `M` 模式保留 Windows 混合文件，并从所选尺寸的独立文件载入当前会话，避免 Windows 选中更大一层再缩放。检查混合文件时校验整文件摘要和首帧各尺寸的热点目录。

## 验证

**跨平台**。运行 `npm test` 检查 371 张矢量图、单图导出的稳定性、渲染一致性、热点、轮廓与放大镜。[衔尾龙测试](../tests/dragon.test.cjs) 还会逐帧核对旋转方向、龙眼数量、小图箭尖与宝石朝向。完整打包后运行 `python -B tests/release.py`。该脚本仅用 Python 标准库，核对所有下载文件、压缩包路径、内容摘要、预览主题和帧条尺寸。

**Windows**。在已安装 NumPy 的 Python 3 环境中运行以下测试。不要给 Python 加 `-O`，以免停用断言。

```powershell
python -B tests/hold_qa.py --theme 08 --size 48
python -B tests/hold_qa.py
python -B tests/hold_qa.py --extras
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

测试逐个切换五套主题的 3,885 个尺寸和状态组合，比较像素与热点，核对搜索、直达链接和单个文件下载。在离线页内长按并拖动指针，核对三套衔尾龙主题两种状态的帧和落点，并用 100% 至 200% 的五种缩放核对 08 霜羽的屏幕截图。

## 可选的 PowerPoint 适配

先运行 `npm run build` 和 `npm run extras`，然后用 `npm run powerpoint` 生成独立的 `dist/PowerPoint.cmd`、加载项源码、`Tools.zip` 和 `dist/Vector`。只有发布时才需要运行 `npm run package`，这一步也会重建 PowerPoint 包。

- [映射表](../windows/powerpoint/Map.txt)按模块名、目标图形、资源编号分组。只选择明确识别的 Office 指针。不要在仓库中提交 Office 文件、截图或导出的原图。
- [专用图稿](../src/powerpoint-tools.cjs)和通用扩展共用画笔与编码器。新增图案后请检查缩放、点击位置、静态第 6 帧，以及所有 120 帧的外轮廓和边界。
- 在 Windows 上，运行以下命令可检查 168 种主题路径组合，逐个加载本机打包的 CUR / ANI，在深浅两种底色下与公开原件比对。仅加第二条命令所示的参数才会核对本机 Office 资源。该步骤使用 64 位即点即用版的目录示例，其他安装路径请按实际情况调整。两条命令都不会注册加载项或切换系统指针。
- 缓存检查在离屏环境中比对预载帧与动画的像素和点击点，覆盖快速换工具、加载中释放资源和最多 5 个动画的缓存上限。设置 `-OfficeRoot` 后可选加 `-CheckActive`，用当前用户已应用的指针方案做离屏比对。

```powershell
powershell.exe -NoProfile -File tests\PowerPointQA.ps1
powershell.exe -NoProfile -File tests\PowerPointQA.ps1 -OfficeRoot "C:\Program Files\Microsoft Office\root" -Language 2052
```

测试后可在独立空白文稿中按[使用说明](POWERPOINT.md)验证移动、旋转、裁剪、表格、文字和回退。添加映射时请同步更新测试中的资源清单。

## 可选的本地人物图

03、06、07 只提供叠图、眨眼等绘制逻辑。请自行准备有权使用的三个 1448 × 1086 透明图集，分别命名为 `Firefly-HD.png`、`Cyrene-HD.png`、`Frost-HD.png`。切片区域见 [bounds.json](../src/bounds.json)，布局入口在 [portraits.cjs](../src/portraits.cjs)。保持公开主题和扩展已完整构建，并把图集放进本地 `artwork/`。

```bash
node scripts/build.cjs --local-art artwork
node scripts/preview.cjs --local-art artwork
node scripts/local.cjs
python -B tests/hold_qa.py --local
```

本地结果位于 `private/`。`scripts/local.cjs` 默认生成独立的八套目录，旧合集才使用 `--update` 指定已有目录。更新前会检查旧版清单和文件，留存被替换文件的副本。若某个状态的单尺寸文件有变化，更新脚本会从各档原始帧重建该状态的多尺寸文件，保留各自的点击位置和蒙版。原图目录、个人成品和备份均被 Git 忽略。公开包只从 `01`、`02`、`04`、`05`、`08` 五个明确编号读取文件并重建公开预览。
