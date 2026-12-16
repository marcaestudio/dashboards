"""Sincroniza los pendientes de las reuniones de tráfico con Trello.

Uso: python3 sync_trello_reuniones.py estado_trello.json reuniones.json [otro_reuniones.json ...]

estado_trello.json:
{"leido": "2026-12-17T13:00:00Z",
 "pendientes": ["<id de tarjeta>", ...],              # tarjetas en «Pendientes del tráfico semanal»
 "completadas": [{"id": "<id de tarjeta>", "fecha": "2026-12-17T10:20:00Z"}, ...]}  # en «Tareas completadas del tráfico»

Una tarea pasa a «Hecho» cuando su tarjeta está en «Tareas completadas del tráfico» (fecha_hecho = fecha de la tarjeta).
Si la tarjeta vuelve a «Pendientes del tráfico semanal», recupera el estado que tenía antes.
"""
import json, sys
st = json.load(open(sys.argv[1]))
done = {c['id']: c.get('fecha', '')[:10] for c in st.get('completadas', [])}
open_ids = set(st.get('pendientes', []))
for path in sys.argv[2:]:
    d = json.load(open(path))
    ch = 0
    for m in d['reuniones']:
        for t in m['pendientes']:
            tid = t.get('trello_id')
            if not tid:
                continue
            if tid in done and t['estado'] != 'Hecho':
                t['estado_previo'] = t['estado']; t['estado'] = 'Hecho'; t['fecha_hecho'] = done[tid] or st.get('leido', '')[:10]; ch += 1
            elif tid in open_ids and t['estado'] == 'Hecho':
                t['estado'] = t.pop('estado_previo', 'Pendiente'); t.pop('fecha_hecho', None); ch += 1
    d.setdefault('trello', {})['sincronizado'] = st.get('leido', '')
    json.dump(d, open(path, 'w'), ensure_ascii=False, indent=1)
    print(path, 'cambios:', ch)
