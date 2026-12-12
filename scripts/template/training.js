/* ==================== PLAN MAESTRO DE ENTRENAMIENTO Y OBJETIVOS ==================== */
const TRN_DAY_ORDER=[1,2,3,4,5,6,0];
const TRN_DAY_NAMES={0:'Domingo',1:'Lunes',2:'Martes',3:'Miércoles',4:'Jueves',5:'Viernes',6:'Sábado'};
const TRN_DAY_SHORT={0:'Dom',1:'Lun',2:'Mar',3:'Mié',4:'Jue',5:'Vie',6:'Sáb'};
const TRN_GOAL_CATS=['Fuerza','Técnica','Flexibilidad','Resistencia','Antropometría','Personal'];
const TRN_GOAL_STS=['En curso','Próximo','Logrado','Pausado'];
const TRN_NUT_LABELS={doble:'Sesión intensa',unica:'Sesión moderada',descanso:'Descanso'};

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
 const legNames=['Bloque A (Base)','Bloque B (Volumen)','Bloque C (Control)','Bloque D (Potencia)'];
 const hsIdx=wk<=4?0:(wk<=8?1:2);
 const hsNames=['Fase 1 · Fundamentos','Fase 2 · Progresión','Fase 3 · Consolidación'];
 const acIdx=wk<=3?0:(wk<=6?1:(wk<=9?2:3));
 const acNames=['Adaptación inicial','Construcción de carga','Pico técnico','Evaluación y cierre'];
 const macroIdx=Math.min(3,Math.floor((wk-1)/3));
 return {wk,legIdx,legCode:legCodes[legIdx],legName:legNames[legIdx],hsIdx,hsName:hsNames[hsIdx],acIdx,acName:acNames[acIdx],macroIdx};
}

function makeDefaultTrainingCycle(id,name,startDate,endDate){
 const todayIso=typeof key==='function'?key():'2026-12-01';
 return {
  id:id||'ciclo-base',
  name:name||'Plan de Entrenamiento Base (12 Semanas)',
  subtitle:'Plantilla neutral configurable por objetivos, sesiones semanales y nutrición',
  startDate:startDate||todayIso,
  endDate:endDate||'2027-03-01',
  weeks:12,
  manualWeek:0,
  profile:{
   heightM:1.70,
   weightKg:70,
   cycleTargetKg:'Por definir',
   annualTargetKg:70,
   maintenanceKcal:2200,
   surplusKcal:2200,
   hydration:'2.0 a 2.5 litros diarios.',
   equipment:'Configura aquí tu equipo disponible (gimnasio, casa o peso corporal).',
   restRule:'Define tus días de recuperación y descanso activo.',
   morningSlot:'Bloque principal (configurable)',
   nightSlot:'Bloque complementario / movilidad (configurable)',
   annualNote:'Edita tus datos antropométricos, rutinas y metas desde Configurar plan, o importa tu propia tabla de Excel con el Asistente IA.'
  },
  goals:[
   {id:'tg1',cat:'Personal',title:'Constancia semanal de sesiones',dir:'up',base:0,cur:0,target:4,unit:'sesiones/sem',horizon:'Ciclo activo',status:'En curso',notes:'Ajusta este objetivo o crea nuevos hitos específicos para tu entrenamiento.'},
   {id:'tg2',cat:'Fuerza',title:'Objetivo principal del ciclo',dir:'up',base:0,cur:0,target:10,unit:'unidades',horizon:'Sem 12',status:'Próximo',notes:'Personaliza base, unidad, meta y criterio verificable.'}
  ],
  weekPlan:[
   {d:1,morning:'Calentamiento general + Bloque principal A (configurable)',night:'Opcional: sesión complementaria',sleep:'Movilidad y estiramiento (10 min)',nutType:'doble',rest:false,mProts:['wu_base','main_a'],nProts:[],sProts:['mob_base']},
   {d:2,morning:'Sesión complementaria o cardio suave',night:'',sleep:'Movilidad y estiramiento (10 min)',nutType:'unica',rest:false,mProts:['wu_base'],nProts:[],sProts:['mob_base']},
   {d:3,morning:'Calentamiento general + Bloque principal B (configurable)',night:'',sleep:'Movilidad y estiramiento (10 min)',nutType:'doble',rest:false,mProts:['wu_base','main_b'],nProts:[],sProts:['mob_base']},
   {d:4,morning:'Recuperación activa o técnica ligera',night:'',sleep:'Movilidad y estiramiento (10 min)',nutType:'unica',rest:false,mProts:['wu_base'],nProts:[],sProts:['mob_base']},
   {d:5,morning:'Calentamiento general + Bloque principal A (configurable)',night:'',sleep:'Movilidad y estiramiento (10 min)',nutType:'doble',rest:false,mProts:['wu_base','main_a'],nProts:[],sProts:['mob_base']},
   {d:6,morning:'Descanso activo',night:'',sleep:'Movilidad suave (opcional)',nutType:'descanso',rest:true,mProts:[],nProts:[],sProts:['mob_base']},
   {d:0,morning:'Descanso total',night:'Revisión y auditoría semanal',sleep:'Movilidad suave (opcional)',nutType:'descanso',rest:true,mProts:[],nProts:[],sProts:['mob_base']}
  ],
  macro:[
   {id:'mc1',sem:'Sem 1 – 3',dates:'Fase 1',hs:'Adaptación técnica y control postural.',acro:'Volumen introductorio controlado.',camp:'Consolidar asistencia semanal.',legs:'Bloque A / B base.'},
   {id:'mc2',sem:'Sem 4 – 6',dates:'Fase 2',hs:'Progresión gradual de carga y repeticiones.',acro:'Incremento moderado de densidad.',camp:'Evaluación intermedia de marcas.',legs:'Rotación progresiva.'},
   {id:'mc3',sem:'Sem 7 – 9',dates:'Fase 3',hs:'Enfoque en intensidad y calidad técnica.',acro:'Ajuste de descansos y precisión.',camp:'Acercamiento a la meta principal.',legs:'Control y estabilidad.'},
   {id:'mc4',sem:'Sem 10 – 12',dates:'Fase 4',hs:'Consolidación y prueba final del ciclo.',acro:'Descarga estratégica previa al cierre.',camp:'Auditoría final y diseño del siguiente ciclo.',legs:'Mantenimiento y movilidad.'}
  ],
  protocols:[
   {id:'wu_base',cat:'Calentamiento',title:'Calentamiento General Articular',meta:'Previo a cada sesión · 5–8 min',zones:'Movilidad articular general y activación progresiva.',items:[
    {id:'wub1',n:'Movilidad articular general',rx:'3 min',rest:'—',cue:'Círculos controlados de hombros, cadera, muñecas, rodillas y tobillos.'},
    {id:'wub2',n:'Activación progresiva',rx:'2–3 min',rest:'—',cue:'Eleva temperatura corporal con ejercicios de baja intensidad antes de la carga principal.'}
   ]},
   {id:'main_a',cat:'Fuerza y Técnica',title:'Bloque Principal A (Editable)',meta:'Lunes y Viernes · Configurable',zones:'Personaliza aquí tus ejercicios, series y descansos o impórtalos desde Excel con IA.',items:[
    {id:'ma1',n:'Ejercicio principal 1',rx:'3–4 x 8–12 reps',rest:'60–90 s',cue:'Edita este bloque o agrega tus propios ejercicios.'},
    {id:'ma2',n:'Ejercicio principal 2',rx:'3 x 10–12 reps',rest:'60 s',cue:'Control técnico en todo el rango de movimiento.'}
   ]},
   {id:'main_b',cat:'Fuerza y Técnica',title:'Bloque Principal B (Editable)',meta:'Miércoles · Configurable',zones:'Personaliza aquí tu segundo bloque de trabajo.',items:[
    {id:'mb1',n:'Ejercicio complementario 1',rx:'3–4 x 8–12 reps',rest:'60–90 s',cue:'Mantén registro de carga o tiempo.'},
    {id:'mb2',n:'Trabajo de zona media / estabilidad',rx:'3 x 30–45 s',rest:'45 s',cue:'Respiración estable y alineación controlada.'}
   ]},
   {id:'mob_base',cat:'Movilidad',title:'Movilidad y Enfriamiento',meta:'Diario · 5–10 min',zones:'Respiración lenta y descarga muscular.',items:[
    {id:'mo1',n:'Estiramiento dinámico y estático suave',rx:'5–10 min',rest:'—',cue:'Mantén respiración controlada sin forzar rangos dolorosos.'}
   ]}
  ],
  nutritionDays:[
   {id:'nd1',type:'doble',label:'Día de entrenamiento intenso',sub:'Sesión principal',kcal:2400,p:130,c:300,g:70,strat:'Ajusta calorías y macronutrientes según tu objetivo personal.'},
   {id:'nd2',type:'unica',label:'Día de entrenamiento moderado',sub:'Sesión ligera',kcal:2200,p:130,c:255,g:70,strat:'Prioriza proteína suficiente e hidratación constante.'},
   {id:'nd3',type:'descanso',label:'Día de descanso',sub:'Recuperación',kcal:2000,p:125,c:215,g:68,strat:'Enfoque en recuperación y descanso nocturno.'}
  ],
  calorieLadder:[
   {id:'cl1',kg:70.0,tag:'Base',kcal:2200,p:130,c:255,g:70,fase:'Fase base'},
   {id:'cl2',kg:70.0,tag:'Ajuste 1',kcal:2300,p:135,c:270,g:72,fase:'Fase intermedia'},
   {id:'cl3',kg:70.0,tag:'Meta',kcal:2200,p:135,c:250,g:70,fase:'Mantenimiento'}
  ],
  audit:[
   {id:'au1',ind:'Sesiones completadas / semana',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'4+'},
   {id:'au2',ind:'Indicador técnico principal',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'Por definir'},
   {id:'au3',ind:'Movilidad / flexibilidad',base:'',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'Progresivo'},
   {id:'au4',ind:'Peso corporal (kg)',base:'70',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'Por definir'}
  ]
 };
}

function trnBuildFromScratch(opts){
 const o=opts||{};
 const weeks=Math.max(1,Math.min(52,Math.round(Number(o.weeks)||8)));
 const startDate=/^\d{4}-\d{2}-\d{2}$/.test(o.startDate||'')?o.startDate:syncToday();
 const sd=new Date(startDate+'T12:00:00');
 const ed=new Date(sd.getTime()+weeks*7*864e5);
 const endDate=ed.getFullYear()+'-'+pad(ed.getMonth()+1)+'-'+pad(ed.getDate());
 const name=clean(o.name||'').trim()||'Mi Plan de Entrenamiento';
 const subtitle=clean(o.subtitle||'').trim()||('Plan personal configurable ('+weeks+' semanas)');
 const activeDays=Array.isArray(o.activeDays)&&o.activeDays.length?o.activeDays:[1,3,5];
 const activeSet=new Set(activeDays);
 const useM=Boolean(o.useM||(!o.useN&&!o.useS));
 const useN=Boolean(o.useN);
 const useS=Boolean(o.useS);
 const preset=String(o.preset||'blank');
 const idSuf=uid().slice(0,6);

 const protocols=[],mIds=[],nIds=[],sIds=[];
 let mLabel='Libre',nLabel='Libre',sLabel='';

 if(preset==='blank'){
  if(useM){
   const pid='pm_'+idSuf;
   protocols.push({id:pid,cat:'Bloque Mañana',title:'Mi bloque de mañana',meta:'Configurable desde cero',zones:'Añade tus propios ejercicios e imágenes o GIFs de referencia.',items:[]});
   mIds.push(pid);mLabel='Bloque personalizado (añade tus ejercicios)';
  }
  if(useN){
   const pid='pn_'+idSuf;
   protocols.push({id:pid,cat:'Bloque Principal',title:'Mi bloque de tarde / noche',meta:'Configurable desde cero',zones:'Añade tus propios ejercicios e imágenes o GIFs de referencia.',items:[]});
   nIds.push(pid);nLabel='Sesión principal (añade tus ejercicios)';
  }
  if(useS){
   const pid='ps_'+idSuf;
   protocols.push({id:pid,cat:'Movilidad',title:'Mi cierre y estiramiento',meta:'Configurable desde cero',zones:'Añade ejercicios de recuperación o movilidad.',items:[]});
   sIds.push(pid);sLabel='Movilidad / cierre (opcional)';
  }
 }else{
  const starters={
   strength:{
    m:{id:'pm_'+idSuf,cat:'Empuje / Fuerza',title:'Fuerza Base',meta:'Sesión principal',zones:'Compuestos multiarticulares con sobrecarga progresiva.',items:[
     {id:'i1_'+idSuf,n:'Calentamiento articular de hombros',rx:'3 min',rest:'—',cue:'Círculos amplios y activación escapular.',media:'./assets/motion/shoulder-scapula.svg'},
     {id:'i2_'+idSuf,n:'Press o empuje principal',rx:'4 x 8-10',rest:'90 s',cue:'Bajada controlada y empuje estable.',media:'./assets/motion/planche-pushup.svg'},
     {id:'i3_'+idSuf,n:'Tracción o remo controlado',rx:'4 x 8-12',rest:'90 s',cue:'Pausa breve retrayendo escápulas.',media:'./assets/motion/inverted-row.svg'}
    ]},
    n:{id:'pn_'+idSuf,cat:'Piernas y Core',title:'Tren Inferior y Core',meta:'Complemento',zones:'Estabilidad unilateral y zona media.',items:[
     {id:'i4_'+idSuf,n:'Sentadilla controlada',rx:'4 x 10',rest:'75 s',cue:'Profundidad cómoda y rodillas alineadas.',media:'./assets/motion/lower-squat.svg'},
     {id:'i5_'+idSuf,n:'Plancha hueca isométrica',rx:'3 x 35 s',rest:'45 s',cue:'Zona lumbar estable y respiración fluida.',media:'./assets/motion/hollow-core.svg'}
    ]},
    s:{id:'ps_'+idSuf,cat:'Movilidad',title:'Descarga y Movilidad',meta:'5 min',zones:'Cadera, espalda y respiración.',items:[
     {id:'i6_'+idSuf,n:'Estiramiento y apertura suave',rx:'5 min',rest:'—',cue:'Exhalaciones lentas sin rebotes.',media:'./assets/motion/split-flex.svg'}
    ]}
   },
   calisthenics:{
    m:{id:'pm_'+idSuf,cat:'Empuje / Fuerza',title:'Calistenia y Control Corporal',meta:'Peso corporal',zones:'Muñecas, empuje vertical y tracción.',items:[
     {id:'i1_'+idSuf,n:'Movilidad de muñecas y escápulas',rx:'2 min',rest:'—',cue:'Balanceos suaves preparando apoyos.',media:'./assets/motion/wrist-mobility.svg'},
     {id:'i2_'+idSuf,n:'Pike Push-ups progresivos',rx:'4 x 6-10',rest:'75 s',cue:'Cadera alta y control en la bajada.',media:'./assets/motion/pike-pushup.svg'},
     {id:'i3_'+idSuf,n:'Fondos controlados en soporte',rx:'3 x 10',rest:'60 s',cue:'Bloqueo completo arriba.',media:'./assets/motion/chair-dips.svg'}
    ]},
    n:{id:'pn_'+idSuf,cat:'Técnica',title:'Equilibrio y Core',meta:'Técnica',zones:'Línea corporal y control isométrico.',items:[
     {id:'i4_'+idSuf,n:'Equilibrio invertido asistido',rx:'4 x 25 s',rest:'60 s',cue:'Empuje activo desde los hombros.',media:'./assets/motion/wall-handstand.svg'},
     {id:'i5_'+idSuf,n:'Compresión en V controlada',rx:'3 x 12',rest:'45 s',cue:'Elevación limpia sin balanceo.',media:'./assets/motion/v-up-core.svg'}
    ]},
    s:{id:'ps_'+idSuf,cat:'Movilidad',title:'Flexibilidad de Cierre',meta:'5 min',zones:'Aductores e isquiotibiales.',items:[
     {id:'i6_'+idSuf,n:'Apertura progresiva con respiración',rx:'5 min',rest:'—',cue:'Relajar tensión en cada exhalación.',media:'./assets/motion/split-flex.svg'}
    ]}
   },
   endurance:{
    m:{id:'pm_'+idSuf,cat:'Activación',title:'Activación y Zancada',meta:'Cardio base',zones:'Tobillos, cadera y economía de movimiento.',items:[
     {id:'i1_'+idSuf,n:'Movilidad de tobillos y rodillas',rx:'2 min',rest:'—',cue:'Empujes suaves sobre la punta del pie.',media:'./assets/motion/ankle-knee.svg'},
     {id:'i2_'+idSuf,n:'Rebotes elásticos ligeros',rx:'3 x 20',rest:'45 s',cue:'Contacto breve y postura alta.',media:'./assets/motion/plyo-pogo.svg'}
    ]},
    n:{id:'pn_'+idSuf,cat:'Resistencia',title:'Sesión Aeróbica Continua',meta:'30-45 min',zones:'Capacidad aeróbica y ritmo constante.',items:[
     {id:'i3_'+idSuf,n:'Rodaje continuo / Ciclismo Zona 2',rx:'35 min',rest:'—',cue:'Ritmo sostenible que permita hablar.',media:'./assets/motion/cycling-cardio.svg'},
     {id:'i4_'+idSuf,n:'Puente de glúteo preventivo',rx:'3 x 15',rest:'40 s',cue:'Pausa de 2 s arriba.',media:'./assets/motion/glute-bridge.svg'}
    ]},
    s:{id:'ps_'+idSuf,cat:'Movilidad',title:'Descarga de Piernas',meta:'5 min',zones:'Gemelos, cadera e isquiotibiales.',items:[
     {id:'i5_'+idSuf,n:'Balanceos y apertura suave de cadera',rx:'5 min',rest:'—',cue:'Soltar tensión post-sesión.',media:'./assets/motion/hip-mobility.svg'}
    ]}
   },
   mobility:{
    m:{id:'pm_'+idSuf,cat:'Movilidad',title:'Movilidad Articular Diaria',meta:'15 min',zones:'Columna, hombros y cadera.',items:[
     {id:'i1_'+idSuf,n:'Círculos escapulares y hombros',rx:'3 min',rest:'—',cue:'Rango amplio sin dolor.',media:'./assets/motion/shoulder-scapula.svg'},
     {id:'i2_'+idSuf,n:'Cadera y balanceos controlados',rx:'4 min',rest:'—',cue:'Fluidez en todos los planos.',media:'./assets/motion/hip-mobility.svg'}
    ]},
    n:{id:'pn_'+idSuf,cat:'Core',title:'Estabilidad Suave',meta:'10 min',zones:'Core profundo y postura.',items:[
     {id:'i3_'+idSuf,n:'Control de zona media',rx:'3 x 30 s',rest:'40 s',cue:'Respiración abdominal constante.',media:'./assets/motion/hollow-core.svg'}
    ]},
    s:{id:'ps_'+idSuf,cat:'Movilidad',title:'Relajación y Flexibilidad',meta:'8 min',zones:'Descarga general antes de dormir.',items:[
     {id:'i4_'+idSuf,n:'Estiramiento pasivo guiado',rx:'8 min',rest:'—',cue:'Inhala 4 s, exhala 6-8 s.',media:'./assets/motion/split-flex.svg'}
    ]}
   }
  };
  const ch=starters[preset]||starters.strength;
  if(useM){protocols.push(ch.m);mIds.push(ch.m.id);mLabel=ch.m.title}
  if(useN){protocols.push(ch.n);nIds.push(ch.n.id);nLabel=ch.n.title}
  if(useS){protocols.push(ch.s);sIds.push(ch.s.id);sLabel=ch.s.title}
 }

 const weightKg=Number(o.wt)>20?Number(o.wt):70;
 const heightM=Number(o.ht)>1&&Number(o.ht)<2.5?Number(o.ht):1.72;
 const targetKg=Number(o.tg)>20?Number(o.tg):weightKg;
 const dailyKcal=Number(o.kc)>=1000?Math.round(Number(o.kc)):2200;
 const protG=Math.round(weightKg*1.8);
 const fatG=Math.round(dailyKcal*0.27/9);
 const carbG=Math.max(80,Math.round((dailyKcal-protG*4-fatG*9)/4));

 const weekPlan=TRN_DAY_ORDER.map(d=>{
  if(!activeSet.has(d)){
   return {d,morning:'Descanso y recuperación',night:'',sleep:useS?sLabel:'',nutType:'descanso',mProts:[],nProts:[],sProts:useS?sIds.slice():[],rest:true};
  }
  return {d,morning:mLabel,night:nLabel,sleep:sLabel,nutType:(useM&&useN)?'doble':'unica',mProts:mIds.slice(),nProts:nIds.slice(),sProts:sIds.slice(),rest:false};
 });

 const span=Math.max(1,Math.ceil(weeks/3));
 return {
  id:'plan-'+idSuf,
  name,subtitle,startDate,endDate,weeks,manualWeek:0,customBuilt:true,
  profile:{
   heightM,weightKg,annualTargetKg:targetKg,
   cycleGainTarget:targetKg===weightKg?'Mantenimiento / recomposición':('Meta: '+targetKg+' kg'),
   morningSlot:'Mañana (configurable)',nightSlot:'Tarde / Noche (configurable)',
   equipment:'Configurable según tu espacio y equipo.',
   restRule:'Días sin marcar quedan como recuperación.'
  },
  goals:[],
  weekPlan,
  macro:[
   {id:'mc1_'+idSuf,sem:'Sem 1 – '+Math.min(weeks,span),dates:'Fase 1',hs:'Adaptación',acro:'Técnica base',camp:'Consistencia',legs:'Progresión inicial'},
   {id:'mc2_'+idSuf,sem:'Sem '+Math.min(weeks,span+1)+' – '+Math.min(weeks,span*2),dates:'Fase 2',hs:'Volumen / carga',acro:'Control',camp:'Subir marcas',legs:'Consolidación'},
   {id:'mc3_'+idSuf,sem:'Sem '+Math.min(weeks,span*2+1)+' – '+weeks,dates:'Fase 3',hs:'Pico y cierre',acro:'Fluidez',camp:'Meta del ciclo',legs:'Evaluación final'}
  ],
  protocols,
  nutritionDays:[
   {id:'nd1_'+idSuf,type:'doble',label:'Día de alta demanda',sub:'Doble sesión',kcal:dailyKcal+200,p:protG,c:carbG+50,g:fatG,strat:'Prioriza carbohidratos alrededor del entrenamiento.'},
   {id:'nd2_'+idSuf,type:'unica',label:'Día de entrenamiento',sub:'Sesión principal',kcal:dailyKcal,p:protG,c:carbG,g:fatG,strat:'Proteína repartida y buena hidratación.'},
   {id:'nd3_'+idSuf,type:'descanso',label:'Día de recuperación',sub:'Descanso activo',kcal:Math.max(1400,dailyKcal-150),p:protG,c:Math.max(80,carbG-35),g:fatG,strat:'Mantén proteína alta para recuperar.'}
  ],
  calorieLadder:[
   {id:'cl1_'+idSuf,kg:weightKg,tag:'Inicio',kcal:dailyKcal,p:protG,c:carbG,g:fatG,fase:'Fase inicial'}
  ],
  audit:[
   {id:'au1_'+idSuf,ind:'Adherencia semanal (%)',base:'0%',s2:'',s4:'',s6:'',s8:'',s10:'',meta:'85%+'}
  ]
 };
}

/* __MOTION_ASSETS_PLACEHOLDER__ */
const TRN_MOTION_CAT=[
 {id:'wrist-mobility',label:'Muñecas en cuatro apoyos',cat:'Calentamiento',file:'./assets/motion/wrist-mobility.svg'},
 {id:'elbow-lean',label:'Inclinación frontal (Lean)',cat:'Empuje',file:'./assets/motion/elbow-lean.svg'},
 {id:'shoulder-scapula',label:'Hombros y escápulas',cat:'Calentamiento',file:'./assets/motion/shoulder-scapula.svg'},
 {id:'hollow-core',label:'Plancha hueca / Hollow',cat:'Core',file:'./assets/motion/hollow-core.svg'},
 {id:'ankle-knee',label:'Tobillos y rodillas',cat:'Calentamiento',file:'./assets/motion/ankle-knee.svg'},
 {id:'hip-mobility',label:'Cadera y balanceos',cat:'Movilidad',file:'./assets/motion/hip-mobility.svg'},
 {id:'glute-bridge',label:'Puente de glúteo',cat:'Piernas',file:'./assets/motion/glute-bridge.svg'},
 {id:'plyo-pogo',label:'Saltos pogo / Pliometría',cat:'Activación',file:'./assets/motion/plyo-pogo.svg'},
 {id:'pike-pushup',label:'Pike Push-ups',cat:'Empuje',file:'./assets/motion/pike-pushup.svg'},
 {id:'inverted-row',label:'Remos invertidos',cat:'Tracción',file:'./assets/motion/inverted-row.svg'},
 {id:'planche-pushup',label:'Flexiones inclinadas',cat:'Empuje',file:'./assets/motion/planche-pushup.svg'},
 {id:'chair-dips',label:'Fondos y compresión',cat:'Empuje',file:'./assets/motion/chair-dips.svg'},
 {id:'wall-handstand',label:'Equilibrio invertido',cat:'Técnica',file:'./assets/motion/wall-handstand.svg'},
 {id:'arm-balance',label:'Balance isométrico',cat:'Técnica',file:'./assets/motion/arm-balance.svg'},
 {id:'dynamic-sweep',label:'Barrido y rotación',cat:'Técnica',file:'./assets/motion/dynamic-sweep.svg'},
 {id:'acro-tuck',label:'Salto y giro acrobático',cat:'Técnica',file:'./assets/motion/acro-tuck.svg'},
 {id:'acro-backflip',label:'Mortal atrás estático',cat:'Acrobacia',file:'./assets/motion/acro-backflip.svg'},
 {id:'acro-frontflip',label:'Front flip corriendo',cat:'Acrobacia',file:'./assets/motion/acro-frontflip.svg'},
 {id:'acro-sideflip',label:'Sideflip lateral',cat:'Acrobacia',file:'./assets/motion/acro-sideflip.svg'},
 {id:'acro-triple-combo',label:'Combo: Back + Front + Side',cat:'Acrobacia',file:'./assets/motion/acro-triple-combo.svg'},
 {id:'v-up-core',label:'Compresión en V / Core',cat:'Core',file:'./assets/motion/v-up-core.svg'},
 {id:'side-wipers',label:'Rotación lateral oblicuos',cat:'Core',file:'./assets/motion/side-wipers.svg'},
 {id:'lower-squat',label:'Sentadilla / Piernas',cat:'Piernas',file:'./assets/motion/lower-squat.svg'},
 {id:'calf-raise',label:'Gemelos y tibiales',cat:'Piernas',file:'./assets/motion/calf-raise.svg'},
 {id:'split-flex',label:'Apertura y flexibilidad',cat:'Movilidad',file:'./assets/motion/split-flex.svg'},
 {id:'cycling-cardio',label:'Ciclismo / Cardio',cat:'Resistencia',file:'./assets/motion/cycling-cardio.svg'}
];
const TRN_MOTION_MAP=Object.fromEntries(TRN_MOTION_CAT.map(m=>[m.id,m.file]));

function trnNorm(s){
 return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
}
function trnSuggestMotion(title,protTitle,protCat,cue){
 const main=trnNorm(title);
 const full=trnNorm((title||'')+' '+(protTitle||'')+' '+(protCat||'')+' '+(cue||''));
 const pick=id=>TRN_MOTION_MAP[id]||'./assets/motion/shoulder-scapula.svg';
 if(/munec|palma|dorso/.test(main))return pick('wrist-mobility');
 if(/pike\s*push|push-?up.*elevad|hombro.*silla/.test(main))return pick('pike-pushup');
 if(/pseudo\s*planche|flexion(es)?\s*(de\s*pecho|en\s*piso|inclinad|pseudo)/.test(main))return pick('planche-pushup');
 if(/planche\s*lean|codos\s*y\s*biceps|biceps.*codo/.test(main))return pick('elbow-lean');
 if(/fondo|dip/.test(main))return pick('chair-dips');
 if(/remo|dominad|traccion|pull-?up|espalda/.test(main))return pick('inverted-row');
 if(/handstand|invertid|parada|paradismo|shrug|toe\s*pull/.test(main))return pick('wall-handstand');
 if(/freeze|balance.*brazo|sosten.*isometr/.test(main))return pick('arm-balance');
 if(/barrido|campana|flare|vueltas/.test(main))return pick('dynamic-sweep');
 if(/combo.*(flip|mortal|acro)|3\s*ejes|4\s*ejes|back.*front.*side/.test(main))return pick('acro-triple-combo');
 if(/back\s*flip|mortal\s*(hacia\s*)?atras/.test(main))return pick('acro-backflip');
 if(/front\s*flip|mortal\s*(hacia\s*)?(adelante|frontal)/.test(main))return pick('acro-frontflip');
 if(/side\s*flip|mortal\s*lateral/.test(main))return pick('acro-sideflip');
 if(/mortal|flip|acrobac|giro\s*aereo|salto\s*mortal/.test(main))return pick('acro-tuck');
 if(/limpiaparabrisas|wiper|oblicu/.test(main))return pick('side-wipers');
 if(/dragon\s*flag|v-?up|compresion.*(straddle|en\s*v)|elevacion(es)?\s*en\s*v/.test(main))return pick('v-up-core');
 if(/hollow|plancha\s*(hueca|frontal)|activacion\s*central|dead\s*bug/.test(main))return pick('hollow-core');
 if(/puente\s*de\s*gluteo|isquio|gluteo|peso\s*muerto|posterior/.test(main))return pick('glute-bridge');
 if(/gemelo|talon|tibial|escalon/.test(main))return pick('calf-raise');
 if(/pogo|reactiva|pulso\s*y\s*temperatura|trote|cuerda|pliometr|drop\s*jump/.test(main))return pick('plyo-pogo');
 if(/tobillo|rodilla/.test(main))return pick('ankle-knee');
 if(/patada|balistic|balanceo.*pierna|cadera\s*y\s*aductor/.test(main))return pick('hip-mobility');
 if(/sentadilla|bulgara|sissy|cossack|pistol|cuadriceps|zancada/.test(main))return pick('lower-squat');
 if(/ciclismo|cicla|bici|cardio|ruta/.test(main))return pick('cycling-cardio');
 if(/split|pancake|apertura|flexibilidad|estiramiento|rana|movilidad\s*articular/.test(main))return pick('split-flex');
 if(/hombro|escapul|articulacion|calentamiento|activacion/.test(main))return pick('shoulder-scapula');
 if(/munec/.test(full))return pick('wrist-mobility');
 if(/ciclismo|bici|cardio/.test(full))return pick('cycling-cardio');
 if(/split|flexibilidad|movilidad|estiramiento|dormir/.test(full))return pick('split-flex');
 if(/core|abdomen|oblicu|hollow/.test(full))return pick('hollow-core');
 if(/pierna|inferior|sentadilla|cuadriceps/.test(full))return pick('lower-squat');
 if(/traccion|espalda|remo|biceps/.test(full))return pick('inverted-row');
 if(/empuje|hipertrofia|pecho|fuerza|principal\s*a/.test(full))return pick('planche-pushup');
 if(/tecnica|principal\s*b|complemento/.test(full))return pick('arm-balance');
 return pick('shoulder-scapula');
}
function trnLookupEmbeddedMotion(raw){
 const map=typeof TRN_EMBEDDED_MOTION==='object'&&TRN_EMBEDDED_MOTION?TRN_EMBEDDED_MOTION:null;
 if(!map)return '';
 const m=String(raw||'').trim().match(/^(?:(?:https?:\/\/[^/]+)?(?:\.?\/)?(?:public\/)?assets\/motion\/|motion:)([a-z0-9-]+)(?:\.svg)?(?:[?#].*)?$/i);
 if(m&&m[1]&&map[m[1]])return map[m[1]];
 return '';
}
function trnResolveMedia(media){
 const raw=String(media||'').trim();
 if(!raw)return '';
 if(raw.startsWith('local-img:')){
  const key=raw.slice('local-img:'.length);
  return (S&&S.core&&S.core.imgs&&S.core.imgs[key])||'';
 }
 const embedded=trnLookupEmbeddedMotion(raw);
 if(embedded)return embedded;
 if(raw.startsWith('./')||raw.startsWith('/')||raw.startsWith('https://')||raw.startsWith('http://')||raw.startsWith('data:image/')){
  return raw;
 }
 return '';
}
function trnHydrateCycleMotion(cy,force){
 if(!cy||!Array.isArray(cy.protocols))return 0;
 let changed=0;
 cy.protocols.forEach(pr=>{
  if(!pr||!Array.isArray(pr.items))return;
  pr.items.forEach(it=>{
   if(!it)return;
   if(!force&&it.mediaDisabled)return;
   if(!force&&it.media&&String(it.media).trim())return;
   const suggested=trnSuggestMotion(it.n,pr.title,pr.cat,it.cue);
   if(it.media!==suggested||it.mediaDisabled){
    it.media=suggested;
    it.mediaDisabled=false;
    changed++;
   }
  });
 });
 return changed;
}
function trnHydrateAllCycles(){
 if(!S||!S.core||!S.core.trn||!Array.isArray(S.core.trn.cycles))return 0;
 let total=0;
 S.core.trn.cycles.forEach(cy=>{total+=trnHydrateCycleMotion(cy,false)});
 return total;
}
function trnFindItem(cy,pid,iid){
 if(!cy||!Array.isArray(cy.protocols))return null;
 const pr=cy.protocols.find(p=>p.id===pid);
 if(!pr||!Array.isArray(pr.items))return null;
 const it=pr.items.find(x=>x.id===iid);
 return it?{pr,it}:null;
}

function TRN(){
 if(!S.core.trn||!S.core.trn.cycles||!S.core.trn.cycles.length){
  const def=makeDefaultTrainingCycle();
  trnHydrateCycleMotion(def,false);
  S.core.trn={activeCycleId:def.id,cycles:[def]};
 }
 return S.core.trn;
}
function curTrn(){
 const T=TRN();
 const cy=T.cycles.find(c=>c.id===T.activeCycleId)||T.cycles[0];
 trnHydrateCycleMotion(cy,false);
 return cy;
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
    const subTxt=it.sub!==undefined&&it.sub!==null?clean(it.sub):(pr?clean(pr.title):'');
    items.push({
     key:cy.id+':'+dayIdx+':'+slotKey+':'+it.id,
     pid:pr?pr.id:pid,
     iid:it.id,
     protTitle:subTxt,
     protCat:pr?clean(pr.cat):'',
     n:clean(it.n),
     rx:clean(it.rx),
     rxLbl:clean(it.rxLbl)||'Series / Carga',
     rest:clean(it.rest),
     restLbl:clean(it.restLbl)||'Pausa',
     cue:clean(it.cue),
     media:trnResolveMedia(it.media)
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

function trnCatTheme(text){
 const s=String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/descanso|recuperacion|suave|pausa/.test(s))return {key:'rest',label:'Recuperación'};
 if(/calentamiento|activacion|articular|preparacion/.test(s))return {key:'warm',label:'Activación'};
 if(/movilidad|flexibilidad|estiramiento|enfriamiento|split|dormir/.test(s))return {key:'mob',label:'Movilidad'};
 if(/traccion|espalda|remo|dominada|bloque b|bloque principal b|biceps/.test(s))return {key:'pull',label:'Tracción / Técnica'};
 if(/empuje|hipertrofia|bloque a|bloque principal a|tren superior|pecho|hombro/.test(s))return {key:'push',label:'Empuje / Fuerza'};
 if(/tecnica|complemento/.test(s))return {key:'pull',label:'Tracción / Técnica'};
 if(/core|abdomen|estabilidad|resistencia|metabolico|cardio|pierna|tren inferior|personal|antropometria/.test(s))return {key:'core',label:'Core / Base'};
 if(/fuerza/.test(s))return {key:'push',label:'Empuje / Fuerza'};
 return {key:'push',label:'Entrenamiento'};
}

function trnAuditStatus(r){
 const checks=[['Sem 10',clean(r.s10)],['Sem 8',clean(r.s8)],['Sem 6',clean(r.s6)],['Sem 4',clean(r.s4)],['Sem 2',clean(r.s2)]];
 const baseVal=clean(r.base);
 const filled=checks.filter(x=>x[1].length>0);
 const latest=filled[0]||(baseVal?['Base',baseVal]:['','']);
 const count=filled.length+(baseVal?1:0);
 if(filled.length>=2)return {tone:'ok',label:'En seguimiento',latestLabel:latest[0],latestValue:latest[1],filledCount:count};
 if(count>=1)return {tone:'warn',label:filled.length===1?'Primer registro':'Base fijada',latestLabel:latest[0],latestValue:latest[1],filledCount:count};
 return {tone:'idle',label:'Sin registrar',latestLabel:'',latestValue:'—',filledCount:0};
}

function trnBlockCategory(b){
 if(!b.items||!b.items.length)return trnCatTheme('descanso');
 if(b.slotKey==='s')return trnCatTheme('movilidad');
 const nonWarm=b.items.find(it=>!/calentamiento/i.test((it.protCat||'')+' '+(it.protTitle||'')));
 if(nonWarm)return trnCatTheme((nonWarm.protCat||'')+' '+(nonWarm.protTitle||'')+' '+(nonWarm.n||''));
 return trnCatTheme([b.summary].concat(b.items.map(it=>(it.protCat||'')+' '+it.protTitle+' '+it.n)).join(' '));
}

/* ==================== VISTAS DE ENTRENAMIENTO (BENTO GRID + FICHA TÉCNICA) ==================== */
function renderTrnHoy(cy,wk,ph){
 const dayIdx=ui.trd!==null&&ui.trd!==undefined?ui.trd:new Date().getDay();
 const isTodayDay=dayIdx===new Date().getDay();
 const {wp,blocks}=trnDayBlocks(cy,dayIdx,wk);
 const log=trnDayLog(today);
 const nut=cy.nutritionDays.find(n=>n.type===wp.nutType)||cy.nutritionDays[0];

 const dayBtns=TRN_DAY_ORDER.map(d=>`<button type="button" class="sg${d===dayIdx?' on':''}" data-a="trnDay" data-d="${d}">${TRN_DAY_SHORT[d]}${d===new Date().getDay()?' · Hoy':''}</button>`).join('');

 const totalDoneDay=blocks.reduce((s,b)=>s+b.items.filter(it=>log.ck[it.key]).length,0);
 const blockCards=blocks.map(b=>{
  const bDone=b.items.filter(it=>log.ck[it.key]).length;
  const bTot=b.items.length;
  const allDone=bTot>0&&bDone===bTot;
  const cat=trnBlockCategory(b);
  const slotPids=b.slotKey==='m'?wp.mProts:(b.slotKey==='n'?wp.nProts:wp.sProts);
  const hasSlotProt=Array.isArray(slotPids)&&slotPids.length>0;
  if(!bTot&&!hasSlotProt){
   return `<section class="trn-bento-card trn-cat-rest trn-rest-card">
    <div class="trn-blk-hd" style="margin-bottom:8px;padding-bottom:8px">
     <div>
      <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(cat.label)} · ${esc(b.slotTime)}</span>
      <h2 class="trn-blk-title">${esc(b.slotName)}</h2>
     </div>
     <div class="row-nowrap" style="gap:6px">
      <button type="button" class="btn-s" data-a="trnSlotAddEx" data-slot="${b.slotKey}" data-d="${dayIdx}">${IC.plus}<span>Añadir ejercicio</span></button>
      <span class="st-txt st-idle">Recuperación</span>
     </div>
    </div>
    <p class="trn-blk-sub" style="margin:0">${esc(b.summary||'Sin sesión programada.')}</p>
   </section>`;
  }
  const visibleItems=ui.trHideDone?b.items.filter(it=>!log.ck[it.key]):b.items;
  const hiddenInBlock=bTot-visibleItems.length;
  const rows=visibleItems.map(it=>{
   const on=!!log.ck[it.key];
   const hasRest=it.rest&&it.rest!=='—';
   const hasMedia=!!it.media;
   return `<div class="trn-spec-row${on?' is-done':''}${hasMedia?' has-media':''}">
    <button type="button" class="ck-btn${on?' on':''}" data-a="trnCk" data-k="${esc(it.key)}" aria-label="Marcar ${esc(it.n)}">${IC.check}</button>
    ${hasMedia?`<button type="button" class="trn-media-thumb" data-a="trnMediaView" data-pid="${esc(it.pid)}" data-iid="${esc(it.iid)}" aria-label="Ver guía en movimiento de ${esc(it.n)}"><img src="${esc(it.media)}" alt="Demostración de ${esc(it.n)}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
    <div class="trn-spec-body">
     <div class="trn-ex-title">${esc(it.n)}</div>
     ${it.protTitle?`<div class="trn-ex-prot">${esc(it.protTitle)}</div>`:''}
     ${it.cue?`<p class="trn-ex-cue">${esc(it.cue)}</p>`:''}
    </div>
    <div class="trn-spec-side">
     <div class="trn-spec-metrics">
      ${it.rx?`<div class="trn-spec-cell is-primary"><span class="trn-spec-lbl">${esc(it.rxLbl)}</span><span class="trn-spec-val">${esc(it.rx)}</span></div>`:''}
      ${hasRest?`<div class="trn-spec-cell"><span class="trn-spec-lbl">${esc(it.restLbl)}</span><span class="trn-spec-val">${esc(it.rest)}</span></div>`:''}
     </div>
     <button type="button" class="trn-ex-edit-btn" data-a="trnItemEdit" data-pid="${esc(it.pid)}" data-iid="${esc(it.iid)}" title="Editar texto e imagen" aria-label="Editar ${esc(it.n)}">${IC.edit}</button>
    </div>
   </div>`;
  }).join('');
  const listContent=rows||(bTot===0
   ?`<div class="trn-block-empty"><span>Bloque listo desde cero. Añade tu primer ejercicio con su imagen de referencia.</span><button type="button" class="btn-s" data-a="trnSlotAddEx" data-slot="${b.slotKey}" data-d="${dayIdx}">${IC.plus}<span>Añadir ejercicio</span></button></div>`
   :`<div class="trn-block-empty"><span>Bloque completado (${hiddenInBlock} ${hiddenInBlock===1?'ejercicio oculto':'ejercicios ocultos'}).</span><button type="button" class="btn-s" data-a="trnHideDone">Mostrar completados</button></div>`);
  return `<section class="trn-bento-card trn-cat-${cat.key}">
   <div class="trn-blk-hd">
    <div class="grow" style="min-width:0">
     <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(cat.label)} · ${esc(b.slotTime)}</span>
     <h2 class="trn-blk-title">${esc(b.slotName)}</h2>
     ${b.summary?`<p class="trn-blk-sub">${esc(b.summary)}</p>`:''}
    </div>
    <div class="row-nowrap" style="gap:8px;flex-shrink:0">
     <span class="mono ${allDone?'st-done':'sec'}" style="font-size:12px;font-weight:600">${bDone}/${bTot}</span>
     <button type="button" class="btn-s" data-a="trnSlotAddEx" data-slot="${b.slotKey}" data-d="${dayIdx}" title="Añadir ejercicio a este bloque">${IC.plus}<span>Ejercicio</span></button>
     ${bTot?`<button type="button" class="btn-s${allDone?' on':''}" data-a="trnSlotAll" data-slot="${b.slotKey}" data-d="${dayIdx}">${allDone?'Listo':'Completar bloque'}</button>`:''}
    </div>
   </div>
   <div class="trn-ex-list">${listContent}</div>
  </section>`;
 }).join('');

 const phaseCard=`<section class="trn-bento-card trn-cat-core">
  <div class="trn-blk-hd" style="margin-bottom:10px;padding-bottom:10px">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>Contexto del ciclo</span>
    <h2 class="trn-blk-title">Semana ${wk} de ${cy.weeks}</h2>
   </div>
   <span class="mono st-active" style="font-size:12px">Sem ${ph.legCode}</span>
  </div>
  <div class="trn-phase-bento">
   <div class="trn-phase-item"><span class="trn-phase-k">Fase</span><span class="trn-phase-v">${esc(ph.hsName)}</span></div>
   <div class="trn-phase-item"><span class="trn-phase-k">Rotación</span><span class="trn-phase-v">${esc(ph.legName)}</span></div>
   <div class="trn-phase-item"><span class="trn-phase-k">Enfoque</span><span class="trn-phase-v">${esc(ph.acName)}</span></div>
  </div>
 </section>`;

 const nutCard=nut?`<section class="trn-bento-card trn-cat-warm">
  <div class="trn-blk-hd" style="margin-bottom:8px;padding-bottom:10px">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>Combustible · ${TRN_DAY_NAMES[dayIdx]}</span>
    <h2 class="trn-blk-title">${esc(clean(nut.label))}</h2>
   </div>
   <span class="mono" style="font-size:16px;font-weight:700;color:var(--cat-warm)">${nut.kcal} kcal</span>
  </div>
  <div class="trn-nut-macros">
   <div class="trn-macro-cell"><span class="trn-macro-k">Prot</span><span class="trn-macro-v">${nut.p} g</span></div>
   <div class="trn-macro-cell"><span class="trn-macro-k">Carbs</span><span class="trn-macro-v">${nut.c} g</span></div>
   <div class="trn-macro-cell"><span class="trn-macro-k">Grasas</span><span class="trn-macro-v">${nut.g} g</span></div>
  </div>
  ${nut.strat?`<p class="trn-blk-sub" style="margin-top:10px">${esc(clean(nut.strat))}</p>`:''}
 </section>`:'';

 const noteCard=`<section class="trn-bento-card trn-no-bar">
  <div class="trn-blk-hd" style="margin-bottom:10px;padding-bottom:8px">
   <div>
    <span class="trn-cat-tag" style="color:var(--text-sec)">Registro operativo</span>
    <h2 class="trn-blk-title">Bitácora técnica de hoy</h2>
   </div>
   <span class="mono mu" style="font-size:11px">${today}</span>
  </div>
  <textarea class="sm" data-i="trnNote" placeholder="Sensaciones de energía, calidad técnica, marcas logradas o notas de recuperación…">${esc(log.note||'')}</textarea>
 </section>`;

 const hideBtnLbl=ui.trHideDone?('Mostrar completados'+(totalDoneDay?' ('+totalDoneDay+')':'')):('Ocultar completados'+(totalDoneDay?' ('+totalDoneDay+')':''));
 return `<div class="seg">${dayBtns}</div>
 <div class="trn-toolbar">
  <div class="trn-toolbar-group">
   <button type="button" class="btn-s${ui.trHideDone?' on':''}" data-a="trnHideDone">${esc(hideBtnLbl)}</button>
   <button type="button" class="btn-s${ui.trCompact?' on':''}" data-a="trnToggleCompact">${IC.img}<span>${ui.trCompact?'Mostrar descripciones':'Modo visual (menos texto)'}</span></button>
  </div>
  ${!isTodayDay?`<span class="sec" style="font-size:12px">Previsualizando ${TRN_DAY_NAMES[dayIdx]} · checks guardados en ${today}</span>`:''}
 </div>
 <div class="trn-bento-session${ui.trCompact?' trn-compact':''}">
  <div class="trn-bento-col">${blockCards}</div>
  <aside class="trn-bento-col">${phaseCard}${nutCard}${noteCard}</aside>
 </div>`;
}

function renderTrnObjetivos(cy,wk,ph){
 const flt=ui.trgF||'';
 const cats=[''].concat(TRN_GOAL_CATS);
 const fltSeg=cats.map(c=>`<button type="button" class="sg${flt===c?' on':''}" data-a="trnGoalFlt" data-c="${esc(c)}">${c||'Todos'}</button>`).join('');
 let goals=cy.goals.filter(g=>!flt||clean(g.cat)===flt);
 const isGoalDone=g=>clean(g.status)==='Logrado'||trnGoalPct(g)>=100;
 const doneGoals=goals.filter(isGoalDone).length;
 if(ui.trHideGoalsDone)goals=goals.filter(g=>!isGoalDone(g));

 const goalCards=goals.map(g=>{
  const pct=trnGoalPct(g);
  const cat=trnCatTheme(g.cat+' '+g.title);
  const gImg=trnResolveMedia(g.media);
  const ledTone=g.status==='Logrado'?'ok':(g.status==='En curso'?'ok':(g.status==='Próximo'?'warn':'idle'));
  const stTone=g.status==='Logrado'?'done':(g.status==='En curso'?'active':(g.status==='Próximo'?'warn':'idle'));
  return `<article class="trn-goal-card trn-cat-${cat.key}">
   <div class="row-nowrap" style="justify-content:space-between;align-items:flex-start;gap:10px">
    <div class="trn-prot-title-wrap grow">
     ${gImg?`<button type="button" class="ref-thumb is-goal" data-a="refImgView" data-scope="goal" data-id="${esc(g.id)}" aria-label="Ver imagen de ${esc(clean(g.title))}"><img src="${esc(gImg)}" alt="Referencia de ${esc(clean(g.title))}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
     <div class="grow" style="min-width:0">
      <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(clean(g.cat))} · ${esc(clean(g.horizon||'Próximo ciclo'))}</span>
      <div class="trn-goal-hd" style="margin-top:4px">
       <span class="item-title">${esc(clean(g.title))}</span>
      </div>
      <div class="meta-line" style="margin-top:4px">
       <span class="trn-led trn-led-${ledTone}" style="width:7px;height:7px" aria-hidden="true"></span>
       <span class="st-txt st-${stTone}">${esc(clean(g.status))}</span>
      </div>
     </div>
    </div>
    <div class="row-nowrap" style="gap:6px">
     <span class="mono trn-goal-pct" data-tg-pct="${esc(g.id)}">${pct}%</span>
     <button type="button" class="ib${gImg?' on':''}" data-a="refImgEdit" data-scope="goal" data-id="${esc(g.id)}" aria-label="Imagen de referencia para ${esc(clean(g.title))}" title="Imagen de referencia">${IC.img}</button>
     <button type="button" class="ib" data-a="trnGoalEdit" data-id="${esc(g.id)}" aria-label="Editar objetivo ${esc(clean(g.title))}">${IC.edit}</button>
     <button type="button" class="ib" data-a="trnGoalDel" data-id="${esc(g.id)}" aria-label="Eliminar objetivo ${esc(clean(g.title))}">${IC.x}</button>
    </div>
   </div>
   <div class="trn-bento-bar" style="margin:12px 0"><i data-tg-bar="${esc(g.id)}" style="width:${pct}%"></i></div>
   <div class="trn-goal-specs">
    <div class="trn-goal-metrics">
     <div class="trn-goal-metric">
      <span class="trn-spec-lbl">Base</span>
      <span class="mono mu" style="font-size:12.5px">${g.base} ${esc(clean(g.unit))}</span>
     </div>
     <label class="trn-goal-metric">
      <span class="trn-spec-lbl">Actual</span>
      <input type="number" step="any" class="num-inp" style="width:100%;max-width:86px;padding:4px 8px" data-i="trnGoalCur" data-id="${esc(g.id)}" value="${g.cur}" aria-label="Valor actual de ${esc(clean(g.title))}">
     </label>
     <div class="trn-goal-metric">
      <span class="trn-spec-lbl">Meta</span>
      <span class="mono" style="font-size:12.5px;font-weight:600;color:var(--cat-color,var(--accent-hi))">${g.target} ${esc(clean(g.unit))}</span>
     </div>
    </div>
    <select class="st-sel" style="min-width:118px;padding:5px 8px;font-size:12px" data-c="trnGoalSt" data-id="${esc(g.id)}" aria-label="Estado de ${esc(clean(g.title))}">
     ${TRN_GOAL_STS.map(s=>`<option value="${s}"${g.status===s?' selected':''}>${s}</option>`).join('')}
    </select>
   </div>
   ${g.notes?`<p class="trn-ex-cue" style="margin-top:8px">${esc(clean(g.notes))}</p>`:''}
  </article>`;
 }).join('')||`<p class="empty">Sin objetivos en esta categoría. Pulsa Nuevo objetivo para añadir tu próxima meta.</p>`;

 const auditCols=[['base','Base'],['s2','Sem 2'],['s4','Sem 4'],['s6','Sem 6'],['s8','Sem 8'],['s10','Sem 10'],['meta','Meta Sem 12']];
 const auditPanel=`<div class="trn-audit-panel">
  <div class="trn-audit-head" aria-hidden="true">
   <span>Indicador de control</span>
   <span>Seguimiento y meta</span>
   <span style="text-align:right">Estado · Detalle</span>
  </div>
  ${cy.audit.map(r=>{
   const st=trnAuditStatus(r);
   const indName=clean(r.ind)||'Indicador sin nombre';
   const metaTxt=clean(r.meta)||'Por definir';
   const summaryVal=st.latestLabel?`${st.latestLabel}: ${st.latestValue}`:'Sin marca inicial';
   return `<details class="trn-audit-item">
    <summary class="trn-audit-summary">
     <span class="trn-audit-col1">
      <span class="trn-led trn-led-${st.tone}" aria-hidden="true"></span>
      <span class="trn-audit-ico" aria-hidden="true">${st.tone==='ok'?IC.shield:IC.target}</span>
      <span class="trn-audit-name">${esc(indName)}</span>
     </span>
     <span class="trn-audit-col2 mono">
      <span>${esc(summaryVal)}</span>
      <span class="meta-sep">→</span>
      <strong style="color:var(--text)">Meta: ${esc(metaTxt)}</strong>
     </span>
     <span class="trn-audit-col3">
      <span class="trn-audit-state tone-${st.tone}">${esc(st.label)}</span>
      <span class="chev" aria-hidden="true">${IC.chev}</span>
     </span>
    </summary>
    <div class="trn-audit-detail">
     <div class="row-nowrap" style="justify-content:space-between;gap:10px">
      <label class="field grow" style="margin:0"><span class="field-lbl">Nombre del indicador</span><input data-i="trnAud" data-id="${esc(r.id)}" data-f="ind" value="${esc(clean(r.ind))}" aria-label="Indicador"></label>
      <button type="button" class="btn-s danger" style="align-self:end" data-a="trnAudDel" data-id="${esc(r.id)}" aria-label="Quitar indicador ${esc(indName)}">${IC.x}<span>Quitar</span></button>
     </div>
     <div class="trn-audit-inputs">
      ${auditCols.map(c=>`<label class="field" style="margin:0"><span class="field-lbl">${c[1]}</span><input class="mono" data-i="trnAud" data-id="${esc(r.id)}" data-f="${c[0]}" value="${esc(clean(r[c[0]]))}" placeholder="—" aria-label="${esc(indName)} ${c[1]}"></label>`).join('')}
     </div>
    </div>
   </details>`;
  }).join('')}
 </div>
 <div class="row" style="margin-top:14px">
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
    <label class="field" style="margin:0"><span class="field-lbl">Técnica principal</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="hs">${esc(clean(m.hs))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Bloque complementario</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="acro">${esc(clean(m.acro))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Meta del periodo</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="camp">${esc(clean(m.camp))}</textarea></label>
    <label class="field" style="margin:0"><span class="field-lbl">Rotación semanal</span><textarea class="sm" data-i="trnMac" data-id="${esc(m.id)}" data-f="legs">${esc(clean(m.legs))}</textarea></label>
   </div>
  </div>`).join('')}
 </div>
 <button type="button" class="btn-s" data-a="trnMacAdd" style="margin-top:10px">${IC.plus}<span>Añadir bloque de semanas</span></button>`;

 const achieved=cy.goals.filter(isGoalDone).length;
 const hideGoalsLbl=ui.trHideGoalsDone?(doneGoals>0?`Mostrar logrados (${doneGoals})`:'Mostrar logrados'):(doneGoals>0?`Ocultar logrados (${doneGoals})`:'Ocultar logrados');
 return `<section class="trn-bento-card trn-no-bar" style="margin-bottom:14px">
  <div class="trn-blk-hd">
   <div>
    <span class="trn-cat-tag" style="color:var(--cat-push)">Panel de objetivos</span>
    <h2 class="trn-blk-title">Objetivos y próximos hitos</h2>
    <p class="trn-blk-sub">Actualiza tus marcas en vivo o añade nuevos objetivos para este y los próximos ciclos.</p>
   </div>
   <span class="mono" style="font-size:12.5px;font-weight:600;color:var(--ok)">${achieved}/${cy.goals.length} logrados</span>
  </div>
  <div class="trn-toolbar" style="margin-top:0">
   <div class="seg" style="margin-bottom:0">${fltSeg}</div>
   <button type="button" class="btn-s${ui.trHideGoalsDone?' on':''}" data-a="trnHideGoalsDone">${esc(hideGoalsLbl)}</button>
  </div>
  <div class="trn-goals-grid">${goalCards||(cy.goals.length&&ui.trHideGoalsDone?'<p class="empty">Todos los objetivos logrados están ocultos. Pulsa «Mostrar logrados» para verlos.</p>':'<p class="empty">Sin objetivos en esta categoría. Pulsa «Nuevo objetivo» para crear el primero.</p>')}</div>
 </section>
 <section class="trn-bento-card trn-no-bar" style="margin-bottom:14px">
  <div class="trn-blk-hd">
   <div>
    <span class="trn-cat-tag" style="color:var(--ok)">Registro de auditoría visual</span>
    <h2 class="trn-blk-title">Tablero de Auditoría Quincenal</h2>
    <p class="trn-blk-sub">Estado operativo inmediato por indicador. Haz clic en cualquier fila para desplegar y editar marcas quincenales.</p>
   </div>
   <span class="mono sec" style="font-size:12px">${cy.audit.length} indicadores</span>
  </div>
  ${auditPanel}
 </section>
 ${acc('trn-macro','plan','Macrociclo Integrado ('+cy.weeks+' semanas)','Bloque activo: '+clean((cy.macro[ph.macroIdx]||{}).sem||'Sem '+wk),macroBody)}`;
}

function renderTrnSemana(cy){
 const edDay=ui.trEdDay;
 const rows=TRN_DAY_ORDER.map(d=>{
  const wp=cy.weekPlan.find(x=>x.d===d);
  if(!wp)return '';
  const isEd=edDay===d;
  const nutLbl=TRN_NUT_LABELS[wp.nutType]||'Sesión moderada';
  const cat=wp.rest?{key:'rest',label:'Descanso'}:(wp.nutType==='doble'?trnCatTheme(wp.morning+' empuje'):trnCatTheme(wp.morning+' traccion'));
  if(isEd){
   return `<div class="trn-wk-card trn-cat-${cat.key} on">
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
  const isToday=d===new Date().getDay();
  return `<div class="trn-wk-card trn-cat-${cat.key}${isToday?' today':''}">
   <div class="row-nowrap" style="justify-content:space-between;margin-bottom:10px">
    <div>
     <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(nutLbl)}${isToday?' · HOY':''}</span>
     <div style="font-size:15px;font-weight:650;color:var(--text);margin-top:2px">${TRN_DAY_NAMES[d]}</div>
    </div>
    <div class="row-nowrap" style="gap:6px">
     <button type="button" class="btn-s" data-a="trnGoDay" data-d="${d}">Abrir sesión</button>
     <button type="button" class="ib" data-a="trnWkEd" data-d="${d}" aria-label="Editar ${TRN_DAY_NAMES[d]}">${IC.edit}</button>
    </div>
   </div>
   <div class="trn-wk-grid">
    <div class="trn-wk-slot"><span class="field-lbl">Mañana</span><p>${esc(clean(wp.morning)||'—')}</p></div>
    <div class="trn-wk-slot"><span class="field-lbl">Noche</span><p>${esc(clean(wp.night)||'—')}</p></div>
    <div class="trn-wk-slot"><span class="field-lbl">Cierre</span><p>${esc(clean(wp.sleep)||'—')}</p></div>
   </div>
  </div>`;
 }).join('');

 return `<section class="trn-bento-card trn-no-bar" style="margin-bottom:14px">
  <div class="trn-blk-hd">
   <div>
    <span class="trn-cat-tag" style="color:var(--cat-push)">Distribución semanal</span>
    <h2 class="trn-blk-title">Arquitectura Horaria Semanal</h2>
    <p class="trn-blk-sub">${esc(clean(cy.profile.morningSlot))} · ${esc(clean(cy.profile.nightSlot))}</p>
   </div>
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
   const theme=trnCatTheme(pr.cat+' '+pr.title);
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
       <button type="button" class="btn-s" data-a="trnItemEdit" data-pid="${esc(pr.id)}" data-iid="${esc(it.id)}" title="Editar etiquetas y visual">${IC.img}<span>Visual</span></button>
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
   const rows=pr.items.map(it=>{
    const hasRest=it.rest&&it.rest!=='—';
    const mSrc=trnResolveMedia(it.media);
    const rxLbl=clean(it.rxLbl)||'Series / Carga';
    const restLbl=clean(it.restLbl)||'Pausa';
    const subTxt=it.sub!==undefined&&it.sub!==null&&String(it.sub).trim()!==''?clean(it.sub):'';
    return `<div class="trn-spec-row is-proto${mSrc?' has-media':''}">
     ${mSrc?`<button type="button" class="trn-media-thumb" data-a="trnMediaView" data-pid="${esc(pr.id)}" data-iid="${esc(it.id)}" aria-label="Ver guía en movimiento de ${esc(clean(it.n))}"><img src="${esc(mSrc)}" alt="Demostración de ${esc(clean(it.n))}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
     <div class="trn-spec-body">
      <div class="trn-ex-title">${esc(clean(it.n))}</div>
      ${subTxt?`<div class="trn-ex-prot">${esc(subTxt)}</div>`:''}
      ${it.cue?`<p class="trn-ex-cue" style="margin-top:4px">${esc(clean(it.cue))}</p>`:''}
     </div>
     <div class="trn-spec-side">
      <div class="trn-spec-metrics">
       ${it.rx?`<div class="trn-spec-cell is-primary"><span class="trn-spec-lbl">${esc(rxLbl)}</span><span class="trn-spec-val">${esc(clean(it.rx))}</span></div>`:''}
       ${hasRest?`<div class="trn-spec-cell"><span class="trn-spec-lbl">${esc(restLbl)}</span><span class="trn-spec-val">${esc(clean(it.rest))}</span></div>`:''}
      </div>
      <button type="button" class="trn-ex-edit-btn" data-a="trnItemEdit" data-pid="${esc(pr.id)}" data-iid="${esc(it.id)}" title="Editar texto e imagen" aria-label="Editar ${esc(clean(it.n))}">${IC.edit}</button>
     </div>
    </div>`;
   }).join('');
   const pImg=trnResolveMedia(pr.media);
   return `<article class="trn-bento-card trn-cat-${theme.key}" style="margin-bottom:10px">
    <div class="trn-blk-hd">
     <div class="trn-prot-title-wrap grow">
      ${pImg?`<button type="button" class="ref-thumb is-prot" data-a="refImgView" data-scope="prot" data-pid="${esc(pr.id)}" aria-label="Ver imagen de referencia de ${esc(clean(pr.title))}"><img src="${esc(pImg)}" alt="Referencia de ${esc(clean(pr.title))}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
      <div class="grow" style="min-width:0">
       <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(theme.label)} · ${esc(clean(pr.meta))}</span>
       <h3 class="trn-blk-title" style="font-size:15px">${esc(clean(pr.title))}</h3>
       ${pr.zones?`<p class="trn-blk-sub">${esc(clean(pr.zones))}</p>`:''}
      </div>
     </div>
     <div class="row-nowrap" style="gap:6px;flex-shrink:0">
      <button type="button" class="btn-s${pImg?' on':''}" data-a="refImgEdit" data-scope="prot" data-pid="${esc(pr.id)}" title="Imagen de referencia del bloque">${IC.img}<span>${pImg?'Imagen':'+ Imagen'}</span></button>
      <button type="button" class="btn-s" data-a="trnPEd" data-id="${esc(pr.id)}">${IC.edit}<span>Editar</span></button>
     </div>
    </div>
    <div class="trn-ex-list">${rows||`<div class="trn-block-empty"><span>Sin ejercicios en este protocolo todavía.</span><button type="button" class="btn-s" data-a="trnPIAdd" data-pid="${esc(pr.id)}">${IC.plus}<span>Añadir ejercicio</span></button></div>`}</div>
   </article>`;
  }).join('');
  return acc('trn-cat-'+cat,'layers',cat,prots.length+(prots.length===1?' protocolo':' protocolos'),body);
 }).join('');

 return `<div class="trn-toolbar" style="margin-top:0">
  <span class="sec" style="font-size:12px">Cada protocolo y cada ejercicio admite su propia imagen o GIF de referencia.</span>
  <button type="button" class="btn-s${ui.trCompact?' on':''}" data-a="trnToggleCompact">${IC.img}<span>${ui.trCompact?'Mostrar descripciones':'Modo visual (menos texto)'}</span></button>
 </div>
 <div class="${ui.trCompact?'trn-compact':''}">${groups}</div>
 <button type="button" class="btn-s" data-a="trnPAdd" style="width:100%;margin-top:4px">${IC.plus}<span>Crear nuevo protocolo personalizado</span></button>`;
}

function renderTrnNutricion(cy){
 const P=cy.profile;
 const curBmi=trnBmi(P.weightKg,P.heightM);
 const tgtBmi=trnBmi(P.annualTargetKg,P.heightM);
 const dayCards=cy.nutritionDays.map(n=>`<div class="trn-bento-card trn-cat-${n.type==='doble'?'push':(n.type==='unica'?'warm':'rest')}" style="margin-bottom:10px">
  <div class="row-nowrap" style="justify-content:space-between;margin-bottom:10px">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${esc(clean(n.sub))}</span>
    <div style="font-size:15px;font-weight:650;color:var(--text);margin-top:2px">${esc(clean(n.label))}</div>
   </div>
   <span class="mono" style="font-size:16px;font-weight:700;color:var(--cat-color,var(--accent-hi))">${n.kcal} kcal</span>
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

 return `<section class="trn-bento-card trn-cat-warm" style="margin-bottom:14px">
  <div class="trn-blk-hd">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>Biometría y energía</span>
    <h2 class="trn-blk-title">Perfil Antropométrico y Proyección</h2>
   </div>
   <span class="mono" data-trn-bmi-hdr="1" style="font-size:13px;font-weight:600;color:var(--cat-warm)">IMC ${curBmi.toFixed(1)} → ${tgtBmi.toFixed(1)}</span>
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
 const wkPct=Math.max(4,Math.min(100,Math.round((wk/Math.max(1,cy.weeks||12))*100)));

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
   <button type="button" class="btn-s" data-a="openTrnSetup">${IC.plus}<span>Crear desde cero</span></button>
   <button type="button" class="btn-s" data-a="openAiFill" data-target="entrenamiento">${IC.spark}<span>Rellenar con IA</span></button>
   <button type="button" class="btn-s" data-a="openModal" data-m="cfgTrn">${IC.sliders}<span>Configurar plan</span></button>
  </div>
 </div>
 ${cy.id==='ciclo-base'&&!ui.trBaseDismissed?`<div class="trn-setup-banner">
  <div>
   <strong>Plantilla base neutral lista para adaptar</strong>
   <span>Configura tu propia rutina desde cero eligiendo tus días, horarios, ejercicios e imágenes de referencia.</span>
  </div>
  <div class="row-nowrap" style="gap:8px">
   <button type="button" class="btn" data-a="openTrnSetup">${IC.plus}<span>Configurar desde cero</span></button>
   <button type="button" class="ib" data-a="trnDismissBase" aria-label="Ocultar aviso">${IC.x}</button>
  </div>
 </div>`:''}
 <div class="trn-bento-kpis">
  <div class="trn-bento-tile" style="--cat-color:var(--cat-push)">
   <div class="trn-bento-tile-hd"><span class="trn-bento-lbl">Ciclo activo</span><span class="mono" style="font-size:11px;color:var(--cat-push)">Bloque ${ph.legCode}</span></div>
   <span class="trn-bento-val">Sem ${wk}/${cy.weeks}</span>
   <span class="trn-bento-sub">${esc(ph.hsName)}</span>
   <div class="trn-bento-bar"><i style="width:${wkPct}%"></i></div>
  </div>
  <div class="trn-bento-tile" style="--cat-color:${st.pct>=100?'var(--ok)':'var(--cat-mob)'}">
   <div class="trn-bento-tile-hd"><span class="trn-bento-lbl">${isTodayDay?'Ejecución de hoy':'Sesión '+TRN_DAY_NAMES[activeDayIdx]}</span><span class="mono" style="font-size:11px;color:var(--cat-mob)">${st.pct}%</span></div>
   <span class="trn-bento-val">${st.done}/${st.total}</span>
   <span class="trn-bento-sub">${activeNut?activeNut.kcal+' kcal objetivo':'Ejercicios completados'}</span>
   <div class="trn-bento-bar"><i style="width:${st.pct}%"></i></div>
  </div>
  <div class="trn-bento-tile" style="--cat-color:var(--cat-warm)">
   <div class="trn-bento-tile-hd"><span class="trn-bento-lbl">Peso e IMC</span><span class="mono" style="font-size:11px;color:var(--cat-warm)">IMC ${curBmi.toFixed(1)}</span></div>
   <span class="trn-bento-val">${cy.profile.weightKg} kg</span>
   <span class="trn-bento-sub">Meta anual: ${cy.profile.annualTargetKg} kg (IMC ${tgtBmi.toFixed(1)})</span>
  </div>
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
   <label class="field"><span class="field-lbl">Nombre del objetivo</span><input id="tgTitle" value="${esc(g?clean(g.title):'')}" placeholder="Ej. 15 dominadas estrictas, 5 km en 22 min, movilidad"></label>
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
    <div class="field-lbl" style="margin-bottom:8px">Guías visuales y configuración inicial</div>
    <div class="grid-2">
     <button type="button" class="btn-s" data-a="trnHydrateAll">${IC.img}<span>Auto-asignar animaciones</span></button>
     <button type="button" class="btn-s" data-a="openTrnSetup">${IC.plus}<span>Crear plan desde cero</span></button>
    </div>
   </div>
   <div style="border-top:1px solid var(--border);padding-top:12px">
    <div class="field-lbl" style="margin-bottom:8px">Tus ciclos de entrenamiento (${T.cycles.length})</div>
    <div class="prof-list">${cyRows}</div>
   </div>
   <div class="fx-builder">
    <div class="field-lbl" style="margin-bottom:8px">Crear próximo ciclo de objetivos</div>
    <label class="field" style="margin-bottom:8px"><span class="field-lbl">Nombre del próximo ciclo</span><input id="ncName" placeholder="Ej. Ciclo 2 · Fuerza, Resistencia y Movilidad"></label>
    <div class="grid-2" style="margin-bottom:8px">
     <input id="ncStart" type="date" value="${esc(cy.endDate||'2027-03-02')}" aria-label="Fecha inicio próximo ciclo">
     <input id="ncWeeks" type="number" min="4" max="52" value="12" placeholder="Semanas" aria-label="Duración en semanas">
    </div>
    <button type="button" class="btn" data-a="trnCycleAdd" style="width:100%">${IC.plus}<span>Crear y activar próximo ciclo</span></button>
   </div>
  </div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }
 if(m==='editTrnItem'){
  const ed=ui.trEdItem||{};
  const found=trnFindItem(cy,ed.pid,ed.iid);
  if(!found)return `${hd('Editar ejercicio')}<div class="modal-bd"><p class="empty">No se encontró este ejercicio.</p></div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Cerrar</button></div>`;
  const {pr,it}=found;
  const curMedia=ed.media!==undefined?ed.media:(it.media||'');
  const resolved=trnResolveMedia(curMedia);
  const urlVal=(curMedia&&!curMedia.startsWith('data:')&&!curMedia.startsWith('local-img:'))?curMedia:'';
  const subVal=it.sub!==undefined&&it.sub!==null?clean(it.sub):clean(pr.title);
  const rxLblVal=clean(it.rxLbl)||'Series / Carga';
  const restLblVal=clean(it.restLbl)||'Pausa';
  const galleryHtml=TRN_MOTION_CAT.map(g=>`<button type="button" class="trn-motion-opt${curMedia===g.file?' on':''}" data-a="trnItemPickMotion" data-file="${esc(g.file)}"><img src="${esc(trnResolveMedia(g.file))}" alt="${esc(g.label)}" loading="lazy"><span>${esc(g.label)}</span></button>`).join('');
  return `${hd('Editar ejercicio y visual')}<div class="modal-bd">
   <label class="field"><span class="field-lbl">Título del ejercicio</span><input id="teN" value="${esc(clean(it.n))}" placeholder="Ej. Muñecas en cuatro apoyos"></label>
   <label class="field"><span class="field-lbl">Subtítulo / bloque</span><input id="teSub" value="${esc(subVal)}" placeholder="${esc(clean(pr.title))}"></label>
   <label class="field"><span class="field-lbl">Descripción e instrucciones técnicas</span><textarea id="teCue" class="sm" style="min-height:76px" placeholder="Tempo, postura, repeticiones o detalles técnicos">${esc(clean(it.cue))}</textarea></label>
   <div class="grid-2">
    <label class="field"><span class="field-lbl">Etiqueta métrica principal</span><input id="teRxLbl" value="${esc(rxLblVal)}" placeholder="Series / Carga"></label>
    <label class="field"><span class="field-lbl">Valor principal</span><input id="teRx" class="mono" value="${esc(clean(it.rx))}" placeholder="Ej. 90 s, 4 x 8-12"></label>
   </div>
   <div class="grid-2">
    <label class="field"><span class="field-lbl">Etiqueta métrica secundaria</span><input id="teRestLbl" value="${esc(restLblVal)}" placeholder="Pausa"></label>
    <label class="field"><span class="field-lbl">Valor secundario (vacío o — oculta)</span><input id="teRest" class="mono" value="${esc(clean(it.rest))}" placeholder="Ej. 60 s"></label>
   </div>
   <div style="border-top:1px solid var(--border);padding-top:12px">
    <div class="field-lbl" style="margin-bottom:8px">Imagen o GIF en movimiento</div>
    <div id="teMediaStage" class="trn-media-stage">
     ${resolved?`<img src="${esc(resolved)}" alt="Vista previa del movimiento">`:`<div class="trn-media-empty">Sin visual asignado. Sube un GIF/imagen, pega una URL o elige una animación abajo.</div>`}
    </div>
    <div class="trn-media-tools">
     <label class="btn-s" style="cursor:pointer">${IC.img}<span>Subir GIF o imagen</span><input type="file" accept="image/gif,image/webp,image/png,image/jpeg,image/svg+xml" data-c="trnItemFile" style="display:none"></label>
     <button type="button" class="btn-s" data-a="trnItemAutoMotion">Auto-detectar movimiento</button>
     <button type="button" class="btn-s danger" data-a="trnItemClearMedia">Quitar visual</button>
    </div>
    <p id="teMediaNote" class="trn-media-note">${curMedia&&curMedia.startsWith('local-img:')?'GIF guardado localmente en este navegador (se preserva la animación sin exceder el límite de la nube).':'Admite GIF animado, WebP, PNG, JPG, SVG o enlace directo.'}</p>
    <label class="field" style="margin:10px 0 6px"><span class="field-lbl">URL directa de GIF o imagen (opcional)</span><input id="teMediaUrl" data-i="trnItemMediaUrl" value="${esc(urlVal)}" placeholder="https://... o ./assets/motion/wrist-mobility.svg"></label>
    <div class="field-lbl" style="margin-top:8px">Galería de movimientos animados (${TRN_MOTION_CAT.length})</div>
    <div id="teMotionPicker" class="trn-motion-picker">${galleryHtml}</div>
   </div>
  </div><div class="modal-ft">
   <button type="button" class="btn-s" data-a="closeModal">Cancelar</button>
   <button type="button" class="btn" data-a="trnItemSave">Guardar cambios</button>
  </div>`;
 }
 if(m==='viewTrnMedia'){
  const vw=ui.trViewItem||{};
  const found=trnFindItem(cy,vw.pid,vw.iid);
  if(!found)return `${hd('Guía de movimiento')}<div class="modal-bd"><p class="empty">No se encontró este ejercicio.</p></div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Cerrar</button></div>`;
  const {pr,it}=found;
  const resolved=trnResolveMedia(it.media);
  const subTxt=it.sub!==undefined&&it.sub!==null&&String(it.sub).trim()!==''?clean(it.sub):clean(pr.title);
  const rxLbl=clean(it.rxLbl)||'Series / Carga';
  const restLbl=clean(it.restLbl)||'Pausa';
  const hasRest=it.rest&&it.rest!=='—';
  return `${hd(clean(it.n))}<div class="modal-bd">
   ${subTxt?`<p class="sec" style="margin:0 0 10px;font-size:12.5px">${esc(subTxt)}</p>`:''}
   <div class="trn-media-stage is-viewer">
    ${resolved?`<img src="${esc(resolved)}" alt="Demostración de ${esc(clean(it.n))}">`:`<div class="trn-media-empty">Este ejercicio no tiene imagen asignada todavía.</div>`}
   </div>
   <div class="trn-spec-metrics" style="margin-top:12px">
    ${it.rx?`<div class="trn-spec-cell is-primary" style="flex:1;align-items:flex-start"><span class="trn-spec-lbl">${esc(rxLbl)}</span><span class="trn-spec-val">${esc(clean(it.rx))}</span></div>`:''}
    ${hasRest?`<div class="trn-spec-cell" style="flex:1;align-items:flex-start"><span class="trn-spec-lbl">${esc(restLbl)}</span><span class="trn-spec-val">${esc(clean(it.rest))}</span></div>`:''}
   </div>
   ${it.cue?`<p class="trn-ex-cue" style="margin-top:12px;font-size:13px">${esc(clean(it.cue))}</p>`:''}
  </div><div class="modal-ft">
   <button type="button" class="btn-s" data-a="trnItemEdit" data-pid="${esc(pr.id)}" data-iid="${esc(it.id)}">${IC.edit}<span>Editar texto y visual</span></button>
   <button type="button" class="btn" data-a="closeModal">Listo</button>
  </div>`;
 }
 if(m==='setupTrn'){
  const activeDays=Array.isArray(ui.stDays)&&ui.stDays.length?ui.stDays:[1,3,5];
  const dayChips=TRN_DAY_ORDER.map(d=>`<button type="button" class="sg${activeDays.includes(d)?' on':''}" data-a="trnSetupDay" data-d="${d}">${TRN_DAY_SHORT[d]}</button>`).join('');
  return `${hd('Configurar mi plan desde cero')}<div class="modal-bd">
   <p class="sec" style="margin:0 0 12px;font-size:12.5px">Crea una rutina 100% tuya adaptada a tus días, horarios y objetivos. Tus ciclos anteriores no se borran y puedes alternar entre ellos cuando quieras.</p>
   <label class="field"><span class="field-lbl">Nombre de tu plan</span><input id="stName" value="${esc(ui.stDraftName||'')}" placeholder="Ej. Mi Rutina de Fuerza, Entreno en Casa, Plan 10K"></label>
   <label class="field"><span class="field-lbl">Enfoque u objetivo principal</span><input id="stSub" value="${esc(ui.stDraftSub||'')}" placeholder="Ej. Ganar masa muscular, constancia, movilidad o resistencia"></label>
   <div class="grid-3">
    <label class="field"><span class="field-lbl">Punto de partida</span><select id="stPreset">
     <option value="blank"${(!ui.stDraftPreset||ui.stDraftPreset==='blank')?' selected':''}>En blanco (0 ejercicios)</option>
     <option value="strength"${ui.stDraftPreset==='strength'?' selected':''}>Base Fuerza / Gym</option>
     <option value="calisthenics"${ui.stDraftPreset==='calisthenics'?' selected':''}>Base Calistenia</option>
     <option value="endurance"${ui.stDraftPreset==='endurance'?' selected':''}>Base Resistencia / Cardio</option>
     <option value="mobility"${ui.stDraftPreset==='mobility'?' selected':''}>Base Movilidad / Salud</option>
    </select></label>
    <label class="field"><span class="field-lbl">Fecha de inicio</span><input id="stStart" type="date" value="${esc(ui.stDraftStart||today)}"></label>
    <label class="field"><span class="field-lbl">Semanas</span><input id="stWeeks" type="number" min="1" max="52" value="${ui.stDraftWeeks||8}"></label>
   </div>
   <div class="field">
    <span class="field-lbl">¿Qué días entrenas? (los demás quedan como descanso)</span>
    <div class="seg" style="margin-bottom:0">${dayChips}</div>
   </div>
   <div class="field">
    <span class="field-lbl">Bloques diarios que vas a usar</span>
    <div class="row" style="gap:14px;flex-wrap:wrap">
     <label class="row"><input type="checkbox" id="stUseM"${ui.stDraftUseM!==false?' checked':''}><span>Mañana</span></label>
     <label class="row"><input type="checkbox" id="stUseN"${ui.stDraftUseN?' checked':''}><span>Tarde / Noche</span></label>
     <label class="row"><input type="checkbox" id="stUseS"${ui.stDraftUseS?' checked':''}><span>Movilidad / Cierre</span></label>
    </div>
   </div>
   <div class="grid-2">
    <label class="field"><span class="field-lbl">Peso actual (kg)</span><input id="stWeight" type="number" step="0.1" value="${ui.stDraftWeight||70}"></label>
    <label class="field"><span class="field-lbl">Estatura (m)</span><input id="stHeight" type="number" step="0.01" value="${ui.stDraftHeight||1.72}"></label>
   </div>
   <div class="grid-2">
    <label class="field" style="margin:0"><span class="field-lbl">Peso meta (kg)</span><input id="stTarget" type="number" step="0.1" value="${ui.stDraftTarget||70}"></label>
    <label class="field" style="margin:0"><span class="field-lbl">Calorías objetivo (kcal)</span><input id="stKcal" type="number" step="50" value="${ui.stDraftKcal||2200}"></label>
   </div>
  </div><div class="modal-ft">
   <button type="button" class="btn-s" data-a="closeModal">Cancelar</button>
   <button type="button" class="btn" data-a="trnSetupSave">Crear mi plan</button>
  </div>`;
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
  headers:['Día','Bloque mañana','Bloque noche','Movilidad / cierre','Perfil calórico'],
  rows:TRN_DAY_ORDER.map(d=>{const wp=cy.weekPlan.find(x=>x.d===d)||{};return [TRN_DAY_NAMES[d],clean(wp.morning),clean(wp.night),clean(wp.sleep),TRN_NUT_LABELS[wp.nutType]||'']})
 });
 sheets.push({
  name:'Entrenamiento_Macrociclo',
  headers:['Semanas','Fechas','Técnica principal','Bloque complementario','Meta del periodo','Rotación semanal'],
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
 trnHideDone(){ui.trHideDone=!ui.trHideDone;render()},
 trnToggleCompact(){ui.trCompact=!ui.trCompact;render()},
 trnHideGoalsDone(){ui.trHideGoalsDone=!ui.trHideGoalsDone;render()},
 trnDismissBase(){ui.trBaseDismissed=true;render()},
 openTrnSetup(){
  ui.stDays=[1,3,5];
  ui.stDraftName='';ui.stDraftSub='';ui.stDraftPreset='blank';
  ui.stDraftStart=syncToday();ui.stDraftWeeks=8;
  ui.stDraftUseM=true;ui.stDraftUseN=false;ui.stDraftUseS=false;
  ui.stDraftWeight=70;ui.stDraftHeight=1.72;ui.stDraftTarget=70;ui.stDraftKcal=2200;
  openModal('setupTrn');
 },
 trnSetupDay(d){
  if($('#stName'))ui.stDraftName=$('#stName').value;
  if($('#stSub'))ui.stDraftSub=$('#stSub').value;
  if($('#stPreset'))ui.stDraftPreset=$('#stPreset').value;
  if($('#stStart'))ui.stDraftStart=$('#stStart').value;
  if($('#stWeeks'))ui.stDraftWeeks=parseInt($('#stWeeks').value)||8;
  if($('#stUseM'))ui.stDraftUseM=$('#stUseM').checked;
  if($('#stUseN'))ui.stDraftUseN=$('#stUseN').checked;
  if($('#stUseS'))ui.stDraftUseS=$('#stUseS').checked;
  if($('#stWeight'))ui.stDraftWeight=parseFloat($('#stWeight').value)||70;
  if($('#stHeight'))ui.stDraftHeight=parseFloat($('#stHeight').value)||1.72;
  if($('#stTarget'))ui.stDraftTarget=parseFloat($('#stTarget').value)||70;
  if($('#stKcal'))ui.stDraftKcal=parseInt($('#stKcal').value)||2200;
  const n=Number(d.d);
  const cur=Array.isArray(ui.stDays)?ui.stDays.slice():[1,3,5];
  if(cur.includes(n)){if(cur.length>1)ui.stDays=cur.filter(x=>x!==n)}
  else ui.stDays=cur.concat(n);
  renderModal();
 },
 trnSetupSave(){
  const nm=($('#stName')?$('#stName').value:'').trim()||'Mi Plan de Entrenamiento';
  const sub=($('#stSub')?$('#stSub').value:'').trim();
  const preset=($('#stPreset')?$('#stPreset').value:'blank')||'blank';
  const st=($('#stStart')?$('#stStart').value:'')||syncToday();
  const wks=Math.max(1,Math.min(52,parseInt($('#stWeeks')?$('#stWeeks').value:8)||8));
  const useM=$('#stUseM')?$('#stUseM').checked:true;
  const useN=$('#stUseN')?$('#stUseN').checked:false;
  const useS=$('#stUseS')?$('#stUseS').checked:false;
  const wt=parseFloat($('#stWeight')?$('#stWeight').value:70)||70;
  const ht=parseFloat($('#stHeight')?$('#stHeight').value:1.72)||1.72;
  const tg=parseFloat($('#stTarget')?$('#stTarget').value:wt)||wt;
  const kc=Math.max(1200,parseInt($('#stKcal')?$('#stKcal').value:2200)||2200);
  const days=Array.isArray(ui.stDays)&&ui.stDays.length?ui.stDays.slice():[1,3,5];
  const nc=trnBuildFromScratch({name:nm,subtitle:sub,preset,startDate:st,weeks:wks,activeDays:days,useM,useN,useS,wt,ht,tg,kc});
  const T=TRN();
  T.cycles.push(nc);
  T.activeCycleId=nc.id;
  ui.trv='hoy';
  ui.trd=days[0];
  lg('Entrenamiento: creó plan desde cero '+nc.name);
  mark(1,today);closeModal();render();
  toast('Plan personal creado y activado');
 },
 trnSlotAddEx(d){
  const cy=curTrn(),dayIdx=Number(d.d),slotKey=d.slot;
  const wp=cy.weekPlan.find(x=>x.d===dayIdx);
  if(!wp)return;
  const arrKey=slotKey==='m'?'mProts':(slotKey==='n'?'nProts':'sProts');
  wp[arrKey]=Array.isArray(wp[arrKey])?wp[arrKey]:[];
  let pid=wp[arrKey][0];
  let pr=pid?trnProtById(cy,pid):null;
  if(!pr){
   pid='pr_'+slotKey+'_'+uid().slice(0,5);
   const titleMap={m:'Bloque Mañana',n:'Bloque Noche',s:'Movilidad / Cierre'};
   pr={id:pid,cat:titleMap[slotKey]||'Personalizado',title:titleMap[slotKey]||'Mi bloque',meta:'Personalizado',zones:'',items:[]};
   cy.protocols.push(pr);
   wp[arrKey].push(pid);
   wp.rest=false;
   if(slotKey==='m'&&(!wp.morning||/descanso|libre/i.test(wp.morning)))wp.morning=pr.title;
   if(slotKey==='n'&&(!wp.night||/descanso|libre/i.test(wp.night)))wp.night=pr.title;
   if(slotKey==='s'&&!wp.sleep)wp.sleep=pr.title;
  }
  const newItem={id:'pi'+uid(),n:'Nuevo ejercicio',rx:'3 x 10',rest:'60 s',cue:'',media:'./assets/motion/shoulder-scapula.svg'};
  pr.items.push(newItem);
  mark(1,today);
  render();
  ui.trEdItem={pid:pr.id,iid:newItem.id,media:newItem.media,mediaDisabled:false};
  openModal('editTrnItem');
 },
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
  const prev=d.id?cy.goals.find(g=>g.id===d.id):null;
  const obj={
   id:d.id||'tg'+uid(),
   cat:$('#tgCat')?$('#tgCat').value:'Fuerza',
   title:clean(title),
   dir:$('#tgDir')?$('#tgDir').value:'up',
   base:parseFloat($('#tgBase')?$('#tgBase').value:0)||0,
   cur:parseFloat($('#tgCur')?$('#tgCur').value:0)||0,
   target:parseFloat($('#tgTarget')?$('#tgTarget').value:0)||0,
   unit:clean($('#tgUnit')?$('#tgUnit').value:''),
   horizon:clean($('#tgHor')?$('#tgHor').value:'Próximo ciclo'),
   status:$('#tgSt')?$('#tgSt').value:'En curso',
   notes:clean($('#tgNotes')?$('#tgNotes').value:''),
   media:prev&&prev.media?prev.media:''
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
 trnMediaView(d){
  ui.trViewItem={pid:d.pid,iid:d.iid};
  openModal('viewTrnMedia');
 },
 trnItemEdit(d){
  const found=trnFindItem(curTrn(),d.pid,d.iid);
  if(!found){toast('Ejercicio no encontrado');return}
  ui.trEdItem={pid:found.pr.id,iid:found.it.id,media:found.it.media||'',mediaDisabled:!!found.it.mediaDisabled};
  openModal('editTrnItem');
 },
 trnItemPickMotion(d){
  if(!ui.trEdItem)return;
  ui.trEdItem.media=d.file||'';
  ui.trEdItem.mediaDisabled=false;
  trnSyncEditorPreview(ui.trEdItem.media,'Animación de la galería seleccionada.');
 },
 trnItemAutoMotion(){
  if(!ui.trEdItem)return;
  const found=trnFindItem(curTrn(),ui.trEdItem.pid,ui.trEdItem.iid);
  const title=($('#teN')?$('#teN').value:(found?found.it.n:''))||'';
  const cue=($('#teCue')?$('#teCue').value:(found?found.it.cue:''))||'';
  const suggested=trnSuggestMotion(title,found?found.pr.title:'',found?found.pr.cat:'',cue);
  ui.trEdItem.media=suggested;
  ui.trEdItem.mediaDisabled=false;
  trnSyncEditorPreview(suggested,'Movimiento detectado automáticamente según el ejercicio.');
 },
 trnItemClearMedia(){
  if(!ui.trEdItem)return;
  ui.trEdItem.media='';
  ui.trEdItem.mediaDisabled=true;
  trnSyncEditorPreview('','Visual eliminado. Guarda para confirmar.');
 },
 trnItemSave(){
  if(!ui.trEdItem)return;
  const found=trnFindItem(curTrn(),ui.trEdItem.pid,ui.trEdItem.iid);
  if(!found){closeModal();return}
  const nVal=($('#teN')?$('#teN').value:'').trim();
  if(!nVal){toast('Escribe un título para el ejercicio');return}
  const subVal=($('#teSub')?$('#teSub').value:'').trim();
  const cueVal=($('#teCue')?$('#teCue').value:'').trim();
  const rxLblVal=($('#teRxLbl')?$('#teRxLbl').value:'').trim();
  const rxVal=($('#teRx')?$('#teRx').value:'').trim();
  const restLblVal=($('#teRestLbl')?$('#teRestLbl').value:'').trim();
  const restVal=($('#teRest')?$('#teRest').value:'').trim();
  const urlInp=($('#teMediaUrl')?$('#teMediaUrl').value:'').trim();
  let mediaVal=ui.trEdItem.media||'';
  if(urlInp&&urlInp!==mediaVal&&!mediaVal.startsWith('data:')&&!mediaVal.startsWith('local-img:')){
   mediaVal=urlInp;
  }
  const it=found.it;
  it.n=clean(nVal);
  it.sub=clean(subVal);
  it.cue=clean(cueVal);
  it.rxLbl=clean(rxLblVal)||'Series / Carga';
  it.rx=clean(rxVal);
  it.restLbl=clean(restLblVal)||'Pausa';
  it.rest=clean(restVal)||'—';
  it.media=mediaVal;
  it.mediaDisabled=!mediaVal;
  lg('Entrenamiento: editó ejercicio '+it.n);
  mark(1,today);
  closeModal();
  render();
  toast('Ejercicio actualizado');
 },
 trnHydrateAll(){
  const cy=curTrn();
  const count=trnHydrateCycleMotion(cy,true);
  mark(1,today);
  render();
  toast(count>0?('Visuales asignados a '+count+' ejercicios'):'Todos los ejercicios ya tienen guía visual');
 },
 trnPIAdd(d){
  const pr=curTrn().protocols.find(p=>p.id===d.pid);if(!pr)return;
  const item={id:'pi'+uid(),n:'Nuevo ejercicio',rx:'3 x 10',rest:'60 s',cue:''};
  item.media=trnSuggestMotion(item.n,pr.title,pr.cat,item.cue);
  pr.items.push(item);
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
  const item={id:'pi'+uid(),n:'Ejercicio 1',rx:'3 x 10',rest:'60 s',cue:'',media:'./assets/motion/shoulder-scapula.svg'};
  cy.protocols.push({id,cat:'Personalizado',title:'Nuevo protocolo',meta:'Duración y días',zones:'Enfoque técnico',items:[item]});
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

function trnSyncEditorPreview(mediaVal,noteTxt){
 const stage=$('#teMediaStage');
 const resolved=trnResolveMedia(mediaVal);
 if(stage){
  stage.innerHTML=resolved?`<img src="${esc(resolved)}" alt="Vista previa del movimiento">`:`<div class="trn-media-empty">Sin visual asignado. Sube un GIF/imagen, pega una URL o elige una animación abajo.</div>`;
 }
 const urlEl=$('#teMediaUrl');
 if(urlEl&&document.activeElement!==urlEl){
  urlEl.value=(mediaVal&&!mediaVal.startsWith('data:')&&!mediaVal.startsWith('local-img:'))?mediaVal:'';
 }
 const noteEl=$('#teMediaNote');
 if(noteEl&&noteTxt)noteEl.textContent=noteTxt;
 const picker=$('#teMotionPicker');
 if(picker){
  picker.querySelectorAll('.trn-motion-opt').forEach(btn=>{
   btn.classList.toggle('on',btn.dataset.file===mediaVal);
  });
 }
}

const TRN_C={
 trnCycleSel(v){TRN().activeCycleId=v;mark(1,today);render()},
 trnWeekSel(v){curTrn().manualWeek=parseInt(v)||0;mark(1,today);render()},
 trnGoalSt(v,d){const g=curTrn().goals.find(x=>x.id===d.id);if(!g)return;g.status=v;lg('Entrenamiento: objetivo '+clean(g.title)+' → '+v);mark(1,today);render()},
 trnWkNut(v,d){const wp=curTrn().weekPlan.find(x=>x.d===Number(d.d));if(wp){wp.nutType=v;mark(1,today)}},
 trnWkRest(v,d,el){const wp=curTrn().weekPlan.find(x=>x.d===Number(d.d));if(wp){wp.rest=el.checked;mark(1,today)}},
 trnItemFile(v,d,el){
  const f=el&&el.files&&el.files[0];
  if(!f||!ui.trEdItem)return;
  if(!/^image\//i.test(f.type||'')){toast('Selecciona una imagen o GIF válido');el.value='';return}
  if(f.size>2.5*1024*1024){toast('El archivo supera 2.5 MB. Usa un GIF más ligero o pega su URL.');el.value='';return}
  const applyDataUrl=dataUrl=>{
   if(!ui.trEdItem)return;
   if(dataUrl.length<=145000){
    ui.trEdItem.media=dataUrl;
    ui.trEdItem.mediaDisabled=false;
    trnSyncEditorPreview(dataUrl,'Archivo cargado y listo para sincronizar en tu cuenta.');
   }else{
    S.core.imgs=S.core.imgs||{};
    const imgKey='trn_'+ui.trEdItem.iid+'_'+Date.now().toString(36);
    S.core.imgs[imgKey]=dataUrl;
    ui.trEdItem.media='local-img:'+imgKey;
    ui.trEdItem.mediaDisabled=false;
    trnSyncEditorPreview(ui.trEdItem.media,'GIF cargado con animación intacta (guardado en este navegador por su tamaño).');
   }
  };
  const keepAnimated=/image\/(gif|webp|svg\+xml)/i.test(f.type||'');
  if(keepAnimated){
   const r=new FileReader();
   r.onload=()=>{if(typeof r.result==='string')applyDataUrl(r.result)};
   r.readAsDataURL(f);
  }else{
   const r=new FileReader();
   r.onload=()=>{
    const im=new Image();
    im.onload=()=>{
     const s=Math.min(1,640/Math.max(im.width||1,im.height||1));
     const c=document.createElement('canvas');
     c.width=Math.max(1,Math.round(im.width*s));
     c.height=Math.max(1,Math.round(im.height*s));
     c.getContext('2d').drawImage(im,0,0,c.width,c.height);
     applyDataUrl(c.toDataURL('image/jpeg',0.78));
    };
    im.onerror=()=>{if(typeof r.result==='string')applyDataUrl(r.result)};
    im.src=r.result;
   };
   r.readAsDataURL(f);
  }
  el.value='';
 }
};

const TRN_I={
 trnNote(v){trnDayLog(syncToday()).note=v;mark(0,today)},
 trnItemMediaUrl(v){
  if(!ui.trEdItem)return;
  const val=String(v||'').trim();
  ui.trEdItem.media=val;
  ui.trEdItem.mediaDisabled=!val;
  trnSyncEditorPreview(val,val?'Vista previa cargada desde URL.':'Sin visual asignado.');
 },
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
 trnPI(v,d){const pr=curTrn().protocols.find(p=>p.id===d.pid);if(pr&&pr.items[+d.n]){pr.items[+d.n][d.f]=v;mark(1,today)}},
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
