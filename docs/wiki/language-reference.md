# 语言参考

这是 EZP v0.1 的速查。**完整语义以 [SPEC.md](../../SPEC.md) 为准**；本页只覆盖实现已支持的部分，不描述未实现的能力。

## 1 词法

| 项 | 规则 |
| --- | --- |
| 编码 | UTF-8，允许 BOM |
| 语句分隔 | 换行或 `;`；行尾 `\` 续行 |
| 注释 | `// 行注释`、`/* 块注释 */`（可跨行） |
| 标识符 | `[A-Za-z_][A-Za-z0-9_]*`，或单个希腊字母/带撇号后缀：`A`、`O1`、`Γ`、`α`、`A′` |
| 数字 | `-?[0-9]+(\.[0-9]+)?`，不支持科学计数法 |
| 角度 | 数字 + 可选 `°` / `deg` / `rad`，默认度 |
| 颜色 | `#RRGGBB`、`rgb(r,g,b)`、`rgba(r,g,b,a)`、命名色 |
| 字符串 | `"..."`，仅用于标签文本 |
| 关键字 | 全小写 ASCII，大小写敏感（`Mid(...)` 非法） |

规范允许第一行写版本声明 `#!ezp 0.1`；当前原型尚未解析这一行，写出来会得到 `E1001`（详见 [边界与路线图 §4](scope-and-roadmap.md#4-尚未实现但规范内已有描述)）。`#` 不引导注释。

## 2 语句类别

| 类别 | 形式 | 例 |
| --- | --- | --- |
| C 构造 | `<构造器> <名字> [(顶点)] [on <曲线>] [: <约束列表>]` | `triangle ABC: AB=6, ∠A=60°` |
| D 派生 | `<名字> = <表达式>` | `D = mid(B, C)` |
| M 标注 | `mark ...` / `label ...` | `mark right_angle at A` |
| S 样式 | `style <对象>: <属性>` | `style AC: #1233FF, width 2` |
| T 变换 | `rotate` / `reflect` / `translate` / `scale` | `rotate ABC by 10° about A` |
| V 视图 | `view: <属性>` | `view: window x -1..5, y -1..4` |
| X 独立约束 | `<约束>` | `AB perpendicular CD` |

## 3 名字、顺序与依赖

- **禁止前向引用**：`D = mid(B, C)` 之前 B、C 必须已经存在。
- **构造器可以复用已存在的点**：`equilateral_triangle ADE` 中的 A 若已是点，则直接共用（手拉手模型依赖这一条）；已存在但不是点则报 `E3101`。
- **数据是一张有向无环图（DAG）**：引用即建边，变换与约束自动传播到下游；循环依赖报 `E3001`。
- **点集闭包**：任意两个已存在的点 `X`、`Y` 自动构成线段 `XY`，无需声明即可被 `mark`、`style`、`rotate` 等引用；不被引用时不绘制。
- **边闭包**：多边形（含三角形）的边自动存在并绘制。

## 4 构造语句

```
<构造器> <名字> [ "(" 顶点列表 ")" ] [ "on" 曲线 ] [ ":" 约束列表 ]
```

| 构造器 | 括号含义 | 例 |
| --- | --- | --- |
| `triangle ABC` | — | `triangle ABC: AB=6, AC=5, ∠A=60°` |
| `right_triangle ABC(A)` | 直角顶点 | `right_triangle ABC(A): AB=4, AC=3` |
| `isosceles_triangle ABC(A)` | 顶角顶点 | `isosceles_triangle ABC(A): AB=AC=5, BC=6` |
| `equilateral_triangle ABC` | — | `equilateral_triangle ABC: AB=3` |
| `rectangle ABCD` | — | `rectangle ABCD: AB=6, BC=4` |
| `square ABCD` | — | `square ABCD: AB=4` |
| `parallelogram ABCD` | — | `parallelogram ABCD: AB=5, AD=3, ∠A=50°` |
| `rhombus ABCD` | — | `rhombus ABCD: AB=4, ∠A=60°` |
| `trapezoid ABCD(AB)` | 其中一条平行边 | `trapezoid ABCD(AB): AB=8, CD=4, BC=3` |
| `regular_polygon ABCDE` | — | `regular_polygon ABCDE: AB=3` |
| `circle Γ(O)` | 圆心 | `circle Γ(O): r=3` 或 `circle Γ(O, A)` |
| `point P` | — | `point P: x=1, y=2` / `point P on Γ` |
| `segment AB` / `line AB` / `ray AB` | 主方向 | `segment AD` |
| `arc a(O, A, B)` | 圆心、起点、终点 | `arc a(O, A, B)` |

构造器自带的性质（直角、等边、平行等）**不得重复声明**，重复即 `E4102`；约束不足时按规范默认规则摆放（最早的边接近水平、顶点序列逆时针），仅给出 `W7001` 提示。

## 5 派生语句

| 写法 | 结果 | 说明 |
| --- | --- | --- |
| `mid(A, B)` / `mid(AB)` | 点 | 中点 |
| `foot(A->BC)` | 点 | A 到直线 BC 的垂足，允许落在延长线 |
| `bisect(A)` | 射线 | A 处内角平分线；多义时报 `E3201`，改写成 `bisect(A in ABC)` |
| `perp_bisector(AB)` | 直线 | 中垂线 |
| `meet(a, b)` / `a meet b` | 点 | 求交，尊重有界性 |
| `tangent_at(P, Γ)` | 直线 | 过圆上点 P 的切线 |
| `parallel(P, AB)` | 直线 | 过 P 平行于 AB |
| `perpendicular(P, AB)` | 直线 | 过 P 垂直于 AB |
| `centroid(ABC)` | 点 | 重心 |
| `incenter(ABC)` | 点 | 内心 |
| `circumcenter(ABC)` | 点 | 外心 |
| `orthocenter(ABC)` | 点 | 垂心 |
| `ratio(A, B, t)` | 点 | 分点，使 `AP:PB = t:(1-t)` |

表达式优先级（高到低）：括号 → 函数调用 → 一元负号 → `meet`（左结合）→ `* /` → `+ -`。标量函数：`abs` `sqrt` `pi`（或 `π`）`deg` `rad`。

## 6 独立约束

```
AB=4            AB=CD            AB=AC=5
∠A=60°          ∠ABC=30
AB parallel CD  AB perpendicular CD
AB horizontal   AB vertical
P on Γ
x=1  y=2        r=3
```

- `x`、`y` 仅 `point` 可用，`r` 仅 `circle` 可用。
- 角度默认度，`∠A=1.047rad` 显式声明弧度。

### 上下文多义

同一个记号 `BC` 按位置解释，实现不得自行发明规则：

| 位置 | 解释 | 例 |
| --- | --- | --- |
| 长度/标量 | `\|BC\|` | `AB=4`、`AB=CD` |
| 曲线位置（`meet`、`foot`、`on`、`style`） | 线段 | `bisect(A) meet BC` |
| 图形位置（`rotate`、`fill`、`centroid`） | 点集/多边形 | `rotate ABC by 10° about A` |
| 需要无限直线 | 显式 `line BC` | `meet(line BC, CD)` |

两字母前缀**永远**是线段，三字母及以上**永远**是点集，需要射线写 `ray XY`。

### meet 的有界性

- `Segment meet X`：只在线段范围内相交，落在线段外报 `E4201`；
- `Ray meet X`：只在射线方向上相交；
- `Line meet X`：无限延伸。

想“延长后相交”就写 `meet(line AB, CD)`——这是 v0.1 唯一的有界性开关。

## 7 变换

```ezp
rotate    ABC by 10° about A            // 原地：ABC 被改写，下游自动跟随
rotate    ABC by 10° clock_w about A    // 顺时针
rotate    ABC by 90° about A into A′B′C′ // 副本：原图保留
reflect   ABC across l
translate ABC by (2,1)
scale     ABC by 2 about A
```

- 正值 = 逆时针；`clock_w` 等价于负角度。
- 旋转/缩放中心**必须**显式给出，缺失报 `E2101`。
- 省略 `into` 是原地变换，写出 `into` 生成新点序列。

## 8 标注

```ezp
mark right_angle at A                 // A 处的直角小方块
mark right_angle at A between OA, AC  // 显式指定两条边
mark equal AB, CD                     // 等长刻度，自动分配 1/2/3 道
mark equal ∠B, ∠C                     // 等角弧，自动分配单/双弧
mark angle ∠A                         // 角度弧
mark angle ∠A, 60°                    // 带数值
mark length AB, "4"                   // 边长文本
mark midpoint of AB                   // 中点小斜杠
label P "外心 O"                      // 覆盖默认点名
label P at right                      // 标签方位：top/bottom/left/right 或角度
```

规则：

- `mark right_angle at X` 只在 X 处**已绘制的线段**里找互成直角的边对；候选不唯一时报 `E3201`，要求改用 `between`。
- 同一条 `mark equal` 内的对象共享一个记号等级；不同语句递增。
- 标注只影响渲染，**不改变几何解**。

## 9 样式与视图

```ezp
style AC: #1233FF, width 2
style ABC: fill rgba(18,51,255,0.06)
style D: hidden
view: fit
view: window x -1..5, y -1..4
view: scale 40
view: grid on
view: axes on
```

| 属性 | 取值 | 默认 |
| --- | --- | --- |
| `color` | 命名色 / `#RRGGBB` / `rgb()` / `rgba()` | 黑 |
| `width` | 数值（px） | 1.2 |
| `dash` | `solid` `dashed` `dotted` `dashdot` | solid |
| `opacity` | 0..1 | 1 |
| `fill` | 颜色 | 无 |
| `hidden` | 无值 | — |
| `point_size` | 数值（px） | 3.5 |

- 命名色最小集：`black white red orange yellow green cyan blue purple brown gray lightblue lightgray`。
- 属性单独出现的一个颜色字面量等价于 `color`：`style AC: #1233FF, width 2`。
- 默认视图是 `fit`（包围盒 + 8% 内边距），网格与坐标轴隐藏；坐标系为数学坐标（x 向右、y 向上），渲染时翻转为屏幕坐标。
- 样式与视图只影响渲染，**不得**影响几何解与确定性。

## 10 错误码

| 代码 | 级别 | 含义 |
| --- | --- | --- |
| `E1001` | error | 非法字符 |
| `E1002` | error | 未闭合的字符串 / 注释 |
| `E2001` | error | 语法错误（意外的记号） |
| `E2101` | error | 缺少必需参数（如 `rotate` 缺少 `about`） |
| `E3001` | error | 循环依赖 |
| `E3002` | error | 名字重复定义 |
| `E3003` | error | 引用未定义的名字 |
| `E3101` | error | 类型不匹配 |
| `E3201` | error | 顶点归属/直角边对歧义 |
| `E4101` | error | 约束矛盾（过定） |
| `E4102` | error | 冗余约束（与构造器隐含性质重复） |
| `E4201` | error | 无交点（受有界性限制） |
| `E4202` | error | 平行/相切导致交点在无穷远 |
| `E4301` | error | 几何退化（共线、零长、半径为零） |
| `W7001` | warning | 约束不足，已按默认规则摆放 |
| `W7101` | warning | 标注可能重叠（仅提示） |

出现 `error` 时**不输出图形**——v0.1 没有“尽力渲染”模式。多个错误会一次报完，同时给出 `行:列`。

当前原型会主动发出的码：`E1001` `E1002` `E2001` `E2101` `E3002` `E3003` `E3101` `E3201` `E4101` `E4201` `E4202` `E4301` `W7001`。

`E3001`（循环依赖）在禁止前向引用的前提下不可达；`E4102`（冗余约束）与 `W7101`（标注重叠）虽有定义，但当前实现尚未检测——它们仍属于规范要求，见 [边界与路线图 §4](scope-and-roadmap.md#4-尚未实现但规范内已有描述)。
