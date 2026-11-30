/* SANAUTOS · dibujo de cada sección. Todo número sale de los datos de la hoja. */
(function () {
  const SA = window.SA;
  const {el, n, n1, n2, pct, signed} = SA;
  const ROJO = 'var(--sa-red)';
  const NEGRO = 'var(--sa-bar)';
  const ALCANCE_TXT = 'alcance contratado';

  /* ---------- Pestañas ---------- */
  const tabs = () => document.querySelectorAll('.sa-nav [data-tab]');
  const abrir = (id, link) => {
    let found = false;
    document.querySelectorAll('[data-sec]').forEach((s) => { const on = s.getAttribute('data-sec') === id; s.hidden = !on; if (on) found = true; });
    if (!found) return;
    tabs().forEach((b) => b.setAttribute('aria-selected', b.getAttribute('data-tab') === id ? 'true' : 'false'));
    if (link) dash.setLink(id);
  };
  tabs().forEach((b) => b.addEventListener('click', () => abrir(b.getAttribute('data-tab'), true)));
  const h = (location.hash || '').replace('#', '');
  if (h) abrir(h, false);

  /* ---------- Controles ---------- */
  document.querySelectorAll('[data-sa-reset]').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
  document.querySelectorAll('[data-sa-dup]').forEach((c) => c.addEventListener('change', () => dash.setParams({sin_dup: !!c.checked})));
  document.querySelectorAll('[data-sa-dim]').forEach((s) => s.addEventListener('change', () => dash.setParams({dim: s.value})));
  const imprimir = (modo) => {
    const app = document.querySelector('.sa-app'); if (!app) return;
    const secs = [...document.querySelectorAll('[data-sec]')];
    const antes = secs.map((s) => s.hidden);
    secs.forEach((s) => { s.hidden = modo === 'completo' ? false : s.getAttribute('data-sec') !== 'informe'; });
    app.classList.add('sa-print', 'sa-print-' + modo);
    let hecho = false;
    const fin = () => { if (hecho) return; hecho = true; app.classList.remove('sa-print', 'sa-print-resumen', 'sa-print-completo'); secs.forEach((s, i) => { s.hidden = antes[i]; }); };
    window.addEventListener('afterprint', fin, {once: true});
    setTimeout(() => { try { window.print(); } catch (e) { /* el navegador bloqueó la impresión */ } setTimeout(fin, 500); }, 1200);
  };
  document.querySelectorAll('[data-sa-pdf]').forEach((b) => b.addEventListener('click', () => imprimir(b.getAttribute('data-sa-pdf'))));
  SA.q = '';
  document.querySelectorAll('[data-sa-q]').forEach((i) => i.addEventListener('input', () => { SA.q = i.value; document.querySelectorAll('[data-draw="tb_registros"],[data-draw="reg_count"]').forEach((e) => drawOne(e)); }));
  const drawFns = {};
  const drawOne = (e) => { const f = drawFns[e.getAttribute('data-draw')]; if (f) f(e); };
  const draw = (name, fn) => { drawFns[name] = fn; dash.draw(name, fn); };
  dash.onData(() => {
    const p = SA.P();
    document.querySelectorAll('[data-sa-dup]').forEach((c) => { c.checked = !!p.sin_dup; });
    document.querySelectorAll('[data-sa-dim]').forEach((s) => { s.value = p.dim || 'tipo'; });
    document.querySelectorAll('[data-sa-col]').forEach((i) => { i.style.background = SA.color(Number(i.getAttribute('data-sa-col'))); });
  });

  const selectDraw = (name, param, opts) => draw(name, (sel) => {
    const list = opts();
    const cur = SA.P()[param] || '';
    sel.replaceChildren(new Option(list.all, ''), ...list.items.map((o) => new Option(o.label, o.value)));
    if (cur && !list.items.some((o) => o.value === cur)) sel.append(new Option(cur, cur));
    sel.value = cur;
    sel.onchange = () => dash.setParams({[param]: sel.value || '', ...(['anio', 'desde', 'hasta'].includes(param) ? {meses: []} : {})});
  });
  const distinct = (field, skip) => [...new Set(SA.cubo({per: SA.selPer(), skip: [skip]}).map((r) => r[field]))].filter((v) => v != null).sort((a, b) => String(a).localeCompare(String(b), 'es'));
  selectDraw('f_anio', 'anio', () => ({all: 'Todos', items: [...new Set(SA.periodos().map((r) => String(r.anio)))].map((y) => ({label: y, value: y}))}));
  selectDraw('f_desde', 'desde', () => ({all: 'Primer mes', items: SA.periodos().map((r) => ({label: r.etiqueta, value: r.periodo}))}));
  selectDraw('f_hasta', 'hasta', () => ({all: 'Último mes', items: SA.periodos().map((r) => ({label: r.etiqueta + (r.parcial ? ' (parcial)' : ''), value: r.periodo}))}));
  draw('f_props', (box) => {
    box.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) { box.append(el('span', {class: 'sa-note'}, '—')); return; }
    const ps = new Set(SA.selPer().map((p) => p.periodo));
    const ex = SA.excl();
    const names = [...new Set(SA.rows('cubo').filter((r) => ps.has(r.periodo)).map((r) => r.propietario))];
    for (const x of ex) if (!names.includes(x)) names.push(x);
    names.sort((a, b) => a.localeCompare(b, 'es'));
    for (const nm of names) {
      const lab = el('label', {class: 'sa-chip' + (ex.has(nm) ? ' sa-chip-off' : '')});
      const cb = el('input', {type: 'checkbox'});
      cb.checked = !ex.has(nm);
      cb.addEventListener('change', () => { const s = SA.excl(); if (cb.checked) s.delete(nm); else s.add(nm); dash.setParams({prop_excl: [...s]}); });
      lab.append(cb, el('span', {}, nm));
      box.append(lab);
    }
    const todos = el('button', {type: 'button', class: 'sa-chip-btn'}, 'Seleccionar todos');
    todos.addEventListener('click', () => dash.setParams({prop_excl: []}));
    box.append(todos);
  });
  selectDraw('f_unidad', 'unidad', () => ({all: 'Todas', items: distinct('unidad', 'unidad').map((v) => ({label: v, value: v}))}));
  selectDraw('f_marca', 'marca', () => ({all: 'Todas', items: distinct('marca', 'marca').map((v) => ({label: v, value: v}))}));
  selectDraw('f_tipo', 'tipo', () => ({all: 'Todos', items: distinct('tipo', 'tipo').map((v) => ({label: v, value: v}))}));
  selectDraw('f_estado', 'estado', () => ({all: 'Todos', items: distinct('estado', 'estado').map((v) => ({label: v, value: v}))}));
  draw('f_activos', (e) => { const f = SA.filtrosActivos(); e.textContent = f.length ? 'Filtros activos: ' + f.join(' · ') : ''; });

  /* ---------- Fecha de corte ---------- */
  const fmtFecha = (d) => d.toLocaleDateString('es-CO', {day: 'numeric', month: 'long', year: 'numeric'});
  draw('sync', (e) => { e.textContent = 'Datos con corte al ' + fmtFecha(SA.sync.last) + '.'; e.classList.add('sa-ok'); });

  /* ---------- Frase resumen ---------- */
  draw('tk_rango', (e) => { if (!SA.ok('periodos')) { e.textContent = '—'; return; } e.textContent = SA.rango(SA.selPer()); });
  for (const [name, f] of [['tk_sol', 'solicitudes'], ['tk_con', 'conceptos'], ['tk_pie', 'piezas']]) {
    draw(name, (e) => { if (!SA.ok('cubo', 'periodos')) { e.textContent = '—'; return; } e.textContent = n(SA.tot(SA.cubo())[f]); });
  }
  const mensSel = () => { const per = new Set(SA.selPer().map((r) => r.periodo)); return SA.rows('mensual').filter((r) => per.has(r.periodo)); };
  const P_ = () => (SA.P().sin_dup ? 'piezas_sin_dup' : 'piezas');
  const D_ = () => (SA.P().sin_dup ? 'diferencia_sin_dup' : 'diferencia');
  draw('tk_alcance', (e) => {
    if (!SA.ok('mensual', 'periodos')) { e.textContent = '—'; return; }
    const m = mensSel().filter((r) => r.contratado != null);
    const completos = m.filter((r) => !SA.esParcial(r.periodo));
    const sobre = completos.filter((r) => r[D_()] > 0).length;
    const parc = m.filter((r) => SA.esParcial(r.periodo));
    let t = completos.length ? `${sobre} de ${completos.length} meses cerrados superaron el ${ALCANCE_TXT}.` : '';
    if (parc.length) t += ` ${SA.label(parc[0].periodo)} sigue en curso (${n(parc[0][P_()])} piezas a la fecha).`;
    if (SA.filtrosActivos().length) t += ' Cifras filtradas.';
    e.textContent = t.trim() || '—';
  });

  /* ---------- KPIs ---------- */
  draw('kpi', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'])) return;
    const m = e.getAttribute('data-metric');
    const t = SA.tot(SA.cubo());
    e.textContent = m === 'horas' ? n1(t.horas) : n(t[m]);
  });
  draw('kpidelta', (e) => {
    e.classList.remove('sa-up', 'sa-down');
    if (!SA.ok('cubo', 'periodos')) { e.textContent = '—'; return; }
    const m = e.getAttribute('data-metric');
    const prev = SA.prevPer();
    const sel = SA.selPer();
    if (!prev.length || !sel.length) { e.textContent = 'Sin período anterior para comparar'; return; }
    const a = SA.tot(SA.cubo({per: prev}))[m], b = SA.tot(SA.cubo())[m];
    if (!a) { e.textContent = 'Sin datos en el período anterior'; return; }
    const v = ((b - a) / a) * 100;
    const parcial = sel.some((r) => r.parcial);
    e.textContent = `${signed(v, n1)} % frente a ${SA.rango(prev)}${parcial ? ' · incluye un mes parcial' : ''}`;
    e.classList.add(v >= 0 ? 'sa-up' : 'sa-down');
  });
  draw('kpi_nota', (e) => {
    if (!SA.ok('cubo', 'periodos')) { e.textContent = '—'; return; }
    const sel = SA.selPer();
    const parts = [`Período: ${SA.rango(sel)}.`];
    if (sel.some((r) => r.parcial)) parts.push('Incluye un mes con corte parcial: sus cifras pueden aumentar al cierre.');
    e.textContent = parts.join(' ');
  });
  draw('ratio', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'])) return;
    const t = SA.tot(SA.cubo());
    const m = e.getAttribute('data-metric');
    const meses = SA.selPer().filter((r) => !r.parcial).length;
    const v = {pps: t.solicitudes ? t.piezas / t.solicitudes : null, cps: t.solicitudes ? t.conceptos / t.solicitudes : null, ppc: t.conceptos ? t.piezas / t.conceptos : null,
      pmes: meses ? SA.tot(SA.cubo({per: SA.selPer().filter((r) => !r.parcial)})).piezas / meses : null,
      hpp: t.piezas_con_horas ? t.horas / t.piezas_con_horas : null}[m];
    e.textContent = v == null ? 'Sin datos' : (m === 'pmes' ? n(v) : n2(v));
  });

  /* ---------- Gráfica general: piezas vs alcance ---------- */
  draw('ch_general', (e) => {
    if (!SA.ready(e, ['cubo', 'mensual', 'periodos'], 280)) return;
    const sel = SA.selPer();
    if (!sel.length) return SA.empty(e);
    const rows = SA.porPeriodo(SA.cubo(), sel);
    const ref = sel.map((p) => (SA.rows('mensual').find((r) => r.periodo === p.periodo) || {}).contratado ?? null);
    const filtrado = SA.filtrosActivos().filter((f) => !f.startsWith('Sin posibles')).length > 0;
    SA.bars(e, {
      cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')),
      series: [{name: 'Piezas producidas', values: rows.map((r) => r.piezas), color: (i, v) => (!filtrado && ref[i] != null && v > ref[i] ? ROJO : NEGRO)}],
      ref, refName: 'Alcance contratado', refLabel: true, height: 280,
      tipTitle: (i) => sel[i].etiqueta + (sel[i].parcial ? ' (corte parcial)' : ''),
      extra: (i) => (ref[i] != null ? [{k: 'Diferencia', v: signed(rows[i].piezas - ref[i])}] : []),
      aria: 'Piezas producidas por mes y alcance contratado',
    });
    if (sel.some((p) => p.parcial)) e.append(el('p', {class: 'sa-note'}, '* Mes con corte parcial.'));
    if (filtrado) e.append(el('p', {class: 'sa-note'}, 'Con filtros activos las barras muestran solo una parte de la producción; el color rojo de excedente se aplica sin filtros.'));
  });

  /* ---------- Tabla resumen por propietario ---------- */
  const propRows = () => SA.group(SA.cubo(), 'propietario').sort((a, b) => b.piezas - a.piezas);
  draw('tb_prop_resumen', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const rows = propRows(); const T = SA.tot(SA.cubo());
    if (!rows.length) { const tr = el('tr'); tr.append(el('td', {colspan: 5}, 'Sin registros para los filtros.')); tb.append(tr); return; }
    for (const r of rows) {
      const tr = el('tr');
      tr.append(el('td', {}, r.key), el('td', {class: 'r'}, n(r.solicitudes)), el('td', {class: 'r'}, n(r.conceptos)), el('td', {class: 'r'}, n(r.piezas)), el('td', {class: 'r'}, pct(T.piezas ? (r.piezas / T.piezas) * 100 : null)));
      tb.append(tr);
    }
    const tr = el('tr', {class: 'sa-total'});
    tr.append(el('td', {}, 'Total'), el('td', {class: 'r'}, n(T.solicitudes)), el('td', {class: 'r'}, n(T.conceptos)), el('td', {class: 'r'}, n(T.piezas)), el('td', {class: 'r'}, '100 %'));
    tb.append(tr);
  });

  const item = (ul, tag, text, cls) => { const li = el('li', {class: cls || ''}); if (tag) li.append(el('span', {class: 'sa-tag'}, tag)); li.append(el('span', {}, text)); ul.append(li); };

  /* ---------- Operación mensual ---------- */
  draw('ch_operacion', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 300)) return;
    const sel = SA.selPer(); if (!sel.length) return SA.empty(e);
    const rows = SA.porPeriodo(SA.cubo(), sel);
    SA.bars(e, {cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')), tipTitle: (i) => sel[i].etiqueta,
      series: [{name: 'Solicitudes / tareas', values: rows.map((r) => r.solicitudes), color: SA.color(0)}, {name: 'Conceptos gráficos', values: rows.map((r) => r.conceptos), color: SA.color(1)}, {name: 'Piezas producidas', values: rows.map((r) => r.piezas), color: SA.color(2)}],
      height: 300, aria: 'Solicitudes, conceptos y piezas por mes'});
  });
  draw('ch_variacion', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 240)) return;
    const all = SA.periodos(); const sel = SA.selPer(); if (!sel.length) return SA.empty(e);
    const vals = sel.map((p) => { const i = all.findIndex((r) => r.periodo === p.periodo); if (i < 1) return null; const a = SA.tot(SA.cubo({per: [all[i - 1]]})).piezas, b = SA.tot(SA.cubo({per: [p]})).piezas; return a ? Math.round(((b - a) / a) * 1000) / 10 : null; });
    SA.lines(e, {cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')), series: [{name: 'Variación de piezas', values: vals, color: SA.color(0)}], height: 240, yfmt: (v) => n(v) + ' %', vfmt: (v) => signed(v, n1) + ' %', pointLabels: true, tipTitle: (i) => sel[i].etiqueta, aria: 'Variación porcentual mensual de piezas'});
  });
  draw('extremos', (ul) => {
    ul.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) { item(ul, null, '—'); return; }
    const sel = SA.selPer(); const rows = SA.porPeriodo(SA.cubo(), sel).filter((r) => !SA.esParcial(r.periodo));
    if (!rows.length) { item(ul, null, 'No hay meses cerrados en el período.'); return; }
    for (const [lab, f] of [['piezas', 'piezas'], ['solicitudes', 'solicitudes'], ['conceptos', 'conceptos']]) {
      const s = [...rows].sort((a, b) => b[f] - a[f]);
      item(ul, 'Medido', `Más ${lab}: ${SA.label(s[0].periodo)} (${n(s[0][f])}). Menos: ${SA.label(s[s.length - 1].periodo)} (${n(s[s.length - 1][f])}).`);
    }
    const parc = sel.filter((p) => p.parcial);
    if (parc.length) item(ul, 'Nota', `${parc.map((p) => p.etiqueta).join(', ')} no se compara porque el mes no ha terminado.`);
  });
  draw('tb_mensual', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const all = SA.periodos(); const sel = SA.selPer();
    const T = {solicitudes: 0, conceptos: 0, piezas: 0, horas: 0};
    for (const p of sel) {
      const t = SA.tot(SA.cubo({per: [p]}));
      const i = all.findIndex((r) => r.periodo === p.periodo);
      const prev = i > 0 ? SA.tot(SA.cubo({per: [all[i - 1]]})).piezas : null;
      const tr = el('tr');
      tr.append(el('td', {}, p.etiqueta), el('td', {class: 'r'}, n(t.solicitudes)), el('td', {class: 'r'}, n(t.conceptos)), el('td', {class: 'r'}, n(t.piezas)),
        el('td', {class: 'r'}, n2(t.solicitudes ? t.piezas / t.solicitudes : null)), el('td', {class: 'r'}, n2(t.solicitudes ? t.conceptos / t.solicitudes : null)),
        el('td', {class: 'r'}, prev ? signed(((t.piezas - prev) / prev) * 100, n1) + ' %' : '—'),
        el('td', {}, p.parcial ? 'Parcial (mes en curso)' : 'Completo'));
      tb.append(tr);
      for (const k of Object.keys(T)) T[k] += t[k];
    }
    const tr = el('tr', {class: 'sa-total'});
    tr.append(el('td', {}, 'Total'), el('td', {class: 'r'}, n(T.solicitudes)), el('td', {class: 'r'}, n(T.conceptos)), el('td', {class: 'r'}, n(T.piezas)), el('td', {class: 'r'}, n2(T.solicitudes ? T.piezas / T.solicitudes : null)), el('td', {class: 'r'}, n2(T.solicitudes ? T.conceptos / T.solicitudes : null)), el('td', {class: 'r'}, '—'), el('td', {}, ''));
    tb.append(tr);
  });

  /* ---------- Propietarios ---------- */
  const propColor = () => { const names = [...new Set(SA.rows('cubo').map((r) => r.propietario))].sort((a, b) => a.localeCompare(b, 'es')); return (p) => SA.color(names.indexOf(p)); };
  draw('ch_prop_share', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 200)) return;
    const rows = propRows(); const T = SA.tot(SA.cubo()); if (!rows.length) return SA.empty(e);
    const col = propColor();
    SA.hbars(e, rows.map((r) => ({label: r.key, value: r.piezas, sub: pct((r.piezas / T.piezas) * 100), color: col(r.key), tip: [{k: 'Piezas', v: n(r.piezas)}, {k: 'Solicitudes', v: n(r.solicitudes)}, {k: 'Conceptos', v: n(r.conceptos)}, {k: 'Participación', v: pct((r.piezas / T.piezas) * 100)}]})), {name: 'Piezas'});
  });
  draw('prop_hallazgos', (ul) => {
    ul.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) { item(ul, null, '—'); return; }
    const rows = propRows(); const T = SA.tot(SA.cubo()); if (!rows.length) { item(ul, null, 'Sin registros.'); return; }
    const bySol = [...rows].sort((a, b) => b.solicitudes - a.solicitudes);
    item(ul, 'Medido', `Mayor volumen de piezas: ${rows[0].key} (${n(rows[0].piezas)}, ${pct((rows[0].piezas / T.piezas) * 100)}).`);
    item(ul, 'Medido', `Mayor número de solicitudes: ${bySol[0].key} (${n(bySol[0].solicitudes)}, ${pct((bySol[0].solicitudes / T.solicitudes) * 100)}).`);
    const top2 = rows.slice(0, 2).reduce((s, r) => s + r.piezas, 0);
    if (rows.length > 2) item(ul, 'Medido', `Los dos primeros propietarios suman ${pct((top2 / T.piezas) * 100)} de las piezas.`);
    const ppsMax = [...rows].filter((r) => r.solicitudes >= 3).sort((a, b) => b.piezas / b.solicitudes - a.piezas / a.solicitudes)[0];
    if (ppsMax) item(ul, 'Medido', `Solicitudes más grandes: ${ppsMax.key}, con ${n2(ppsMax.piezas / ppsMax.solicitudes)} piezas por solicitud.`);
  });
  draw('tb_propietarios', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const rows = propRows(); const T = SA.tot(SA.cubo());
    for (const r of rows) {
      const tr = el('tr');
      tr.append(el('td', {}, r.key), el('td', {class: 'r'}, n(r.solicitudes)), el('td', {class: 'r'}, pct(T.solicitudes ? (r.solicitudes / T.solicitudes) * 100 : null)), el('td', {class: 'r'}, n(r.conceptos)), el('td', {class: 'r'}, n(r.piezas)), el('td', {class: 'r'}, pct(T.piezas ? (r.piezas / T.piezas) * 100 : null)), el('td', {class: 'r'}, n2(r.solicitudes ? r.piezas / r.solicitudes : null)));
      tb.append(tr);
    }
    const tr = el('tr', {class: 'sa-total'});
    tr.append(el('td', {}, 'Total'), el('td', {class: 'r'}, n(T.solicitudes)), el('td', {class: 'r'}, '100 %'), el('td', {class: 'r'}, n(T.conceptos)), el('td', {class: 'r'}, n(T.piezas)), el('td', {class: 'r'}, '100 %'), el('td', {class: 'r'}, n2(T.solicitudes ? T.piezas / T.solicitudes : null)));
    tb.append(tr);
  });
  draw('ch_prop_evol', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 260)) return;
    const sel = SA.selPer(); const rows = propRows(); if (!sel.length || !rows.length) return SA.empty(e);
    const col = propColor();
    SA.lines(e, {cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')), tipTitle: (i) => sel[i].etiqueta, height: 260,
      series: rows.map((r) => ({name: r.key, color: col(r.key), values: sel.map((p) => SA.tot(SA.cubo({per: [p]}).filter((c) => c.propietario === r.key)).piezas)})), aria: 'Piezas por propietario y mes'});
  });
  draw('leg_prop_evol', (e) => { e.replaceChildren(); if (!SA.ok('cubo', 'periodos')) return; const col = propColor(); SA.legend(e, propRows().map((r) => ({label: r.key, color: col(r.key)}))); });
  const matrix = (tbl, key, label) => {
    tbl.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const sel = SA.selPer(); const rows = SA.group(SA.cubo(), key).sort((a, b) => b.piezas - a.piezas);
    const T = SA.tot(SA.cubo());
    const thead = el('thead'); const hr = el('tr');
    hr.append(el('th', {}, label), ...sel.map((p) => el('th', {class: 'r'}, SA.corto(p.periodo) + (p.parcial ? '*' : ''))), el('th', {class: 'r'}, 'Total'), el('th', {class: 'r'}, '% del total'));
    thead.append(hr);
    const tb = el('tbody');
    const max = Math.max(1, ...rows.flatMap((r) => sel.map((p) => SA.tot(SA.cubo({per: [p]}).filter((c) => c[key] === r.key)).piezas)));
    for (const r of rows) {
      const tr = el('tr'); tr.append(el('td', {}, r.key));
      for (const p of sel) {
        const v = SA.tot(SA.cubo({per: [p]}).filter((c) => c[key] === r.key)).piezas;
        const td = el('td', {class: 'r sa-heat'}, v ? n(v) : '·');
        if (v) td.style.setProperty('--h', String(Math.round((v / max) * 100) / 100));
        tr.append(td);
      }
      tr.append(el('td', {class: 'r b'}, n(r.piezas)), el('td', {class: 'r'}, pct(T.piezas ? (r.piezas / T.piezas) * 100 : null)));
      tb.append(tr);
    }
    const tr = el('tr', {class: 'sa-total'}); tr.append(el('td', {}, 'Total'));
    for (const p of sel) tr.append(el('td', {class: 'r'}, n(SA.tot(SA.cubo({per: [p]})).piezas)));
    tr.append(el('td', {class: 'r'}, n(T.piezas)), el('td', {class: 'r'}, '100 %'));
    tb.append(tr);
    tbl.append(thead, tb);
  };
  draw('tb_prop_mes', (t) => matrix(t, 'propietario', 'Propietario'));

  /* ---------- Producción por tipo ---------- */
  const DIM = () => ({tipo: ['tipo', 'Tipo'], marca: ['marca', 'Marca'], unidad: ['unidad', 'Unidad de negocio']}[SA.P().dim] || ['tipo', 'Tipo']);
  const catColor = (key) => { const names = SA.group(SA.rows('cubo'), key).sort((a, b) => b.piezas - a.piezas).map((r) => r.key); return (k) => SA.color(names.indexOf(k)); };
  draw('ch_tipo_stack', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 300)) return;
    const [key] = DIM(); const sel = SA.selPer(); const cats = SA.group(SA.cubo(), key).sort((a, b) => b.piezas - a.piezas);
    if (!sel.length || !cats.length) return SA.empty(e);
    const col = catColor(key);
    SA.bars(e, {cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')), tipTitle: (i) => sel[i].etiqueta, stacked: true, height: 300,
      series: cats.map((c) => ({name: c.key, color: col(c.key), values: sel.map((p) => SA.tot(SA.cubo({per: [p]}).filter((r) => r[key] === c.key)).piezas)})), aria: 'Piezas por mes y categoría'});
  });
  draw('leg_tipo', (e) => { e.replaceChildren(); if (!SA.ok('cubo', 'periodos')) return; const [key] = DIM(); const col = catColor(key); SA.legend(e, SA.group(SA.cubo(), key).sort((a, b) => b.piezas - a.piezas).map((c) => ({label: c.key, color: col(c.key)}))); });
  draw('ch_tipo_donut', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 260)) return;
    const [key] = DIM(); const col = catColor(key);
    const cats = SA.group(SA.cubo(), key).filter((c) => c.piezas > 0).sort((a, b) => b.piezas - a.piezas);
    if (!cats.length) return SA.empty(e);
    SA.donut(e, cats.map((c) => ({label: c.key, value: c.piezas, color: col(c.key)})), {aria: 'Distribución porcentual de piezas por categoría'});
  });
  draw('tipo_hallazgos', (ul) => {
    ul.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) { item(ul, null, '—'); return; }
    const T = SA.tot(SA.cubo()); if (!T.piezas) { item(ul, null, 'Sin registros.'); return; }
    const u = SA.group(SA.cubo(), 'unidad').sort((a, b) => b.piezas - a.piezas);
    item(ul, 'Medido', `Por unidad de negocio: ${u.map((r) => `${r.key} ${pct((r.piezas / T.piezas) * 100)}`).join(' · ')}.`);
    const m = SA.group(SA.cubo(), 'marca').filter((r) => !['No aplica', 'Sin marca'].includes(r.key)).sort((a, b) => b.piezas - a.piezas);
    if (m.length) item(ul, 'Medido', `Marca de mayor consumo: ${m[0].key} (${n(m[0].piezas)} piezas, ${pct((m[0].piezas / T.piezas) * 100)}).`);
    const t = SA.group(SA.cubo(), 'tipo').sort((a, b) => b.piezas - a.piezas);
    item(ul, 'Medido', `Tipo de mayor consumo: ${t[0].key} (${n(t[0].piezas)} piezas en ${n(t[0].solicitudes)} solicitudes).`);
    const top3 = t.slice(0, 3).reduce((s, r) => s + r.piezas, 0);
    if (t.length > 3) item(ul, 'Medido', `Los tres tipos principales concentran ${pct((top3 / T.piezas) * 100)} de las piezas.`);
    item(ul, 'Nota', 'Las categorías se respetan tal como están escritas en la hoja (por ejemplo «VN DSFK»).');
  });
  draw('tb_tipo_mes', (t) => { const [key, lab] = DIM(); matrix(t, key, lab); });

  /* ---------- Cumplimiento contractual ---------- */
  draw('cum', (e) => {
    if (!SA.ready(e, ['mensual', 'periodos'])) return;
    const m = e.getAttribute('data-metric');
    const ms = mensSel().filter((r) => r.contratado != null);
    const C = SA.sum(ms, 'contratado'), Pz = SA.sum(ms, P_());
    if (m === 'piezas') e.setAttribute('data-field', P_());
    if (m === 'dif') e.setAttribute('data-field', D_());
    e.classList.toggle('sa-red', m === 'dif' && Pz - C > 0);
    e.textContent = !ms.length ? 'Sin alcance' : m === 'contratado' ? n(C) : m === 'piezas' ? n(Pz) : m === 'pct' ? pct(C ? (Pz / C) * 100 : null) : signed(Pz - C);
  });
  draw('cum_sub', (e) => {
    if (!SA.ok('mensual', 'periodos')) { e.textContent = '—'; return; }
    const m = e.getAttribute('data-metric');
    const ms = mensSel().filter((r) => r.contratado != null);
    const parc = ms.some((r) => SA.esParcial(r.periodo));
    const C = SA.sum(ms, 'contratado'), Pz = SA.sum(ms, P_());
    e.textContent = {contratado: `${ms.length} meses · ${[...new Set(ms.map((r) => r.contratado))].map(n).join(' / ')} piezas al mes`, piezas: parc ? 'Incluye un mes con corte parcial' : 'Meses del período', pct: `${ms.filter((r) => r[D_()] > 0).length} meses por encima del alcance`, dif: (Pz - C > 0 ? `${pct(C ? ((Pz - C) / C) * 100 : null)} sobre el alcance del período` : 'Dentro del alcance') + (SA.filtrosActivos().length ? ' · toda la cuenta' : '')}[m];
  });
  draw('ch_contrato', (e) => {
    if (!SA.ready(e, ['mensual', 'periodos'], 300)) return;
    const ms = mensSel(); if (!ms.length) return SA.empty(e);
    const pf = P_();
    SA.bars(e, {cats: ms.map((r) => SA.corto(r.periodo) + (SA.esParcial(r.periodo) ? '*' : '')), stacked: true, height: 300, tipTitle: (i) => SA.label(ms[i].periodo),
      series: [{name: 'Dentro del alcance', values: ms.map((r) => (r.contratado == null ? r[pf] : Math.min(r[pf], r.contratado))), color: NEGRO}, {name: 'Piezas adicionales', values: ms.map((r) => (r.contratado == null ? 0 : Math.max(0, r[pf] - r.contratado))), color: ROJO}],
      ref: ms.map((r) => r.contratado), refName: 'Alcance contratado', refLabel: true,
      extra: (i) => [{k: 'Cumplimiento', v: pct(ms[i].contratado ? (ms[i][pf] / ms[i].contratado) * 100 : null)}],
      aria: 'Piezas producidas frente al alcance contratado por mes'});
    if (ms.some((r) => SA.esParcial(r.periodo))) e.append(el('p', {class: 'sa-note'}, '* Mes con corte parcial.'));
  });
  draw('ch_acumulado', (e) => {
    if (!SA.ready(e, ['mensual', 'periodos'], 220)) return;
    const ms = mensSel().filter((r) => r.contratado != null); if (!ms.length) return SA.empty(e);
    let a = 0; const vals = ms.map((r) => (a += r[D_()]));
    SA.lines(e, {cats: ms.map((r) => SA.corto(r.periodo) + (SA.esParcial(r.periodo) ? '*' : '')), series: [{name: 'Diferencia acumulada', values: vals, color: ROJO}], height: 220, pointLabels: true, vfmt: (v) => signed(v), tipTitle: (i) => SA.label(ms[i].periodo), aria: 'Diferencia acumulada de piezas frente al alcance'});
  });
  draw('tb_contrato', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('mensual', 'periodos')) return;
    for (const r of mensSel()) {
      const tr = el('tr', {'data-key': SA.enc(r.periodo)});
      const parc = SA.esParcial(r.periodo);
      const alerta = r.contratado == null ? 'Sin alcance configurado' : r.diferencia > 0 ? (parc ? 'Ya supera el alcance (mes en curso)' : 'Supera el alcance') : parc ? 'Mes en curso' : 'Dentro del alcance';
      const td = (t, c) => el('td', {class: c ?? 'r'}, t);
      tr.append(td(SA.label(r.periodo) + (parc ? ' (parcial)' : ''), ''), td(n(r.contratado)), td(n(r.piezas)), td(pct(r.cumplimiento_pct)), td(signed(r.diferencia), 'r' + (r.diferencia > 0 ? ' sa-red' : '')), td(signed(r.diferencia_acumulada)), td(n(r.piezas_sin_dup)), td(alerta, r.diferencia > 0 ? 'sa-red' : ''));
      tb.append(tr);
    }
  });

  /* ---------- Histórico ---------- */
  draw('ch_hist_acum', (e) => {
    if (!SA.ready(e, ['cubo', 'periodos', 'mensual'], 240)) return;
    const sel = SA.selPer(); if (!sel.length) return SA.empty(e);
    let a = 0, c = 0; const prod = [], con = [];
    for (const p of sel) { a += SA.tot(SA.cubo({per: [p]})).piezas; prod.push(a); const ct = (SA.rows('mensual').find((r) => r.periodo === p.periodo) || {}).contratado; c += ct || 0; con.push(ct == null ? null : c); }
    SA.lines(e, {cats: sel.map((p) => SA.corto(p.periodo) + (p.parcial ? '*' : '')), tipTitle: (i) => sel[i].etiqueta, height: 240, endLabels: true, lastValue: true,
      series: [{name: 'Piezas acumuladas', values: prod, color: NEGRO}, {name: 'Alcance acumulado', values: con, color: 'var(--cds-chart-muted)', dash: '5 4'}], aria: 'Piezas acumuladas frente al alcance acumulado'});
    SA.legend(e, [{label: 'Piezas acumuladas', color: NEGRO}, {label: 'Alcance acumulado (sin filtros)', color: 'var(--cds-chart-muted)'}]);
  });
  draw('hist_hallazgos', (ul) => {
    ul.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) { item(ul, null, '—'); return; }
    const rows = SA.porPeriodo(SA.cubo(), SA.selPer().filter((p) => !p.parcial));
    if (rows.length < 2) { item(ul, null, 'Se necesitan al menos dos meses cerrados.'); return; }
    const v = rows.map((r) => r.piezas); const mu = d3.mean(v), sd = d3.deviation(v) || 0;
    const picos = rows.filter((r) => r.piezas > mu + sd);
    item(ul, 'Medido', `Promedio de ${n(mu)} piezas por mes cerrado (desviación ${n(sd)}).`);
    if (picos.length) item(ul, 'Medido', `Picos de producción (más de una desviación sobre el promedio): ${picos.map((r) => `${SA.label(r.periodo)} (${n(r.piezas)})`).join(', ')}.`);
    const xs = rows.map((_, i) => i); const xm = d3.mean(xs);
    const slope = d3.sum(xs.map((x, i) => (x - xm) * (v[i] - mu))) / d3.sum(xs.map((x) => (x - xm) ** 2));
    item(ul, 'Medido', `Tendencia lineal de los meses cerrados: ${signed(slope, n1)} piezas por mes.`);
    const bySol = rows.map((r) => (r.solicitudes ? r.piezas / r.solicitudes : 0));
    const iMax = bySol.indexOf(Math.max(...bySol));
    item(ul, 'Medido', `Mes con solicitudes más grandes: ${SA.label(rows[iMax].periodo)} (${n2(bySol[iMax])} piezas por solicitud).`);
  });
  draw('tb_completos', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const sel = SA.selPer();
    for (const [lab, ps] of [['Meses completos', sel.filter((p) => !p.parcial)], ['Meses con corte parcial', sel.filter((p) => p.parcial)]]) {
      if (!ps.length) continue;
      const t = SA.tot(SA.cubo({per: ps}));
      const tr = el('tr');
      tr.append(el('td', {}, lab + (ps.length === 1 ? ` (${ps[0].etiqueta})` : '')), el('td', {class: 'r'}, n(ps.length)), el('td', {class: 'r'}, n1(t.solicitudes / ps.length)), el('td', {class: 'r'}, n1(t.conceptos / ps.length)), el('td', {class: 'r'}, n1(t.piezas / ps.length)));
      tb.append(tr);
    }
  });
  draw('tb_anual', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('cubo', 'periodos')) return;
    const sel = SA.selPer();
    for (const y of [...new Set(sel.map((p) => p.anio))]) {
      const ps = sel.filter((p) => p.anio === y); const t = SA.tot(SA.cubo({per: ps})); const cerr = ps.filter((p) => !p.parcial);
      const tr = el('tr');
      tr.append(el('td', {}, String(y)), el('td', {class: 'r'}, n(ps.length) + (ps.length > cerr.length ? ` (${ps.length - cerr.length} parcial${ps.length - cerr.length > 1 ? 'es' : ''})` : '')), el('td', {class: 'r'}, n(t.solicitudes)), el('td', {class: 'r'}, n(t.conceptos)), el('td', {class: 'r'}, n(t.piezas)), el('td', {class: 'r'}, cerr.length ? n(SA.tot(SA.cubo({per: cerr})).piezas / cerr.length) : '—'));
      tb.append(tr);
    }
  });
  const rank = (e, key, excl) => {
    if (!SA.ready(e, ['cubo', 'periodos'], 200)) return;
    const T = SA.tot(SA.cubo());
    const rows = SA.group(SA.cubo(), key).filter((r) => !excl.includes(r.key) && r.piezas > 0).sort((a, b) => b.piezas - a.piezas).slice(0, 10);
    if (!rows.length) return SA.empty(e);
    const col = catColor(key);
    SA.hbars(e, rows.map((r) => ({label: r.key, value: r.piezas, sub: pct((r.piezas / T.piezas) * 100), color: col(r.key), tip: [{k: 'Piezas', v: n(r.piezas)}, {k: 'Solicitudes', v: n(r.solicitudes)}, {k: 'Conceptos', v: n(r.conceptos)}]})));
  };
  draw('ch_marcas', (e) => rank(e, 'marca', ['No aplica', 'Sin marca']));
  draw('ch_unidades', (e) => rank(e, 'unidad', []));

  /* ---------- Informe ---------- */
  draw('inf_periodo', (e) => {
    if (!SA.ok('periodos')) { e.textContent = '—'; return; }
    const f = SA.filtrosActivos();
    e.textContent = `${SA.rango(SA.selPer())}${f.length ? ' · ' + f.join(' · ') : ' · Toda la cuenta'}${SA.excl().size ? '. El cumplimiento contractual se calcula siempre con toda la cuenta.' : ''}`;
  });
  draw('inf_pie', (e) => {
    e.textContent = `Fuente: hoja de Google Sheets «Tráfico Sanautos», con corte al ${fmtFecha(SA.sync.last)}. Informe generado el ${new Date().toLocaleDateString('es-CO', {day: 'numeric', month: 'long', year: 'numeric'})}. Las cifras se calculan con la suma de las filas de cada pestaña y corresponden a la operación del fee: excluyen las solicitudes de Bárbara, que se cargan a otras bolsas de horas.`;
  });

  /* ---------- Registros ---------- */
  const regFiltrados = () => {
    const p = SA.P(); const per = new Set(SA.selPer().map((r) => r.periodo)); const q = (SA.q || '').toLowerCase().trim();
    return SA.rows('tareas').filter((t) => per.has(t.periodo) && !SA.excl().has(t.propietario) && (!p.unidad || t.unidad === p.unidad) && (!p.marca || t.marca === p.marca) && (!p.tipo || t.tipo === p.tipo) && (!p.estado || t.estado === p.estado) && (!p.sin_dup || !t.posible_duplicado) && (!q || String(t.tarea).toLowerCase().includes(q)))
      .sort((a, b) => b.periodo.localeCompare(a.periodo) || a.fila - b.fila);
  };
  draw('reg_count', (e) => { if (!SA.ok('tareas', 'periodos')) { e.textContent = '—'; return; } const r = regFiltrados(); e.textContent = `${n(r.length)} registros · ${n(SA.sum(r, 'piezas'))} piezas`; });
  const fd = (s) => (s ? `${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))}/${s.slice(0, 4)}` : '—');
  draw('tb_registros', (tb) => {
    tb.replaceChildren();
    if (!SA.ok('tareas', 'periodos')) return;
    for (const t of regFiltrados()) {
      const tr = el('tr', {'data-key': SA.enc(t.id), class: t.posible_duplicado ? 'sa-dup' : ''});
      tr.append(el('td', {}, t.hoja), el('td', {class: 'r'}, String(t.fila)), el('td', {class: 'sa-wrap'}, t.tarea + (t.posible_duplicado ? ' (posible duplicado)' : '')), el('td', {}, t.tipo), el('td', {}, t.propietario), el('td', {}, t.estado), el('td', {class: 'r'}, n(t.conceptos)), el('td', {class: 'r'}, n(t.piezas)), el('td', {}, fd(t.fecha_solicitud)), el('td', {}, fd(t.fecha_entrega)));
      tb.append(tr);
    }
  });
})();
