const BR={JAC:'JAC',HINO:'HINO',MACK:'MACK',MB:'Mercedes-Benz Vans',CIT:'Citroën',DFSK:'DFSK'};
const HP=['HINO','Posventa de flotas HINO existentes (sin unidades nuevas por ahora)'];
const COMPAT={
LAC:[['JAC','SHR, SKR y SPR con furgón refrigerado para reparto'],['MB','Sprinter furgón refrigerado para distribución urbana'],['DFSK','C35 y C37 para reparto barrial'],['MACK','Anthem para recolección y transporte de larga distancia'],HP],
HID:[['MACK','Anthem y Granite como tractocamión para cisternas'],['JAC','QX360 y QX500 tractocamión; XVR para distribución'],['MB','Sprinter para cuadrillas técnicas'],HP],
LOG:[['JAC','Gama completa: SHR a SRR, XVR y tractocamiones QX'],['MACK','Anthem para carga pesada en carretera'],['MB','Sprinter y eSprinter para reparto urbano'],['DFSK','C35, C37 y EC35 para reparto urbano'],['CIT','Berlingo Van para entregas livianas'],HP],
MEN:[['MB','Sprinter y eSprinter de alto volumen'],['CIT','Berlingo Van para reparto urbano'],['DFSK','C35, C37 y EC35 (eléctrica)'],['JAC','SHR para rutas con mayor carga']],
CMA:[['JAC','SHR, SKR, SPR y SRR para distribución'],['MB','Sprinter para reparto urbano'],['CIT','Berlingo Van para preventa y reposición'],['DFSK','C35 y C37 para tiendas de barrio'],['MACK','Anthem para abastecimiento entre centros de distribución'],HP],
CON:[['JAC','AX A10 Mixer, AX410 Volqueta y XVR'],['MACK','Granite para obra'],['MB','Sprinter para traslado de cuadrillas'],HP],
ALB:[['JAC','SHR a SRR con furgón seco o refrigerado'],['MB','Sprinter para distribución urbana'],['DFSK','C35 y C37 para reparto'],['CIT','Berlingo Van para preventa'],['MACK','Anthem para transporte entre plantas'],HP],
STI:[['MB','Sprinter como taller móvil'],['CIT','Berlingo Van para técnicos'],['DFSK','K05S y C35 para servicio en campo'],['JAC','SHR para equipos pesados']],
MAT:[['JAC','AX410 Volqueta, XVR y SRR'],['MACK','Granite para agregados y materiales'],HP],
AGR:[['JAC','SKR y SRR para cosecha y acopio'],['DFSK','K05S para finca'],['MACK','Anthem para transporte a puerto o centrales'],HP],
FAR:[['MB','Sprinter y eSprinter con cadena de frío'],['CIT','Berlingo Van para droguerías'],['DFSK','EC35 eléctrica para entregas urbanas'],['JAC','SHR refrigerado']],
SPU:[['JAC','Medianos y pesados para operación de servicios'],['MACK','Granite para trabajo pesado y obra'],['MB','Sprinter para cuadrillas'],['DFSK','K05S y C35 para mantenimiento'],HP],
TEL:[['MB','Sprinter para cuadrillas y equipos'],['CIT','Berlingo Van para técnicos'],['DFSK','C35 y K05S']],
MIN:[['MACK','Granite para operación minera'],['JAC','AX410 Volqueta'],HP],
PAS:[['MB','Sprinter de pasajeros para transporte empresarial']],
ECO:[['CIT','Berlingo Van para reparto urbano'],['DFSK','EC35 eléctrica'],['MB','eSprinter eléctrica'],['JAC','SHR para centros de distribución']],
SEG:[['MB','Sprinter para transporte de personal'],['CIT','Berlingo Van'],['DFSK','C35']],
COM:[['JAC','SHR a SRR para distribución mayorista'],['DFSK','C35 y C37'],['CIT','Berlingo Van'],['MB','Sprinter'],HP],
MAN:[['JAC','Gama de camiones según carga'],['MB','Sprinter para logística interna'],['DFSK','C35 y C37'],['MACK','Anthem para despacho de producto'],HP],
VEH:[],OTR:[]};
