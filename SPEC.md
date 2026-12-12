# EZPencil 语言规范 v0.1

| 项目 | 值 |
|---|---|
| 规范版本 | 0.1.0（草案 / Draft） |
| 状态 | 可实施：满足本规范即视为 v0.1 一致性实现 |
| 语言名 | EZPencil DSL，简称 EZP |
| 源文件扩展名 | `.ezp` |
| 代码块标识 | 围栏语言标识 `ezp` |
| 参考实现 | 尚未存在（本文件为唯一权威） |

本规范使用 RFC 2119 的规范性用语：**必须（MUST）**、**不得（MUST NOT）**、**应当（SHOULD）**、**可以（MAY）**。

---

## 0. 适用范围

EZP 用于**用文本描述平面几何作图**，面向四类消费者：

1. 人（教师、学生、作者）——写起来像抄题干，而不是像写程序；
2. 渲染器——输出静态矢量图（卷面、教辅、博客）；
3. 交互查看器——允许拖动自由点，整幅图按约束实时重算；
4. 语言模型——作为"几何意图"的中间表示，数值计算全部交给求解器。

v0.1 只覆盖**二维欧氏平面几何**。明确**不包含**（见 §13）：函数图像、参数曲线、不等式区域、三维、动画关键帧、宏与自定义函数、坐标系变换矩阵。

---

## 1. 设计原则

这四条原则是判断"某个语法该不该这样写"的最高裁决依据，优先级高于任何便利性。

- **P1 声明式优先**：描述**几何关系**，不描述绘制动作。用户不说"从 (0,0) 画线到 (3,4)"，只说 `AB=5`。
- **P2 语义级原语**：原语的粒度对齐"数学概念"（中点、垂足、角平分线），而不是"绘图操作"（移笔、连线、旋转坐标系）。
- **P3 单一真源**：一条语句只表达一件事；同一几何事实不得要求用户在两处重复声明。
- **P4 可预测**：同一份源码在任意实现、任意时刻必须产生同一张图（§7.3 确定性）。位置不因无关改动而跳变（§7.4 稳定性）。

派生原则：

- **P5 静态优先，交互渐进**：默认产物是一张合格的可印刷图；可拖动是增强，不是前提。
- **P6 关键字用 ASCII**：便于键盘输入、代码块高亮、LLM 稳定生成。标识符与文本标签可以用 Unicode（`Γ`、`α`、`A′`、中文）。

---

## 2. 词法

### 2.1 源文件

- 必须为 UTF-8，允许 BOM。
- 语句以**换行**或 `;` 分隔。连续多行可以用行尾 `\` 续行。
- 空行与仅含注释的行被忽略。

### 2.2 注释

```ezp
// 行注释，至行尾
/* 块注释，
   可以跨行 */
```

### 2.3 记号

| 记号 | 形式 | 说明 |
|---|---|---|
| 标识符 | `[A-Za-z_][A-Za-z0-9_]*` 或单个希腊字母 / 带撇号后缀 | `A`、`O1`、`Γ`、`α`、`A′`、`B1` |
| 数字 | `-?[0-9]+(\.[0-9]+)?` | 不支持科学计数法 |
| 角度 | 数字 + 可选单位 `°` / `deg` / `rad` | 默认单位为**度** |
| 颜色 | `#RRGGBB`、`rgb(r,g,b)`、`rgba(r,g,b,a)`、命名色 | 命名色见 §10.2 |
| 字符串 | `"..."` | 仅用于标签文本 |
| 标点 | `= ( ) [ ] , : ; . -> ° ∠ ∥ ⊥` | |
| 关键字 | 全小写 ASCII（§3.4 有完整列表） | 大小写敏感 |

- 关键字**必须**全小写。`Mid(...)` 是非法调用。
- 单字母大写标识符（`A`…`Z`、`Γ`、`α` 等）**应当**用于几何对象，这是惯例而非强制。
- 顶点名一旦被 `ABC` 这类序列引用，就按 §4.3 的规则解析。

### 2.4 保留字

以下为 v0.1 保留字，用户**不得**用作对象名：

```
triangle right_triangle isosceles_triangle equilateral_triangle
rectangle square parallelogram rhombus trapezoid regular_polygon
circle point line ray segment arc
mid foot bisect meet tangent_at perp_bisector ratio
parallel perpendicular centroid
incenter circumcenter orthocenter
rotate reflect translate scale
mark style view label at between by about into on
horizontal vertical parallel perpendicular
right_angle equal length angle
color width dash opacity fill hidden point_size
x y r midpoint top bottom left right
solid dashed dotted dashdot on off in of into about across by between
fit window scale grid axes
clock_w counterclock_w
```

---

## 3. 程序结构

### 3.1 语句类别

程序是语句的有序序列。共七类语句：

| 类别 | 形式 | 作用 |
|---|---|---|
| C 构造 | `triangle ABC: AB=4` | 声明新对象及其约束 |
| D 派生 | `D = mid(B, C)` | 由已有对象定义新对象 |
| M 标注 | `mark right_angle at A` | 添加卷面记号 |
| S 样式 | `style AC: red` | 设置视觉属性 |
| T 变换 | `rotate ABC by 10° about A` | 改变或复制已有图形 |
| V 视图 | `view: grid off` | 画布与坐标系设置 |
| X 独立约束 | `AB perpendicular CD` | 对已存在对象追加约束 |

### 3.2 名字必须先定义

v0.1 **禁止**前向引用：`D = mid(B, C)` 之前 B、C 必须已存在。

唯一例外：构造语句的 `:` 约束列表**可以**引用该语句自身声明的顶点（`right_triangle ABC(A): AB=4` 中 `AB` 取自同句）。构造语句的约束列表**不得**引用其他语句尚未定义的名字。

### 3.3 数据的本质是依赖图

虽然用户按顺序书写（像抄题），引擎内部**必须**把每条语句视为有向无环图（DAG）的一个节点；引用即建边。因此：

- 后续的变换、约束会自动传播到所有下游对象（旋转 `ABC` 后，`mid(B,C)` 自动跟随）；
- 交互拖动时只重算受影响子图；
- 循环依赖**必须**报 `E3001`。

### 3.4 关键字全表

构造器：`triangle` `right_triangle` `isosceles_triangle` `equilateral_triangle` `rectangle` `square` `parallelogram` `rhombus` `trapezoid` `regular_polygon` `circle` `point` `line` `ray` `segment` `arc`

派生函数：`mid` `foot` `bisect` `meet`（中缀）`tangent_at` `parallel` `perpendicular` `centroid` `incenter` `circumcenter` `orthocenter` `perp_bisector` `ratio`

变换：`rotate` `reflect` `translate` `scale`

标注：`mark` `right_angle` `equal` `length` `angle` `midpoint` `label`

样式属性：`color` `width` `dash` `opacity` `fill` `hidden` `point_size`

约束关系：`parallel` `perpendicular` `horizontal` `vertical` `on`

视图：`view` `fit` `window` `scale` `grid` `axes`

---

## 4. 类型系统

### 4.1 名义类型

| 类型 | 由谁产生 | 例子 |
|---|---|---|
| `Point` | `point`、构造器顶点、派生函数 | `A` |
| `Segment` | 两点的隐式引用、`segment AB` | `AB` |
| `Line` | `line AB`、`parallel(P, AB)` | `line AB` |
| `Ray` | `ray AB`、`bisect(A)` | `bisect(A)` |
| `Polygon` | `triangle`、`square`… | `ABC`、`ABCD` |
| `Circle` | `circle` | `Γ` |
| `Scalar` | 长度、角度、坐标 | `4`、`60°` |
| `Color` | 颜色字面量 | `#1233FF` |

### 4.2 点集是核心

除 `Point` 与 `Scalar` 外，其余几何类型本质上都是**被命名的点集**：

- `Segment` = {A, B} 加直线段语义；
- `Polygon` = {A, B, C} 加顺序语义（顺序决定内部与朝向）；
- `Circle` = 圆心 + 半径。

推论（规范性）：凡接受"图形"的算子（`rotate`、`fill`、`style`、`meet`）作用于**任何点集**，`rotate` 无需知道 `ABC` 是否为直角三角形。**类型只出现在构造器**，用于校验约束自洽性与自动添加记号（§9）。

### 4.3 上下文多义规则（重要）

同一个记号 `BC` 在不同位置解释为不同类型。这是本语言"简洁感"的来源，**必须**按以下顺序判定，实现不得自行发明规则：

| 上下文 | `BC` 解释为 | 例 |
|---|---|---|
| 长度/标量位置（`=` 左侧、`mark length`、比例） | 标量 `\|BC\|` | `AB=4`、`AB=CD` |
| 曲线位置（`meet`、`foot`、`on`、`style`、`color`） | **线段** `Segment` | `bisect(A) meet BC` |
| 图形位置（`rotate`、`fill`、`centroid`） | 点集/多边形 | `rotate ABC by 10° about A` |
| 需要无限直线时 | 显式写 `line BC` | `meet(line BC, CD)`、`meet(line BC, line CD)` |

- 两字母前缀**永远**是线段，不得解释为退化的二点多边形。
- 三字母及以上**永远**是点集（多边形）。
- 需要射线写 `ray XY`。

**点集闭包（规范性）**：任意两个已存在的点 `X`、`Y` 自动构成线段 `XY`，无需声明即可被任意语句引用。由此 `mark equal BD, DC`（D 是 BC 中点）合法。该隐式线段仅在被"可见位置"引用（`mark`、`style`、`rotate`）时被绘制；不被引用时既不绘制也不影响解。

**边闭包**：由构造器创建的多边形（含三角形），其边 `AB`、`BC`、`CA` 自动存在并被绘制。

### 4.4 `meet` 的有界性

`meet` **必须**尊重操作数的有界性：

- `Segment meet X`：仅在线段范围内相交，交点在延长线上**必须**报 `E4201`；
- `Ray meet X`：仅在射线方向上相交；
- `Line meet X`：无限延伸。

想"延长后相交"，写 `meet(line AB, CD)`。这是 v0.1 唯一的有界性开关，不引入 `extend` 关键字。

---

## 5. 构造语句（C）

### 5.1 语法

```
<构造器> <名字> [ "(" <特殊顶点列表> ")" ] [ "on" <曲线> ] [ ":" <约束列表> ]
```

- 括号内的名字在各类构造器中语义不同，见下表"括号含义"。
- 冒号后为逗号分隔的约束列表，顺序无关，求解器同时处理。
- 顶点名若**已作为点存在**，构造器**必须**复用该点（不重复声明），用于共顶点作图（例：手拉手模型中两个等边三角形共用顶点 A）；名字已存在但不是点时**必须**报 `E3101`。

### 5.2 构造器表

| 构造器 | 括号含义 | 必须给出的约束 | 例 |
|---|---|---|---|
| `triangle ABC` | — | 不足以确定时用默认摆放（§7.4） | `triangle ABC: AB=6, AC=5, ∠A=60°` |
| `right_triangle ABC(A)` | 直角顶点 | 两条直角边 | `right_triangle ABC(A): AB=4, AC=3` |
| `isosceles_triangle ABC(A)` | 顶角顶点 | 腰长或底角 | `isosceles_triangle ABC(A): AB=AC=5, BC=6` |
| `equilateral_triangle ABC` | — | 边长 | `equilateral_triangle ABC: AB=5` |
| `rectangle ABCD` | — | 两邻边 | `rectangle ABCD: AB=6, BC=4` |
| `square ABCD` | — | 边长 | `square ABCD: AB=4` |
| `parallelogram ABCD` | — | 邻边 + 夹角 | `parallelogram ABCD: AB=5, AD=3, ∠A=50°` |
| `rhombus ABCD` | — | 边长 + 一角 | `rhombus ABCD: AB=4, ∠A=60°` |
| `trapezoid ABCD(AB)` | 平行边之一 | 平行边 + 高/腰 | `trapezoid ABCD(AB): AB=8, CD=4, BC=3`（隐含 `AB parallel CD`） |
| `regular_polygon ABCDE` | — | 边长或外接圆 | `regular_polygon ABCDE: AB=3` |
| `circle Γ(O)` | 圆心 | 半径或过点 | `circle Γ(O): r=3` / `circle Γ(O, A)` |
| `point P` | — | 位置（可省，省则自由可拖） | `point P: x=1, y=2` |
| `segment AB` / `line AB` / `ray AB` | 主方向 | 显式绘制非多边形边（仅在 `mark`/`style` 中引用亦可绘制） | `segment AD` |
| `arc a(O, A, B)` | 圆心、起点、终点 | 三点 | `arc a(O, A, B)` 圆 O 上从 A 到 B 的劣弧 |

- 直角、等边、平行等**类型自带**的性质由构造器隐含，用户**不得**重复声明，重复声明**必须**报 `E4102`（过约束）。
- `circle Γ(O, A)` 表示以 O 为心、过 A 的圆；两者只能取其一。

### 5.3 约束语法

| 约束 | 含义 | 例 |
|---|---|---|
| `XY = 数值` | 边长 | `AB=4` |
| `XY = UV` | 等长 | `AB=CD` |
| `AB = AC = 5` | 链式等长（允许） | `AB=AC=5` |
| `∠X = 角度` | 顶点 x 处内角 | `∠A=60°` |
| `∠XYZ = 角度` | 三字母角 | `∠ABC=30` |
| `XY parallel UV` | 平行 | |
| `XY perpendicular UV` | 垂直 | |
| `XY horizontal` / `XY vertical` | 姿态约束 | `AB horizontal` |
| `P on <曲线>` | 点在线/圆上 | `point P on Γ` |
| `x = 数值` / `y = 数值` | 仅 `point` 可用 | |
| `r = 数值` | 仅 `circle` 可用 | `circle Γ(O): r=3` |

角度单位默认**度**，`rad` 显式声明弧度：`∠A=1.047rad`。

### 5.4 例（用户原始草案的形式化）

```ezp
right_triangle ABC(A): AB=4, AC=3, AB horizontal
```

约束计数：3 个点共 6 个坐标自由度；约束为 `∠A=90°`（构造器隐含）、`AB=4`、`AC=3`、`AB horizontal` 共 4 个 → 余 2 个自由度，恰为整体平移，由 §7.4 锚定规则消费。剩下的"C 在 AB 哪一侧"是离散二分支，不是自由度，由 §7.3 的规范性准则固定，用户无需声明。

`AB horizontal` 并非必需，仅用于固定姿态；省略时按 §7.4 取"最早的边接近水平"。

---

## 6. 派生语句（D）

### 6.1 语法

```
<名字> "=" <表达式>
```

### 6.2 派生函数表

| 签名 | 结果 | 语义 |
|---|---|---|
| `mid(A, B)` / `mid(AB)` | Point | 中点 |
| `foot(P->obj)` | Point | P 到 obj 的垂足（见下） |
| `bisect(A)` | Ray | A 处内角平分线（射线） |
| `perp_bisector(AB)` | Line | 线段 AB 的中垂线 |
| `meet(a, b)` / `a meet b` | Point | 求交（§4.4） |
| `tangent_at(P, Γ)` | Line | 过圆上点 P 的切线 |
| `parallel(P, AB)` | Line | 过 P 平行于 AB 的直线 |
| `perpendicular(P, AB)` | Line | 过 P 垂直于 AB 的直线 |
| `centroid(ABC)` | Point | 重心 |
| `incenter(ABC)` | Point | 内心 |
| `circumcenter(ABC)` | Point | 外心 |
| `orthocenter(ABC)` | Point | 垂心 |
| `ratio(A, B, t)` | Point | 分点，使 `AP:PB = t:(1-t)` |

### 6.3 `foot` 的专用语法

`foot` 是唯一使用 `->` 的算子，`->` **不得**出现在其他位置：

```ezp
E = foot(A->BC)      // A 到直线 BC 的垂足，落在 BC 上时 E 在段内
```

- `->` 是"落到"的方向隐喻，不是通用运算符。
- obj 视为**承载直线**（无限延伸），即垂足可以落在 BC 的延长线上——这符合"作高"的几何含义，且与 `meet` 的有界性规则不冲突（`foot` 不是求交）。
- 若需强制落在段内，后续用 `E on BC` 追加上界约束；此时"垂足条件 + 落在段内"共同求解，几何上无解时报 `E4101`。

### 6.4 `bisect` 的顶点消歧

`bisect(A)` 在 A 是所有已知多边形顶点时可能有歧义。

- 若 A 唯一属于某多边形 → 取该多边形在 A 处的内角；
- 若 A 属于多个多边形 → **必须**报 `E3201 AMBIGUOUS_VERTEX`，用户改写为 `bisect(A in ABC)`。

### 6.5 表达式与优先级

由高到低：

1. 括号 `( )`
2. 函数调用 `f(...)`
3. 一元负号
4. `meet`
5. 标量四则运算 `* /`、`+ -`（仅标量上下文）
6. 比较（保留，v0.1 未使用）

`meet` 左结合：`a meet b meet c` 等价于 `(a meet b) meet c`。

标量函数（v0.1 最小集）：`abs` `sqrt` `pi` `deg` `rad`。`pi` 为常量，不是函数。可用 `π` 代替 `pi`。

---

## 7. 求值模型

### 7.1 求解顺序

引擎**必须**：

1. 解析为 DAG；
2. 拓扑排序；
3. 逐节点求值：先按"顺序构造"（可闭式求解的节点直接算出），无法闭式求解的耦合约束组成约束块，交给数值求解器（推荐 Levenberg–Marquardt）；
4. 全部求解完成后才进行渲染。

### 7.2 自由度与三类约束状态

对当前约束系统计算自由度 `DOF = 2n - rank(J)`：

| 状态 | 判定 | 处理 |
|---|---|---|
| 良定 | `DOF = 0`（或在允许的刚体自由度内） | 正常渲染 |
| 欠定 | 剩余自由度仅为刚体运动 | 锚定（§7.4） |
| 欠定过多 | 剩余自由度 > 3 且有对象位置不明 | 警告 `W7001`，按默认规则摆放 |
| 过定/矛盾 | 残差 > 容差 | 错误 `E4101`，并报告冲突约束对 |

### 7.3 确定性

- 相同源码 + 相同实现版本**必须**产生逐像素等价的输出（浮点舍入到 1e-9 后比较）。
- 不得依赖迭代初值的随机性；初值**必须**由确定的启发式给出。
- 分支歧义（如"两解"）**必须**由规范化的几何准则消除（例如：顶点序列逆时针、可选择点时取角度最小者），不得留给实现随意选择。
- 遇多解必须能复现：同一输入总选同一支。

### 7.4 锚定与稳定性

初次求值（无历史）：

1. 允许的刚体自由度由**规范朝向**锁定：`AB horizontal` 之类约束优先；否则令编号最早的非退化边接近水平；
2. 将整体包围盒按 §10.1 内边距平移入画布；
3. 反射分支取"顶点序列逆时针"。

再次求值（编辑或拖动）：**必须**以上一次解为初值（warm start）。因此：

- 修改无关语句**不得**导致图形跳变；
- 拖动只重算受影响子图，且偏移量随解连续变化。

**拖动语义（L2）**：拖动点 P 等价于临时追加约束 `P = (光标坐标)` 后重解整个约束系统，再移除该约束。因此拖动任何一个仍有自由度的点都可整体带动图形；拖动过程中解沿连续支移动，跨过奇异位形时报 `E4301` 并保持上一帧。

### 7.5 数值容差

- 求解器收敛：残差 < `1e-9`（长度按画布单位归一后）。
- 几何判定（点在线上、相切、共线）：`1e-7` 相对容差。
- 渲染量化：坐标保留 3 位小数。
- 退化（三点共线致三角形成立失败）**必须**报 `E4301 DEGENERATE`，不得静默产图。

---

## 8. 变换语句（T）

### 8.1 语法

```
rotate    <图形> by <角度> about <点> [ into <新名> ]
reflect   <图形> across <线> [ into <新名> ]
translate <图形> by <向量> [ into <新名> ]
scale     <图形> by <系数> about <点> [ into <新名> ]
```

- **省略 `into` = 原地变换**：被引用对象的坐标被改写，其下游（派生点、标注）自动跟随。这是几何题的常见写法（"把 △ABC 绕 A 顺时针转 10°"）。
- **写出 `into` = 派生副本**：新建 `A′`…`C′`（或调用者指定的名字），原图形保留。

```ezp
rotate ABC by 10° about A              // 原地
rotate ABC by 10° about A into A′B′C′  // 副本
```

### 8.2 约束

- 旋转中心/缩放中心**必须**显式给出，不得默认原点。缺失时**必须**报 `E2101`。
- `by 10°`：正值 = **逆时针**（数学正方向）。顺时针用负值或 `clock_w`：
  `rotate ABC by 10° clock_w about A` 与 `rotate ABC by -10° about A` 等价。
- `into` 的名字必须是形如 `A′B′C′` 的点序列，或单个点（点对象变换）。

---

## 9. 标注语句（M）

标注是"卷面感"的主要来源，v0.1 必须实现以下最小集。

```ezp
mark right_angle at A                 // 直角小方块；A 处必须恰有两条线段
mark right_angle at A between OA, AC  // 显式指定两条边
mark equal AB, CD                     // 同组等长记号（自动分配 1/2/3 道刻度）
mark equal ∠B, ∠C                     // 同组等角记号（自动分配单/双弧）
mark angle ∠A                         // 角度弧
mark angle ∠A, 60°                    // 带角度值
mark length AB, "4"                   // 带长度文本
mark midpoint of AB                   // 中点记号(小斜杠)
label P "外心"                        // 文本标签覆盖默认点名
label P at right                      // 标签方位：top bottom left right 或角度
```

规则：

- `mark equal` 的参数**可以**混排线段与角：实现按类型分别分配刻度/弧线计数。
- `mark right_angle at X` 只在 X 处的**线段**（多边形边或已绘制的隐式线段）中寻找角，射线/直线不参与；候选不唯一时**必须**报 `E3201`，要求改用 `between`。
- 同一条 `mark equal` 语句内的对象共享同一记号等级；不同语句递增。
- `mark right_angle` 的标记尺寸取线宽的 2.5 倍，可用 `style` 覆盖。
- `mark` 只影响渲染，**不得**改变几何解。

---

## 10. 样式与视图

### 10.1 视图

```ezp
view: fit                      // 默认：自动适配包围盒 + 8% 内边距
view: window x -1..5, y -1..4  // 显式窗口（数学坐标，y 轴向上）
view: scale 40                 // 每单位 40 px，与 fit 互斥
view: grid off
view: axes off
```

- 默认视图：`fit`，坐标轴隐藏、网格隐藏。
- 坐标系**必须**为数学坐标：x 向右、y 向上；渲染时翻转为屏幕坐标（y 向下）。
- 画布宽高比由 `view` 决定；未指定时取 `4:3`。

### 10.2 样式

```ezp
style AC: #1233FF, width 2
style ABC: fill rgba(18,51,255,0.08), width 1.5
style D: hidden
```

属性表：

| 属性 | 取值 | 默认 |
|---|---|---|
| `color` | 命名色 / `#RRGGBB` | 黑 |
| `width` | 数值（px） | 1.2 |
| `dash` | `solid` `dashed` `dotted` `dashdot` | solid |
| `opacity` | 0..1 | 1 |
| `fill` | 颜色 | 无 |
| `hidden` | 无值 | — |
| `point_size` | 数值（px） | 3.5 |

命名色最小集（**必须**支持）：
`black white red orange yellow green cyan blue purple brown gray lightblue lightgray`

- 样式是**属性**，不是命令：后出现的同属性覆盖先出现的，与语句顺序无关的顺序敏感性**不得**存在（即：可以为已定义对象在任何位置改样式，但同一属性多次赋值时以最后一条为准）。
- `style_prop` 中**单独出现**的颜色字面量（含命名色、`#RRGGBB`、`rgb()`/`rgba()`）等价于 `color <该色>`，如 `style AC: #1233FF, width 2`。
- 样式**不得**影响几何解与确定性。

### 10.3 渲染默认值（规范性）

| 项 | 默认 |
|---|---|
| 点 | 实心圆点，直径 3.5 px，不标签（除顶点与命名点） |
| 顶点标签 | 显示，位置自动避让（远离图形重心方向），偏移 8 px |
| 辅助线（虚线） | 用户显式 `style` 指定，不自动推断 |
| 线端点 | 线段不延伸、不缩短；顶点处不做圆角 |
| 字体 | 无衬线；数学标签内部允许 LaTeX/KaTeX 片段 |

---

## 11. 错误与警告

### 11.1 诊断格式

```
<文件>:<行>:<列>: <级别> <代码>: <消息>
```

例：

```
exam.ezp:3:5: error E4201: segment BC 与角平分线不相交（交点位于线段延伸线上）；如需延长，请写 meet(line BC, ...)
```

### 11.2 代码表（v0.1 最小集）

| 代码 | 级别 | 含义 |
|---|---|---|
| `E1001` | error | 非法字符 |
| `E1002` | error | 未闭合的字符串 / 注释 |
| `E2001` | error | 语法错误（意外的记号） |
| `E2101` | error | 缺少必需参数（如 `rotate` 缺少 `about`） |
| `E3001` | error | 循环依赖 |
| `E3002` | error | 名字重复定义 |
| `E3003` | error | 引用未定义的名字 |
| `E3101` | error | 类型不匹配（如对 `Scalar` 调用 `mid`） |
| `E3201` | error | 顶点归属歧义（`bisect(A)`） |
| `E4101` | error | 约束矛盾（过定），须列出冲突约束 |
| `E4102` | error | 冗余约束（与构造器隐含性质重复） |
| `E4201` | error | 无交点（`meet` 有界性） |
| `E4202` | error | 相切/平行导致交点为无穷远 |
| `E4301` | error | 几何退化（共线、零长、半径为零） |
| `W7001` | warning | 约束不足，已按默认规则摆放 |
| `W7101` | warning | 标注位置可能重叠（仅提示） |

- 遇到 `error` 的实现**不得**输出图形，除非用户显式请求"尽力渲染"。
- 多条错误**应当**全部报告，而非在第一条停止。

---

## 12. 一致性等级

| 等级 | 要求 |
|---|---|
| **L1 静态** | 词法/语法/依赖图/求解/确定性/静态 SVG 输出；§9 标注全部实现 |
| **L2 交互** | 在 L1 之上：自由点可拖、增量重算、warm start 稳定性 |

实现**必须**声明自己达到的等级。LLM 代码生成器只需产出符合 L1 的源码。

---

## 13. v0.1 边界（明确不做）

以下内容在 v0.1 中**不得**出现于关键字表；出现即为语法错误，留给后续版本：

- 过定点作圆的两条切线（`tangent(P, Γ)`，两解需消歧）→ 推迟至 v0.2
- 函数图像、参数曲线、极坐标、不等式区域
- 三维、非欧几何
- 动画关键帧、时间轴、滑块参数
- 宏、自定义函数、模块导入
- 布尔构造（轨迹 locus、动点动画）
- 序列/循环/条件语句
- 文字排版（长段落、公式块）；标签文本仅支持短串与数学片段

---

## 14. 完整示例

### 14.1 例一：直角三角形与旋转（对应原始草案）

```ezp
// 直角在 A，两直角边 AB=4, AC=3，斜边由求解器算出
right_triangle ABC(A): AB=4, AC=3, AB horizontal

// 派生：全部自动进入依赖图
D = mid(B, C)
E = foot(A->BC)
F = bisect(A) meet BC

mark right_angle at A
mark equal BD, DC
mark angle ∠B

style AC: #1233FF, width 2
style ABC: fill rgba(18,51,255,0.06)

// 原地旋转 10°，D/E/F 自动跟随
rotate ABC by 10° about A
```

### 14.2 例二：高考风格综合图

```ezp
triangle ABC: AB=6, AC=5, ∠A=60°

D = foot(A->BC)
M = mid(BC)
O = circumcenter(ABC)
H = orthocenter(ABC)
G = centroid(ABC)
circle ω(O, A)

segment AD
segment OH

mark right_angle at D between AD, BC
mark equal BM, MC
mark angle ∠A, 60°

style AD: dash dashed
style ω: gray, dash dashed
label O "外心 O"
```

### 14.3 例三：圆与切线

```ezp
circle Γ(O): r=3
point A on Γ
t = tangent_at(A, Γ)
point B on Γ: ∠AOB=120°

segment OA
mark right_angle at A between OA, t
mark angle ∠AOB, 120°
style Γ: gray
style t: blue
```

---

## 15. 版本与兼容性

- 版本号 `MAJOR.MINOR.PATCH`，与规范条文绑定。
- v0.x 期间允许**破坏性变更**，但每个破坏性变更**必须**在变更记录的 `Breaking` 栏标注，并保留一个 MINOR 周期的弃用警告。
- v1.0 起冻结语义；新增关键字只能在未占用的词位追加，且必须可选。
- 实现**必须**拒绝声明高于自身支持版本的文件（见文件头 `#!ezp 0.1`，可选）。

```
#!ezp 0.1
```

该行**仅**在第 1 行合法且必须顶格；它不是注释（`#` 不是注释引导符），而是版本声明。缺省视为 `0.1`。

- 本规范**不得**由实现私自扩展语法；扩展**必须**以 `E2xxx` 之外的方式命名并标注为实验特性（`@experimental` 注释），且默认关闭。

---

## 附录 A：EBNF 文法

```ebnf
program        = { statement } ;

statement      = construct | derive | draw | transform
               | mark | style | view | constraint | ";" ;

(* ---------- 构造 ---------- *)
construct      = ctor ident [ "(" ident_list ")" ] [ "on" expr ]
                 [ ":" cons_list ] ;
ctor           = "triangle" | "right_triangle" | "isosceles_triangle"
               | "equilateral_triangle" | "rectangle" | "square"
               | "parallelogram" | "rhombus" | "trapezoid"
               | "regular_polygon" | "circle" | "point" | "arc" ;

cons_list      = constraint { "," constraint } ;
ident_list     = ident { "," ident } ;

(* ---------- 派生 ---------- *)
derive         = ident "=" expr ;

(* ---------- 显式绘制非多边形边 ---------- *)
draw           = ( "segment" | "line" | "ray" ) pointseq ;

(* ---------- 变换 ---------- *)
transform      = ( "rotate"    objref "by"    angle_lit [ spin ] "about" objref
                 | "reflect"   objref "across" objref
                 | "translate" objref "by"    vector
                 | "scale"     objref "by"    number "about" objref )
                 [ "into" ( ident | pointseq ) ] ;
spin           = "clock_w" | "counterclock_w" ;

(* ---------- 标注 ---------- *)
mark           = "mark" "right_angle" "at" ident [ "between" objref "," objref ]
               | "mark" "equal"      equal_obj { "," equal_obj }
               | "mark" "angle"      angle_ref [ "," angle_lit ]
               | "mark" "length"     length_term { "," length_term }
               | "mark" "midpoint"   "of" objref
               | "label" ident [ "at" direction ] [ string ] ;
equal_obj      = objref | angle_ref ;
length_term    = objref | string | angle_lit ;
direction      = "top" | "bottom" | "left" | "right" | angle_lit ;

(* ---------- 样式 / 视图 ---------- *)
style          = "style" objref ":" style_prop { "," style_prop } ;
style_prop     = color_lit                      (* 单独出现等价于 "color" color_lit *)
               | "color" color_lit | "width" number
               | "dash" ( "solid" | "dashed" | "dotted" | "dashdot" )
               | "opacity" number | "fill" color_lit | "hidden"
               | "point_size" number ;

view           = "view" ":" view_prop { "," view_prop } ;
view_prop      = "fit" | "window" axis_range { "," axis_range }
               | "scale" number
               | "grid" ( "on" | "off" ) | "axes" ( "on" | "off" ) ;
axis_range     = ( "x" | "y" ) number ".." number ;

(* ---------- 约束（可独立成句，也可在 ":" 后） ---------- *)
constraint     = chain_eq
               | angle_ref "=" angle_lit
               | objref ( "parallel" | "perpendicular" ) objref
               | objref ( "horizontal" | "vertical" )
               | ident "on" expr ;
chain_eq       = objref "=" eq_rhs { "=" eq_rhs } ;   (* 全部相等；至少一处为 number *)
eq_rhs         = objref | number ;

(* ---------- 表达式 ---------- *)
expr           = meet_expr ;
meet_expr      = additive { "meet" additive } ;          (* 左结合 *)
additive       = term { ( "+" | "-" ) term } ;
term           = factor { ( "*" | "/" ) factor } ;
factor         = "-" factor | primary ;
primary        = number | angle_lit | color_lit | string
               | objref | func_call | "(" expr ")" ;

func_call      = func_name "(" [ arg { "," arg } ] ")" ;
arg            = expr | ident "->" expr | ident "in" ident_list ;
                                                         (* 后两者仅供 foot / bisect *)

(* ---------- 词法层 ---------- *)
objref         = ident | pointseq
               | ( "line" | "ray" | "segment" ) pointseq ;
pointseq       = UPPER UPPER { UPPER } ;   (* 无空格拼接：BC、ABCD *)
angle_ref      = "∠" ident | "∠" pointseq
               | "angle" ident | "angle" pointseq ;
angle_lit      = number [ "°" | "deg" | "rad" ] ;
vector         = "(" number "," number ")" ;
color_lit      = "#" HEX HEX HEX HEX HEX HEX
               | "rgb"  "(" number "," number "," number ")"
               | "rgba" "(" number "," number "," number "," number ")"
               | NAMED_COLOR ;
```

说明：

- `pointseq` 是**词法层单一记号**：连续两个及以上大写字母（可含希腊字母与撇号）不加空格即视为点序列。因此 `AB=4` 在词法阶段就是 `pointseq("AB") "=" number`，与 `derive`（`ident "=" ...`）天然无歧义，不需要回溯。
- `*`、`/`、`+`、`-` 仅在标量上下文合法，用于几何对象**必须**报 `E3101`。
- `arg` 中的 `->` 与 `in` 是 `foot` / `bisect` 的专用语法糖，其他函数出现时**必须**报 `E2001`。
- `mark` 各分支的关键字位置固定，不做通用"参数列表"，避免 `mark equal AB, CD` 与 `mark length AB, 4` 混淆。

---

## 附录 B：与 TikZ 的等价示例

同一张图（`AB=4, AC=3` 的直角三角形，中点、垂足、角平分线交点，直角与等长记号，AC 蓝色）：

```latex
% TikZ：约 22 行，含手工坐标
\begin{tikzpicture}[scale=1]
  \coordinate (A) at (0,0);
  \coordinate (B) at (4,0);
  \coordinate (C) at (0,3);
  \draw (A) -- (B) -- (C) -- cycle;
  \coordinate (D) at (2,1.5);
  \coordinate (E) at (1.44,1.92);   % 需算
  \coordinate (F) at (1.263,1.579); % 需算
  \draw (A) -- (E);
  \draw (A) -- (F);
  \draw (A) ++(0.35,0) -- ++(0,0.35) -- ++(-0.35,0);
  \tikzset{decorate,decoration={markings,mark=at position .5 with {\draw(-.1,-.1)--(.1,.1);}}}
  ...
\end{tikzpicture}
```

```ezp
right_triangle ABC(A): AB=4, AC=3, AB horizontal
D = mid(B, C)
E = foot(A->BC)
F = bisect(A) meet BC
mark right_angle at A
mark equal BD, DC
style AC: #1233FF, width 2
```

---

## 附录 C：变更记录

| 版本 | 日期 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-11 | 首版：构造/派生/变换/标注/样式/视图/独立约束七类语句；上下文多义与点集闭包；有界 `meet`；确定性锚定与 warm start；错误码最小集；EBNF；明确 v0.1 边界 |
