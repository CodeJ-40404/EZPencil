<p align="center">
  <img src="assets/logo.svg" alt="EZPencil" width="112">
</p>

<h1 align="center">EZPencil</h1>

<p align="center">
用一句话，画一张几何图。<br>
语义级平面几何绘图 DSL · 几何界的 KaTeX
</p>

<p align="center">
<a href="SPEC.md">语言规范</a> ·
<a href="docs/wiki/Home.md">Wiki</a> ·
<a href="examples/">示例集</a> ·
<a href="web/index.html">网页原型</a> ·
<a href="assets/poster.svg">宣传海报</a>
</p>

---

## 版权声明
EZPencil 遵从开源[GPL协议](https://github.com/CodeJ-40404/EZPencil?tab=GPL-2.0-1-ov-file)，而不是允许闭源的 MIT 协议。**请任何基于 EZPencil 的衍生作品，也以 GPL 协议开源发布。**

## 这是什么

EZPencil（EZP，源文件后缀 `.ezp`）是一门描述**平面几何作图**的声明式语言。你写的是“图形满足什么关系”，而不是“笔从哪里画到哪里”。

```ezp
right_triangle ABC(A): AB=4, AC=3, AB horizontal
D = mid(B, C)
mark right_angle at A
```

引擎把源码编译成约束系统，用数值求解器还原坐标，再输出一张静态 SVG。渲染器不需要知道“这是直角三角形”——它只拿到一组点和几条线。

同一份源码在任意实现、任意时刻产出同一张图，这是规范里的硬要求（SPEC §7.3）。

## 为什么不是普通画图工具

| 传统绘图 | EZPencil |
| --- | --- |
| 手动摆点、对齐、量角 | 声明约束，坐标交给求解器 |
| 改一个边长，全图跟着错位 | 改一行，下游对象自动跟随 |
| 图形进不了版本库 diff | 纯文本，可审阅、可复用、可生成 |
| 大模型难以稳定产出图片 | 关键字全 ASCII、语义明确、无隐藏状态 |

## 一分钟跑起来

只需要 Python 3（或任何静态文件服务器）；不需要 Node，不需要构建，没有第三方依赖。

```bash
# 在仓库根目录
python -m http.server 8765 --bind 127.0.0.1
```

浏览器打开 <http://127.0.0.1:8765/web/index.html>：左侧写 `.ezp`，右侧出图（点击「渲染」或 `Ctrl+Enter`），页内附带完整说明书与 25 项自检。

> 必须通过 `http://` 访问。源码是原生 ES Module，直接双击 `index.html`（`file://`）会被浏览器的模块加载策略拦住。

## 语言一瞥

程序是语句的有序序列，共七类（详见 [语言参考](docs/wiki/language-reference.md)）：

| 类别 | 形式 | 作用 |
| --- | --- | --- |
| C 构造 | `right_triangle ABC(A): AB=4, AC=3` | 声明新对象及其约束 |
| D 派生 | `D = mid(B, C)` | 由已有对象定义新对象 |
| M 标注 | `mark equal BD, DC` | 添加卷面记号（刻度、弧、直角） |
| S 样式 | `style AC: #1233FF, width 2` | 视觉属性 |
| T 变换 | `rotate ABC by 10° about A` | 原地变换或生成副本 |
| V 视图 | `view: window x -1..5, y -1..4` | 画布范围与网格坐标轴 |
| X 独立约束 | `AB perpendicular CD` | 对已有对象追加约束 |

几个关键约定：

- **没写坐标也不影响**：坐标是解出来的，不是填出来的；自由度不足时按规范朝向锚定（SPEC §7.4）。
- **依赖图里只有一张网**：旋转 `ABC` 之后，`mid(B, C)` 这类派生点自动跟随，不需要重算。
- **几何语言优先**：`BC` 在长度位置是长度、在曲线位置是线段；想要无限直线就显式写 `line BC`。
- **错误是正式输出**：诊断码带行号、列号，多条错误一次性报完（SPEC §11）。

## 示例集

四个示例都在 [examples/](examples/) 里，内容与网页预设、自检套件使用的文本逐字一致。下面只摘录关键语句，完整文本见对应文件。

### 例一 · 直角三角形与旋转

<img src="docs/assets/basic.svg" alt="例一" width="440">

```ezp
right_triangle ABC(A): AB=4, AC=3, AB horizontal
D = mid(B, C)
E = foot(A->BC)
F = bisect(A) meet BC
mark right_angle at A
mark equal BD, DC
rotate ABC by 10° about A
```

斜边 BC=5 是解出来的；旋转 10° 后 D、E、F 全部跟着走。

### 例二 · 高考风格综合图

<img src="docs/assets/exam.svg" alt="例二" width="440">

```ezp
triangle ABC: AB=6, AC=5, ∠A=60°
D = foot(A->BC)
O = circumcenter(ABC)
H = orthocenter(ABC)
G = centroid(ABC)
circle ω(O, A)
mark right_angle at D between AD, BC
```

外心 O、垂心 H、重心 G 都是算式，不是找出来的点。

### 例三 · 圆与切线

<img src="docs/assets/circle.svg" alt="例三" width="440">

```ezp
circle Γ(O): r=3
point A on Γ
t = tangent_at(A, Γ)
point B on Γ: ∠AOB=120°
mark right_angle at A between OA, t
```

### 例四 · 手拉手模型

<img src="docs/assets/handshake.svg" alt="例四" width="440">

```ezp
equilateral_triangle ABC: AB=3
equilateral_triangle ADE: AD=3, ∠DAB=42°, ∠CAE=42°
segment BD
segment CE
P = meet(line BD, line CE)
mark angle ∠BPC, 60°
```

两个等边三角形共用顶点 A（构造器复用已存在的点），BD、CE 等长，交点 P 处恒为 60°。

## 项目结构

```
EZ_Pencil/
├─ SPEC.md              语言规范 v0.1.0（唯一权威）
├─ README.md
├─ examples/            四个 .ezp 示例
├─ src/                 编译器与渲染器（原生 ES Module，零依赖）
│  ├─ lexer.js          词法
│  ├─ parser.js         语法（附录 A EBNF）
│  ├─ model.js          语义模型：符号表、DAG、构造器、派生算子、求值
│  ├─ solver.js         LM + 数值雅可比 + 数值秩
│  ├─ geometry.js       向量/角度等几何原语
│  ├─ compile.js        编译管线与错误码编排
│  ├─ render.js         SVG 渲染（视图、样式、标注）
│  └─ errors.js         诊断对象
├─ test/suite.js        25 项自检（浏览器内运行）
├─ web/                 网页原型：编辑器 + 预览 + 说明书 + 自检
├─ docs/wiki/           Wiki 文档
├─ docs/assets/         示例渲染图（由真实渲染器生成）
└─ assets/              LOGO 与宣传海报
```

## 自检

打开网页原型点“运行自检”，结果直接列在页面底部；也可以用无头浏览器读取同一份结果（PowerShell）：

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless --disable-gpu `
  --user-data-dir="$env:TEMP\ezp-check" --virtual-time-budget=15000 `
  --dump-dom http://127.0.0.1:8765/web/index.html
```

当前基线：**25 / 25 通过**。覆盖词法、语法、语义、求解、变换、标注、渲染与错误码，四个示例全部编译并通过几何断言（边长、垂直、共线、外心等距等）。

## 版本边界

- 一致性等级：**L1 静态**——词法、语法、依赖图、求解、确定性、静态 SVG、§9 全部标注。
- **未实现**：L2 交互（拖动自由点、增量重算、warm start）；SPEC §13 列出的函数图像、三维、动画、宏、布尔构造等均不在 v0.1 范围内。
- 不提供“尽力渲染”：出现 `error` 就不出图，这是规范要求（SPEC §11）。

路线图与完整边界见 [边界与路线图](docs/wiki/scope-and-roadmap.md)。

## 文档

| 页面 | 内容 |
| --- | --- |
| [Wiki 首页](docs/wiki/Home.md) | 导航与项目速览 |
| [快速开始](docs/wiki/getting-started.md) | 运行、界面、自检、常见问题 |
| [语言参考](docs/wiki/language-reference.md) | 七类语句、构造器、派生、标注、样式、错误码 |
| [示例集](docs/wiki/examples.md) | 四个示例的逐段说明 |
| [架构与实现](docs/wiki/architecture.md) | 编译管线、依赖图、求解器、确定性 |
| [边界与路线图](docs/wiki/scope-and-roadmap.md) | v0.1 边界、L1/L2、后续计划 |

规范正文以 [SPEC.md](SPEC.md) 为准；Wiki 是导读，不另立语义。

## 状态

v0.1.0 原型 · 依据 SPEC v0.1.0 实现 · 纯前端、零依赖、可离线运行。
