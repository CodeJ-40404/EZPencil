// 网页查看器：左侧源码，右侧 SVG，底部自检。
import { compile } from '../src/compile.js';
import { renderSvg } from '../src/render.js';
import { runTests, SAMPLES } from '../test/suite.js';

const $ = (s) => document.querySelector(s);
const srcEl = $('#src');
const preview = $('#preview');
const statusEl = $('#status');
const errorsEl = $('#errors');
const summaryEl = $('#summary');
const listEl = $('#testList');

let lastResult = null;

function render(src) {
  const t0 = performance.now();
  const res = compile(src);
  const ms = performance.now() - t0;

  errorsEl.hidden = true;
  errorsEl.innerHTML = '';

  if (!res.ok) {
    preview.innerHTML = '<div style="padding:40px;color:#e03131">编译失败，请查看左侧错误</div>';
    const lines = res.errors.map((e) => `${e.code}: ${e.message}${e.line ? ` (行 ${e.line})` : ''}`);
    errorsEl.hidden = false;
    errorsEl.innerHTML = lines.map((l) => `<div>${escapeHtml(l)}</div>`).join('');
    statusEl.textContent = `失败 · ${res.errors.length} 个错误 · ${ms.toFixed(1)} ms`;
    lastResult = res;
    return res;
  }

  const svg = renderSvg(res, { width: 800, height: 600 });
  preview.innerHTML = svg;
  const base = res.scene.basePoints.length;
  const cons = res.scene.constraints.length;
  const it = res.stats ? res.stats.iterations : 0;
  const dof = res.stats ? res.stats.dof : 0;
  const warn = res.warnings.length ? ` · <span class="warn">${res.warnings.length} 条警告</span>` : '';
  statusEl.innerHTML = `成功 · <b>${base}</b> 个点 · <b>${cons}</b> 个约束 · LM <b>${it}</b> 次迭代 · DOF <b>${dof}</b> · ${ms.toFixed(1)} ms${warn}`;
  lastResult = res;
  return res;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function run() {
  const results = runTests();
  const passed = results.filter((r) => r.ok).length;
  summaryEl.innerHTML = `共 <b>${results.length}</b> 项，通过 <b style="color:#2f9e44">${passed}</b> 项，失败 <b style="color:#e03131">${results.length - passed}</b> 项`;
  listEl.innerHTML = results
    .map(
      (r) =>
        `<li class="${r.ok ? 'pass' : 'fail'}"><span class="tag">${r.ok ? 'PASS' : 'FAIL'}</span><span>${escapeHtml(
          r.name,
        )}${r.ok ? '' : `<div class="msg">${escapeHtml(r.message || '')}</div>`}</span></li>`,
    )
    .join('');
  return results;
}

srcEl.value = SAMPLES.basic;
$('#renderBtn').addEventListener('click', () => render(srcEl.value));
$('#testBtn').addEventListener('click', run);

document.querySelectorAll('[data-sample]').forEach((btn) => {
  btn.addEventListener('click', () => {
    srcEl.value = SAMPLES[btn.dataset.sample];
    render(srcEl.value);
  });
});

srcEl.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    render(srcEl.value);
  }
});

// 打开即渲染首例并跑一次自检，便于验证
render(srcEl.value);
run();

window.EZ = { compile, renderSvg, runTests, SAMPLES, last: () => lastResult };
