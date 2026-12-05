/* ==================== PLAN MAESTRO DE ENTRENAMIENTO Y OBJETIVOS ==================== */
const TRN_DAY_ORDER=[1,2,3,4,5,6,0];
const TRN_DAY_NAMES={0:'Domingo',1:'Lunes',2:'Martes',3:'Miércoles',4:'Jueves',5:'Viernes',6:'Sábado'};
const TRN_DAY_SHORT={0:'Dom',1:'Lun',2:'Mar',3:'Mié',4:'Jue',5:'Vie',6:'Sáb'};
const TRN_GOAL_CATS=['Acrobacia','Fuerza','Flexibilidad','Antropometría','Resistencia','Personal'];
const TRN_GOAL_STS=['En curso','Próximo','Logrado','Pausado'];
const TRN_NUT_LABELS={doble:'Doble sesión',unica:'Sesión única',descanso:'Descanso total'};

function trnBmi(kg,m){
 const w=parseFloat(kg),h=parseFloat(m);
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return 0;
 return Math.round((w/(h*h))*10)/10;
}
function trnAutoWeek(startIso,curIso,maxWeeks){
 const mw=Math.max(1,parseInt(maxWeeks)||12);
 const parse=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||'').trim());return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN};
 const s=parse(startIso),c=parse(curIso);
 if(!Number.isFinite(s)||!Number.isFinite(c)||c<s)return 1;
 return Math.max(1,Math.min(mw,Math.floor(Math.floor((c-s)/864e5)/7)+1));
}
function trnGoalPct(g){
 if(g.status==='Logrado')return 100;
 const b=parseFloat(g.base),c=parseFloat(g.cur),t=parseFloat(g.target);
 if(!Number.isFinite(b)||!Number.isFinite(c)||!Number.isFinite(t))return 0;
 if(g.dir==='down'){
  if(c<=t)return 100;
  const sp=b-t;return sp>0?Math.max(0,Math.min(100,Math.round(((b-c)/sp)*100))):0;
 }
 if(c>=t)return 100;
 const sp=t-b;return sp>0?Math.max(0,Math.min(100,Math.round(((c-b)/sp)*100))):0;
}
function trnPhaseInfo(w){
 const wk=Math.max(1,parseInt(w)||1);
 const legIdx=(wk-1)%4;
 const legCodes=['A','B','C','D'];
 const legNames=['Cuádriceps y Despegue Vertical','Isquiotibiales y Glúteos','Aductores y Estabilidad Unilateral','Gemelos, Tibiales y Pliometría Reactiva'];
 const hsIdx=wk<=4?0:(wk<=8?1:2);
 const hsNames=['Normal (Recta)','Agrupada (Tuck)','En Pike (L invertida)'];
 const acIdx=wk<=2?0:(wk<=6?1:(wk<=10?2:3));
 const acNames=['Mortal normal + 5x1 Flip Flap','Mortal sin agrupe + 5x2 Flip Flaps','Mortal carpado + 5x3 Flip Flaps','Mortal sostenido + 5x4 Flip Flaps'];
 const macroIdx=Math.min(5,Math.floor((wk-1)/2));
 return {wk,legIdx,legCode:legCodes[legIdx],legName:legNames[legIdx],hsIdx,hsName:hsNames[hsIdx],acIdx,acName:acNames[acIdx],macroIdx};
}

function makeDefaultTrainingCycle(id,name,startDate,endDate){
 return {
  id:id||'ciclo-1',
  name:name||'7 Campanas, Apertura 180° y Progresión Atlética',
  subtitle:'Protocolo estructurado de 12 semanas con proyección anual de peso corporal',
  startDate:startDate||'2026-12-03',
  endDate:endDate||'2027-02-24',
  weeks:12,
  manualWeek:0,
  profile:{
   heightM:1.75,
   weightKg:61.25,
   cycleTargetKg:'63.25 – 64.25',
   annualTargetKg:76.56,
   maintenanceKcal:2530,
   surplusKcal:2815,
   hydration:'2.5 a 3.0 litros diarios con electrolitos en las sesiones nocturnas.',
   equipment:'Piso, silla o banco firme, pared libre, mesa resistente (o sábana trabada en puerta) y espacio seguro nocturno.',
   restRule:'Sábado y domingo: descanso total de fuerza y acrobacia.',
   morningSlot:'Lun–Vie 5:00 a.m. (20–25 min, en casa)',
   nightSlot:'Lun y Jue 8:00–9:00 p.m. · Flex: 5 min diarios',
   annualNote:'Partiendo de 61.25 kg (IMC 20.0 para 1.75 m), el objetivo de 76.56 kg (IMC 25.0, +15.31 kg totales) se proyecta al año completo. En las primeras 12 semanas la meta limpia es +2.0 a +3.0 kg (63.25 – 64.25 kg) para proteger la relación fuerza-peso.'
  },
  goals:[
   {id:'tg1',cat:'Acrobacia',title:'7 Campanas fluidas continuas',dir:'up',base:2,cur:2,target:7,unit:'campanas',horizon:'Sem 12 (24 feb)',status:'En curso',notes:'6 a 8 series con 2–3 min descanso; detener apenas baje la cadera.'},
   {id:'tg2',cat:'Flexibilidad',title:'Apertura 180° (Middle Split)',dir:'down',base:25,cur:25,target:0,unit:'cm al piso',horizon:'Sem 12',status:'En curso',notes:'L/X/V/D enfoque apertura lateral PNF + rana pasiva 5 min antes de dormir.'},
   {id:'tg3',cat:'Flexibilidad',title:'Front Split Izq / Der (0 cm)',dir:'down',base:25,cur:25,target:0,unit:'cm al piso',horizon:'Sem 12',status:'En curso',notes:'M/J/S enfoque split frontal con cadera cuadrada + pulsos de pancake.'},
   {id:'tg4',cat:'Fuerza',title:'Parada de manos activa en Pike',dir:'up',base:0,cur:10,target:30,unit:'seg',horizon:'Sem 9–12',status:'En curso',notes:'4 sem Normal Recta → 4 sem Agrupada Tuck → 4 sem Pike L invertida.'},
   {id:'tg5',cat:'Fuerza',title:'Baby / Chair Freeze isométrico',dir:'up',base:15,cur:20,target:40,unit:'seg/lado',horizon:'Sem 12',status:'En curso',notes:'Blindaje articular de muñeca, codo y manguito rotador.'},
   {id:'tg6',cat:'Acrobacia',title:'Flip Flaps continuos + Mortal sostenido',dir:'up',base:1,cur:1,target:4,unit:'flip flaps',horizon:'Sem 11–12',status:'En curso',notes:'25 elementos por sesión enlazando aterrizaje a giro, rollo o freeze.'},
   {id:'tg7',cat:'Antropometría',title:'Peso corporal cierre ciclo 12 sem',dir:'up',base:61.25,cur:61.25,target:64.0,unit:'kg',horizon:'24 feb 2027',status:'En curso',notes:'Superávit limpio +285 kcal/día (~2,815 kcal promedio) sin perder agilidad.'},
   {id:'tg8',cat:'Antropometría',title:'Peso corporal meta anual (IMC 25.0)',dir:'up',base:61.25,cur:61.25,target:76.56,unit:'kg',horizon:'Cierre del año',status:'Próximo',notes:'Escalado calórico progresivo por peldaños de peso (66.5 → 71.5 → 76.56 kg).'}
  ],
  weekPlan:[
   {d:1,morning:'Calentamiento (4 min) + Parada de Manos (11 min) + Freezes Isométricos (10 min)',night:'Práctica 1: Calentamiento (10 min) + Acrobacia (22 min) + Campanas (28 min)',sleep:'Flexibilidad 180° — Apertura Lateral (5 min)',nutType:'doble',rest:false,mProts:['wu_upper','handstand','freezes'],nProts:['wu_night','acro','campanas'],sProts:['wu_flex','flex_lat']},
   {d:2,morning:'Calentamiento (4 min) + Hipertrofia Tren Superior para Flare (21 min)',night:'Ciclismo: Ruta de cicla que hay de mi casa a las clases',sleep:'Flexibilidad 180° — Split Frontal (5 min)',nutType:'unica',rest:false,mProts:['wu_upper','hypertrophy'],nProts:['bike'],sProts:['wu_flex','flex_fro']},
   {d:3,morning:'Calentamiento (4 min) + Piernas Rotativas (13 min) + Core Marcado (8 min)',night:'Ciclismo: Ruta de cicla que hay de mi casa a las clases',sleep:'Flexibilidad 180° — Apertura Lateral (5 min)',nutType:'unica',rest:false,mProts:['wu_legs','legs','core'],nProts:['bike'],sProts:['wu_flex','flex_lat']},
   {d:4,morning:'Calentamiento (4 min) + Parada de Manos (11 min) + Freezes Isométricos (10 min)',night:'Práctica 2: Calentamiento (10 min) + Acrobacia (22 min) + Campanas (28 min)',sleep:'Flexibilidad 180° — Split Frontal (5 min)',nutType:'doble',rest:false,mProts:['wu_upper','handstand','freezes'],nProts:['wu_night','acro','campanas'],sProts:['wu_flex','flex_fro']},
   {d:5,morning:'Calentamiento (4 min) + Hipertrofia Tren Superior (15 min · 3 series) + Core Marcado (6 min · ej. 1, 2 y 4)',night:'Paradismo de manos: Desarrollar figuras acrobáticas por 10 minutos como meditación',sleep:'Flexibilidad 180° — Apertura Lateral (5 min)',nutType:'unica',rest:false,mProts:['wu_upper','hypertrophy_fri','core_fri'],nProts:['hs_med'],sProts:['wu_flex','flex_lat']},
   {d:6,morning:'Descanso total de fuerza y acrobacia',night:'Sin carga de fuerza ni acrobacia',sleep:'Flexibilidad 180° — Split Frontal (5 min)',nutType:'descanso',rest:true,mProts:[],nProts:[],sProts:['wu_flex','flex_fro']},
   {d:0,morning:'Descanso total de fuerza y acrobacia',night:'Auditoría quincenal (cada 2 domingos en ayunas)',sleep:'Flexibilidad 180° — Apertura Lateral (5 min)',nutType:'descanso',rest:true,mProts:[],nProts:[],sProts:['wu_flex','flex_lat']}
  ],
  macro:[
   {id:'mc1',sem:'Sem 1 – 2',dates:'3 – 16 dic',hs:'Normal (Recta): pecho a pared, shrugs y despegues.',acro:'Mortal normal (5 por lado) + 5 x 1 Flip Flap.',camp:'Readaptación tendinosa; 2–3 campanas limpias.',legs:'Sem 1: Cuádriceps. Sem 2: Isquios/Glúteos.'},
   {id:'mc2',sem:'Sem 3 – 4',dates:'17 – 30 dic',hs:'Normal (Recta): aguantes 45–60 s y equilibrio libre.',acro:'Mortal sin agrupe (5 por lado) + 5 x 2 Flip Flaps Continuos.',camp:'Altura en fase trasera; 3–4 campanas fluidas.',legs:'Sem 3: Aductores. Sem 4: Gemelos/Plio.'},
   {id:'mc3',sem:'Sem 5 – 6',dates:'31 dic – 13 ene',hs:'Agrupada (Tuck): rodillas al pecho sobre pared.',acro:'Mortal sin agrupe (máxima velocidad) + 5 x 2 Flip Flaps Continuos.',camp:'Reciclaje de energía; 4–5 campanas fluidas.',legs:'Sem 5: Cuádriceps. Sem 6: Isquios/Glúteos.'},
   {id:'mc4',sem:'Sem 7 – 8',dates:'14 – 27 ene',hs:'Agrupada (Tuck): transiciones recta ↔ tuck.',acro:'Mortal carpado (5 por lado) + 5 x 3 Flip Flaps Continuos.',camp:'Resistencia en flexores; 5–6 campanas fluidas.',legs:'Sem 7: Aductores. Sem 8: Gemelos/Plio.'},
   {id:'mc5',sem:'Sem 9 – 10',dates:'28 ene – 10 feb',hs:'En Pike (L invertida): piernas rectas a 90° en pared.',acro:'Mortal carpado (máxima altura) + 5 x 3 Flip Flaps Continuos.',camp:'Mantener V bajo fatiga; 6–7 campanas fluidas.',legs:'Sem 9: Cuádriceps. Sem 10: Isquios/Glúteos.'},
   {id:'mc6',sem:'Sem 11 – 12',dates:'11 – 24 feb',hs:'En Pike (L invertida): aguantes y paso a straddle.',acro:'Mortal sostenido (5 por lado) + 5 x 4 Flip Flaps Continuos.',camp:'Meta: 7 campanas fluidas repetibles.',legs:'Sem 11: Aductores. Sem 12: Gemelos/Plio.'}
  ],
  protocols:[
   {id:'wu_upper',cat:'Calentamiento',title:'Mañanas Tren Superior, Handstand y Freezes',meta:'Lun, Mar, Jue, Vie · 4 min',zones:'Cápsula de muñeca, tendón distal del bíceps y codos, manguito rotador, escápulas y columna torácica.',items:[
    {id:'wuu1',n:'Muñecas en cuatro apoyos',rx:'90 s',rest:'—',cue:'15 balanceos adelante/atrás con palmas apoyadas, 10 giros con dedos hacia rodillas, 10 apoyos suaves sobre dorso y 10 flexiones de palma.'},
    {id:'wuu2',n:'Codos y bíceps',rx:'45 s',rest:'—',cue:'Círculos amplios de antebrazo + 15 s de planche lean suave con codos totalmente bloqueados y bíceps rotados al frente.'},
    {id:'wuu3',n:'Hombros y escápulas',rx:'60 s',rest:'—',cue:'10 círculos amplios de brazos por sentido + 10 scapular push-ups (sin doblar codos) + 8 rotaciones en Y-T-W de pie.'},
    {id:'wuu4',n:'Activación central',rx:'45 s',rest:'—',cue:'20 s de plancha hueca (hollow plank) + 10 rotaciones de cadera.'}
   ]},
   {id:'wu_legs',cat:'Calentamiento',title:'Mañana de Piernas y Core',meta:'Miércoles · 4 min',zones:'Tobillos (dorsiflexión), rodillas, flexores de cadera, aductores, isquiotibiales y zona lumbar.',items:[
    {id:'wul1',n:'Tobillos y rodillas',rx:'60 s',rest:'—',cue:'12 empujes de rodilla sobre la punta del pie por lado + 10 círculos lentos de rodillas.'},
    {id:'wul2',n:'Cadera y aductores',rx:'90 s',rest:'—',cue:'10 balanceos de pierna adelante/atrás y 10 laterales por lado + 8 sentadillas Cossack suaves alternadas.'},
    {id:'wul3',n:'Activación posterior y core',rx:'90 s',rest:'—',cue:'12 puentes de glúteo bilaterales + 10 dead bugs lentos + 10 sentadillas al aire controladas.'}
   ]},
   {id:'wu_night',cat:'Calentamiento',title:'Noche Reactiva — Acrobacia y Campanas',meta:'Lunes y Jueves · 8:00 a 8:10 p.m. · 10 min',zones:'Complejo tobillo–tendón de Aquiles, rodillas, cadera en apertura dinámica, lumbar, muñecas y hombros.',items:[
    {id:'wun1',n:'Pulso y temperatura',rx:'2 min',rest:'—',cue:'Trote suave en el sitio o saltos de cuerda imaginaria hasta romper ligero sudor.'},
    {id:'wun2',n:'Articulaciones y muñecas',rx:'3 min',rest:'—',cue:'Secuencia de muñecas y escápulas + rotaciones amplias de cuello, torso y cadera.'},
    {id:'wun3',n:'Movilidad balística controlada',rx:'2 min',rest:'—',cue:'12 patadas frontales y 12 laterales por pierna subiendo altura progresivamente + 10 aperturas dinámicas en straddle.'},
    {id:'wun4',n:'Activación reactiva',rx:'3 min',rest:'—',cue:'2 x 10 saltos pogo rápidos (contacto mínimo) + 2 x 5 sentadillas con salto + 4 rollos fluidos + 2 x 8 compresiones en V.'}
   ]},
   {id:'wu_flex',cat:'Calentamiento',title:'Preparación Previa — Flexibilidad Nocturna',meta:'Todos los días · 30–45 s',zones:'Aductores, isquiotibiales y flexores de cadera.',items:[
    {id:'wuf1',n:'Activación previa de apertura',rx:'30–45 s',rest:'—',cue:'10 sentadillas lentas profundas, 10 círculos amplios de cadera y 10 balanceos suaves de pierna antes de iniciar los 5 min.'}
   ]},
   {id:'hypertrophy',cat:'Flare y Fuerza',title:'Hipertrofia Funcional de Tren Superior para Flare',meta:'Martes 21 min (4 series) · Viernes 15 min (3 series) · 5:00 a.m.',zones:'Superseries antagónicas (A1 con A2, B1 con B2) a 1–2 reps del fallo técnico.',items:[
    {id:'hy1',n:'A1 · Pike Push-ups elevados en silla',rx:'4 x 6–10 reps (Vie: 3)',rest:'60 s (a A2)',cue:'Pies en silla, cadera vertical sobre manos. Bajada 3 s, pausa 1 s sin apoyar cabeza, empuje explosivo. Al dominar 10 reps, eleva 1 pierna.'},
    {id:'hy2',n:'A2 · Remos invertidos (mesa o sábana en puerta)',rx:'4 x 8–12 reps (Vie: 3)',rest:'75 s (a A1)',cue:'Cuerpo recto en tabla, pecho toca el borde, pausa 1 s retrayendo escápulas. Construye espalda alta/bíceps y protege hombros.'},
    {id:'hy3',n:'B1 · Flexiones Pseudo Planche con silla',rx:'4 x 8–12 reps (Vie: 3)',rest:'60 s (a B2)',cue:'Manos rotadas 45° hacia afuera, hombros proyectados muy delante de muñecas, codos pegados al torso.'},
    {id:'hy4',n:'B2 · Fondos lentos en silla + Compresión Straddle',rx:'3 x 10–12 + 12 V',rest:'75 s (a B1)',cue:'Fondos bajando en 3 s con bloqueo arriba; al terminar, siéntate en V máxima y despega ambas piernas estiradas del suelo.'},
    {id:'hy5',n:'C · Planche Lean isométrico (Solo Martes)',rx:'3 x 20–30 s',rest:'45 s',cue:'Codos 100% bloqueados, bíceps rotados al frente; inclinación controlada generando tensión firme en muñecas y tendón del bíceps.'}
   ]},
   {id:'handstand',cat:'Parada de Manos',title:'Parada de Manos Progresiva (4 semanas por variante)',meta:'Lunes y Jueves · 5:00 a.m. · 11 min',zones:'Progresión por bloque de 4 semanas del macrociclo.',items:[
    {id:'hs1',n:'Sem 1–4 · Parada de Manos Normal (Recta)',rx:'4 x 35–45 s + 3 x 6',rest:'60 s',cue:'Pecho a pared cerrando cada serie con 8–10 Handstand Shrugs sin doblar codos + 3 x 6 despegues suaves con yemas (Toe Pulls) buscando 5–10 s libres.'},
    {id:'hs2',n:'Sem 5–8 · Parada de Manos Agrupada (Tuck)',rx:'4 x 25–35 s + 3 x 5–6',rest:'60 s',cue:'Tuck contra pared (espalda a 20 cm) manteniendo cadera vertical sobre hombros + 3 x 5–6 transiciones lentas Recta ↔ Tuck + 3 x 5 saltos controlados a Tuck libre.'},
    {id:'hs3',n:'Sem 9–12 · Parada de Manos en Pike (L invertida)',rx:'4 x 20–30 s + 3 x 4–5',rest:'75 s',cue:'Pike en pared o libre con piernas estiradas a 90° + 3 x 4–5 negativas lentas (4–5 s) + 3 x 5 transiciones Pike ↔ Straddle Handstand.'}
   ]},
   {id:'freezes',cat:'Flare y Fuerza',title:'Freezes Isométricos y Blindaje Articular',meta:'Lunes y Jueves · 5:00 a.m. · 10 min',zones:'Muñeca, codo, tríceps y manguito rotador.',items:[
    {id:'fr1',n:'Baby Freeze isométrico',rx:'3 x 25–35 s/lado',rest:'45 s',cue:'Mano abierta en garra, codo clavado en costado, cabeza libre y piernas en V amplia.'},
    {id:'fr2',n:'Chair Freeze isométrico',rx:'3 x 20–30 s/lado',rest:'60 s',cue:'Apoyo alto sobre tríceps/costilla lateral para blindar muñeca, codo y manguito rotador.'},
    {id:'fr3',n:'Pike Freeze + Sellado de muñecas',rx:'2 x 20–25 s + 2 x 10',rest:'45 s',cue:'Apoyo con codos bloqueados + 2 x 10 transiciones controladas de dorso a puño.'}
   ]},
   {id:'acro',cat:'Acrobacia',title:'Pre-Entreno Acrobático de Velocidad y Fluidez',meta:'Lunes y Jueves · 8:10 a 8:32 p.m. · 25 elementos',zones:'Regla de fluidez: ningún aterrizaje termina congelado; enlaza con step-out a giro, rollo o freeze bajo.',items:[
    {id:'ac1',n:'Sem 1–2 · Mortal normal (4 ejes) + 5 x 1 Flip Flap',rx:'20 reps + 5 bloques',rest:'45–60 s',cue:'5 adelante, 5 sideflip izq, 5 sideflip der, 5 atrás + 5 x 1 Flip Flap explosivo. Velocidad al 80–85% para readaptar tobillos y muñecas.'},
    {id:'ac2',n:'Sem 3–6 · Mortal sin agrupe (4 ejes) + 5 x 2 Flip Flaps',rx:'20 reps + 5 bloques',rest:'45–60 s',cue:'Bloqueo vertical fuerte y rotación desde cadera/hombros sin recoger rodillas + 5 x 2 Flip Flaps seguidos sin pausa.'},
    {id:'ac3',n:'Sem 7–10 · Mortal carpado (4 ejes) + 5 x 3 Flip Flaps',rx:'20 reps + 5 bloques',rest:'45–60 s',cue:'Cierre del torso sobre piernas 100% extendidas en el ápice y apertura rápida + 5 x 3 Flip Flaps acelerando el 3.°.'},
    {id:'ac4',n:'Sem 11–12 · Mortal sostenido (4 ejes) + 5 x 4 Flip Flaps',rx:'20 reps + 5 bloques',rest:'45–60 s',cue:'Máxima altura, control visual en el ápice y enlace directo a breaking + 5 x 4 Flip Flaps con salida fluida.'}
   ]},
   {id:'campanas',cat:'Acrobacia',title:'Bloque Técnico Nocturno de Campanas',meta:'Lunes y Jueves · 8:32 a 9:00 p.m. · 28 min',zones:'Empuje largo, cadera alta y V abierta.',items:[
    {id:'ca1',n:'Barrido frontal a Straddle Handstand',rx:'4 x 3–4 reps',rest:'90 s',cue:'Proyecta cadera adelante y arriba, patea seco al techo con la pierna trasera y busca frenar arriba en V abierta.'},
    {id:'ca2',n:'Medias campanas de empuje largo',rx:'3 x 3 reps',rest:'90 s',cue:'Empujar largo con la mano de apoyo, aterrizar rápido la mano libre con base estrecha debajo de hombros.'},
    {id:'ca3',n:'Series de Campanas de Alta Calidad',rx:'6–8 series',rest:'2–3 min',cue:'Sem 1–4: 2–4 vueltas altas; Sem 5–8: 4–6 vueltas sin cerrar V; Sem 9–12: 6–7+ vueltas fluidas deteniendo apenas baje la cadera.'}
   ]},
   {id:'core',cat:'Core y Piernas',title:'Rutina para Marcar el Core',meta:'Miércoles 8 min (todos) · Viernes 6 min (ej. 1, 2 y 4)',zones:'Recto abdominal, oblicuos, core profundo y flexores.',items:[
    {id:'co1',n:'1. Dragon Flag Negativas',rx:'3 x 6–8 reps',rest:'45 s',cue:'Recto abdominal: sujeto a silla/cama firme, baja el cuerpo totalmente recto en 4 s sin arquear la lumbar.'},
    {id:'co2',n:'2. V-Ups explosivos',rx:'3 x 12–15 reps',rest:'35 s',cue:'Abdomen completo + flexores: sube torso y piernas estiradas a tocar puntas con velocidad; baja sin apoyar talones.'},
    {id:'co3',n:'3. Limpiaparabrisas en piso',rx:'3 x 12–16 totales',rest:'35 s',cue:'Oblicuos: brazos en cruz y piernas verticales rectas; baja a cada costado sin despegar el hombro opuesto.'},
    {id:'co4',n:'4. Hollow Body Rocks',rx:'3 x 35–45 s',rest:'35 s',cue:'Core profundo: zona lumbar 100% pegada al piso, escápulas despegadas y balanceo continuo controlado.'},
    {id:'co5',n:'5. Compresión Straddle',rx:'2 x 15 pulsos + 15 s',rest:'30 s',cue:'Abdomen bajo y flexores: sentado en V máxima, despega talones del suelo con máxima contracción.'}
   ]},
   {id:'legs',cat:'Core y Piernas',title:'Piernas Rotativas por Semana (Ciclo 4 Semanas)',meta:'Miércoles · 5:00 a.m. · 13 min',zones:'Volumen proporcional, protección en aterrizajes y potencia de despegue.',items:[
    {id:'lg1',n:'Semana A (Sem 1, 5, 9) — Cuádriceps y Despegue Vertical',rx:'4x10–12 + 3x12–15 + 3x6',rest:'40–45 s',cue:'Sentadilla Búlgara con empeine en silla (bajada 3 s) + Sentadilla Sissy asistida o talones elevados + Saltos desde sentadilla profunda con pausa 2 s abajo.'},
    {id:'lg2',n:'Semana B (Sem 2, 6, 10) — Isquiotibiales y Glúteos',rx:'4x12–15 + 3x10–12 + 3x12',rest:'40–45 s',cue:'Puente de glúteo a una pierna en silla (pausa 2 s arriba) + Deslizamientos de isquios en piso con medias/toalla (3–4 s bajada) + Peso muerto rumano unilateral.'},
    {id:'lg3',n:'Semana C (Sem 3, 7, 11) — Aductores y Estabilidad Unilateral',rx:'4x10 + 3x25–35 s + 3x6–8',rest:'40–45 s',cue:'Sentadilla Cossack profunda + Plancha lateral Copenhague con pie superior en silla (blinda ingle para 180°) + Pistol Squats a silla o libres.'},
    {id:'lg4',n:'Semana D (Sem 4, 8, 12) — Gemelos, Tibiales y Pliometría Reactiva',rx:'4x15–20 + 3x20–25 + 3x(4+8)',rest:'30–60 s',cue:'Elevación de talones unilateral en escalón (2 s abajo/arriba) + Elevaciones de tibial contra pared (previene periostitis) + Drop Jumps desde silla baja + Pogo Jumps.'}
   ]},
   {id:'flex_lat',cat:'Flexibilidad 180°',title:'Apertura Lateral — Middle Split + Pancake',meta:'Lunes, Miércoles, Viernes y Domingo · 5 min antes de dormir',zones:'Inhala en 4 s, exhala lento en 6–8 s. Detén si hay dolor agudo en cara interna de rodilla o pinchazo en ingle.',items:[
    {id:'fl1',n:'Min 0:00–1:30 · Pancake PNF',rx:'2 ciclos',rest:'—',cue:'Contrae presionando talones al suelo 10 s → exhala y baja 35 s.'},
    {id:'fl2',n:'Min 1:30–4:00 · Middle Split PNF',rx:'3 ciclos',rest:'—',cue:'Pelvis inclinada adelante, contrae juntando piernas al 60% por 10 s → exhala y desliza 40 s.'},
    {id:'fl3',n:'Min 4:00–5:00 · Postura de rana pasiva',rx:'60 s',rest:'—',cue:'Respiración profunda y relajación sostenida de aductores.'}
   ]},
   {id:'flex_fro',cat:'Flexibilidad 180°',title:'Split Frontal y Control Activo',meta:'Martes, Jueves y Sábado · 5 min antes de dormir',zones:'Cadera cuadrada y respiración lenta (4 s inhalar / 6–8 s exhalar).',items:[
    {id:'ff1',n:'Min 0:00–2:00 · Split Frontal Izquierdo PNF',rx:'2 ciclos',rest:'—',cue:'Cadera cuadrada, 10 s contracción + 50 s relajación por ciclo.'},
    {id:'ff2',n:'Min 2:00–4:00 · Split Frontal Derecho PNF',rx:'2 ciclos',rest:'—',cue:'Cadera cuadrada, 10 s contracción + 50 s relajación por ciclo.'},
    {id:'ff3',n:'Min 4:00–5:00 · Pulsos activos de pancake',rx:'15 pulsos + 20 s',rest:'—',cue:'15 pulsos activos en compresión + 20 s de sostén relajado.'}
   ]},
   {id:'bike',cat:'Complemento Nocturno',title:'Ciclismo — Ruta Casa ↔ Clases',meta:'Martes y Miércoles · Noche',zones:'Cardio aeróbico de recuperación activa y resistencia.',items:[
    {id:'bk1',n:'Ruta de cicla casa ↔ clases',rx:'Ida y vuelta',rest:'—',cue:'Mantener cadencia constante sin vaciar el glucógeno para la mañana siguiente.'}
   ]},
   {id:'hs_med',cat:'Complemento Nocturno',title:'Paradismo de Manos — Meditación Creativa',meta:'Viernes · Noche · 10 min',zones:'Control fino, fluidez y expresión acrobática.',items:[
    {id:'hm1',n:'Figuras acrobáticas en parada de manos',rx:'10 min continuos',rest:'Libre',cue:'Desarrollar figuras acrobáticas con calma y foco mental como cierre creativo de la semana.'}
   ]}
  ],
  nutritionDays:[
   {id:'nd1',type:'doble',label:'Doble Sesión (Lun y Jue)',sub:'5:00 a.m. + 8:00–9:00 p.m.',kcal:2950,p:135,c:435,g:75,strat:'Pre-entreno sólido 5:30 p.m. + cena ligera proteica 9:15 p.m.'},
   {id:'nd2',type:'unica',label:'Sesión Única (Mar, Mié, Vie)',sub:'5:00 a.m.',kcal:2800,p:135,c:400,g:73,strat:'Desayuno completo post-entreno + cena fuerte en proteína.'},
   {id:'nd3',type:'descanso',label:'Descanso Total (Sáb y Dom)',sub:'Solo 5 min flex',kcal:2700,p:135,c:375,g:73,strat:'Mantiene proteína alta para síntesis muscular y tendinosa.'}
  ],
  calorieLadder:[
   {id:'cl1',kg:61.25,tag:'Inicio',kcal:2815,p:135,c:405,g:73,fase:'Superávit Fase 1'},
   {id:'cl2',kg:66.50,tag:'Peldaño 2',kcal:2950,p:142,c:420,g:78,fase:'Superávit Fase 2'},
   {id:'cl3',kg:71.50,tag:'Peldaño 3',kcal:3100,p:152,c:440,g:82,fase:'Superávit Fase 3'},
   {id:'cl4',kg:76.56,tag:'Meta Anual',kcal:2840,p:155,c:375,g:80,fase:'Consolidación / Mantenimiento'}
  ],
  audit:[
   {id:'au1',ind:'Campanas fluidas continuas (#)',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'7+ fluidas'},
   {id:'au2',ind:'Middle Split (cm al piso)',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'0 cm (180°)'},
   {id:'au3',ind:'Front Split Izq / Der (cm)',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'0 / 0 cm'},
   {id:'au4',ind:'Parada de manos activa (seg)',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'30 s+ Pike'},
   {id:'au5',ind:'Baby / Chair Freeze (seg)',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'35–40 s'},
   {id:'au6',ind:'Acrobacia + # Flip Flaps',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'Sost. + 4'},
   {id:'au7',ind:'Peso corporal ayunas (kg)',base:'61.25',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'63.5–64.3'},
   {id:'au8',ind:'Hombro / Brazo / Muslo / Cintura',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'Subir H/B/M · C estable'}
  ]
 };
}

function TRN(){
 if(!S.core.trn||!S.core.trn.cycles||!S.core.trn.cycles.length){
  const def=makeDefaultTrainingCycle();
  S.core.trn={activeCycleId:def.id,cycles:[def]};
 }
 return S.core.trn;
}
function curTrn(){
 const T=TRN();
 return T.cycles.find(c=>c.id===T.activeCycleId)||T.cycles[0];
}
function trnCurWeek(cy){
 return cy.manualWeek&&cy.manualWeek>=1?Math.min(cy.weeks||12,cy.manualWeek):trnAutoWeek(cy.startDate,today,cy.weeks||12);
}
function trnDayLog(tk){
 const e=D(tk||today);
 e.trn=e.trn||{ck:{},note:''};
 return e.trn;
}
function trnProtById(cy,pid){
 if(pid==='hypertrophy_fri')return cy.protocols.find(p=>p.id==='hypertrophy');
 if(pid==='core_fri')return cy.protocols.find(p=>p.id==='core');
 return cy.protocols.find(p=>p.id===pid);
}

function trnDayItemsForSlot(cy,pid,wk){
 const pr=trnProtById(cy,pid);
 if(!pr)return [];
 const ph=trnPhaseInfo(wk);
 if(pid==='handstand'&&pr.items.length>=3)return [pr.items[ph.hsIdx]];
 if(pid==='acro'&&pr.items.length>=4)return [pr.items[ph.acIdx]];
 if(pid==='legs'&&pr.items.length>=4)return [pr.items[ph.legIdx]];
 if(pid==='hypertrophy_fri')return pr.items.filter((_,i)=>i<4);
 if(pid==='core_fri')return pr.items.filter((_,i)=>i===0||i===1||i===3);
 return pr.items;
}

function trnDayBlocks(cy,dayIdx,wk){
 const wp=cy.weekPlan.find(x=>x.d===dayIdx)||cy.weekPlan[0];
 const build=(slotKey,slotName,slotTime,summary,pids)=>{
  const items=[];
  (pids||[]).forEach(pid=>{
   const pr=trnProtById(cy,pid);
   const its=trnDayItemsForSlot(cy,pid,wk);
   its.forEach(it=>{
    items.push({
     key:cy.id+':'+dayIdx+':'+slotKey+':'+it.id,
     protTitle:pr?clean(pr.title):'',
     n:clean(it.n),rx:clean(it.rx),rest:clean(it.rest),cue:clean(it.cue)
    });
   });
  });
  return {slotKey,slotName,slotTime,summary:clean(summary),items};
 };
 return {
  wp,
  blocks:[
   build('m','Mañana','5:00 a.m.',wp.morning,wp.mProts),
   build('n','Noche','8:00 – 9:00 p.m.',wp.night,wp.nProts),
   build('s','Antes de dormir','5 min',wp.sleep,wp.sProts)
  ]
 };
}

function trnDayStats(cy,dayIdx,wk,tk){
 const {blocks}=trnDayBlocks(cy,dayIdx,wk);
 const log=trnDayLog(tk);
 let total=0,done=0;
 blocks.forEach(b=>b.items.forEach(it=>{total++;if(log.ck[it.key])done++}));
 return {total,done,pct:total?Math.round((done/total)*100):0};
}

/* ==================== VISTAS DE ENTRENAMIENTO ==================== */
function renderTrnHoy(cy,wk,ph){
 const dayIdx=ui.trd!==null&&ui.trd!==undefined?ui.trd:new Date().getDay();
 const isTodayDay=dayIdx===new Date().getDay();
 const {wp,blocks}=trnDayBlocks(cy,dayIdx,wk);
 const log=trnDayLog(today);
 const nut=cy.nutritionDays.find(n=>n.type===wp.nutType)||cy.nutritionDays[0];

 const dayBtns=TRN_DAY_ORDER.map(d=>`<button type="button" class="sg${d===dayIdx?' on':''}" data-a="trnDay" data-d="${d}">${TRN_DAY_SHORT[d]}${d===new Date().getDay()?' · Hoy':''}</button>`).join('');

 const blockCards=blocks.map(b=>{
  const bDone=b.items.filter(it=>log.ck[it.key]).length;
  const bTot=b.items.length;
  const allDone=bTot>0&&bDone===bTot;
  if(!bTot){
   return `<section class="card trn-rest-card">
    <div class="card-hd" style="margin-bottom:6px">
     <div><h2>${esc(b.slotName)}</h2><div class="meta-line mono">${esc(b.slotTime)}</div></div>
     <span class="st-txt st-idle">Recuperación</span>
    </div>
    <p class="sec" style="margin:0;font-size:13px">${esc(b.summary||'Sin sesión programada.')}</p>
   </section>`;
  }
  const rows=b.items.map(it=>{
   const on=!!log.ck[it.key];
   return `<div class="trn-ex-row${on?' is-done':''}">
    <button type="button" class="ck-btn${on?' on':''}" data-a="trnCk" data-k="${esc(it.key)}" aria-label="Marcar ${esc(it.n)}">${IC.check}</button>
    <div class="grow" style="min-width:0">
     <div class="trn-ex-title">${esc(it.n)}</div>
     <div class="meta-line mono">
      ${it.rx?`<span>${esc(it.rx)}</span>`:''}
      ${it.rest&&it.rest!=='—'?`<span class="meta-sep">·</span><span>Descanso ${esc(it.rest)}</span>`:''}
      ${it.protTitle?`<span class="meta-sep">·</span><span style="font-family:var(--sans)">${esc(it.protTitle)}</span>`:''}
     </div>
     ${it.cue?`<p class="trn-ex-cue">${esc(it.cue)}</p>`:''}
    </div>
   </div>`;
  }).join('');
  return `<section class="card">
   <div class="card-hd trn-blk-hd">
    <div>
     <h2>${esc(b.slotName)} · <span class="mono mu" style="font-weight:500;font-size:12px">${esc(b.slotTime)}</span></h2>
     <p class="sec" style="margin:3px 0 0;font-size:12.5px">${esc(b.summary)}</p>
    </div>
    <div class="row-nowrap" style="gap:8px">
     <span class="mono ${allDone?'st-done':'mu'}" style="font-size:12px">${bDone}/${bTot}</span>
     <button type="button" class="btn-s${allDone?' on':''}" data-a="trnSlotAll" data-slot="${b.slotKey}" data-d="${dayIdx}">${allDone?'Listo':'Completar bloque'}</button>
    </div>
   </div>
   <div class="trn-ex-list">${rows}</div>
  </section>`;
 }).join('');

 const nutCard=nut?`<section class="card">
  <div class="card-hd">
   <h2>Nutrición para ${TRN_DAY_NAMES[dayIdx]} · ${esc(clean(nut.label))}</h2>
   <span class="mono st-active" style="font-size:13px">${nut.kcal} kcal</span>
  </div>
  <div class="trn-macro-bar mono">
   <span>Proteína <b>${nut.p} g</b></span>
   <span class="meta-sep">·</span>
   <span>Carbohidratos <b>${nut.c} g</b></span>
   <span class="meta-sep">·</span>
   <span>Grasas <b>${nut.g} g</b></span>
  </div>
  <p class="sec" style="margin:8px 0 0;font-size:12.5px">${esc(clean(nut.strat))}</p>
 </section>`:'';

 const noteCard=`<section class="card">
  <div class="card-hd" style="margin-bottom:8px"><h2>Bitácora técnica de hoy</h2><span class="mono mu" style="font-size:11px">${today}</span></div>
  <textarea class="sm" data-i="trnNote" placeholder="Sensaciones de muñecas, campanas máximas logradas, altura en mortales o notas de recuperación…">${esc(log.note||'')}</textarea>
 </section>`;

 return `<div class="seg">${dayBtns}</div>
 <div class="trn-phase-strip">
  <span><b>Semana ${wk}/${cy.weeks}</b></span>
  <span class="meta-sep">·</span>
  <span>Parada de manos: <b>${esc(ph.hsName)}</b></span>
  <span class="meta-sep">·</span>
  <span>Piernas: <b>Sem ${ph.legCode} (${esc(ph.legName)})</b></span>
  <span class="meta-sep">·</span>
  <span>Acrobacia: <b>${esc(ph.acName)}</b></span>
 </div>
 ${!isTodayDay?`<p class="mu" style="font-size:12px;margin:-4px 0 12px">Previsualizando ${TRN_DAY_NAMES[dayIdx]}. Los checks marcados se guardan en el registro de hoy (${today}).</p>`:''}
 ${blockCards}
 ${nutCard}
 ${noteCard}`;
}

function renderTrnObjetivos(cy,wk,ph){
 const flt=ui.trgF||'';
 const cats=[''].concat(TRN_GOAL_CATS);
 const fltSeg=cats.map(c=>`<button type="button" class="sg${flt===c?' on':''}" data-a="trnGoalFlt" data-c="${esc(c)}">${c||'Todos'}</button>`).join('');
 const goals=cy.goals.filter(g=>!flt||clean(g.cat)===flt);

 const goalCards=goals.map(g=>{
  const pct=trnGoalPct(g);
  const tone=g.status==='Logrado'?'done':(g.status==='En curso'?'active':(g.status==='Próximo'?'warn':'idle'));
  return `<article class="trn-goal-card">
   <div class="row-nowrap" style="justify-content:space-between;align-items:flex-start;gap:10px">
    <div class="grow" style="min-width:0">
     <div class="trn-goal-hd">
      <span class="item-title">${esc(clean(g.title))}</span>
     </div>
     <div class="meta-line">
      <span class="st-txt st-${tone}">${esc(clean(g.status))}</span>
      <span class="meta-sep">·</span>
      <span>${esc(clean(g.cat))}</span>
      <span class="meta-sep">·</span>
      <span>Horizonte: ${esc(clean(g.horizon||'Próximo ciclo'))}</span>
     </div>
    </div>
    <div class="row-nowrap" style="gap:6px">
     <span class="mono trn-goal-pct" data-tg-pct="${esc(g.id)}">${pct}%</span>
     <button type="button" class="ib" data-a="trnGoalEdit" data-id="${esc(g.id)}" aria-label="Editar objetivo ${esc(clean(g.title))}">${IC.edit}</button>
     <button type="button" class="ib" data-a="trnGoalDel" data-id="${esc(g.id)}" aria-label="Eliminar objetivo ${esc(clean(g.title))}">${IC.x}</button>
    </div>
   </div>
   <div class="bar" style="margin:10px 0 10px"><i data-tg-bar="${esc(g.id)}" style="width:${pct}%"></i></div>
   <div class="row" style="justify-content:space-between;gap:10px">
    <div class="row-nowrap" style="gap:8px;flex-wrap:wrap">
     <span class="mono mu" style="font-size:12px">Base: ${g.base} ${esc(clean(g.unit))}</span>
     <span class="meta-sep">·</span>
     <label class="row-nowrap" style="gap:6px;font-size:12px;color:var(--text-sec)">
      <span>Actual:</span>
      <input type="number" step="any" class="num-inp" style="width:78px;padding:4px 8px" data-i="trnGoalCur" data-id="${esc(g.id)}" value="${g.cur}" aria-label="Valor actual de ${esc(clean(g.title))}">
     </label>
     <span class="mono st-active" style="font-size:12px">Meta: ${g.target} ${esc(clean(g.unit))}</span>
    </div>
    <select class="st-sel" style="min-width:116px;padding:5px 8px;font-size:12px" data-c="trnGoalSt" data-id="${esc(g.id)}" aria-label="Estado de ${esc(clean(g.title))}">
     ${TRN_GOAL_STS.map(s=>`<option value="${s}"${g.status===s?' selected':''}>${s}</option>`).join('')}
    </select>
   </div>
   ${g.notes?`<p class="trn-ex-cue" style="margin-top:8px">${esc(clean(g.notes))}</p>`:''}
  </article>`;
 }).join('')||`<p class="empty">Sin objetivos en esta categoría. Pulsa Nuevo objetivo para añadir tu próxima meta.</p>`;

 const auditCols=[['base','Base'],['s2','Sem 2'],['s4','Sem 4'],['s6','Sem 6'],['s8','Sem 8'],['s10','Sem 10'],['meta','Meta Sem 12']];
 const auditTable=`<div class="db-table-wrap">
  <table class="db-table">
   <thead><tr>
    <th class="db-sticky" style="padding:9px 10px;font-size:11px;color:var(--text-mut);text-transform:uppercase;letter-spacing:0.05em">Indicador verificable</th>
    ${auditCols.map(c=>`<th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase;letter-spacing:0.05em">${c[1]}</th>`).join('')}
    <th class="db-act-th"></th>
   </tr></thead>
   <tbody>
    ${cy.audit.map(r=>`<tr>
     <td class="db-sticky"><input class="db-inp db-inp-main" data-i="trnAud" data-id="${esc(r.id)}" data-f="ind" value="${esc(clean(r.ind))}" aria-label="Indicador"></td>
     ${auditCols.map(c=>`<td class="num"><input class="db-inp num" data-i="trnAud" data-id="${esc(r.id)}" data-f="${c[0]}" value="${esc(clean(r[c[0]]))}" placeholder="—" aria-label="${esc(clean(r.ind))} ${c[1]}"></td>`).join('')}
     <td class="db-act-td"><button type="button" class="ib" data-a="trnAudDel" data-id="${esc(r.id)}" aria-label="Quitar indicador">${IC.x}</button></td>
    </tr>`).join('')}
   </tbody>
  </table>
 </div>
 <div class="db-mob-cards">
  ${cy.audit.map(r=>`<div class="db-mob-card">
   <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
    <input class="db-inp db-inp-main" data-i="trnAud" data-id="${esc(r.id)}" data-f="ind" value="${esc(clean(r.ind))}">
    <button type="button" class="ib" data-a="trnAudDel" data-id="${esc(r.id)}" aria-label="Quitar indicador">${IC.x}</button>
   </div>
   <div class="db-mob-nums">
    ${auditCols.map(c=>`<label class="field" style="margin:0"><span class="field-lbl">${c[1]}</span><input class="mono" data-i="trnAud" data-id="${esc(r.id)}" data-f="${c[0]}" value="${esc(clean(r[c[0]]))}" placeholder="—"></label>`).join('')}
   </div>
  </div>`).join('')}
 </div>
 <div class="row" style="margin-top:12px">
  <input id="nAudInd" class="grow" placeholder="Nuevo indicador quincenal (ej. Dominadas estrictas)">
  <input id="nAudMeta" style="width:150px" placeholder="Meta Sem 12">
  <button type="button" class="btn-s" data-a="trnAudAdd">${IC.plus}<span>Añadir fila</span></button>
 </div>`;

 const macroBody=`<div class="trn-macro-list">
  ${cy.macro.map((m,idx)=>`<div class="trn-macro-row${idx===ph.macroIdx?' on':''}">
   <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
    <div class="row-nowrap" style="gap:8px">
     <input class="mono" style="width:110px;font-weight:600" data-i="trnMac" data-id="${esc(m.id)}" data-f="sem" value="${esc(clean(m.sem))}" aria-label="Semanas">
     <input style="width:140px" data-i="trnMac" data-id="${esc(m.id)}" data-f="dates" value="${esc(clean(m.dates))}" aria-label="Fechas">
     ${idx===ph.macroIdx?'<span class="st-txt st-active">Bloque actual</span>':''}
    </div>
    ${cy.macro.length>1?`<button type="button" class="ib" data-a="trnMacDel" data-id="${esc(m.id)}" aria-label="Quitar bloque">${IC.x}</button>`:''}
   </div>
   <div class="grid-2">
    <label class="field" style="margin:0"><span class="field-lbl">Parada de Manos</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="hs">${esc(clean(m.hs))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Pre-Entreno Acrobático</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="acro">${esc(clean(m.acro))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Meta de Campanas</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="camp">${esc(clean(m.camp))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Piernas (Ciclo 4 sem)</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="legs">${esc(clean(m.legs))}</textarea></label>
   </div>
  </div>`).join('')}
 </div>
 <button type="button" class="btn-s" data-a="trnMacAdd" style="margin-top:10px">${IC.plus}<span>Añadir bloque de semanas</span></button>`;

 const achieved=cy.goals.filter(g=>trnGoalPct(g)>=100).length;
 return `<section class="card">
  <div class="card-hd">
   <div><h2>Objetivos y próximos hitos</h2><p class="sec" style="margin:3px 0 0;font-size:12.5px">Actualiza tus marcas en vivo o añade nuevos objetivos para este y los próximos ciclos.</p></div>
   <span class="mono mu" style="font-size:12px">${achieved}/${cy.goals.length} logrados</span>
  </div>
  <div class="seg" style="margin-bottom:14px">${fltSeg}</div>
  <div class="trn-goals-grid">${goalCards}</div>
 </section>
 ${acc('trn-audit','his','Tablero de Auditoría Quincenal',cy.audit.length+' indicadores · cada 2 domingos',auditTable)}
 ${acc('trn-macro','plan','Macrociclo Integrado ('+cy.weeks+' semanas)','Bloque activo: '+clean((cy.macro[ph.macroIdx]||{}).sem||'Sem '+wk),macroBody)}`;
}

function renderTrnSemana(cy){
 const edDay=ui.trEdDay;
 const rows=TRN_DAY_ORDER.map(d=>{
  const wp=cy.weekPlan.find(x=>x.d===d);
  if(!wp)return '';
  const isEd=edDay===d;
  const nutLbl=TRN_NUT_LABELS[wp.nutType]||'Sesión única';
  if(isEd){
   return `<div class="trn-wk-card on">
    <div class="card-hd" style="margin-bottom:10px">
     <h2>${TRN_DAY_NAMES[d]}</h2>
     <button type="button" class="btn-s on" data-a="trnWkEd" data-d="-1">Listo</button>
    </div>
    <label class="field"><span class="field-lbl">Mañana (5:00 a.m.)</span><textarea class="sm" data-i="trnWk" data-d="${d}" data-f="morning">${esc(clean(wp.morning))}</textarea></label>
    <label class="field"><span class="field-lbl">Noche (8:00 – 9:00 p.m.)</span><textarea class="sm" data-i="trnWk" data-d="${d}" data-f="night">${esc(clean(wp.night))}</textarea></label>
    <label class="field"><span class="field-lbl">Antes de dormir</span><input data-i="trnWk" data-d="${d}" data-f="sleep" value="${esc(clean(wp.sleep))}"></label>
    <div class="grid-2">
     <label class="field" style="margin:0"><span class="field-lbl">Perfil calórico del día</span>
      <select data-c="trnWkNut" data-d="${d}">
       <option value="doble"${wp.nutType==='doble'?' selected':''}>Doble sesión</option>
       <option value="unica"${wp.nutType==='unica'?' selected':''}>Sesión única</option>
       <option value="descanso"${wp.nutType==='descanso'?' selected':''}>Descanso total</option>
      </select>
     </label>
     <label class="row" style="align-self:end;min-height:38px"><input type="checkbox" data-c="trnWkRest" data-d="${d}"${wp.rest?' checked':''}><span>Día de descanso total de fuerza</span></label>
    </div>
   </div>`;
  }
  return `<div class="trn-wk-card${d===new Date().getDay()?' today':''}">
   <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
    <div class="row-nowrap" style="gap:8px">
     <strong style="font-size:14px">${TRN_DAY_NAMES[d]}</strong>
     <span class="st-txt st-${wp.rest?'idle':(wp.nutType==='doble'?'active':'done')}">${nutLbl}</span>
    </div>
    <div class="row-nowrap" style="gap:6px">
     <button type="button" class="btn-s" data-a="trnGoDay" data-d="${d}">Abrir sesión</button>
     <button type="button" class="ib" data-a="trnWkEd" data-d="${d}" aria-label="Editar ${TRN_DAY_NAMES[d]}">${IC.edit}</button>
    </div>
   </div>
   <div class="trn-wk-grid">
    <div><span class="field-lbl">Mañana</span><p>${esc(clean(wp.morning))}</p></div>
    <div><span class="field-lbl">Noche</span><p>${esc(clean(wp.night))}</p></div>
    <div><span class="field-lbl">Antes de dormir</span><p>${esc(clean(wp.sleep))}</p></div>
   </div>
  </div>`;
 }).join('');

 return `<section class="card">
  <div class="card-hd">
   <div><h2>Arquitectura Horaria Semanal</h2><p class="sec" style="margin:3px 0 0;font-size:12.5px">${esc(clean(cy.profile.morningSlot))} · ${esc(clean(cy.profile.nightSlot))}</p></div>
  </div>
  <div class="trn-wk-list">${rows}</div>
 </section>
 ${acc('trn-eq','sliders','Equipo y reglas de recuperación','Editable',`<label class="field"><span class="field-lbl">Equipo requerido</span><textarea class="sm" data-i="trnProf" data-f="equipment">${esc(clean(cy.profile.equipment))}</textarea></label><label class="field" style="margin:0"><span class="field-lbl">Descanso obligatorio</span><input data-i="trnProf" data-f="restRule" value="${esc(clean(cy.profile.restRule))}"></label>`)}`;
}

function renderTrnProtocolos(cy){
 const edP=ui.trEdP||'';
 const cats=[...new Set(cy.protocols.map(p=>clean(p.cat)||'General'))];
 const groups=cats.map(cat=>{
  const prots=cy.protocols.filter(p=>(clean(p.cat)||'General')===cat);
  const body=prots.map(pr=>{
   const isEd=edP===pr.id;
   if(isEd){
    return `<div class="trn-prot-edit">
     <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
      <input style="font-weight:600" data-i="trnP" data-id="${esc(pr.id)}" data-f="title" value="${esc(clean(pr.title))}">
      <button type="button" class="btn-s on" data-a="trnPEd" data-id="">Listo</button>
     </div>
     <div class="grid-2" style="margin-bottom:8px">
      <input data-i="trnP" data-id="${esc(pr.id)}" data-f="meta" value="${esc(clean(pr.meta))}" placeholder="Horario / duración">
      <input data-i="trnP" data-id="${esc(pr.id)}" data-f="cat" value="${esc(clean(pr.cat))}" placeholder="Categoría">
     </div>
     <textarea class="sm" style="margin-bottom:10px" data-i="trnP" data-id="${esc(pr.id)}" data-f="zones" placeholder="Zonas clave o notas técnicas">${esc(clean(pr.zones))}</textarea>
     ${pr.items.map((it,idx)=>`<div class="fd-row">
      <div class="row-nowrap" style="margin-bottom:6px">
       <input data-i="trnPI" data-pid="${esc(pr.id)}" data-n="${idx}" data-f="n" value="${esc(clean(it.n))}" placeholder="Ejercicio">
       <button type="button" class="ib" data-a="trnPIDel" data-pid="${esc(pr.id)}" data-n="${idx}" aria-label="Quitar ejercicio">${IC.x}</button>
      </div>
      <div class="grid-2" style="margin-bottom:6px">
       <input class="mono" data-i="trnPI" data-pid="${esc(pr.id)}" data-n="${idx}" data-f="rx" value="${esc(clean(it.rx))}" placeholder="Series x Reps / Tiempo">
       <input class="mono" data-i="trnPI" data-pid="${esc(pr.id)}" data-n="${idx}" data-f="rest" value="${esc(clean(it.rest))}" placeholder="Descanso">
      </div>
      <textarea class="sm" data-i="trnPI" data-pid="${esc(pr.id)}" data-n="${idx}" data-f="cue" placeholder="Ejecución y tempo clave">${esc(clean(it.cue))}</textarea>
     </div>`).join('')}
     <div class="row" style="margin-top:10px">
      <button type="button" class="btn-s" data-a="trnPIAdd" data-pid="${esc(pr.id)}">${IC.plus}<span>Añadir ejercicio</span></button>
      <button type="button" class="btn-s danger" data-a="trnPDel" data-id="${esc(pr.id)}" style="margin-left:auto">Eliminar protocolo</button>
     </div>
    </div>`;
   }
   const rows=pr.items.map(it=>`<div class="fd-row">
    <div class="row-nowrap" style="justify-content:space-between;align-items:baseline">
     <strong style="font-size:13.5px">${esc(clean(it.n))}</strong>
     <span class="mono st-active" style="font-size:12px">${esc(clean(it.rx))}${it.rest&&it.rest!=='—'?' · '+esc(clean(it.rest)):''}</span>
    </div>
    ${it.cue?`<p class="trn-ex-cue" style="margin-top:4px">${esc(clean(it.cue))}</p>`:''}
   </div>`).join('');
   return subAcc('trn-p-'+pr.id,clean(pr.title),clean(pr.meta),`<div class="row-nowrap" style="justify-content:space-between;margin-bottom:10px;gap:10px"><p class="mu" style="margin:0;font-size:12px">${esc(clean(pr.zones))}</p><button type="button" class="btn-s" data-a="trnPEd" data-id="${esc(pr.id)}">${IC.edit}<span>Editar</span></button></div>${rows}`);
  }).join('');
  return acc('trn-cat-'+cat,'layers',cat,prots.length+(prots.length===1?' protocolo':' protocolos'),body);
 }).join('');

 return `${groups}
 <button type="button" class="btn-s" data-a="trnPAdd" style="width:100%;margin-top:4px">${IC.plus}<span>Crear nuevo protocolo personalizado</span></button>`;
}

function renderTrnNutricion(cy){
 const P=cy.profile;
 const curBmi=trnBmi(P.weightKg,P.heightM);
 const tgtBmi=trnBmi(P.annualTargetKg,P.heightM);
 const dayCards=cy.nutritionDays.map(n=>`<div class="fd-row">
  <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
   <div><strong>${esc(clean(n.label))}</strong><div class="mu" style="font-size:12px">${esc(clean(n.sub))}</div></div>
   <span class="mono st-active" style="font-size:14px;font-weight:600">${n.kcal} kcal</span>
  </div>
  <div class="grid-3" style="margin-bottom:8px">
   <label class="field" style="margin:0"><span class="field-lbl">Calorías</span><input type="number" data-i="trnNut" data-id="${esc(n.id)}" data-f="kcal" value="${n.kcal}"></label>
   <label class="field" style="margin:0"><span class="field-lbl">Proteína (g)</span><input type="number" data-i="trnNut" data-id="${esc(n.id)}" data-f="p" value="${n.p}"></label>
   <label class="field" style="margin:0"><span class="field-lbl">Carbos (g)</span><input type="number" data-i="trnNut" data-id="${esc(n.id)}" data-f="c" value="${n.c}"></label>
  </div>
  <div class="grid-2">
   <label class="field" style="margin:0"><span class="field-lbl">Grasas (g)</span><input type="number" data-i="trnNut" data-id="${esc(n.id)}" data-f="g" value="${n.g}"></label>
   <label class="field" style="margin:0"><span class="field-lbl">Estrategia</span><input data-i="trnNut" data-id="${esc(n.id)}" data-f="strat" value="${esc(clean(n.strat))}"></label>
  </div>
 </div>`).join('');

 const ladderBody=`<div class="db-table-wrap">
  <table class="db-table">
   <thead><tr>
    <th style="padding:9px 10px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Peldaño (kg)</th>
    <th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase">IMC vivo</th>
    <th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Calorías</th>
    <th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Prot (g)</th>
    <th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Carb (g)</th>
    <th class="num" style="padding:9px 8px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Gras (g)</th>
    <th style="padding:9px 10px;font-size:11px;color:var(--text-mut);text-transform:uppercase">Fase</th>
    <th class="db-act-th"></th>
   </tr></thead>
   <tbody>
    ${cy.calorieLadder.map(l=>`<tr>
     <td><input type="number" step="0.01" class="db-inp num" data-i="trnLad" data-id="${esc(l.id)}" data-f="kg" value="${l.kg}"></td>
     <td class="num db-fx-td"><span class="db-fx-val" data-trn-lad-bmi="${esc(l.id)}">${trnBmi(l.kg,P.heightM).toFixed(1)}</span></td>
     <td class="num"><input type="number" class="db-inp num" data-i="trnLad" data-id="${esc(l.id)}" data-f="kcal" value="${l.kcal}"></td>
     <td class="num"><input type="number" class="db-inp num" data-i="trnLad" data-id="${esc(l.id)}" data-f="p" value="${l.p}"></td>
     <td class="num"><input type="number" class="db-inp num" data-i="trnLad" data-id="${esc(l.id)}" data-f="c" value="${l.c}"></td>
     <td class="num"><input type="number" class="db-inp num" data-i="trnLad" data-id="${esc(l.id)}" data-f="g" value="${l.g}"></td>
     <td><input class="db-inp" data-i="trnLad" data-id="${esc(l.id)}" data-f="fase" value="${esc(clean(l.fase))}"></td>
     <td class="db-act-td">${cy.calorieLadder.length>1?`<button type="button" class="ib" data-a="trnLadDel" data-id="${esc(l.id)}" aria-label="Quitar peldaño">${IC.x}</button>`:''}</td>
    </tr>`).join('')}
   </tbody>
  </table>
 </div>
 <div class="db-mob-cards">
  ${cy.calorieLadder.map(l=>`<div class="db-mob-card">
   <div class="row-nowrap" style="justify-content:space-between;margin-bottom:8px">
    <strong class="mono">${l.kg} kg · IMC <span data-trn-lad-bmi="${esc(l.id)}">${trnBmi(l.kg,P.heightM).toFixed(1)}</span></strong>
    ${cy.calorieLadder.length>1?`<button type="button" class="ib" data-a="trnLadDel" data-id="${esc(l.id)}" aria-label="Quitar peldaño">${IC.x}</button>`:''}
   </div>
   <div class="db-mob-nums">
    <label class="field" style="margin:0"><span class="field-lbl">Peso (kg)</span><input type="number" step="0.01" data-i="trnLad" data-id="${esc(l.id)}" data-f="kg" value="${l.kg}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Calorías</span><input type="number" data-i="trnLad" data-id="${esc(l.id)}" data-f="kcal" value="${l.kcal}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Prot (g)</span><input type="number" data-i="trnLad" data-id="${esc(l.id)}" data-f="p" value="${l.p}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Carb (g)</span><input type="number" data-i="trnLad" data-id="${esc(l.id)}" data-f="c" value="${l.c}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Gras (g)</span><input type="number" data-i="trnLad" data-id="${esc(l.id)}" data-f="g" value="${l.g}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Fase</span><input data-i="trnLad" data-id="${esc(l.id)}" data-f="fase" value="${esc(clean(l.fase))}"></label>
   </div>
  </div>`).join('')}
 </div>
 <button type="button" class="btn-s" data-a="trnLadAdd" style="margin-top:10px">${IC.plus}<span>Añadir peldaño calórico</span></button>`;

 return `<section class="card">
  <div class="card-hd">
   <h2>Perfil Antropométrico y Proyección</h2>
   <span class="mono st-active" data-trn-bmi-hdr="1" style="font-size:12px">IMC ${curBmi.toFixed(1)} → ${tgtBmi.toFixed(1)}</span>
  </div>
  <div class="grid-3">
   <label class="field"><span class="field-lbl">Estatura (m)</span><input type="number" step="0.01" data-i="trnProfNum" data-f="heightM" value="${P.heightM}"></label>
   <label class="field"><span class="field-lbl">Peso actual (kg)</span><input type="number" step="0.05" data-i="trnProfNum" data-f="weightKg" value="${P.weightKg}"></label>
   <label class="field"><span class="field-lbl">Meta anual (kg)</span><input type="number" step="0.05" data-i="trnProfNum" data-f="annualTargetKg" value="${P.annualTargetKg}"></label>
  </div>
  <div class="grid-3">
   <label class="field"><span class="field-lbl">Meta ciclo 12 sem (kg)</span><input data-i="trnProf" data-f="cycleTargetKg" value="${esc(clean(P.cycleTargetKg))}"></label>
   <label class="field"><span class="field-lbl">Mantenimiento (kcal)</span><input type="number" data-i="trnProfNum" data-f="maintenanceKcal" value="${P.maintenanceKcal}"></label>
   <label class="field"><span class="field-lbl">Superávit objetivo (kcal)</span><input type="number" data-i="trnProfNum" data-f="surplusKcal" value="${P.surplusKcal}"></label>
  </div>
  <label class="field"><span class="field-lbl">Hidratación y electrolitos</span><input data-i="trnProf" data-f="hydration" value="${esc(clean(P.hydration))}"></label>
  <label class="field" style="margin:0"><span class="field-lbl">Criterio de progresión anual</span><textarea class="sm" data-i="trnProf" data-f="annualNote">${esc(clean(P.annualNote))}</textarea></label>
 </section>
 ${acc('trn-nut-days','activity','Requerimientos Calóricos y Macros por Día','3 perfiles editables',dayCards)}
 ${acc('trn-nut-lad','his','Escalado Calórico Anual (IMC en vivo)',cy.calorieLadder.length+' peldaños hasta '+P.annualTargetKg+' kg',ladderBody)}`;
}

V.trn=()=>{
 const T=TRN(),cy=curTrn(),wk=trnCurWeek(cy),ph=trnPhaseInfo(wk);
 const sub=ui.trv||'hoy';
 const todayIdx=new Date().getDay();
 const activeDayIdx=ui.trd!==null&&ui.trd!==undefined?ui.trd:todayIdx;
 const isTodayDay=activeDayIdx===todayIdx;
 const st=trnDayStats(cy,activeDayIdx,wk,today);
 const curBmi=trnBmi(cy.profile.weightKg,cy.profile.heightM);
 const tgtBmi=trnBmi(cy.profile.annualTargetKg,cy.profile.heightM);
 const activeWp=cy.weekPlan.find(x=>x.d===activeDayIdx)||cy.weekPlan[0];
 const activeNut=cy.nutritionDays.find(n=>n.type===activeWp.nutType)||cy.nutritionDays[0];

 const cycleSel=T.cycles.length>1?`<select class="db-switcher" style="max-width:260px" data-c="trnCycleSel" aria-label="Cambiar ciclo de entrenamiento">${T.cycles.map(c=>`<option value="${esc(c.id)}"${c.id===cy.id?' selected':''}>${esc(clean(c.name))}</option>`).join('')}</select>`:'';
 const wkOpts=Array.from({length:Math.max(1,cy.weeks||12)},(_,i)=>`<option value="${i+1}"${cy.manualWeek===i+1?' selected':''}>Sem ${i+1}</option>`).join('');

 const navSeg=[
  ['hoy','Sesión de hoy'],
  ['obj','Objetivos y auditoría'],
  ['sem','Semana'],
  ['pro','Protocolos'],
  ['nut','Nutrición']
 ].map(z=>`<button type="button" class="sg${sub===z[0]?' on':''}" data-a="trnTab" data-v="${z[0]}">${z[1]}</button>`).join('');

 const body=sub==='obj'?renderTrnObjetivos(cy,wk,ph):sub==='sem'?renderTrnSemana(cy):sub==='pro'?renderTrnProtocolos(cy):sub==='nut'?renderTrnNutricion(cy):renderTrnHoy(cy,wk,ph);

 return `<div class="page-hd">
  <div>
   <h1>${esc(clean(cy.name))}</h1>
   <p>${esc(clean(cy.subtitle))} · <span class="mono">${esc(cy.startDate)} → ${esc(cy.endDate)}</span></p>
  </div>
  <div class="page-actions">
   ${cycleSel}
   <select class="st-sel mono" style="min-width:112px" data-c="trnWeekSel" aria-label="Semana activa del ciclo">
    <option value="0"${!cy.manualWeek?' selected':''}>Auto (S${trnAutoWeek(cy.startDate,today,cy.weeks)})</option>
    ${wkOpts}
   </select>
   <button type="button" class="btn-s" data-a="openModal" data-m="cfgTrn">${IC.sliders}<span>Configurar plan</span></button>
  </div>
 </div>
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">Ciclo activo</span><span class="kpi-val">Sem ${wk}/${cy.weeks}</span><span class="kpi-sub">${esc(ph.hsName)} · Piernas ${ph.legCode}</span></div>
  <div class="kpi"><span class="kpi-lbl">${isTodayDay?'Ejecución de hoy':'Sesión '+TRN_DAY_NAMES[activeDayIdx]}</span><span class="kpi-val">${st.done}/${st.total}</span><span class="kpi-sub">${st.pct}% · ${activeNut?activeNut.kcal+' kcal':''}</span></div>
  <div class="kpi"><span class="kpi-lbl">Peso e IMC</span><span class="kpi-val">${cy.profile.weightKg} kg</span><span class="kpi-sub">IMC ${curBmi.toFixed(1)} → ${cy.profile.annualTargetKg} kg (${tgtBmi.toFixed(1)})</span></div>
 </div>
 <div class="seg">${navSeg}</div>
 ${body}`;
};

function renderTrnModal(m,hd){
 const T=TRN(),cy=curTrn();
 if(m==='addTrnGoal'||m==='editTrnGoal'){
  const g=m==='editTrnGoal'?cy.goals.find(x=>x.id===ui.trgId):null;
  const title=g?'Editar objetivo':'Nuevo objetivo de entrenamiento';
  return `${hd(title)}<div class="modal-bd">
   <label class="field"><span class="field-lbl">Nombre del objetivo</span><input id="tgTitle" value="${esc(g?clean(g.title):'')}" placeholder="Ej. 10 campanas limpias, Full Planche, 70 kg"></label>
   <div class="grid-2">
    <label class="field"><span class="field-lbl">Categoría</span><select id="tgCat">${TRN_GOAL_CATS.map(c=>`<option value="${c}"${g&&g.cat===c?' selected':''}>${c}</option>`).join('')}</select></label>
    <label class="field"><span class="field-lbl">Dirección de progreso</span><select id="tgDir"><option value="up"${!g||g.dir==='up'?' selected':''}>Subir marca (ej. 2 → 7)</option><option value="down"${g&&g.dir==='down'?' selected':''}>Reducir distancia/tiempo (ej. 25 → 0 cm)</option></select></label>
   </div>
   <div class="grid-3">
    <label class="field"><span class="field-lbl">Base inicial</span><input id="tgBase" type="number" step="any" value="${g?g.base:0}"></label>
    <label class="field"><span class="field-lbl">Valor actual</span><input id="tgCur" type="number" step="any" value="${g?g.cur:0}"></label>
    <label class="field"><span class="field-lbl">Meta objetivo</span><input id="tgTarget" type="number" step="any" value="${g?g.target:10}"></label>
   </div>
   <div class="grid-3">
    <label class="field"><span class="field-lbl">Unidad</span><input id="tgUnit" value="${esc(g?clean(g.unit):'')}" placeholder="reps, seg, cm, kg"></label>
    <label class="field"><span class="field-lbl">Horizonte</span><input id="tgHor" value="${esc(g?clean(g.horizon):'Próximo ciclo')}" placeholder="Sem 12, Ciclo 2"></label>
    <label class="field"><span class="field-lbl">Estado</span><select id="tgSt">${TRN_GOAL_STS.map(s=>`<option value="${s}"${(g?g.status:'En curso')===s?' selected':''}>${s}</option>`).join('')}</select></label>
   </div>
   <label class="field" style="margin:0"><span class="field-lbl">Notas técnicas o criterio de logro</span><textarea id="tgNotes" class="sm" placeholder="Criterio verificable para considerar logrado este objetivo">${esc(g?clean(g.notes):'')}</textarea></label>
  </div><div class="modal-ft"><button type="button" class="btn-s" data-a="closeModal">Cancelar</button><button type="button" class="btn" data-a="trnGoalSave" data-id="${g?esc(g.id):''}">${g?'Guardar cambios':'Crear objetivo'}</button></div>`;
 }
 if(m==='cfgTrn'){
  const cyRows=T.cycles.map(c=>`<div class="prof-item${c.id===cy.id?' on':''}">
   <div class="grow" style="min-width:0">
    <div class="prof-it-name">${esc(clean(c.name))}${c.id===cy.id?' <span class="st-txt st-active">Activo</span>':''}</div>
    <div class="prof-it-tag mono">${esc(c.startDate)} → ${esc(c.endDate)} · ${c.weeks} semanas · ${c.goals.length} objetivos</div>
   </div>
   <div class="row-nowrap" style="gap:6px">
    ${c.id===cy.id?'':`<button type="button" class="btn-s" data-a="trnCycleUse" data-id="${esc(c.id)}">Usar</button>`}
    ${T.cycles.length>1?`<button type="button" class="ib" data-a="trnCycleDel" data-id="${esc(c.id)}" aria-label="Eliminar ciclo">${IC.x}</button>`:''}
   </div>
  </div>`).join('');
  return `${hd('Configurar plan y próximos ciclos')}<div class="modal-bd">
   <div class="field-lbl">Ciclo activo</div>
   <label class="field"><span class="field-lbl">Nombre del plan</span><input data-i="trnCy" data-f="name" value="${esc(clean(cy.name))}"></label>
   <label class="field"><span class="field-lbl">Subtítulo / enfoque</span><input data-i="trnCy" data-f="subtitle" value="${esc(clean(cy.subtitle))}"></label>
   <div class="grid-3">
    <label class="field"><span class="field-lbl">Inicio</span><input type="date" data-i="trnCy" data-f="startDate" value="${esc(cy.startDate)}"></label>
    <label class="field"><span class="field-lbl">Fin</span><input type="date" data-i="trnCy" data-f="endDate" value="${esc(cy.endDate)}"></label>
    <label class="field"><span class="field-lbl">Semanas</span><input type="number" min="1" max="52" data-i="trnCyNum" data-f="weeks" value="${cy.weeks}"></label>
   </div>
   <div class="grid-2">
    <label class="field"><span class="field-lbl">Horario mañanas</span><input data-i="trnProf" data-f="morningSlot" value="${esc(clean(cy.profile.morningSlot))}"></label>
    <label class="field"><span class="field-lbl">Horario noches</span><input data-i="trnProf" data-f="nightSlot" value="${esc(clean(cy.profile.nightSlot))}"></label>
   </div>
   <div style="border-top:1px solid var(--border);padding-top:12px">
    <div class="field-lbl" style="margin-bottom:8px">Tus ciclos de entrenamiento (${T.cycles.length})</div>
    <div class="prof-list">${cyRows}</div>
   </div>
   <div class="fx-builder">
    <div class="field-lbl" style="margin-bottom:8px">Crear próximo ciclo de objetivos</div>
    <label class="field" style="margin-bottom:8px"><span class="field-lbl">Nombre del próximo ciclo</span><input id="ncName" placeholder="Ej. Ciclo 2 · 10 Campanas, Airflare y 70 kg"></label>
    <div class="grid-2" style="margin-bottom:8px">
     <input id="ncStart" type="date" value="${esc(cy.endDate||'2027-02-25')}" aria-label="Fecha inicio próximo ciclo">
     <input id="ncWeeks" type="number" min="4" max="52" value="12" placeholder="Semanas" aria-label="Duración en semanas">
    </div>
    <button type="button" class="btn" data-a="trnCycleAdd" style="width:100%">${IC.plus}<span>Crear y activar próximo ciclo</span></button>
   </div>
  </div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }
 return '';
}

function collectTrainingExcelSheets(){
 const T=TRN(),cy=curTrn();
 const sheets=[];
 sheets.push({
  name:'Entrenamiento_Objetivos',
  headers:['Ciclo','Categoría','Objetivo','Dirección','Base','Actual','Meta','Unidad','Avance (%)','Horizonte','Estado','Notas'],
  rows:T.cycles.flatMap(c=>c.goals.map(g=>[clean(c.name),clean(g.cat),clean(g.title),g.dir==='down'?'Reducir':'Subir',g.base,g.cur,g.target,clean(g.unit),trnGoalPct(g),clean(g.horizon),clean(g.status),clean(g.notes)]))
 });
 sheets.push({
  name:'Entrenamiento_Auditoria',
  headers:['Indicador','Base','Sem 2','Sem 4','Sem 6','Sem 8','Sem 10','Meta Sem 12'],
  rows:cy.audit.map(r=>[clean(r.ind),clean(r.base),clean(r.s2),clean(r.s4),clean(r.s6),clean(r.s8),clean(r.s10),clean(r.meta)])
 });
 sheets.push({
  name:'Entrenamiento_Semana',
  headers:['Día','Mañana (5:00 a.m.)','Noche (8:00–9:00 p.m.)','Antes de dormir','Perfil calórico'],
  rows:TRN_DAY_ORDER.map(d=>{const wp=cy.weekPlan.find(x=>x.d===d)||{};return [TRN_DAY_NAMES[d],clean(wp.morning),clean(wp.night),clean(wp.sleep),TRN_NUT_LABELS[wp.nutType]||'']})
 });
 sheets.push({
  name:'Entrenamiento_Macrociclo',
  headers:['Semanas','Fechas','Parada de Manos','Pre-Entreno Acrobático','Meta de Campanas','Piernas (Ciclo 4 sem)'],
  rows:cy.macro.map(m=>[clean(m.sem),clean(m.dates),clean(m.hs),clean(m.acro),clean(m.camp),clean(m.legs)])
 });
 sheets.push({
  name:'Entrenamiento_Nutricion',
  headers:['Peldaño (kg)','IMC','Calorías promedio','Proteína (g)','Carbohidratos (g)','Grasas (g)','Fase'],
  rows:cy.calorieLadder.map(l=>[l.kg,trnBmi(l.kg,cy.profile.heightM),l.kcal,l.p,l.c,l.g,clean(l.fase)])
 });
 return sheets;
}

const TRN_A={
 trnTab(d){ui.trv=d.v;render()},
 trnDay(d){ui.trd=Number(d.d);render()},
 trnGoDay(d){ui.trd=Number(d.d);ui.trv='hoy';render();window.scrollTo(0,0)},
 trnCk(d){
  const log=trnDayLog(syncToday());
  log.ck[d.k]=!log.ck[d.k];
  lg('Entrenamiento: '+(log.ck[d.k]?'completó':'desmarcó')+' ejercicio',1);
  mark(0,today);render();
 },
 trnSlotAll(d){
  const cy=curTrn(),wk=trnCurWeek(cy),dayIdx=Number(d.d);
  const {blocks}=trnDayBlocks(cy,dayIdx,wk);
  const b=blocks.find(x=>x.slotKey===d.slot);if(!b||!b.items.length)return;
  const log=trnDayLog(syncToday());
  const allDone=b.items.every(it=>log.ck[it.key]);
  b.items.forEach(it=>{log.ck[it.key]=!allDone});
  lg('Entrenamiento: bloque '+b.slotName+(allDone?' reabierto':' completado'));
  mark(0,today);render();
  toast(allDone?'Bloque reabierto':'Bloque '+b.slotName+' completado');
 },
 trnGoalFlt(d){ui.trgF=d.c;render()},
 trnGoalEdit(d){ui.trgId=d.id;openModal('editTrnGoal')},
 trnGoalSave(d){
  const cy=curTrn();
  const title=($('#tgTitle')?$('#tgTitle').value:'').trim();
  if(!title){toast('Escribe un nombre para el objetivo');return}
  const obj={
   id:d.id||'tg'+uid(),
   cat:$('#tgCat')?$('#tgCat').value:'Acrobacia',
   title:clean(title),
   dir:$('#tgDir')?$('#tgDir').value:'up',
   base:parseFloat($('#tgBase')?$('#tgBase').value:0)||0,
   cur:parseFloat($('#tgCur')?$('#tgCur').value:0)||0,
   target:parseFloat($('#tgTarget')?$('#tgTarget').value:0)||0,
   unit:clean($('#tgUnit')?$('#tgUnit').value:''),
   horizon:clean($('#tgHor')?$('#tgHor').value:'Próximo ciclo'),
   status:$('#tgSt')?$('#tgSt').value:'En curso',
   notes:clean($('#tgNotes')?$('#tgNotes').value:'')
  };
  if(d.id){cy.goals=cy.goals.map(g=>g.id===d.id?obj:g);lg('Entrenamiento: actualizó objetivo '+obj.title)}
  else{cy.goals.unshift(obj);lg('Entrenamiento: creó objetivo '+obj.title)}
  mark(1,today);closeModal();render();
  toast(d.id?'Objetivo actualizado':'Objetivo añadido');
 },
 trnGoalDel(d,t){
  if(!conf('tg'+d.id,t))return;
  const cy=curTrn();
  cy.goals=cy.goals.filter(g=>g.id!==d.id);
  lg('Entrenamiento: eliminó objetivo');
  mark(1,today);render();
 },
 trnAudAdd(){
  const ind=($('#nAudInd')?$('#nAudInd').value:'').trim();
  const meta=($('#nAudMeta')?$('#nAudMeta').value:'').trim();
  if(!ind){toast('Escribe el nombre del indicador');return}
  curTrn().audit.push({id:'au'+uid(),ind:clean(ind),base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:clean(meta)});
  lg('Entrenamiento: añadió indicador '+clean(ind));
  mark(1,today);render();toast('Indicador añadido');
 },
 trnAudDel(d,t){
  if(!conf('au'+d.id,t))return;
  const cy=curTrn();
  cy.audit=cy.audit.filter(r=>r.id!==d.id);
  lg('Entrenamiento: eliminó indicador quincenal');
  mark(1,today);render();
 },
 trnMacAdd(){
  const cy=curTrn(),n=cy.macro.length;
  cy.macro.push({id:'mc'+uid(),sem:'Sem '+(n*2+1)+' – '+(n*2+2),dates:'',hs:'',acro:'',camp:'',legs:''});
  lg('Entrenamiento: añadió bloque al macrociclo');
  mark(1,today);render();
 },
 trnMacDel(d,t){
  if(!conf('mc'+d.id,t))return;
  const cy=curTrn();
  cy.macro=cy.macro.filter(m=>m.id!==d.id);
  mark(1,today);render();
 },
 trnWkEd(d){const n=Number(d.d);ui.trEdDay=n<0?null:n;render()},
 trnPEd(d){ui.trEdP=d.id||'';render()},
 trnPIAdd(d){
  const pr=curTrn().protocols.find(p=>p.id===d.pid);if(!pr)return;
  pr.items.push({id:'pi'+uid(),n:'Nuevo ejercicio',rx:'3 x 10',rest:'60 s',cue:''});
  lg('Entrenamiento: añadió ejercicio a '+clean(pr.title));
  mark(1,today);render();
 },
 trnPIDel(d,t){
  if(!conf('pi'+d.pid+d.n,t))return;
  const pr=curTrn().protocols.find(p=>p.id===d.pid);if(!pr)return;
  pr.items.splice(Number(d.n),1);
  mark(1,today);render();
 },
 trnPAdd(){
  const cy=curTrn(),id='pr'+uid();
  cy.protocols.push({id,cat:'Personalizado',title:'Nuevo protocolo',meta:'Duración y días',zones:'Enfoque técnico',items:[{id:'pi'+uid(),n:'Ejercicio 1',rx:'3 x 10',rest:'60 s',cue:''}]});
  ui.trEdP=id;ui.openAcc['trn-cat-Personalizado']=true;ui.openAcc['trn-p-'+id]=true;
  lg('Entrenamiento: creó nuevo protocolo');
  mark(1,today);render();
 },
 trnPDel(d,t){
  if(!conf('pr'+d.id,t))return;
  const cy=curTrn();
  cy.protocols=cy.protocols.filter(p=>p.id!==d.id);
  ui.trEdP='';mark(1,today);render();
 },
 trnLadAdd(){
  const cy=curTrn(),lastL=cy.calorieLadder[cy.calorieLadder.length-1]||{kg:70,kcal:2900,p:145,c:400,g:78};
  cy.calorieLadder.push({id:'cl'+uid(),kg:Math.round((Number(lastL.kg)+3)*100)/100,tag:'Nuevo peldaño',kcal:Number(lastL.kcal)+100,p:Number(lastL.p)+5,c:Number(lastL.c)+15,g:Number(lastL.g)+2,fase:'Fase siguiente'});
  mark(1,today);render();
 },
 trnLadDel(d,t){
  if(!conf('cl'+d.id,t))return;
  const cy=curTrn();
  cy.calorieLadder=cy.calorieLadder.filter(l=>l.id!==d.id);
  mark(1,today);render();
 },
 trnCycleUse(d){TRN().activeCycleId=d.id;mark(1,today);render();renderModal();toast('Ciclo activado')},
 trnCycleAdd(){
  const nm=($('#ncName')?$('#ncName').value:'').trim();
  if(!nm){toast('Escribe un nombre para el próximo ciclo');return}
  const st=($('#ncStart')?$('#ncStart').value:'')||syncToday();
  const wks=Math.max(1,Math.min(52,parseInt($('#ncWeeks')?$('#ncWeeks').value:12)||12));
  const sd=new Date(st+'T12:00:00');
  const ed=new Date(sd.getTime()+wks*7*864e5);
  const endIso=ed.getFullYear()+'-'+pad(ed.getMonth()+1)+'-'+pad(ed.getDate());
  const base=curTrn();
  const nc=JSON.parse(JSON.stringify(base));
  nc.id='ciclo-'+uid();nc.name=clean(nm);nc.startDate=st;nc.endDate=endIso;nc.weeks=wks;nc.manualWeek=0;
  nc.subtitle='Nuevo ciclo configurable de '+wks+' semanas';
  nc.audit.forEach(r=>{r.base=r.s10||r.base;r.s2=r.s4=r.s6=r.s8=r.s10=''});
  const T=TRN();T.cycles.push(nc);T.activeCycleId=nc.id;
  lg('Entrenamiento: creó nuevo ciclo '+nc.name);
  mark(1,today);closeModal();render();toast('Próximo ciclo creado y activado');
 },
 trnCycleDel(d,t){
  const T=TRN();if(T.cycles.length<=1)return;
  if(!conf('cy'+d.id,t))return;
  T.cycles=T.cycles.filter(c=>c.id!==d.id);
  if(T.activeCycleId===d.id)T.activeCycleId=T.cycles[0].id;
  mark(1,today);render();renderModal();toast('Ciclo eliminado');
 }
};

const TRN_C={
 trnCycleSel(v){TRN().activeCycleId=v;mark(1,today);render()},
 trnWeekSel(v){curTrn().manualWeek=parseInt(v)||0;mark(1,today);render()},
 trnGoalSt(v,d){const g=curTrn().goals.find(x=>x.id===d.id);if(!g)return;g.status=v;lg('Entrenamiento: objetivo '+clean(g.title)+' → '+v);mark(1,today);render()},
 trnWkNut(v,d){const wp=curTrn().weekPlan.find(x=>x.d===Number(d.d));if(wp){wp.nutType=v;mark(1,today)}},
 trnWkRest(v,d,el){const wp=curTrn().weekPlan.find(x=>x.d===Number(d.d));if(wp){wp.rest=el.checked;mark(1,today)}}
};

const TRN_I={
 trnNote(v){trnDayLog(syncToday()).note=v;mark(0,today)},
 trnGoalCur(v,d){
  const g=curTrn().goals.find(x=>x.id===d.id);if(!g)return;
  g.cur=v===''?0:parseFloat(v);if(!Number.isFinite(g.cur))g.cur=0;
  const pct=trnGoalPct(g);
  document.querySelectorAll(`[data-tg-pct="${g.id}"]`).forEach(el=>{el.textContent=pct+'%'});
  document.querySelectorAll(`[data-tg-bar="${g.id}"]`).forEach(el=>{el.style.width=pct+'%'});
  lg('Entrenamiento: actualizó marca de '+clean(g.title),1);mark(1,today);
 },
 trnAud(v,d){const r=curTrn().audit.find(x=>x.id===d.id);if(!r)return;r[d.f]=v;lg('Entrenamiento: actualizó auditoría quincenal',1);mark(1,today)},
 trnMac(v,d){const m=curTrn().macro.find(x=>x.id===d.id);if(!m)return;m[d.f]=v;mark(1,today)},
 trnWk(v,d){const wp=curTrn().weekPlan.find(x=>x.d===Number(d.d));if(wp){wp[d.f]=v;mark(1,today)}},
 trnP(v,d){const pr=curTrn().protocols.find(x=>x.id===d.id);if(pr){pr[d.f]=v;mark(1,today)}},
 trnPI(v,d){const pr=curTrn().protocols.find(x=>x.id===d.pid);if(pr&&pr.items[+d.n]){pr.items[+d.n][d.f]=v;mark(1,today)}},
 trnProf(v,d){curTrn().profile[d.f]=v;mark(1,today)},
 trnProfNum(v,d){
  const n=parseFloat(v);if(!Number.isFinite(n))return;
  const cy=curTrn();cy.profile[d.f]=n;mark(1,today);
  const hdr=document.querySelector('[data-trn-bmi-hdr]');
  if(hdr)hdr.textContent='IMC '+trnBmi(cy.profile.weightKg,cy.profile.heightM).toFixed(1)+' → '+trnBmi(cy.profile.annualTargetKg,cy.profile.heightM).toFixed(1);
  cy.calorieLadder.forEach(l=>{document.querySelectorAll(`[data-trn-lad-bmi="${l.id}"]`).forEach(el=>{el.textContent=trnBmi(l.kg,cy.profile.heightM).toFixed(1)})});
 },
 trnNut(v,d){const n=curTrn().nutritionDays.find(x=>x.id===d.id);if(!n)return;n[d.f]=d.f==='strat'?v:(parseFloat(v)||0);mark(1,today)},
 trnLad(v,d){
  const cy=curTrn(),l=cy.calorieLadder.find(x=>x.id===d.id);if(!l)return;
  l[d.f]=d.f==='fase'?v:(parseFloat(v)||0);mark(1,today);
  if(d.f==='kg')document.querySelectorAll(`[data-trn-lad-bmi="${l.id}"]`).forEach(el=>{el.textContent=trnBmi(l.kg,cy.profile.heightM).toFixed(1)});
 },
 trnCy(v,d){curTrn()[d.f]=v;mark(1,today)},
 trnCyNum(v,d){curTrn()[d.f]=Math.max(1,Math.min(52,parseInt(v)||12));mark(1,today)}
};
