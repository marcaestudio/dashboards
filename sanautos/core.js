/* SANAUTOS · cálculos base. Todo se calcula a partir de las filas reales de cada pestaña mensual
   (instantánea en data.js). */

dash.calc('tareas', {
  title: 'Tareas clasificadas',
  description: 'Solicitudes de la operación del fee: excluye las de Bárbara, que se cargan a otras bolsas de horas.',
  inputs: ['registros'],
  fn: (registros) => {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const UNIDAD = {vn: 'VN · Vehículos nuevos', pv: 'PV · Posventa', usados: 'Usados', seguros: 'Seguros', tramites: 'Trámites'};
    const FUERA_DEL_FEE = ['barbara']; // solicitudes que se cargan a otras bolsas de horas
    registros = registros.filter((r) => !FUERA_DEL_FEE.includes(norm(r.propietario)));
    const orden = [...registros].sort((x, y) => (x.periodo || '').localeCompare(y.periodo || '') || x.fila - y.fila);
    const fuerte = new Map(), debil = new Map(), dup = new Map(), rep = new Map();
    for (const r of orden) {
      const kd = [norm(r.tarea), r.propietario, r.conceptos, r.piezas].join('|');
      const kf = [kd, r.tipo, r.fecha_solicitud].join('|');
      if (fuerte.has(kf)) dup.set(r.id, fuerte.get(kf));
      else if (debil.has(kd)) rep.set(r.id, debil.get(kd));
      if (!fuerte.has(kf)) fuerte.set(kf, r.id);
      if (!debil.has(kd)) debil.set(kd, r.id);
    }
    return registros.map((r) => {
      const t = String(r.tipo || '').trim();
      const first = norm(t.split(/\s+/)[0]);
      const unidad = UNIDAD[first] || (t === 'Sin clasificar' ? 'Sin clasificar' : 'Otra');
      const resto = t.split(/\s+/).slice(1).join(' ').trim();
      const marca = UNIDAD[first] ? (resto || (first === 'seguros' || first === 'tramites' ? 'No aplica' : 'Sin marca')) : 'Sin marca';
      return {...r, unidad, marca, posible_duplicado: dup.has(r.id), duplicado_de: dup.get(r.id) || null, repetida_de: rep.get(r.id) || null};
    });
  },
});

dash.calc('cubo', {
  title: 'Producción agrupada',
  inputs: ['tareas'],
  fn: (tareas) => {
    const m = new Map();
    for (const t of tareas) {
      const k = [t.periodo, t.propietario, t.tipo, t.estado, t.posible_duplicado].join('|');
      if (!m.has(k)) m.set(k, {k, periodo: t.periodo, propietario: t.propietario, tipo: t.tipo, unidad: t.unidad, marca: t.marca, estado: t.estado, duplicado: t.posible_duplicado, solicitudes: 0, conceptos: 0, piezas: 0, horas: 0, solicitudes_con_horas: 0, piezas_con_horas: 0});
      const g = m.get(k);
      g.solicitudes += 1;
      g.conceptos += t.conceptos || 0;
      g.piezas += t.piezas || 0;
      if (t.horas != null) { g.horas += t.horas; g.solicitudes_con_horas += 1; g.piezas_con_horas += t.piezas || 0; }
    }
    return [...m.values()].map((g) => ({...g, horas: Math.round(g.horas * 10) / 10}));
  },
});

dash.calc('periodos', {
  title: 'Meses registrados',
  description: 'Los meses que tienen pestaña en la hoja, en orden. Un mes es parcial si es el mes en curso a la fecha de corte de los datos, o posterior.',
  inputs: ['registros'],
  fn: (registros) => {
    const NOMBRES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const hoy = new Date(window.SA_CORTE || Date.now());
    const actual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
    const ps = [...new Set(registros.map((r) => r.periodo).filter(Boolean))].sort();
    return ps.map((p, i) => ({periodo: p, anio: Number(p.slice(0, 4)), etiqueta: `${NOMBRES[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`, corto: NOMBRES[Number(p.slice(5, 7)) - 1].slice(0, 3), parcial: p >= actual, orden: i}));
  },
});

dash.calc('mensual', {
  title: 'Cumplimiento contractual por mes',
  inputs: ['tareas', 'alcance'],
  fn: (tareas, alcance) => {
    const vig = [...alcance].filter((a) => a.desde && Number.isFinite(Number(a.piezas_contratadas))).sort((x, y) => String(x.desde).localeCompare(String(y.desde)));
    const contratado = (p) => { let v = null; for (const a of vig) if (String(a.desde) <= p) v = Number(a.piezas_contratadas); return v; };
    const m = new Map();
    for (const t of tareas) {
      if (!t.periodo) continue;
      if (!m.has(t.periodo)) m.set(t.periodo, {periodo: t.periodo, solicitudes: 0, conceptos: 0, piezas: 0, solicitudes_sin_dup: 0, conceptos_sin_dup: 0, piezas_sin_dup: 0});
      const g = m.get(t.periodo);
      g.solicitudes += 1; g.conceptos += t.conceptos || 0; g.piezas += t.piezas || 0;
      if (!t.posible_duplicado) { g.solicitudes_sin_dup += 1; g.conceptos_sin_dup += t.conceptos || 0; g.piezas_sin_dup += t.piezas || 0; }
    }
    let acum = 0, acumSin = 0;
    return [...m.values()].sort((x, y) => x.periodo.localeCompare(y.periodo)).map((g) => {
      const c = contratado(g.periodo);
      const dif = c == null ? null : g.piezas - c;
      const difSin = c == null ? null : g.piezas_sin_dup - c;
      if (dif != null) { acum += dif; acumSin += difSin; }
      return {...g, contratado: c, diferencia: dif, diferencia_sin_dup: difSin,
        cumplimiento_pct: c ? Math.round((g.piezas / c) * 1000) / 10 : null,
        cumplimiento_pct_sin_dup: c ? Math.round((g.piezas_sin_dup / c) * 1000) / 10 : null,
        diferencia_acumulada: c == null ? null : acum, diferencia_acumulada_sin_dup: c == null ? null : acumSin};
    });
  },
});
