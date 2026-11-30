/* SANAUTOS · filtros, gráficas y tablas del tablero. */
(function () {
  const SA = (window.SA = window.SA || {});
  const NF = new Intl.NumberFormat('es-CO');
  const NF1 = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 1});
  const NF2 = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 2});
  SA.n = (v) => (v == null || !Number.isFinite(v) ? '—' : NF.format(Math.round(v)));
  SA.n1 = (v) => (v == null || !Number.isFinite(v) ? '—' : NF1.format(v));
  SA.n2 = (v) => (v == null || !Number.isFinite(v) ? '—' : NF2.format(v));
  SA.pct = (v) => (v == null || !Number.isFinite(v) ? '—' : NF1.format(v) + ' %');
  SA.signed = (v, f = SA.n) => (v == null || !Number.isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v)));
  const DEF = {anio: '', desde: '', hasta: '', prop_excl: [], unidad: '', marca: '', tipo: '', estado: '', sin_dup: false, dim: 'tipo', meses: []};
  SA.excl = () => { const x = SA.P().prop_excl; return new Set(Array.isArray(x) ? x : x ? [x] : []); };
  SA.P = () => ({...DEF, ...(dash.params() || {})});
  SA.ok = (...ids) => ids.every((id) => dash.data(id).status === 'ok' && dash.data(id).data);
  SA.status = (...ids) => {
    const s = ids.map((id) => dash.data(id).status);
    if (s.every((x) => x === 'ok')) return 'ok';
    if (s.some((x) => x === 'error' || x === 'missing' || x === 'declined')) return 'error';
    return 'loading';
  };
  SA.rows = (id) => (dash.data(id).status === 'ok' && Array.isArray(dash.data(id).data) ? dash.data(id).data : []);
  SA.sum = (rows, f) => rows.reduce((s, r) => s + (Number(r[f]) || 0), 0);
  SA.el = (tag, attrs = {}, text) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
    if (text != null) e.textContent = text;
    return e;
  };
  SA.mark = (e, src, field, where) => { e.setAttribute('data-source', src); if (field) e.setAttribute('data-field', field); if (where) e.setAttribute('data-where', where); return e; };
  SA.enc = (s) => encodeURIComponent(String(s));

  /* Períodos seleccionados por año / desde / hasta */
  SA.periodos = () => SA.rows('periodos');
  SA.mesesSel = () => { const m = SA.P().meses; return Array.isArray(m) ? m : m ? [m] : []; };
  SA.contiguo = (per) => { const all = SA.periodos().map((r) => r.periodo); const ix = per.map((r) => all.indexOf(r.periodo)); return ix.every((v, i) => i === 0 || v === ix[i - 1] + 1); };
  SA.selPer = () => {
    const p = SA.P();
    const m = SA.mesesSel();
    if (m.length) { const s = new Set(m); const r = SA.periodos().filter((x) => s.has(x.periodo)); if (r.length) return r; }
    return SA.periodos().filter((r) => (!p.anio || String(r.anio) === String(p.anio)) && (!p.desde || r.periodo >= p.desde) && (!p.hasta || r.periodo <= p.hasta));
  };
  SA.label = (periodo) => (SA.periodos().find((r) => r.periodo === periodo) || {}).etiqueta || periodo;
  SA.corto = (periodo) => { const r = SA.periodos().find((x) => x.periodo === periodo); return r ? r.corto + (SA.periodos().some((x) => x.anio !== r.anio) ? ' ' + String(r.anio).slice(2) : '') : periodo; };
  SA.esParcial = (periodo) => !!(SA.periodos().find((r) => r.periodo === periodo) || {}).parcial;
  SA.rango = (per) => {
    if (!per.length) return 'sin meses';
    if (per.length === 1) return per[0].etiqueta;
    if (SA.contiguo(per)) return `${per[0].etiqueta} – ${per[per.length - 1].etiqueta}`;
    return per.length <= 4 ? per.map((r) => r.etiqueta).join(', ') : `${per.length} meses (${per.map((r) => SA.corto(r.periodo)).join(', ')})`;
  };
  /* Filas del cubo según filtros; opts.per = lista de periodos (por defecto los seleccionados); opts.skip = filtros a ignorar */
  SA.cubo = (opts = {}) => {
    const p = SA.P();
    const skip = new Set(opts.skip || []);
    const ex = SA.excl();
    const per = new Set((opts.per || SA.selPer()).map((r) => (typeof r === 'string' ? r : r.periodo)));
    return SA.rows('cubo').filter((r) => per.has(r.periodo) &&
      (skip.has('propietario') || !ex.has(r.propietario)) &&
      (skip.has('unidad') || !p.unidad || r.unidad === p.unidad) &&
      (skip.has('marca') || !p.marca || r.marca === p.marca) &&
      (skip.has('tipo') || !p.tipo || r.tipo === p.tipo) &&
      (skip.has('estado') || !p.estado || r.estado === p.estado) &&
      (!p.sin_dup || !r.duplicado));
  };
  SA.tot = (rows) => ({solicitudes: SA.sum(rows, 'solicitudes'), conceptos: SA.sum(rows, 'conceptos'), piezas: SA.sum(rows, 'piezas'), horas: SA.sum(rows, 'horas'), solicitudes_con_horas: SA.sum(rows, 'solicitudes_con_horas'), piezas_con_horas: SA.sum(rows, 'piezas_con_horas')});
  SA.porPeriodo = (rows, per) => per.map((pr) => ({periodo: pr.periodo, ...SA.tot(rows.filter((r) => r.periodo === pr.periodo))}));
  SA.group = (rows, key) => {
    const m = new Map();
    for (const r of rows) { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
    return [...m.entries()].map(([k, rs]) => ({key: k, ...SA.tot(rs)}));
  };
  /* Período anterior de igual longitud */
  SA.prevPer = () => {
    const sel = SA.selPer(); const all = SA.periodos();
    if (!sel.length || !SA.contiguo(sel)) return [];
    const i0 = all.findIndex((r) => r.periodo === sel[0].periodo);
    return i0 - sel.length >= 0 ? all.slice(i0 - sel.length, i0) : [];
  };
  SA.filtrosActivos = () => {
    const p = SA.P(); const f = [];
    const ex = [...SA.excl()];
    if (ex.length) f.push('Sin ' + ex.join(', '));
    if (p.unidad) f.push('Unidad: ' + p.unidad);
    if (p.marca) f.push('Marca: ' + p.marca);
    if (p.tipo) f.push('Tipo: ' + p.tipo);
    if (p.estado) f.push('Estado: ' + p.estado);
    if (p.sin_dup) f.push('Sin posibles duplicados');
    return f;
  };
  SA.PALETA = ['#FF0000', '#222222', '#777777', '#BBBBBB', '#B30000', '#FF7A7A', '#000000', '#555555', '#999999', '#D9D9D9', '#FFB8B8', '#7A0000'];
  SA.color = (i) => SA.PALETA[((i % SA.PALETA.length) + SA.PALETA.length) % SA.PALETA.length];
  SA.placeholder = (el, st, minH) => {
    el.replaceChildren();
    if (st === 'error') el.append(SA.el('p', {class: 'sa-fail'}, 'No se pudieron calcular los datos.'));
    else el.classList.add('dash-skeleton');
    if (minH) el.style.minHeight = minH + 'px';
  };
  SA.ready = (el, ids, minH) => {
    const st = SA.status(...ids);
    if (st !== 'ok') { SA.placeholder(el, st, minH); return false; }
    el.classList.remove('dash-skeleton');
    return true;
  };
  SA.empty = (el, msg) => { el.replaceChildren(SA.el('p', {class: 'sa-empty'}, msg || 'No hay registros para los filtros seleccionados.')); };

  /* ---------- Tooltip ---------- */
  SA.tip = (host) => {
    host.style.position = 'relative';
    let t = host.querySelector(':scope > .sa-tip');
    if (!t) { t = SA.el('div', {class: 'sa-tip', role: 'status'}); host.append(t); }
    return {
      show(ev, title, lines) {
        t.replaceChildren(SA.el('strong', {}, title), ...lines.map((l) => { const d = SA.el('div', {class: 'sa-tip-row'}); if (l.color) d.append(SA.el('i', {style: `background:${l.color}`})); d.append(SA.el('span', {}, l.k), SA.el('b', {}, l.v)); return d; }));
        t.style.display = 'block';
        const hb = host.getBoundingClientRect();
        const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - hb.left;
        const y = (ev.touches ? ev.touches[0].clientY : ev.clientY) - hb.top;
        const w = t.offsetWidth;
        t.style.left = Math.max(4, Math.min(hb.width - w - 4, x + 12)) + 'px';
        t.style.top = Math.max(4, y - t.offsetHeight - 12) + 'px';
      },
      hide() { t.style.display = 'none'; },
    };
  };

  /* ---------- Gráfica de barras (agrupadas o apiladas) con línea de referencia ---------- */
  SA.bars = (el, o) => {
    const W = Math.max(280, el.clientWidth || 600);
    const H = o.height || 280;
    const cats = o.cats; const series = o.series;
    const stacked = !!o.stacked;
    const tops = cats.map((_, i) => (stacked ? series.reduce((s, se) => s + (se.values[i] || 0), 0) : Math.max(0, ...series.map((se) => se.values[i] || 0))));
    const refMax = o.ref ? Math.max(0, ...o.ref.filter((v) => v != null)) : 0;
    const ymax = Math.max(1, ...tops, refMax) * 1.12;
    const y = d3.scaleLinear().domain([0, ymax]).nice().range([H - 30, 18]);
    el.replaceChildren();
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', o.aria || 'Gráfica de barras');
    const gy = svg.append('g').attr('class', 'sa-axis');
    gy.call(d3.axisLeft(y).ticks(Math.max(3, Math.floor(H / 60))).tickSize(0).tickFormat((v) => NF.format(v)));
    let ml = 8; gy.selectAll('text').each(function () { ml = Math.max(ml, this.getComputedTextLength() + 12); });
    gy.attr('transform', `translate(${ml - 4},0)`); gy.select('.domain').remove();
    const x = d3.scaleBand().domain(cats.map((_, i) => i)).range([ml, W - (o.refLabel ? 34 : 6)]).padding(cats.length > 10 ? 0.18 : 0.28);
    svg.append('g').selectAll('line').data(y.ticks(Math.max(3, Math.floor(H / 60)))).join('line').attr('x1', ml).attr('x2', W - 6).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', 'var(--cds-chart-grid)');
    const xs = svg.append('g').attr('class', 'sa-axis').attr('transform', `translate(0,${H - 30})`);
    const step = Math.ceil(cats.length / Math.max(1, Math.floor((W - ml) / 54)));
    xs.selectAll('text').data(cats).join('text').attr('x', (_, i) => x(i) + x.bandwidth() / 2).attr('y', 16).attr('text-anchor', 'middle').text((c, i) => (i % step === 0 ? c : ''));
    const inner = x.copy().domain(series.map((_, i) => i)).range([0, x.bandwidth()]).padding(0.08);
    cats.forEach((_, i) => {
      let acc = 0;
      series.forEach((se, j) => {
        const v = se.values[i] || 0;
        const bx = stacked ? x(i) : x(i) + inner(j);
        const bw = stacked ? x.bandwidth() : inner.bandwidth();
        const y0 = y(acc), y1 = y(acc + v);
        const col = typeof se.color === 'function' ? se.color(i, v) : se.color;
        if (v > 0) svg.append('rect').attr('x', bx).attr('width', bw).attr('y', stacked ? y1 : y(v)).attr('height', Math.max(0, stacked ? y0 - y1 : y(0) - y(v))).attr('rx', stacked ? 0 : 2).style('fill', col);
        if (stacked) acc += v;
      });
    });
    if (o.labels !== false) {
      cats.forEach((_, i) => {
        if (stacked || series.length === 1) {
          if (x.bandwidth() >= 22 && tops[i] > 0) svg.append('text').attr('class', 'sa-val').attr('x', x(i) + x.bandwidth() / 2).attr('y', y(tops[i]) - 5).attr('text-anchor', 'middle').text(NF.format(tops[i]));
        } else if (inner.bandwidth() >= 18) {
          series.forEach((se, j) => { const v = se.values[i] || 0; if (v > 0) svg.append('text').attr('class', 'sa-val sa-val-s').attr('x', x(i) + inner(j) + inner.bandwidth() / 2).attr('y', y(v) - 4).attr('text-anchor', 'middle').text(NF.format(v)); });
        }
      });
    }
    if (o.ref) {
      const pts = [];
      o.ref.forEach((v, i) => { if (v != null) pts.push([x(i) - x.step() * x.paddingInner() / 2, y(v)], [x(i) + x.bandwidth() + x.step() * x.paddingInner() / 2, y(v)]); });
      if (pts.length) {
        svg.append('path').attr('d', d3.line()(pts)).style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', 1.5).style('stroke-dasharray', '5 4');
        if (o.refLabel) { const lv = [...o.ref].reverse().find((v) => v != null); svg.append('text').attr('class', 'sa-val').attr('x', W - 32).attr('y', y(lv) + 4).text(NF.format(lv)); }
      }
    }
    const tip = SA.tip(el);
    svg.append('g').selectAll('rect').data(cats).join('rect').attr('x', (_, i) => x(i) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', 0).attr('height', H - 30).style('fill', 'transparent')
      .on('pointermove', (ev, c) => {
        const i = cats.indexOf(c);
        const lines = series.filter((se) => !stacked || (se.values[i] || 0) > 0).map((se) => ({k: se.name, v: (o.fmt || SA.n)(se.values[i] || 0), color: typeof se.color === 'function' ? se.color(i, se.values[i]) : se.color}));
        if (stacked) lines.reverse().push({k: 'Total', v: (o.fmt || SA.n)(tops[i])});
        if (o.ref && o.ref[i] != null) lines.push({k: o.refName || 'Referencia', v: SA.n(o.ref[i])});
        if (o.extra) lines.push(...o.extra(i));
        tip.show(ev, o.tipTitle ? o.tipTitle(i) : c, lines);
      })
      .on('pointerleave', () => tip.hide());
  };

  /* ---------- Líneas ---------- */
  SA.lines = (el, o) => {
    const W = Math.max(280, el.clientWidth || 600);
    const H = o.height || 240;
    const cats = o.cats; const series = o.series;
    const vals = series.flatMap((s) => s.values.filter((v) => v != null));
    const lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
    const y = d3.scaleLinear().domain([lo, hi * 1.1]).nice().range([H - 28, 14]);
    el.replaceChildren();
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', o.aria || 'Gráfica de líneas');
    const gy = svg.append('g').attr('class', 'sa-axis');
    gy.call(d3.axisLeft(y).ticks(4).tickSize(0).tickFormat((v) => (o.yfmt || ((z) => NF.format(z)))(v)));
    let ml = 8; gy.selectAll('text').each(function () { ml = Math.max(ml, this.getComputedTextLength() + 12); });
    gy.attr('transform', `translate(${ml - 4},0)`); gy.select('.domain').remove();
    const x = d3.scalePoint().domain(cats.map((_, i) => i)).range([ml + 10, W - 16]);
    svg.append('g').selectAll('line').data(y.ticks(4)).join('line').attr('x1', ml).attr('x2', W - 6).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => (d === 0 && lo < 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)'));
    const step = Math.ceil(cats.length / Math.max(1, Math.floor((W - ml) / 54)));
    svg.append('g').attr('class', 'sa-axis').selectAll('text').data(cats).join('text').attr('x', (_, i) => x(i)).attr('y', H - 10).attr('text-anchor', 'middle').text((c, i) => (i % step === 0 ? c : ''));
    series.forEach((s, j) => {
      const col = s.color || SA.color(j);
      const pts = s.values.map((v, i) => [i, v]).filter((p) => p[1] != null);
      svg.append('path').attr('d', d3.line().x((p) => x(p[0])).y((p) => y(p[1]))(pts)).style('fill', 'none').style('stroke', col).style('stroke-width', 2).style('stroke-dasharray', s.dash || null);
      svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p[0])).attr('cy', (p) => y(p[1])).attr('r', 3).style('fill', col);
      if (o.endLabels && pts.length && series.length <= 6) {
        const last = pts[pts.length - 1];
        if (o.lastValue) svg.append('text').attr('class', 'sa-val').attr('x', x(last[0])).attr('y', y(last[1]) - 8).attr('text-anchor', 'end').text((o.vfmt || SA.n)(last[1]));
      }
    });
    if (o.pointLabels && series.length === 1 && x.step() > 34) {
      series[0].values.forEach((v, i) => { if (v != null) svg.append('text').attr('class', 'sa-val sa-val-s').attr('x', x(i)).attr('y', y(v) - 8).attr('text-anchor', 'middle').text((o.vfmt || SA.n)(v)); });
    }
    const tip = SA.tip(el);
    const half = cats.length > 1 ? x.step() / 2 : W / 2;
    svg.append('g').selectAll('rect').data(cats).join('rect').attr('x', (_, i) => x(i) - half).attr('width', half * 2).attr('y', 0).attr('height', H - 28).style('fill', 'transparent')
      .on('pointermove', (ev, c) => { const i = cats.indexOf(c); tip.show(ev, o.tipTitle ? o.tipTitle(i) : c, series.filter((s) => s.values[i] != null).map((s) => ({k: s.name, v: (o.vfmt || SA.n)(s.values[i]), color: s.color || SA.color(series.indexOf(s))}))); })
      .on('pointerleave', () => tip.hide());
  };

  /* ---------- Barras horizontales (HTML) ---------- */
  SA.hbars = (el, items, o = {}) => {
    el.replaceChildren();
    const max = Math.max(1, ...items.map((d) => d.value));
    const list = SA.el('div', {class: 'sa-hbars', role: 'list'});
    const tip = SA.tip(el);
    items.forEach((d) => {
      const row = SA.el('div', {class: 'sa-hbar', role: 'listitem'});
      row.append(SA.el('span', {class: 'sa-hbar-l'}, d.label));
      const track = SA.el('span', {class: 'sa-hbar-t'});
      const fill = SA.el('span', {class: 'sa-hbar-f', style: `width:${(d.value / max) * 100}%;background:${d.color || o.color || SA.color(0)}`});
      track.append(fill);
      row.append(track, SA.el('span', {class: 'sa-hbar-v'}, (o.fmt || SA.n)(d.value) + (d.sub ? ' · ' + d.sub : '')));
      row.addEventListener('pointermove', (ev) => tip.show(ev, d.label, d.tip || [{k: o.name || 'Valor', v: (o.fmt || SA.n)(d.value)}]));
      row.addEventListener('pointerleave', () => tip.hide());
      list.append(row);
    });
    el.append(list);
  };

  /* ---------- Dona ---------- */
  SA.donut = (el, items, o = {}) => {
    const W = Math.max(240, el.clientWidth || 320);
    const S = Math.min(W, 260); const R = S / 2 - 4;
    el.replaceChildren();
    const total = d3.sum(items, (d) => d.value);
    const wrap = SA.el('div', {class: 'sa-donut'});
    el.append(wrap);
    const svg = d3.select(wrap).append('svg').attr('width', S).attr('height', S).attr('viewBox', `0 0 ${S} ${S}`).attr('role', 'img').attr('aria-label', o.aria || 'Distribución porcentual');
    const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`);
    const arcs = d3.pie().sort(null).value((d) => d.value)(items);
    const tip = SA.tip(el);
    g.selectAll('path').data(arcs).join('path').attr('d', d3.arc().innerRadius(R * 0.6).outerRadius(R)).style('fill', (d) => d.data.color).style('stroke', 'var(--color-bg)').style('stroke-width', 1.5)
      .on('pointermove', (ev, d) => tip.show(ev, d.data.label, [{k: o.name || 'Piezas', v: SA.n(d.data.value)}, {k: 'Participación', v: SA.pct((d.data.value / total) * 100)}]))
      .on('pointerleave', () => tip.hide());
    g.append('text').attr('class', 'sa-donut-n').attr('text-anchor', 'middle').attr('y', 4).text(NF.format(total));
    g.append('text').attr('class', 'sa-donut-l').attr('text-anchor', 'middle').attr('y', 24).text(o.unit || 'piezas');
    const leg = SA.el('ul', {class: 'sa-legend sa-legend-col'});
    items.forEach((d) => { const li = SA.el('li'); li.append(SA.el('i', {style: `background:${d.color}`}), SA.el('span', {}, d.label), SA.el('b', {}, SA.pct((d.value / total) * 100))); leg.append(li); });
    wrap.append(leg);
  };

  SA.legend = (el, items) => {
    const ul = SA.el('ul', {class: 'sa-legend'});
    items.forEach((d) => { const li = SA.el('li'); li.append(SA.el('i', {style: `background:${d.color}`}), SA.el('span', {}, d.label)); ul.append(li); });
    el.append(ul);
  };

  /* Versión estática: la fecha de los datos es la del corte. */
  SA.sync = {last: new Date(window.SA_CORTE || Date.now()), cambios: null, pedido: false, vioRefresco: false, error: null, rowsRef: null};
})();
