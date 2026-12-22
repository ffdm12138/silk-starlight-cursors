'use strict';
// Application-specific tools. These never become registry value names.
// Each entry has an asset ID, a full label and a short label for small screens.
const compass=['N','NE','E','SE','S','SW','W','NW'];
const directions=['上','右上','右','右下','下','左下','左','左上'];
const directional=(key,action)=>compass.map((d,i)=>[key+d,'向'+directions[i]+action,directions[i]+action]);
const extraGroups=[
 {id:'point',name:'指向与拖放',items:[
  ['ArrowCrosshair','箭头点准星','点准星'],
  ['ArrowPrecision','箭头带精确选择','附准星'],
  ['ArrowMove','箭头带四向移动','对象移动'],
  ['HandCrosshair','手指点准星','手形准星'],
  ['ArrowClick','单击箭头','单击'],
  ['ArrowCopy','拖动复制','拖动复制'],
  ['ArrowAlias','创建快捷方式','快捷方式'],
  ['ArrowNoDrop','禁止放置','禁止放置'],
  ['ContextMenu','上下文菜单','菜单'],
  ['ArrowSelect','拖动框选','框选'],
  ['ArrowText','箭头带文本选择','指向文字'],
  ['ArrowLink','跟随超链接','超链接'],
  ['ArrowRotate','箭头带旋转','对象旋转'],
  ['ArrowMirror','右向选择箭头','右向箭头'],
  ['Grab','张手抓取','可抓取'],
  ['Grabbing','握住拖动','抓取中'],
  ['HandClick','手形单击','手形单击'],
  ['HandPlus','手形添加','手形添加'],
  ['HandMinus','手形移除','手形移除']
 ]},
 {id:'slides',name:'演示与绘图',items:[
  ['LaserPointer','演示激光笔','激光笔'],
  ['Spotlight','演示聚光灯','聚光灯'],
  ['Pencil','铅笔绘制','铅笔'],
  ['Highlighter','荧光标记','荧光笔'],
  ['Brush','画笔绘制','画笔'],
  ['Eraser','橡皮擦','橡皮擦'],
  ['Eyedropper','吸管取色','取色'],
  ['FormatPainter','格式刷','格式刷'],
  ['PaintBucket','填充颜色','填充'],
  ['PenCrosshair','准星钢笔','钢笔定位'],
  ['Lasso','自由套索选择','套索'],
  ['DrawShape','插入图形','插入图形'],
  ['DrawTextBox','绘制文本框','文本框'],
  ['Connector','绘制连接线','连接线'],
  ['EditPoints','编辑曲线顶点','编辑顶点'],
  ['AddPoint','添加顶点','添加顶点'],
  ['DeletePoint','删除顶点','删除顶点'],
  ['Measure','测量距离','测量'],
  ['Comment','插入批注','批注']
 ]},
 {id:'office',name:'表格与文字',items:[
  ['Cell','单元格选择','单元格'],
  ['FillHandle','自动填充柄','填充柄'],
  ['RowSelect','选择整行','选中行'],
  ['ColumnSelect','选择整列','选中列'],
  ['TableSelect','选择整表','选中表格'],
  ['RowResize','调整行高','行高'],
  ['ColResize','调整列宽','列宽'],
  ['InsertRow','插入行','插入行'],
  ['InsertColumn','插入列','插入列'],
  ['DrawTable','绘制表格','绘制表格'],
  ['TableEraser','擦除表格线','擦除表格'],
  ['VerticalText','竖排文本选择','竖排文本'],
  ['TextLTR','从左向右输入','从左向右'],
  ['TextRTL','从右向左输入','从右向左'],
  ['TextCopy','复制文字','复制文字'],
  ['TextMove','移动文字','移动文字'],
  ['TextLink','文本超链接','文字链接'],
  ['TextAdd','添加插入点','多光标'],
  ['TextComment','批注文字','文字批注']
 ]},
 {id:'transform',name:'缩放与裁剪',items:[
  ...directional('Resize','缩放'),
  ['RotateCW','顺时针旋转','顺时针'],
  ['RotateCCW','逆时针旋转','逆时针'],
  ['Crop','自由裁剪','裁剪'],
  ...directional('Crop','裁剪')
 ]},
 {id:'pan',name:'平移与导航',items:[
  ['AllScroll','全向自动滚动','全向滚动'],
  ['ScrollNS','垂直自动滚动','垂直滚动'],
  ['ScrollWE','水平自动滚动','水平滚动'],
  ...directional('Pan','平移'),
  ['ZoomArea','框选放大区域','区域放大'],
  ['ZoomFit','适合窗口','适合窗口'],
  ['ZoomActual','还原实际大小','原始比例'],
  ['SkewX','水平斜切','水平斜切'],
  ['SkewY','垂直斜切','垂直斜切']
 ]}
];
const extras=extraGroups.flatMap(g=>g.items.map(([id,name,short])=>({id,name,short,group:g.id})));
const extraRoles=extras.map(x=>x.id);
const extraById=new Map(extras.map(x=>[x.id,x]));
const extraPalettes=[
 {id:'Jade',name:'青绿',theme:'Firefly-Pure',slots:['01','02','03']},
 {id:'Rose',name:'粉紫',theme:'Cyrene-Pure',slots:['04','05','06']},
 {id:'Frost',name:'冰蓝',theme:'Frost-Pure',slots:['07','08']}
];
const paletteFor=id=>extraPalettes.find(p=>id.startsWith(p.theme.split('-')[0]));
// CSS UI keywords that have a visible shape. "auto" and "none" remain native.
const cssRoles={
 default:'Arrow','context-menu':'ContextMenu',help:'Help',pointer:'Hand',progress:'AppStarting',wait:'Wait',
 cell:'Cell',crosshair:'Crosshair',text:'IBeam','vertical-text':'VerticalText',
 alias:'ArrowAlias',copy:'ArrowCopy',move:'SizeAll','no-drop':'ArrowNoDrop','not-allowed':'No',
 grab:'Grab',grabbing:'Grabbing',
 ...Object.fromEntries(compass.map(d=>[d.toLowerCase()+'-resize','Resize'+d])),
 'ew-resize':'SizeWE','ns-resize':'SizeNS','nesw-resize':'SizeNESW','nwse-resize':'SizeNWSE',
 'col-resize':'ColResize','row-resize':'RowResize','all-scroll':'AllScroll','zoom-in':'ZoomIn','zoom-out':'ZoomOut'
};
module.exports={compass,extraGroups,extras,extraRoles,extraById,extraPalettes,paletteFor,cssRoles};
