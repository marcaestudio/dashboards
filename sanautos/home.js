/* SANAUTOS · Home (propuesta visual Marca Estudio), navegación lateral y recursos de marca. */
(function () {
  const SA = window.SA;
  const {el, n, n1, n2, pct, signed} = SA;
  const ROJO = '#FF0000';
  const NEGRO = '#000000';
  const GRISES_PROP = ['#FF0000', '#222222', '#777777', '#BBBBBB', '#E5E5E5', '#555555', '#999999'];

  /* ---------- Recursos de marca (logo y gato astronauta) ---------- */
  const imagen = (id, alt, cls) => (box) => {
    const d = dash.data('marca');
    if (d.status !== 'ok' || !Array.isArray(d.data)) { box.replaceChildren(); return; }
    const r = d.data.find((x) => x.id === id);
    if (!r || !r.src) { box.replaceChildren(); return; }
    const prev = box.querySelector('img');
    if (prev && prev.getAttribute('src') === r.src) return;
    box.replaceChildren(el('img', {src: r.src, alt, class: cls, draggable: 'false'}));
  };
  dash.draw('img_gato', imagen('gato', 'Gato astronauta de Marca Estudio', 'sa-cat-pic'));
  dash.draw('img_logo', imagen('logo', 'Marca Estudio · Marketing lovers', 'sa-logo-pic'));

  /* ---------- Menú lateral (móvil) y estado de la sección activa ---------- */
  const app = () => document.querySelector('.sa-app');
  document.querySelectorAll('[data-sa-menu]').forEach((b) => b.addEventListener('click', () => {
    const a = app(); if (!a) return;
    const open = !a.classList.contains('sa-nav-open');
    a.classList.toggle('sa-nav-open', open);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }));
  const marcarSeccion = () => {
    const a = app(); if (!a) return;
    const activa = [...document.querySelectorAll('[data-sec]')].find((s) => !s.hidden);
    a.classList.toggle('sa-on-home', !!activa && activa.getAttribute('data-sec') === 'home');
  };
  document.querySelectorAll('.sa-nav [data-tab]').forEach((b) => b.addEventListener('click', () => {
    const a = app(); if (a) a.classList.remove('sa-nav-open');
    document.querySelectorAll('[data-sa-menu]').forEach((m) => m.setAttribute('aria-expanded', 'false'));
    setTimeout(marcarSeccion, 0);
    const main = document.querySelector('.sa-main'); if (main && main.scrollIntoView && window.innerWidth < 900) main.scrollIntoView({block: 'start'});
  }));
  marcarSeccion();

  /* ---------- Período (selector del encabezado) ---------- */
  /* Selección libre de uno o varios meses (param «meses»); vacío = todos o el rango de Filtros. */
  const setMeses = (list) => {
    const ps = SA.periodos();
    const todos = !list.length || list.length === ps.length;
    dash.setParams({anio: '', desde: '', hasta: '', meses: todos ? [] : ps.map((r) => r.periodo).filter((x) => list.includes(x))});
  };
  const presets = () => {
    const ps = SA.periodos();
    const out = [{label: 'Todos los meses', list: ps.map((r) => r.periodo)}];
    const anios = [...new Set(ps.map((r) => r.anio))];
    if (anios.length > 1) for (const y of anios) out.push({label: `Año ${y}`, list: ps.filter((r) => r.anio === y).map((r) => r.periodo)});
    const cerr = ps.filter((r) => !r.parcial);
    if (cerr.length) out.push({label: 'Último mes cerrado', list: [cerr[cerr.length - 1].periodo]});
    if (cerr.length >= 3) out.push({label: 'Últimos 3 meses cerrados', list: cerr.slice(-3).map((r) => r.periodo)});
    const cur = ps.find((r) => r.parcial);
    if (cur) out.push({label: 'Mes en curso', list: [cur.periodo]});
    return out;
  };
  dash.draw('f_periodo_txt', (e) => {
    const ps = SA.periodos();
    if (!ps.length) { e.textContent = '—'; return; }
    const s = SA.selPer(); const c = (r) => `${r.corto} ${r.anio}`;
    e.textContent = !s.length ? 'Sin meses' : s.length === ps.length ? `Todos (${c(ps[0])} – ${c(ps[ps.length - 1])})` : s.length === 1 ? s[0].etiqueta : SA.contiguo(s) ? `${c(s[0])} – ${c(s[s.length - 1])}` : `${s.length} meses: ${s.map((r) => SA.corto(r.periodo)).join(', ')}`;
  });
  dash.draw('f_periodo_rapido', (box) => {
    box.replaceChildren();
    if (!SA.ok('periodos')) return;
    const actual = SA.selPer().map((r) => r.periodo).join('|');
    for (const pr of presets()) {
      const b = el('button', {type: 'button', class: 'sa-pq', 'aria-pressed': pr.list.join('|') === actual ? 'true' : 'false'}, pr.label);
      b.addEventListener('click', () => setMeses(pr.list));
      box.append(b);
    }
  });
  dash.draw('f_periodo', (box) => {
    box.replaceChildren();
    if (!SA.ok('periodos')) { box.append(el('span', {class: 'sa-note'}, '—')); return; }
    const ps = SA.periodos();
    const on = new Set(SA.selPer().map((r) => r.periodo));
    for (const y of [...new Set(ps.map((r) => r.anio))]) {
      box.append(el('p', {class: 'sa-period-year'}, String(y)));
      const grid = el('div', {class: 'sa-period-grid'});
      for (const r of ps.filter((x) => x.anio === y)) {
        const lab = el('label', {class: 'sa-pm' + (on.has(r.periodo) ? ' sa-on' : ''), title: r.etiqueta + (r.parcial ? ' (en curso)' : '')});
        const cb = el('input', {type: 'checkbox'});
        cb.checked = on.has(r.periodo);
        cb.addEventListener('change', () => {
          const s = new Set(SA.selPer().map((x) => x.periodo));
          if (cb.checked) s.add(r.periodo); else s.delete(r.periodo);
          if (!s.size) { cb.checked = true; return; } // siempre queda al menos un mes
          setMeses([...s]);
        });
        lab.append(cb, el('span', {}, r.corto + (r.parcial ? '*' : '')));
        grid.append(lab);
      }
      box.append(grid);
    }
  });
  document.addEventListener('click', (ev) => {
    document.querySelectorAll('.sa-period-dd[open]').forEach((d) => { if (!d.contains(ev.target)) d.open = false; });
  });
  dash.draw('hd_periodo', (e) => { if (!SA.ok('periodos')) { e.textContent = '—'; return; } const s = SA.selPer(); e.textContent = SA.rango(s); });

  /* ---------- Gráfica de piezas vs alcance ---------- */
  const filtrosSinDup = () => SA.filtrosActivos().filter((f) => !f.startsWith('Sin posibles')).length > 0;
  dash.draw('ch_home', (box) => {
    if (!SA.ready(box, ['cubo', 'mensual', 'periodos'], 250)) return;
    const sel = SA.selPer();
    if (!sel.length) return SA.empty(box);
    const rows = SA.porPeriodo(SA.cubo(), sel);
    const ref = sel.map((p) => (SA.rows('mensual').find((r) => r.periodo === p.periodo) || {}).contratado ?? null);
    const filtrado = filtrosSinDup();
    const W = Math.max(300, box.clientWidth || 640), H = 250, mb = 26, mt = 22;
    const vals = rows.map((r) => r.piezas);
    const ymax = Math.max(1, ...vals, ...ref.filter((v) => v != null)) * 1.08;
    const y = d3.scaleLinear().domain([0, ymax]).nice().range([H - mb, mt]);
    box.replaceChildren();
    const svg = d3.select(box).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Piezas producidas por mes frente al alcance contratado');
    const gy = svg.append('g').attr('class', 'sa-axis');
    gy.call(d3.axisLeft(y).ticks(6).tickSize(0).tickFormat((v) => n(v)));
    let ml = 10; gy.selectAll('text').each(function () { ml = Math.max(ml, this.getComputedTextLength() + 14); });
    gy.attr('transform', `translate(${ml - 6},0)`); gy.select('.domain').remove();
    const mr = 46;
    const x = d3.scaleBand().domain(sel.map((_, i) => i)).range([ml, W - mr]).padding(0.16);
    svg.append('g').selectAll('line').data(y.ticks(6)).join('line').attr('x1', ml).attr('x2', W - mr + 8).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', '#EDEDED');
    rows.forEach((r, i) => {
      const over = !filtrado && ref[i] != null && r.piezas > ref[i];
      const col = filtrado ? ROJO : over ? ROJO : (ref[i] != null ? NEGRO : ROJO);
      svg.append('rect').attr('x', x(i)).attr('width', x.bandwidth()).attr('y', y(r.piezas)).attr('height', Math.max(0, y(0) - y(r.piezas))).style('fill', col);
      if (x.bandwidth() >= 18) svg.append('text').attr('class', 'sa-hv').attr('x', x(i) + x.bandwidth() / 2).attr('y', y(r.piezas) - 6).attr('text-anchor', 'middle').text(n(r.piezas));
      svg.append('text').attr('class', 'sa-hx').attr('x', x(i) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(sel[i].corto + (sel[i].parcial ? '*' : ''));
    });
    const refs = ref.filter((v) => v != null);
    if (refs.length) {
      const pts = [];
      ref.forEach((v, i) => { if (v != null) pts.push([x(i) - (x.step() * x.paddingInner()) / 2, y(v)], [x(i) + x.bandwidth() + (x.step() * x.paddingInner()) / 2, y(v)]); });
      svg.append('path').attr('d', d3.line()(pts)).style('fill', 'none').style('stroke', '#000').style('stroke-width', 1.4).style('stroke-dasharray', '6 4');
      const lv = refs[refs.length - 1];
      const g = svg.append('g').attr('transform', `translate(${W - mr + 6},${y(lv)})`);
      g.append('rect').attr('x', 0).attr('y', -9).attr('width', 36).attr('height', 18).attr('rx', 5).style('fill', '#000');
      g.append('text').attr('class', 'sa-hpill').attr('x', 18).attr('y', 4).attr('text-anchor', 'middle').text(n(lv));
    }
    const tip = SA.tip(box);
    svg.append('g').selectAll('rect').data(sel).join('rect').attr('x', (_, i) => x(i) - (x.step() * x.paddingInner()) / 2).attr('width', x.step()).attr('y', 0).attr('height', H - mb).style('fill', 'transparent')
      .on('pointermove', (ev, p) => {
        const i = sel.indexOf(p);
        const lines = [{k: 'Piezas producidas', v: n(rows[i].piezas), color: ROJO}];
        if (ref[i] != null) lines.push({k: 'Alcance contratado', v: n(ref[i])}, {k: 'Diferencia', v: signed(rows[i].piezas - ref[i])});
        lines.push({k: 'Solicitudes', v: n(rows[i].solicitudes)}, {k: 'Conceptos', v: n(rows[i].conceptos)});
        tip.show(ev, p.etiqueta + (p.parcial ? ' (corte parcial)' : ''), lines);
      })
      .on('pointerleave', () => tip.hide());
  });
  dash.draw('home_alc', (e) => {
    if (!SA.ok('mensual', 'periodos')) { e.textContent = '—'; return; }
    const vals = [...new Set(SA.rows('mensual').filter((r) => SA.selPer().some((p) => p.periodo === r.periodo) && r.contratado != null).map((r) => r.contratado))];
    e.textContent = vals.length ? vals.map(n).join(' / ') : '—';
  });
  dash.draw('home_nota', (e) => {
    if (!SA.ok('periodos')) { e.textContent = ''; return; }
    const parts = [];
    if (SA.selPer().some((p) => p.parcial)) parts.push('* Mes con corte parcial.');
    if (filtrosSinDup()) parts.push('Con filtros activos las barras muestran solo una parte de la producción.');
    e.textContent = parts.join(' ');
  });

  /* ---------- Cumplimiento del alcance (medidor) ---------- */
  dash.draw('ch_radial', (box) => {
    if (!SA.ready(box, ['mensual', 'periodos'], 230)) return;
    const pf = SA.P().sin_dup ? 'piezas_sin_dup' : 'piezas';
    const per = new Set(SA.selPer().map((p) => p.periodo));
    const ms = SA.rows('mensual').filter((r) => per.has(r.periodo) && r.contratado != null);
    box.replaceChildren();
    if (!ms.length) { SA.empty(box, 'No hay alcance configurado para el período.'); return; }
    const C = SA.sum(ms, 'contratado'), P = SA.sum(ms, pf);
    const sobre = P > C;
    const frac = sobre ? Math.min((P - C) / C, 1) : Math.min(P / C, 1);
    const S = 236, R = 108, w = 15, a0 = -0.75 * Math.PI, a1 = 0.75 * Math.PI;
    const svg = d3.select(box).append('svg').attr('width', S).attr('height', S - 16).attr('viewBox', `0 0 ${S} ${S - 16}`).attr('role', 'img')
      .attr('aria-label', sobre ? `Producción ${pct(((P - C) / C) * 100)} sobre el alcance` : `Cumplimiento ${pct((P / C) * 100)} del alcance`);
    const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`);
    const arc = d3.arc().innerRadius(R - w).outerRadius(R).cornerRadius(w / 2);
    g.append('path').attr('d', arc({startAngle: a0, endAngle: a1})).style('fill', '#E5E5E5');
    if (frac > 0) g.append('path').attr('d', arc({startAngle: a0, endAngle: a0 + (a1 - a0) * frac})).style('fill', ROJO);
    g.append('text').attr('class', 'sa-rad-n').attr('text-anchor', 'middle').attr('y', -4).text(sobre ? '+' + pct(((P - C) / C) * 100) : pct((P / C) * 100));
    g.append('text').attr('class', 'sa-rad-l').attr('text-anchor', 'middle').attr('y', 18).text(sobre ? 'sobre el alcance' : 'del alcance');
    g.append('text').attr('class', 'sa-rad-s').attr('text-anchor', 'middle').attr('y', 40).text(`${n(P)} / ${n(C)} piezas`);
    box.append(el('p', {class: 'sa-rad-foot'}, `Cumplimiento: ${pct((P / C) * 100)}${SA.filtrosActivos().length ? ' · toda la cuenta' : ''}`));
  });

  /* ---------- Operación mensual (tabla del home) ---------- */
  dash.draw('tb_home_mensual', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const all = SA.periodos(); const sel = SA.selPer();
    const T = {solicitudes: 0, conceptos: 0, piezas: 0};
    for (const p of sel) {
      const t = SA.tot(SA.cubo({per: [p]}));
      const i = all.findIndex((r) => r.periodo === p.periodo);
      const prev = i > 0 ? SA.tot(SA.cubo({per: [all[i - 1]]})).piezas : null;
      const tr = el('tr');
      const mes = `${p.corto} ${p.anio}${p.parcial ? '*' : ''}`;
      tr.append(el('td', {}, mes), el('td', {class: 'r'}, n(t.solicitudes)), el('td', {class: 'r'}, n(t.conceptos)), el('td', {class: 'r'}, n(t.piezas)),
        el('td', {class: 'r'}, n2(t.solicitudes ? t.piezas / t.solicitudes : null)), el('td', {class: 'r'}, n2(t.solicitudes ? t.conceptos / t.solicitudes : null)),
        el('td', {class: 'r'}, prev ? signed(((t.piezas - prev) / prev) * 100, n1) + ' %' : '—'));
      tb.append(tr);
      T.solicitudes += t.solicitudes; T.conceptos += t.conceptos; T.piezas += t.piezas;
    }
    const tr = el('tr', {class: 'sa-total-red'});
    tr.append(el('td', {}, 'Total'), el('td', {class: 'r'}, n(T.solicitudes)), el('td', {class: 'r'}, n(T.conceptos)), el('td', {class: 'r'}, n(T.piezas)),
      el('td', {class: 'r'}, n2(T.solicitudes ? T.piezas / T.solicitudes : null)), el('td', {class: 'r'}, n2(T.solicitudes ? T.conceptos / T.solicitudes : null)), el('td', {class: 'r'}, '—'));
    tb.append(tr);
  });

  /* ---------- Consumo por propietario (dona + tabla) ---------- */
  const props = () => SA.group(SA.cubo(), 'propietario').filter((r) => r.piezas > 0).sort((a, b) => b.piezas - a.piezas);
  const colProp = (i) => GRISES_PROP[Math.min(i, GRISES_PROP.length - 1)];
  dash.draw('ch_home_donut', (box) => {
    if (!SA.ready(box, ['cubo', 'periodos'], 210)) return;
    const rows = props(); box.replaceChildren();
    if (!rows.length) return SA.empty(box);
    const T = d3.sum(rows, (r) => r.piezas);
    const S = 210, R = 100;
    const svg = d3.select(box).append('svg').attr('width', S).attr('height', S).attr('viewBox', `0 0 ${S} ${S}`).attr('role', 'img').attr('aria-label', 'Participación de cada propietario en las piezas producidas');
    const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`);
    const tip = SA.tip(box);
    g.selectAll('path').data(d3.pie().sort(null).value((d) => d.piezas)(rows)).join('path')
      .attr('d', d3.arc().innerRadius(R * 0.56).outerRadius(R)).style('fill', (d) => colProp(d.index)).style('stroke', '#fff').style('stroke-width', 1.5)
      .on('pointermove', (ev, d) => tip.show(ev, d.data.key, [{k: 'Piezas', v: n(d.data.piezas)}, {k: 'Participación', v: pct((d.data.piezas / T) * 100)}, {k: 'Solicitudes', v: n(d.data.solicitudes)}]))
      .on('pointerleave', () => tip.hide());
    const ic = g.append('g').attr('transform', 'translate(-20,-20) scale(1.65)').style('fill', 'none').style('stroke', '#000').style('stroke-width', 1.6).style('stroke-linecap', 'round').style('stroke-linejoin', 'round');
    ic.append('path').attr('d', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2');
    ic.append('circle').attr('cx', 9).attr('cy', 7).attr('r', 4);
    ic.append('path').attr('d', 'M22 21v-2a4 4 0 0 0-3-3.87');
    ic.append('path').attr('d', 'M16 3.13a4 4 0 0 1 0 7.75');
  });
  dash.draw('tb_home_prop', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const rows = props(); const T = SA.sum(rows, 'piezas');
    rows.forEach((r, i) => {
      const tr = el('tr');
      const td = el('td'); td.append(el('i', {class: 'sa-dot', style: `background:${colProp(i)}`}), el('span', {}, r.key));
      tr.append(td, el('td', {class: 'r'}, n(r.piezas)), el('td', {class: 'r'}, pct(T ? (r.piezas / T) * 100 : null)));
      tb.append(tr);
    });
    const tr = el('tr', {class: 'sa-total-gray'});
    tr.append(el('td', {}, 'Total'), el('td', {class: 'r'}, n(T)), el('td', {class: 'r'}, '100 %'));
    tb.append(tr);
  });
})();
