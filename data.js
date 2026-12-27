// Plan base: rutina, running y menú. El menú y las metas se editan desde la app.
const CAMINO = '2027-06-21';
const INICIO_PLAN = '2026-12-28'; // lunes de la semana 1

const E = (id, name, sets, reps, unit) => ({ id, name, sets, reps, unit: unit || 'kg' });
// Índice 0 = lunes
const RUTINA = [
  { dia: 'Lunes', titulo: 'Pierna 1 · Cuádriceps', mov: 'Movilidad de tren inferior', ex: [
    E('lun-2','Sentadilla con barra',4,'6–10','kg total'), E('lun-3','Prensa fija 45°',3,'8–12'), E('lun-4','Extensión de cuádriceps unilateral',3,'10–15'),
    E('lun-8','Curl femoral',2,'10–12'), E('lun-5','Gemelo sentado',4,'10–15'), E('lun-6','Aductores',3,'10–15'), E('lun-7','Crunch en polea',3,'10–15'),
    E('lun-9','Rueda abdominal o plancha',3,'6–12')] },
  { dia: 'Martes', titulo: 'Empuje 1 · Pecho', mov: 'Movilidad de tren superior', ex: [
    E('mar-2','Press de banca plano',3,'6–10','kg total'), E('mar-3','Press inclinado con mancuernas',3,'8–12','kg por mancuerna'), E('mar-4','Fondos asistidos',3,'8–12','kg de ayuda'),
    E('mar-5','Press militar con mancuernas',3,'8–12','kg por mancuerna'), E('mar-6','Vuelos laterales',3,'12–15','kg por mancuerna'), E('mar-7','Tríceps sobre la cabeza con cuerda',3,'10–15')] },
  { dia: 'Miércoles', titulo: 'Jalón 1 · Dorsales', mov: 'Movilidad de tren superior', ex: [
    E('mie-2','Jalón al pecho',3,'8–12'), E('mie-3','Remo hammer',3,'8–12'), E('mie-4','Pullover en polea',3,'10–15'),
    E('mie-5','Face pull',3,'12–15'), E('mie-6','Curl de bíceps convergente',3,'10–12'), E('mie-7','Curl martillo',3,'10–12','kg por mancuerna')] },
  { dia: 'Jueves', titulo: 'Pierna 2 · Cadena posterior', mov: 'Movilidad de tren inferior', ex: [
    E('jue-2','Peso muerto rumano',4,'6–10','kg con barra'), E('jue-3','Hip thrust',4,'8–12'), E('jue-4','Curl femoral tumbado',4,'10–12'),
    E('jue-8','Sentadilla búlgara (por pierna)',2,'8–12','kg por mancuerna'), E('jue-5','Gemelo de pie',4,'10–15'), E('jue-6','Aductores',3,'10–15'),
    E('jue-7','Elevación de piernas',3,'10–15'), E('jue-9','Press Pallof (por lado)',3,'10–12')] },
  { dia: 'Viernes', titulo: 'Empuje 2 · Hombro y pecho', mov: 'Movilidad de tren superior', ex: [
    E('vie-2','Press inclinado en máquina o Smith',3,'8–12'), E('vie-3','Peck deck',3,'10–15'), E('vie-4','Laterales en polea',4,'12–15'), E('vie-5','Extensión de codo en polea',4,'10–15')] },
  { dia: 'Sábado', titulo: 'Jalón 2 · Espalda media', mov: 'Movilidad de tren superior', ex: [
    E('sab-2','Remo a caballo con barra',4,'6–10'), E('sab-3','Remo unilateral con mancuerna',3,'8–12','kg por mancuerna'), E('sab-4','Encogimientos de hombro',3,'10–15'), E('sab-5','Curl de bíceps con barra',3,'8–12','kg total')] },
  { dia: 'Domingo', titulo: 'Descanso', ex: [] }
];
const PESOS_INICIALES = { 'mar-2': 54, 'jue-2': 60, 'mar-6': 5, 'mie-7': 10 };

// [miércoles, viernes, sábado, domingo] por semana
const S = 'Suave ';
const RUN = [
  [S+'25 min',S+'25 min',S+'30 min'],[S+'28 min',S+'25 min',S+'33 min'],[S+'30 min',S+'30 min',S+'36 min'],['Prueba 5 km',S+'25 min',S+'30 min'],
  ['6 × 1 min rápido',S+'30 min',S+'39 min'],['8 × 1 min rápido',S+'30 min',S+'42 min'],
  ['Series 5 × 3 min',S+'30 min','Correr 45 min'],['Tempo 3 × 8 min',S+'30 min','Caminar 10 km'],['Series 6 × 3 min',S+'35 min','Correr 48 min'],
  ['Prueba 5 km',S+'25 min','Correr 40 min'],['Tempo 2 × 15 min',S+'35 min','Caminar 12 km'],['Series 5 × 4 min',S+'35 min','Correr 52 min'],['Tempo 3 × 10 min',S+'35 min','Caminar 14 km'],
  ['Series 4 × 5 min',S+'40 min','Caminar 15 km, mochila 3 kg'],['Tempo 3 × 10 min',S+'44 min','Caminar 17 km'],['Series 5 × 4 min',S+'48 min','Caminar 19 km'],
  ['Prueba 5 km',S+'30 min','Caminar 14 km'],['Tempo 2 × 15 min',S+'50 min','Caminar 21 km, mochila 5 kg'],['Series 6 × 3 min',S+'50 min','Caminar 23 km'],
  ['Tempo 3 × 10 min',S+'50 min','Caminar 25 km'],['Series 4 × 3 min',S+'35 min','Caminar 18 km'],['Series 4 × 5 min',S+'45 min','Caminar 26 km','Caminar 18 km'],
  ['Tempo 3 × 8 min',S+'40 min','Caminar 22 km, equipo completo','Caminar 20 km'],['Prueba 5 km',S+'30 min','Caminar 15 km'],['20 min + 4 × 1 min',S+'20 min','Caminar 8 km']
];
const FASES = [[1,6,'Base'],[7,13,'Construcción'],[14,22,'Específica'],[23,25,'Ensayo y descarga']];

const COMIDAS = [['desayuno','Desayuno'],['almuerzo','Almuerzo'],['merienda','Merienda'],['cena','Cena'],['noche','Noche']];
const M = (txt, kcal, prot) => ({ txt, kcal, prot });
const AVENA = 'Avena trasnochada: 70 g de avena, 250 ml de leche, 1 cda de maní, banano';
const MENU = [
  [M('2 huevos, arepa con queso, 250 ml de leche, banano, fruta',729,33),M('100 g pollo, 250 g arroz, 150 g fríjoles, ensalada, ¼ aguacate',838,44),M('200 g yogur griego, 40 g granola, fruta',450,23),M('100 g res, 250 g papa, ensalada, tajada de maduro',591,30),M('250 ml leche, 2 galletas integrales',270,10)],
  [M(AVENA,540,20),M('100 g pollo, 250 g arroz, 150 g lentejas, ensalada, maduro',843,46),M('2 panes integrales, 2 huevos, fruta',384,22),M('100 g res molida, 200 g pasta, salsa de tomate, verduras',631,36),M('200 g yogur griego, 20 g nueces',320,21)],
  [M('2 huevos, arepa con queso, 250 ml de leche, 2 frutas',704,33),M('100 g pollo, 250 g arroz, 150 g fríjoles, ensalada, ¼ aguacate',838,44),M('200 g yogur griego, 40 g granola, banano',475,23),M('1 lata de atún, 250 g papa, 1 huevo, ensalada',547,41),M('250 ml leche, 2 galletas integrales',270,10)],
  [M(AVENA,540,20),M('100 g res, 250 g arroz, 150 g fríjoles, ensalada, maduro',891,43),M('2 panes integrales, mantequilla de maní, banano',360,13),M('100 g pollo, 250 g papa, ensalada, ¼ aguacate',538,30),M('200 g yogur griego, 20 g nueces',320,21)],
  [M('2 huevos, 2 panes, ¼ aguacate, 250 ml de leche, banano, fruta',719,32),M('100 g pollo, 250 g arroz, 150 g lentejas, ensalada',743,44),M('Batido: 300 ml leche, avena, banano, maní',540,20),M('1 lata de atún, 200 g pasta, salsa de tomate, verduras',615,42),M('40 g queso, 1 arepa pequeña',280,12)],
  [M('70 g avena en leche, 2 huevos, fruta',564,28),M('100 g cerdo magro o pollo, 250 g arroz, fríjoles, ensalada, maduro',895,43),M('200 g yogur griego, 40 g granola, banano',475,23),M('100 g res, 250 g papa, verduras, ¼ aguacate',571,30),M('250 ml leche, 2 galletas integrales',270,10)],
  [M('2 huevos, arepa con queso, 200 ml de leche, 2 frutas',704,33),M('100 g pollo o pescado, 250 g arroz, 150 g lentejas, ensalada, ¼ aguacate',823,46),M('200 g yogur griego, 20 g nueces, fruta',400,22),M('2 panes integrales, 2 huevos, 150 g papa criolla',609,26),M('200 ml leche, 2 galletas',270,10)]
];

const METAS = { fecha: '2027-06-15', peso: 60.5, banca: 64, rumano: 85, laterales: 7.5, curl: 13, cinco: 10, caminata: 26 };
const METAS_EJ = { 'mar-2': ['banca', 54], 'jue-2': ['rumano', 60], 'mar-6': ['laterales', 5], 'mie-7': ['curl', 10] };
