# 扩展指针 · Application cursors

**在演示文稿中看到箭头点着准星？** 先看 `ArrowCrosshair`。它的箭尖落在准星中央。若看到的是旁边带一个小十字的箭头，试 `ArrowPrecision`。对象移动时的四向小箭头是 `ArrowMove`，手指点准星是 `HandCrosshair`。

在[离线试用页](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-Preview.html)中搜索「PPT」或文件名。选择尺寸，打开「显示热点」，在试用区点圆心检查落点。按「动态 .ani」或「静态 .cur」可单独保存当前指针。方向键切换状态，点击大图比较七档原始像素。

## 文件和用法

- 17 种系统指针和 `ZoomIn`、`ZoomOut` 在每套主题的 `Cursors` 目录中。下列 92 种扩展指针按三种配色共享。加上这两枚放大镜，每套一共能选 111 种图形。
- 从下载包的 `Extras` 文件夹或本地合集的「扩展指针」文件夹进入。以青绿 48 px 为例，动画是 `Jade/48px/ArrowCrosshair.ani`，静态文件是 `Jade/48px/Static/ArrowCrosshair.cur`。`manifest.json` 给出每个文件的点击位置、帧号和校验值。左上角坐标为 (0, 0)。
- Windows 方案设置 17 个系统角色。对 Windows 桌面版 PowerPoint，可另装[自动跟随适配包](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-PowerPoint.zip)。先应用主题，再在独立包里运行 `PowerPoint.cmd`，按 1 启用、C 检查、2 暂停或 R 移除。[适配范围和安装说明](https://github.com/ffdm12138/silk-starlight-cursors/blob/main/docs/POWERPOINT.md)。其他应用若支持自定义指针，可以单独选用文件。
- 网页可加载同目录下的主题 CSS。保留原目录关系，例如在解压后的根目录放一个页面，加入 `<link rel="stylesheet" href="Extras/02-Firefly-Pure-48px.css">`，对可拖动元素使用 `class="silk-grab"`。样式表以实际尺寸的静态文件和对应热点映射 34 个可见形状。`auto` 和 `none` 保留浏览器语义。若浏览器拒绝图片，使用相应的系统形状。[W3C 光标关键字](https://www.w3.org/TR/css-ui-4/#cursor)

| 目录 | 配色 | 公开主题 |
| --- | --- | --- |
| `Jade` | 青绿 | 01 翠星、02 青珀翼 |
| `Rose` | 粉紫 | 04 绮星、05 琉璃花信 |
| `Frost` | 冰蓝 | 08 霜羽 |

## Quick guide

For a pointer touching a target, try `ArrowCrosshair`. For the separate badge, use `ArrowPrecision`. For the four-way move badge, use `ArrowMove`. Search for any file stem in the offline preview. Select a size and use the .ani or .cur button to save one cursor.

The installer changes the 17 Windows roles. Each set also includes two zoom tools and the 92 optional tools below. An application such as PowerPoint can provide its own cursors, which may remain unchanged. Where supported, select individual files in the application. The included CSS uses native-size static cursors, explicit hotspots and keyword fallbacks. Keep the extracted directory structure when using those styles.

## 指向与拖放 · 19

| 文件名 | 用途 | 文件名 | 用途 |
| --- | --- | --- | --- |
| `ArrowCrosshair` | 箭头点准星 | `ArrowText` | 箭头带文本选择 |
| `ArrowPrecision` | 箭头带精确选择 | `ArrowLink` | 跟随超链接 |
| `ArrowMove` | 箭头带四向移动 | `ArrowRotate` | 箭头带旋转 |
| `HandCrosshair` | 手指点准星 | `ArrowMirror` | 右向选择箭头 |
| `ArrowClick` | 单击箭头 | `Grab` | 张手抓取 |
| `ArrowCopy` | 拖动复制 | `Grabbing` | 握住拖动 |
| `ArrowAlias` | 创建快捷方式 | `HandClick` | 手形单击 |
| `ArrowNoDrop` | 禁止放置 | `HandPlus` | 手形添加 |
| `ContextMenu` | 上下文菜单 | `HandMinus` | 手形移除 |
| `ArrowSelect` | 拖动框选 |  |  |

## 演示与绘图 · 19

| 文件名 | 用途 | 文件名 | 用途 |
| --- | --- | --- | --- |
| `LaserPointer` | 演示激光笔 | `Lasso` | 自由套索选择 |
| `Spotlight` | 演示聚光灯 | `DrawShape` | 插入图形 |
| `Pencil` | 铅笔绘制 | `DrawTextBox` | 绘制文本框 |
| `Highlighter` | 荧光标记 | `Connector` | 绘制连接线 |
| `Brush` | 画笔绘制 | `EditPoints` | 编辑曲线顶点 |
| `Eraser` | 橡皮擦 | `AddPoint` | 添加顶点 |
| `Eyedropper` | 吸管取色 | `DeletePoint` | 删除顶点 |
| `FormatPainter` | 格式刷 | `Measure` | 测量距离 |
| `PaintBucket` | 填充颜色 | `Comment` | 插入批注 |
| `PenCrosshair` | 准星钢笔 |  |  |

## 表格与文字 · 19

| 文件名 | 用途 | 文件名 | 用途 |
| --- | --- | --- | --- |
| `Cell` | 单元格选择 | `TableEraser` | 擦除表格线 |
| `FillHandle` | 自动填充柄 | `VerticalText` | 竖排文本选择 |
| `RowSelect` | 选择整行 | `TextLTR` | 从左向右输入 |
| `ColumnSelect` | 选择整列 | `TextRTL` | 从右向左输入 |
| `TableSelect` | 选择整表 | `TextCopy` | 复制文字 |
| `RowResize` | 调整行高 | `TextMove` | 移动文字 |
| `ColResize` | 调整列宽 | `TextLink` | 文本超链接 |
| `InsertRow` | 插入行 | `TextAdd` | 添加插入点 |
| `InsertColumn` | 插入列 | `TextComment` | 批注文字 |
| `DrawTable` | 绘制表格 |  |  |

## 缩放与裁剪 · 19

| 文件名 | 用途 | 文件名 | 用途 |
| --- | --- | --- | --- |
| `ResizeN` | 向上缩放 | `Crop` | 自由裁剪 |
| `ResizeNE` | 向右上缩放 | `CropN` | 向上裁剪 |
| `ResizeE` | 向右缩放 | `CropNE` | 向右上裁剪 |
| `ResizeSE` | 向右下缩放 | `CropE` | 向右裁剪 |
| `ResizeS` | 向下缩放 | `CropSE` | 向右下裁剪 |
| `ResizeSW` | 向左下缩放 | `CropS` | 向下裁剪 |
| `ResizeW` | 向左缩放 | `CropSW` | 向左下裁剪 |
| `ResizeNW` | 向左上缩放 | `CropW` | 向左裁剪 |
| `RotateCW` | 顺时针旋转 | `CropNW` | 向左上裁剪 |
| `RotateCCW` | 逆时针旋转 |  |  |

## 平移与导航 · 16

| 文件名 | 用途 | 文件名 | 用途 |
| --- | --- | --- | --- |
| `AllScroll` | 全向自动滚动 | `PanSW` | 向左下平移 |
| `ScrollNS` | 垂直自动滚动 | `PanW` | 向左平移 |
| `ScrollWE` | 水平自动滚动 | `PanNW` | 向左上平移 |
| `PanN` | 向上平移 | `ZoomArea` | 框选放大区域 |
| `PanNE` | 向右上平移 | `ZoomFit` | 适合窗口 |
| `PanE` | 向右平移 | `ZoomActual` | 还原实际大小 |
| `PanSE` | 向右下平移 | `SkewX` | 水平斜切 |
| `PanS` | 向下平移 | `SkewY` | 垂直斜切 |
