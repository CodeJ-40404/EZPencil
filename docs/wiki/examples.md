# 示例集

四个示例都在 `examples/` 下，内容与网页预设、自检套件逐字一致——同一段文本既用来演示，也用来回归。

| 文件 | 覆盖的语法 |
| --- | --- |
| [basic.ezp](../../examples/basic.ezp) | 直角三角形、派生、三类标注、样式、原地旋转 |
| [exam.ezp](../../examples/exam.ezp) | 一般三角形、外心/垂心/重心、外接圆、显式线段 |
| [circle.ezp](../../examples/circle.ezp) | 圆、圆上的自由点、切线、直角与角度标注 |
| [handshake.ezp](../../examples/handshake.ezp) | 共顶点构造、两条线求交、等长与等角、填充 |

---

## 例一 · 直角三角形与旋转

<img src="../assets/basic.svg" width="560" alt="例一渲染结果">

```ezp
// 直角在 A，两直角边 AB=4, AC=3，斜边由求解器算出
right_triangle ABC(A): AB=4, AC=3, AB horizontal

D = mid(B, C)
E = foot(A->BC)
F = bisect(A) meet BC

mark right_angle at A
mark equal BD, DC
mark angle ∠B

style AC: #1233FF, width 2
style ABC: fill rgba(18,51,255,0.06)

rotate ABC by 10° about A
```

要点：

- 斜边 **BC=5 没有人写过**，它是 `AB=4, AC=3, ∠A=90°` 三个条件的推论；`mark equal BD, DC` 能成立，也是因为 D 真的在中点。
- `F = bisect(A) meet BC` 一次说清“A 的角平分线与 BC 的交点”，不需要先声明射线。
- `∠B` 的角度弧自动取到真实角度 36.87°——标注读的是解，不是字面量。
- 最后一行的旋转是**原地**的：D、E、F 作为下游对象一起转了 10°，你没有重算任何东西。

试试看：

- 把 `AB=4` 改成 `AB=10`，观察三角形状变化而 `mark right_angle at A` 仍然贴在 A 处。
- 在末尾加 `rotate ABC by 90° about A into A′B′C′`，得到一份副本，原图保留。
- 删掉 `AB horizontal`，图会按“最早的边接近水平”自动摆正，形状不变。

---

## 例二 · 高考风格综合图

<img src="../assets/exam.svg" width="560" alt="例二渲染结果">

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

要点：

- `circumcenter` / `orthocenter` / `centroid` 是**派生算子**，不是“找点”：外心到三点等距这一条被求解器直接当成约束在用。
- `circle ω(O, A)` 用“圆心 + 过一点”定义圆，半径不需要写。
- `segment AD`、`segment OH` 显式画出非多边形边；不写这两行，AD 与 OH 不会出现在图上（它们只是几何事实）。
- `mark right_angle at D between AD, BC` 在 D 处有三条线（DA、DB、DC）时用 `between` 指定角边，避免歧义。
- `label O "外心 O"` 覆盖默认的点名标签。

试试看：

- 把 `∠A=60°` 改为 `90°`，垂心 H 会与外心 O 的中点重合（直角三角形性质），图仍然成立。
- 加 `mark midpoint of BC`，给 M 加上中点小斜杠。
- 加 `style OH: red`，让欧拉线显眼。

---

## 例三 · 圆与切线

<img src="../assets/circle.svg" width="560" alt="例三渲染结果">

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

要点：

- `point A on Γ` 是**约束**，不是坐标：A 被约束在圆上，具体位置由默认规则与其它约束决定。
- `point B on Γ: ∠AOB=120°` 同时给了“在圆上”和“圆心角 120°”，两条约束一起解。
- 切线与半径垂直（`mark right_angle at A between OA, t`）是几何事实，不是画上去的装饰。
- 圆在这里是 `Circle` 类型，被 `style` 引用后才会以灰色画出。

试试看：

- 把 `120°` 改成 `180°`，B 会跑到 A 的对径点，角度弧变成平角。
- 加 `arc a(O, A, B)` 画出一段劣弧。
- 加 `view: axes on`，看看坐标轴与网格（默认都关闭）。

---

## 例四 · 手拉手模型

<img src="../assets/handshake.svg" width="560" alt="例四渲染结果">

```ezp
// 等边 △ABC 与等边 △ADE 共顶点 A，∠BAD = ∠CAE
equilateral_triangle ABC: AB=3
equilateral_triangle ADE: AD=3, ∠DAB=42°, ∠CAE=42°

segment BD
segment CE

mark equal BD, CE
mark equal ∠BAD, ∠CAE

P = meet(line BD, line CE)
mark angle ∠BPC, 60°

style ABC: fill rgba(25,113,194,0.07)
style ADE: fill rgba(240,140,0,0.07)
style BD: red
style CE: blue
label P "交点 P"
```

要点：

- 第二个 `equilateral_triangle ADE` 里的 A **已经是一个点**，构造器直接复用它——这就是“共顶点作图”，不需要任何额外语法。
- `∠BAD`、`∠CAE` 是**等角标注**，等比刻度由 `mark equal` 自动分配。
- `P = meet(line BD, line CE)` 用的是无限直线：两条线段本身并不相交，延长后才交于 P。写成 `BD meet CE` 会得到 `E4201`。
- `mark angle ∠BPC, 60°` 标的是一个**结论值**：60° 来自两个等边三角形的几何关系，不是人工输入的形状。

试试看：

- 把两处 `42°` 同时改成 `30°`，∠BPC 依旧是 60°——这正是这个模型的结论。
- 删掉 `line`，改成 `P = BD meet CE`，观察 `E4201` 的报错文本。
- 加 `mark length BD, "BD"`，给红边加文字。

---

## 把示例当测试用

自检套件直接引用这些文本，并对解出的坐标做几何断言（边长、垂直、共线、外心等距……），而不是比对像素。因此你改动示例时，自检会立刻告诉你几何性质是否还成立。

详见 [架构与实现 §6](architecture.md#6-测试与验证)。
