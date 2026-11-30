/* Motor mínimo que reemplaza el entorno de dashboards de Claude en esta versión estática.
   Los datos vienen de data.js (instantánea de la hoja «Tráfico Sanautos»). */
(function () {
  const RAW = window.SA_DATA || {};
  const DEFAULTS = {anio: '', desde: '', hasta: '', dim: 'tipo', estado: '', marca: '', prop_excl: [], sin_dup: false, tipo: '', unidad: '', meses: []};
  let params = {...DEFAULTS};
  const sources = {registros: RAW.registros || [], alcance: RAW.alcance || [], marca: RAW.marca || [], hojas: []};
  const calcs = {};
  const cache = {};
  const draws = [];
  const listeners = [];
  const ok = (data) => ({status: 'ok', data, message: null, refreshing: false, truncated: false, meta: null, columns: Array.isArray(data) && data[0] ? Object.keys(data[0]) : []});

  const dash = {
    data(id) {
      if (id in sources) return ok(sources[id]);
      if (id in calcs) {
        if (!(id in cache)) {
          try { cache[id] = calcs[id].fn(...calcs[id].inputs.map((i) => dash.data(i).data)); }
          catch (e) { console.error('calc', id, e); return {status: 'error', data: null, message: String(e)}; }
        }
        return ok(cache[id]);
      }
      return {status: 'missing', data: [], message: 'Fuente no encontrada'};
    },
    calc(id, def) { calcs[id] = def; },
    loader() {},
    onData(fn) { listeners.push(fn); },
    draw(name, fn) { draws.push([name, fn]); },
    params() { return {...params}; },
    setParams(p) { params = {...params, ...p}; render(); },
    resetParams() { params = {...DEFAULTS}; render(); },
    refresh() {},
    setLink(name) { try { history.replaceState(null, '', '#' + name); } catch (e) {} },
    colors: ['#FF0000', '#222222', '#777777', '#BBBBBB'],
  };
  window.dash = dash;

  let started = false;
  function render() {
    if (!started) return;
    for (const fn of listeners) { try { fn(); } catch (e) { console.error(e); } }
    for (const [name, fn] of draws) {
      document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => { try { fn(el); } catch (e) { console.error('draw', name, e); } });
    }
  }
  dash._start = () => { started = true; render(); };
  let t = null, w = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) < 8) return; w = window.innerWidth; clearTimeout(t); t = setTimeout(render, 150); });
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.sa-nav [data-tab]')) setTimeout(render, 0); });
})();
