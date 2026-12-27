// Gráficos SVG propios y números de puntos.
const Charts = (() => {
  const GLYPHS = {
    0:'01110100011001110101110011000101110',1:'00100011000010000100001000010001110',2:'01110100010000100010001000100011111',
    3:'11110000010000101110000010000111110',4:'00010001100101010010111110001000010',5:'11111100001111000001000011000101110',
    6:'00110010001000011110100011000101110',7:'11111000010001000100010000100001000',8:'01110100011000101110100011000101110',
    9:'01110100011000101111000010001001100'
  };
  function dots(value, h = 44) {
    let x = 0, c = '';
    for (const ch of String(value)) {
      if (GLYPHS[ch]) {
        [...GLYPHS[ch]].forEach((b, i) => { if (b === '1') c += `<circle cx="${x + (i % 5) + .5}" cy="${Math.floor(i / 5) + .5}" r=".42"/>`; });
        x += 6;
      } else if (ch === '.' || ch === ',') { c += `<circle cx="${x + .5}" cy="6.5" r=".48"/>`; x += 2; }
      else x += 3;
    }
    const w = Math.max(1, x - 1);
    return `<svg class="dots" viewBox="0 0 ${w} 7" height="${h}" width="${w * h / 7}" role="img" aria-label="${value}">${c}</svg>`;
  }
  const day = (d) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
  const fmt = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  const num = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO');

  // points y goal: [{d:'AAAA-MM-DD', v:número}]
  function line(points, { goal = null, unit = '' } = {}) {
    if (!points.length) return '<p class="vacio">Aún no hay registros. Anota el primero y aquí aparece tu gráfico.</p>';
    const all = points.concat(goal || []);
    let x0 = Math.min(...all.map((p) => day(p.d))), x1 = Math.max(...all.map((p) => day(p.d)));
    let y0 = Math.min(...all.map((p) => p.v)), y1 = Math.max(...all.map((p) => p.v));
    if (x0 === x1) { x0 -= 1; x1 += 1; }
    const pad = (y1 - y0) * .15 || 1; y0 -= pad; y1 += pad;
    const X = (d) => 40 + (day(d) - x0) / (x1 - x0) * 270, Y = (v) => 12 + (y1 - v) / (y1 - y0) * 128;
    const path = (a) => a.map((p, i) => `${i ? 'L' : 'M'}${X(p.d).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('');
    const grid = [0, .5, 1].map((t) => { const v = y0 + pad + (y1 - y0 - 2 * pad) * t; return `<line class="grid" x1="40" x2="310" y1="${Y(v)}" y2="${Y(v)}"/><text x="34" y="${Y(v) + 3}" text-anchor="end">${num(v)}</text>`; }).join('');
    const sorted = all.map((p) => p.d).sort();
    const last = points[points.length - 1];
    return `<p class="ultimo"><strong>${num(last.v)}</strong> ${unit} · ${fmt(last.d)}</p>
    <svg class="chart" viewBox="0 0 320 162" role="img" aria-label="Último valor ${num(last.v)} ${unit}">${grid}
      ${goal ? `<path class="meta" d="${path(goal)}"/>` : ''}
      <path class="serie" d="${path(points)}"/>
      ${points.map((p) => `<circle class="pt" cx="${X(p.d)}" cy="${Y(p.v)}" r="3.2"><title>${fmt(p.d)}: ${num(p.v)} ${unit}</title></circle>`).join('')}
      <text x="40" y="158">${fmt(sorted[0])}</text><text x="310" y="158" text-anchor="end">${fmt(sorted[sorted.length - 1])}</text></svg>
    ${goal ? '<p class="leyenda"><i></i> Tu registro <i class="p"></i> Camino a la meta</p>' : ''}`;
  }

  // items: [{label, v}]
  function bars(items, { max = null, unit = '' } = {}) {
    const top = Math.max(max || 0, ...items.map((i) => i.v), 1), w = 300 / items.length;
    return `<svg class="chart" viewBox="0 0 320 130" role="img" aria-label="${items.map((i) => i.label + ': ' + num(i.v) + ' ' + unit).join(', ')}">` +
      items.map((it, i) => {
        const h = it.v / top * 90, x = 10 + i * w;
        return `<rect class="hueco" x="${x + 4}" y="18" width="${w - 8}" height="90" rx="7"/>` +
          (it.v ? `<rect class="barra-g" x="${x + 4}" y="${108 - h}" width="${w - 8}" height="${h}" rx="7"/><text x="${x + w / 2}" y="${103 - h}" text-anchor="middle">${num(it.v)}</text>` : '') +
          `<text x="${x + w / 2}" y="124" text-anchor="middle">${it.label}</text>`;
      }).join('') + '</svg>';
  }
  return { dots, line, bars, fmt, num };
})();
