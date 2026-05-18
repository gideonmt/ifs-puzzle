const FIELDS = ["xScale", "yScale", "rotation", "shear", "xShift", "yShift", "weight"];

const INITIAL = [
  { xScale: 0.5, yScale: 0.5, rotation: 0, shear: 0, xShift: 0,    yShift: 0,   weight: 1 },
  { xScale: 0.5, yScale: 0.5, rotation: 0, shear: 0, xShift: 0.5,  yShift: 0,   weight: 1 },
  { xScale: 0.5, yScale: 0.5, rotation: 0, shear: 0, xShift: 0.25, yShift: 0.5, weight: 1 }
];

const rowsEl = document.getElementById("rows");

function addRow(values) {
  const v = values || { xScale: 0.5, yScale: 0.5, rotation: 0, shear: 0, xShift: 0, yShift: 0, weight: 1 };
  const tr = document.createElement("tr");

  const idx = document.createElement("td");
  tr.appendChild(idx);

  FIELDS.forEach(f => {
    const td = document.createElement("td");
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = "any";
    inp.dataset.field = f;
    inp.value = v[f];
    td.appendChild(inp);
    tr.appendChild(td);
  });

  const del = document.createElement("td");
  const btn = document.createElement("button");
  btn.className = "x";
  btn.textContent = "x";
  btn.onclick = () => { tr.remove(); renumber(); };
  del.appendChild(btn);
  tr.appendChild(del);

  rowsEl.appendChild(tr);
  renumber();
}

function renumber() {
  [...rowsEl.children].forEach((tr, i) => {
    tr.firstChild.textContent = i + 1;
  });
}

function readTransforms() {
  const out = [];
  for (const tr of rowsEl.children) {
    const t = {};
    for (const inp of tr.querySelectorAll("input")) {
      t[inp.dataset.field] = parseFloat(inp.value) || 0;
    }
    out.push(t);
  }
  return out;
}

function render() {
  const transforms = readTransforms();
  if (!transforms.length) return;

  const D = Math.PI / 180;
  const maps = transforms.map(t => {
    const rot = t.rotation * D;
    const sh = (t.rotation + t.shear) * D;
    return {
      a: t.xScale * Math.cos(rot),
      b: -t.yScale * Math.sin(sh),
      c: t.xScale * Math.sin(rot),
      d: t.yScale * Math.cos(sh),
      e: t.xShift,
      f: t.yShift,
      w: Math.max(t.weight, 0)
    };
  });

  let total = maps.reduce((s, m) => s + m.w, 0);
  if (total <= 0) { maps.forEach(m => m.w = 1); total = maps.length; }
  let acc = 0;
  const cum = maps.map(m => (acc += m.w / total));

  const N = Math.max(1000, Math.floor(document.getElementById("iters").value) || 100000);
  const pts = new Float64Array(N * 2);
  let x = 0, y = 0, n = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  for (let i = 0; i < N + 20; i++) {
    const r = Math.random();
    let k = 0;
    while (k < cum.length - 1 && r > cum[k]) k++;
    const m = maps[k];
    const nx = m.a * x + m.b * y + m.e;
    const ny = m.c * x + m.d * y + m.f;
    x = nx; y = ny;
    if (i < 20) continue;
    pts[n * 2] = x; pts[n * 2 + 1] = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    n++;
  }

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, pad = 12;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
  const offX = (W - spanX * scale) / 2;
  const offY = (H - spanY * scale) / 2;

  ctx.fillStyle = "#000";
  for (let i = 0; i < n; i++) {
    const px = offX + (pts[i * 2] - minX) * scale;
    const py = H - (offY + (pts[i * 2 + 1] - minY) * scale);
    ctx.fillRect(px, py, 1, 1);
  }
}

document.getElementById("add").onclick = () => addRow();
document.getElementById("render").onclick = render;

INITIAL.forEach(addRow);
render();
