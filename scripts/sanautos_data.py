#!/usr/bin/env python3
"""Regenera sanautos/data.js a partir de las pestañas de la hoja «Tráfico Sanautos».

Uso:
    python3 scripts/sanautos_data.py hojas.json sanautos/data.js [--corte 2026-11-30T04:00:00]

hojas.json es un objeto {"Marzo": [[fila1...], [fila2...], ...], ...} con los
valores tal como los devuelve Google Sheets (rango A1:M300 de cada pestaña,
empezando en la fila 1). Conserva de data.js los bloques "alcance" y "marca".

Criterios (los mismos del dashboard de Claude):
- Fila 1 = totales de la hoja (se ignoran), fila 2 = encabezado.
- Se incluye toda fila con tarea y con «Total piezas» numérico.
- Horas, notas, observaciones y diseñador se publican vacíos (decisión del 25-nov-2026).
- Las solicitudes de Bárbara se incluyen: el dashboard las excluye al calcular.
"""
import json, re, sys, datetime

MESES = {'enero': 1, 'febrero': 2, 'marzo': 3, 'abril': 4, 'mayo': 5, 'junio': 6, 'julio': 7,
         'agosto': 8, 'septiembre': 9, 'octubre': 10, 'noviembre': 11, 'diciembre': 12}
ANIO_INICIO, MES_INICIO = 2026, 3  # el registro empieza en marzo de 2026


def periodo(hoja):
    nombre = hoja.strip().lower()
    m = re.match(r'([a-záéíóú]+)\s*(\d{4})?$', nombre)
    if not m or m.group(1) not in MESES:
        return None
    mes = MESES[m.group(1)]
    anio = int(m.group(2)) if m.group(2) else (ANIO_INICIO if mes >= MES_INICIO else ANIO_INICIO + 1)
    return f'{anio}-{mes:02d}'


def entero(v):
    v = (v or '').strip().replace(',', '.')
    try:
        f = float(v)
    except ValueError:
        return None
    return int(f) if f == int(f) else f


def fecha(v):
    m = re.match(r'\s*(\d{1,2})/(\d{1,2})/(\d{4})\s*$', v or '')
    if not m:
        return None
    d, mo, a = map(int, m.groups())
    try:
        return datetime.date(a, mo, d).isoformat()
    except ValueError:
        return None


def texto(v):
    v = (v or '').strip()
    return v or None


def registros(hojas):
    out = []
    for hoja, filas in hojas.items():
        per = periodo(hoja)
        if not per:
            print(f'AVISO: pestaña «{hoja}» no es un mes; se omite', file=sys.stderr)
            continue
        for i, f in enumerate(filas[2:], start=3):
            f = list(f) + [''] * (13 - len(f))
            tarea, piezas = texto(f[0]), entero(f[4])
            if not tarea or piezas is None:
                continue
            out.append({'id': f'{hoja}·{i}', 'periodo': per, 'hoja': hoja, 'fila': i, 'tarea': tarea,
                        'tipo': texto(f[1]), 'conceptos': entero(f[3]), 'piezas': piezas,
                        'propietario': texto(f[5]), 'disenador': None, 'estado': texto(f[6]),
                        'fecha_solicitud': fecha(f[7]), 'fecha_entrega': fecha(f[8]),
                        'horas': None, 'notas': None, 'observaciones': None})
    out.sort(key=lambda r: (r['periodo'], r['fila']))
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    corte = sys.argv[sys.argv.index('--corte') + 1] if '--corte' in sys.argv else \
        datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-5))).strftime('%Y-%m-%dT%H:%M:%S')
    hojas = json.load(open(src, encoding='utf-8'))
    previo = open(dst, encoding='utf-8').read()
    data = json.loads(re.search(r'window\.SA_DATA=(.*);\s*$', previo, re.S).group(1))
    data['registros'] = registros(hojas)
    with open(dst, 'w', encoding='utf-8') as fh:
        fh.write(f'window.SA_CORTE="{corte}";\n')
        fh.write('window.SA_DATA=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{len(data["registros"])} registros, {sum(r["piezas"] for r in data["registros"])} piezas, corte {corte}')


if __name__ == '__main__':
    main()
