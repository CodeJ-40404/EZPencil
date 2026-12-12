# 快速开始

## 环境

- 任意现代浏览器（Chrome / Edge / Firefox / Safari）。
- Python 3 或其它静态文件服务器——只是为了把文件用 `http://` 提供出去，不需要 Node、不需要构建、没有任何第三方依赖。

## 启动

在仓库根目录执行：

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

然后访问 <http://127.0.0.1:8765/web/index.html>。

> 请勿直接双击 `web/index.html`。源码是原生 ES Module，`file://` 协议下浏览器会拒绝加载模块。

## 界面

页面从左上到右下分四块：

1. **源码区**：文本框 + 预设按钮 + 「渲染」按钮，底部是状态行与错误列表；
2. **预览区**：渲染出的 SVG；
3. **自检区**：25 项检查的逐条结果；
4. **说明书**：语法速查表，可折叠，离线可用。

- **左栏**：编辑 `.ezp` 源码。`Ctrl+Enter`（macOS 为 `Cmd+Enter`）渲染。
- **右栏**：渲染结果，以及状态行——成功时显示点的个数、约束条数、LM 迭代次数、自由度 `DOF` 与耗时；失败时在左栏底部列出全部错误。
- **预设按钮**：一键载入四个示例。
- **说明书**：页内速查表，不联网也能查语法。

## 第一个图

清空编辑器，输入：

```ezp
triangle ABC: AB=6, AC=5, ∠A=60°
D = foot(A->BC)
M = mid(BC)
segment AD
mark right_angle at D between AD, BC
mark equal BM, MC
```

`Ctrl+Enter` 之后你应该看到：一个 ∠A=60° 的三角形、从 A 落到 BC 的高 AD、BC 的中点 M，以及 D 处的直角小方块与 BM/MC 的等长刻度。

值得注意的三点：

1. 你没有写任何坐标，A、B、C 的位置是求解器算出来的。
2. `M = mid(BC)` 与 `mark equal BM, MC` 都不需要你先声明 `BM`、`MC`——两点一存在，线段就自动存在（点集闭包）。
3. `foot(A->BC)` 允许垂足落在 BC 的延长线上；想强制落在段内，再补一条 `D on BC`。

## 载入示例文件

`examples/` 下的四个 `.ezp` 与网页预设内容完全一致，可以直接把文件内容粘进编辑器：

| 文件 | 内容 |
| --- | --- |
| [basic.ezp](../../examples/basic.ezp) | 直角三角形 + 旋转，标注最全 |
| [exam.ezp](../../examples/exam.ezp) | 高考风格综合图，外心/垂心/外接圆 |
| [circle.ezp](../../examples/circle.ezp) | 圆与切线 |
| [handshake.ezp](../../examples/handshake.ezp) | 手拉手模型，两个等边三角形共顶点 |

## 自检

点右栏「运行自检」，25 项逐条列出 PASS / FAIL；也可以用无头浏览器在同一页面拿到结果：

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless --disable-gpu `
  --user-data-dir="$env:TEMP\ezp-check" --virtual-time-budget=15000 `
  --dump-dom http://127.0.0.1:8765/web/index.html
```

`--user-data-dir` 每次换一个临时目录，避免拿到缓存里的旧 JS。

## 出错怎么办

错误按 `行:列: 级别 代码: 消息` 报告，多条错误一次性列全，不会只报第一条。常见情形：

| 现象 | 代码 | 怎么改 |
| --- | --- | --- |
| 提示“意外的记号” | `E2001` | 检查是否漏了 `:`、`=`、逗号；关键字必须全小写 |
| 提示“引用未定义的名字” | `E3003` | 名字必须先用后写；v0.1 禁止前向引用 |
| 提示“顶点处的直角不唯一” | `E3201` | 该顶点有多组互成直角的边，改用 `between` 显式指定 |
| 提示“约束系统无法满足” | `E4101` | 约束互相矛盾，例如既写 `∠A=90°` 又写三边不满足勾股 |
| 提示“交点位于线段延伸线上” | `E4201` | `meet` 尊重有界性，想延长就写 `meet(line AB, CD)` |
| 图形没出来但也没有红字 | — | 检查是不是把渲染结果滚出了视口；状态行会显示 `DOF` 与迭代次数 |

完整错误码表见 [语言参考 §10](language-reference.md#10-错误码)。
