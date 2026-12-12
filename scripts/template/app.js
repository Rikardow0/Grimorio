'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hm=(d=new Date())=>pad(d.getHours())+':'+pad(d.getMinutes());
const mins=t=>{const p=t.split(':');return +p[0]*60+ +p[1]};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const hrsOf=e=>e.bed&&e.wake?((mins(e.wake)-mins(e.bed)+1440)%1440)/60:0;
const fmt=(d,o)=>d.toLocaleDateString('es',o);

/* Sanitización estricta: cero emojis en interfaz incluso con datos previos en localStorage */
const EMOJI_RE=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;
const SIG_MAP=[
 [/\u2582\u2584\u2586\u2588\s*\(4\s*-\s*Crítico\)/gi,'N4 · Crítico'],
 [/\u2582\u2584\u2586\s*\(3\s*-\s*Alto\)/gi,'N3 · Alto'],
 [/\u2582\u2584\s*\(2\s*-\s*Medio\)/gi,'N2 · Medio'],
 [/\u2582\s*\(1\s*-\s*Bajo\)/gi,'N1 · Bajo'],
 [/\u2605{4}\s*\(A\s*-\s*Primaria\/Verificada\)/gi,'Nivel A · Primaria/Verificada'],
 [/\u2605{3}\u2606\s*\(B\s*-\s*Medio Riguroso\)/gi,'Nivel B · Medio Riguroso'],
 [/\u2605{2}\u2606{2}\s*\(C\s*-\s*Contrastar sesgo\)/gi,'Nivel C · Contrastar sesgo'],
 [/\u2605\u2606{3}\s*\(D\s*-\s*Opinión\/Ruido\)/gi,'Nivel D · Opinión/Ruido'],
 [/\u25AA{4}\s*\(4\s*-\s*Ley propia\)/gi,'4/4 · Ley propia'],
 [/\u25AA{3}\u25AB\s*\(3\s*-\s*Sólida\)/gi,'3/4 · Sólida'],
 [/\u25AA{2}\u25AB{2}\s*\(2\s*-\s*En prueba\)/gi,'2/4 · En prueba'],
 [/\u25AA\u25AB{3}\s*\(1\s*-\s*Hipótesis\)/gi,'1/4 · Hipótesis']
];
function clean(v){
 if(v==null)return '';
 let s=String(v);
 for(let i=0;i<SIG_MAP.length;i++)s=s.replace(SIG_MAP[i][0],SIG_MAP[i][1]);
 return s.replace(EMOJI_RE,'').replace(/[\u2582\u2584\u2586\u2588\u2605\u2606\u25AA\u25AB]/g,'').replace(/\s{2,}/g,' ').trim();
}
function cleanDeep(o){
 if(typeof o==='string')return clean(o);
 if(Array.isArray(o))return o.map(cleanDeep);
 if(o&&typeof o==='object'){
  const r={};
  Object.keys(o).forEach(k=>{r[k]=cleanDeep(o[k])});
  return r;
 }
 return o;
}
function stTone(raw){
 const s=clean(raw).toLowerCase();
 if(!s)return 'idle';
 if(/completad|dominad|consolidad|cumplid|validad|inmunizad|aplicad|escuchad|vist|exacto|cubierto|lista|listo|\bok\b/.test(s))return 'done';
 if(/leyendo|activ|entrenamiento|digest|prueba|calibrando|subi|programad|nuevo|implementando|escuchando/.test(s))return 'active';
 if(/ajustar|justo|reprogramad|pendiente|espera|control/.test(s))return 'warn';
 if(/pausad|descartad|abandonad|sobrecargad|no cumplido|refutad|virus/.test(s))return 'danger';
 return 'idle';
}
const stBadge=raw=>{const t=clean(raw)||'Por Empezar';return `<span class="st-txt st-${stTone(t)}">${esc(t)}</span>`};

/* Iconografía SVG de trazo fino (stroke-width 1.5) */
const svg=(d,sz=16)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={
 panel:svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',17),
 db:svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',17),
 plan:svg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',17),
 today:svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',17),
 rut:svg('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',17),
 his:svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',17),
 lib:svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',17),
 lyr:svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',17),
 chev:svg('<polyline points="6 9 12 15 18 9"/>',15),
 plus:svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',15),
 x:svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',14),
 check:svg('<polyline points="20 6 9 17 4 12"/>',14),
 star:svg('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',15),
 starOn:svg('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor"/>',15),
 sliders:svg('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',15),
 search:svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',15),
 target:svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',15),
 layers:svg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',15),
 cpu:svg('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',15),
 file:svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',15),
 activity:svg('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',15),
 compass:svg('<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',15),
 moon:svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',14),
 left:svg('<polyline points="15 18 9 12 15 6"/>',15),
 right:svg('<polyline points="9 18 15 12 9 6"/>',15),
 img:svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',15),
 menu:svg('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',17),
 arrowRight:svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',15),
 arrowLeft:svg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',15),
 edit:svg('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',14),
 fx:svg('<path d="M9 19c1.5 0 2.2-1 2.6-3.2L13 8.2C13.4 6 14.2 5 15.8 5c.7 0 1.2.2 1.6.5"/><line x1="9" y1="11" x2="16" y2="11"/>',14),
 users:svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',16),
 logout:svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',16),
 shield:svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',16),
 cloud:svg('<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',16),
 dumbbell:svg('<path d="M6.5 6.5h2v11h-2z"/><path d="M15.5 6.5h2v11h-2z"/><path d="M3.5 9h3v6h-3z"/><path d="M17.5 9h3v6h-3z"/><line x1="8.5" y1="12" x2="15.5" y2="12"/>',17),
 spark:svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3v4"/><path d="M21 5h-4"/><path d="M5 17v4"/><path d="M7 19H3"/>',15),
 bell:svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',16),
 bellOff:svg('<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="1" y1="1" x2="23" y2="23"/>',16),
 download:svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',15),
 smartphone:svg('<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',15)
};
const BOOK_SVG_LG='<svg class="book-logo" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="bk-left"><path d="M12 6.5C10.1 4.9 7.5 4.4 4 4.8v12.8c3.5-.4 6.1.1 8 1.7"/><line x1="6.6" y1="8.8" x2="9.4" y2="9.3" stroke-width="1.3" opacity="0.7"/><line x1="6.6" y1="12.2" x2="9.4" y2="12.7" stroke-width="1.3" opacity="0.7"/></g><g class="bk-right"><path d="M12 6.5c1.9-1.6 4.5-2.1 8-1.7v12.8c-3.5-.4-6.1.1-8 1.7"/><line x1="14.6" y1="9.3" x2="17.4" y2="8.8" stroke-width="1.3" opacity="0.7"/><line x1="14.6" y1="12.7" x2="17.4" y2="12.2" stroke-width="1.3" opacity="0.7"/></g><path class="bk-page" d="M12 6.5c1.6-1.3 3.7-1.7 6.5-1.5v11.6c-2.8-.2-4.9.2-6.5 1.5z" fill="currentColor" fill-opacity="0.22"/><line class="bk-spine" x1="12" y1="6.5" x2="12" y2="19.3"/></svg>';
const GOOGLE_SVG='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.25a12 12 0 0 0 0 10.74l4-3.1z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1c.95-2.85 3.61-4.97 6.75-4.97z"/></svg>';

/* Clústeres Semánticos (Ley de Hick) */
const NAV_CLUSTERS=[
 {
  id:'est',
  label:'Estrategia y Análisis',
  items:[
   {id:'pan',tab:'pan',mv:'pan',label:'Panel del periodo',icon:'panel'},
   {id:'dat',tab:'pan',mv:'dat',label:'Base de datos',icon:'db'},
   {id:'plan',tab:'pan',mv:'sel',label:'Planeación mensual',icon:'plan'}
  ]
 },
 {
  id:'ops',
  label:'Operación Diaria',
  items:[
   {id:'hoy',tab:'hoy',mv:'',label:'Registro de hoy',icon:'today'},
   {id:'trn',tab:'trn',mv:'',label:'Entrenamiento',icon:'dumbbell'},
   {id:'rut',tab:'rut',mv:'',label:'Rutinas y métodos',icon:'rut'},
   {id:'his',tab:'his',mv:'',label:'Historial',icon:'his'}
  ]
 },
 {
  id:'con',
  label:'Conocimiento y Creación',
  items:[
   {id:'lib',tab:'lib',mv:'',label:'Biblioteca',icon:'lib'},
   {id:'lyr',tab:'lyr',mv:'',label:'Estudio lírico',icon:'lyr'}
  ]
 }
];

const TYPES={libros:['Libros','páginas'],audiolibros:['Audiolibros','minutos'],series:['Series','episodios'],mangas:['Mangas','capítulos'],anime:['Anime','episodios']};
const DN=['D','L','M','X','J','V','S'],WK=[1,2,3,4,5,6,0];
const dflt=()=>({core:{
 hab:[{id:'h1',n:'Hidratación diaria'},{id:'h2',n:'Lectura o estudio'},{id:'h3',n:'Actividad física'},{id:'h4',n:'Descanso oportuno'}],
 con:[{id:'c1',n:'Vasos de agua'},{id:'c2',n:'Bloques de foco'},{id:'c3',n:'Pausas activas'}],
 rut:[{id:'r1',n:'Bloque de enfoque',t:'08:30',d:[1,2,3,4,5]},{id:'r2',n:'Ejercicio',t:'18:00',d:[1,3,5]}],
 med:{libros:[],audiolibros:[],series:[],mangas:[],anime:[]},lyr:[],pend:0},days:{}});

let S=dflt(),col=null,today=key(),tt;
const ui={
 tab:'pan',mv:'pan',sbCol:false,sbOpen:false,
 rc:'',rl:15,mt:'libros',edit:false,rd:[0,1,2,3,4,5,6],ly:null,cf:'',
 rn:'',rt:'08:00',xo:null,xe:false,td:'',ts:'',tf:'',tl:30,tc:false,to:'',
 datOpen:'',datGrp:'',datSort:{k:'',dir:1},datRow:'',
 vo:null,ve:false,ro:null,re:false,q:'',fg:'',fs:'',ff:'',lim:30,mm:'',
 pk:'',pq:'',pl:'',modal:null,openAcc:{},
 libHideDone:false,xHideDone:false,
 trv:'hoy',trd:null,trgF:'',trgId:'',trEdDay:null,trEdP:'',
 trHideDone:false,trHideGoalsDone:false,trCompact:false,trBaseDismissed:false,
 stDays:[1,3,5],refEdit:null,refView:null,
 ntfDays:[1,2,3,4,5,6,0],ntfDraftTitle:'',ntfDraftBody:'',ntfDraftTime:'09:00',ntfDraftTab:'hoy'
};
const aiFill={
 busy:false,
 fileName:'',
 fileSize:0,
 fileBase64:'',
 rawText:'',
 target:'auto',
 instructions:'',
 err:'',
 meta:null,
 result:null,
 sel:{tablas:true,biblioteca:true,entrenamiento:true,habitos:true}
};
const dirty={core:false,days:{}},alerted={},last={};

/* __NOTIF_CORE_PLACEHOLDER__ */
/* __SEEDS_PLACEHOLDER__ */

const ESTADOS=['Por Empezar','Leyendo','Completado','Pausado'];
const SENAL=['N1 · Bajo','N2 · Medio','N3 · Alto','N4 · Crítico'];
const GRP={cursos:'Cursos',curso_filtro:'Cursos',clases:'Cursos',sesiones:'Cursos',habilidades:'Habilidades',hab_criterios:'Habilidades',evidencias:'Habilidades',habitos:'Hábitos',costumbres:'Hábitos',arquitectura:'Hábitos',control:'Hábitos',energia:'Hábitos',criterios:'Criterios',evol_semanal:'Criterios',evol_mensual:'Criterios'};

function ensureSeed(){
 const C=S.core;
 INVD();EXP();TRN();
 if(!C.mes||!C.mes.cfg)C.mes=JSON.parse(JSON.stringify(SEED.mes));
 if(!C.gen)C.gen=JSON.parse(JSON.stringify(SEED.gen));
 if(!C.imgs)C.imgs={};
 if(!C.tbl){C.tbl=JSON.parse(JSON.stringify(SEED2));mark(1)}
 mergeSeed3();mergeSeed4();mergeSeed5();
 if(!C.seeded){
  const have=new Set(C.med.libros.map(i=>i.t.toLowerCase()));
  SEED.libros.forEach(b=>{if(!have.has(b.t.toLowerCase()))C.med.libros.push({id:'g'+b.o,t:b.t,tot:b.n,done:b.d,at:0,x:{o:b.o,f:b.f,a:b.a,p:b.p,g:b.g,s:b.s,pdf:b.pdf,j:b.j}})});
  C.seeded=1;mark(1);
 }
 if(!C.cleanV1){
  const imgs=C.imgs;
  S.core=cleanDeep(S.core);
  S.core.imgs=imgs;
  S.core.cleanV1=1;
  mark(1);
 }
}
const allMed=()=>Object.keys(S.core.med).reduce((a,k)=>a.concat(S.core.med[k]),[]);
const findMed=id=>allMed().find(i=>i.id===id);

function mergeSeed5(){
 const C=S.core;if(C.seeded5)return;
 const B=C.tbl.tb,ord=C.tbl.ord,cl=o=>JSON.parse(JSON.stringify(o));
 Object.keys(SEED5.tb).forEach(k=>{if(!B[k]){B[k]=cl(SEED5.tb[k]);ord.push(k)}});
 ['audiolibros','anime'].forEach(tp=>{
  const have=new Set(C.med[tp].map(i=>i.t.toLowerCase()));
  SEED5.med[tp].forEach((b,n)=>{if(!have.has(b.t.toLowerCase()))C.med[tp].push({id:tp[0]+'q'+(n+1)+uid().slice(0,3),t:b.t,tot:b.tot,done:b.done,at:0,x:cl(b.x)})});
 });
 C.seeded5=1;mark(1);
}
function mergeSeed4(){
 const C=S.core;if(C.seeded4)return;
 const B=C.tbl.tb,ord=C.tbl.ord,cl=o=>JSON.parse(JSON.stringify(o));
 Object.keys(SEED4.tb).forEach(k=>{if(!B[k]){B[k]=cl(SEED4.tb[k]);ord.push(k)}});
 ['series','mangas'].forEach(tp=>{
  const have=new Set(C.med[tp].map(i=>i.t.toLowerCase()));
  SEED4.med[tp].forEach((b,n)=>{if(!have.has(b.t.toLowerCase()))C.med[tp].push({id:tp[0]+'g'+(n+1)+uid().slice(0,3),t:b.t,tot:b.tot,done:b.done,at:0,x:cl(b.x)})});
 });
 C.seeded4=1;mark(1);
}
function mergeSeed3(){
 const C=S.core,B=C.tbl.tb,ord=C.tbl.ord;
 ord.forEach(k=>{if(B[k]&&!B[k].g)B[k].g=GRP[k]||'Otros'});
 if(C.tbl3)return;
 const cl=o=>JSON.parse(JSON.stringify(o)),nm=(T,r)=>String(r[T.h]||'').toLowerCase().trim();
 Object.keys(SEED3.tb).forEach(k=>{
  const N=SEED3.tb[k];
  if(!B[k]){B[k]=cl(N);ord.push(k);return}
  const T=B[k];
  N.cols.forEach(c=>{const o=T.cols.find(x=>x.k===c.k);if(!o)T.cols.push(cl(c));else if(o.t==='s'&&c.o)o.o=[...new Set((o.o||[]).concat(c.o))]});
  const have={};T.rows.forEach(r=>{have[nm(T,r)]=r});
  N.rows.forEach(r=>{const h=have[nm(N,r)];if(!h)T.rows.push(cl(r));else Object.keys(r).forEach(x=>{if(x!=='id'&&(h[x]===undefined||h[x]===''))h[x]=r[x]})});
 });
 C.tbl3=1;mark(1);
}
function syncToday(){const k=key();if(k!==today){today=k;D(today)}return today}
const GA_ORIGIN='NoMuchedumbre';
const gaQueue=[],gaThrottle={};
function trackGaEvent(name,params){
 try{
  const p=Object.assign({origen:GA_ORIGIN},params||{});
  const sig=name+':'+(p.modulo||'')+':'+(p.accion||'');
  const now=Date.now();
  if(gaThrottle[sig]&&now-gaThrottle[sig]<1200)return;
  gaThrottle[sig]=now;
  if(bridge&&typeof bridge.trackEvent==='function'){bridge.trackEvent(name,p)}
  else if(gaQueue.length<25){gaQueue.push([name,p])}
 }catch(e){}
}
function trackGrimorioLog(msg){
 const txt=String(msg||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 if(!txt)return;
 if(/\b(elimino|borro|quito)\b/.test(txt)&&!/\b(creo|creado|creada|anadio|anadido|anadida|agrego|agregado|actualizo|edito|modifico|guardo)\b/.test(txt))return;
 let modulo='general';
 if(/^entrenamiento\b|^ejercicio\b/.test(txt))modulo='entrenamiento';
 else if(/^libros\b|^audiolibros\b|^series\b|^mangas\b|^anime\b|^biblioteca\b/.test(txt))modulo='biblioteca';
 else if(/^rutina|^habito|^consumo/.test(txt))modulo='rutinas_habitos';
 else if(/^letra|^estudio/.test(txt))modulo='estudio_lirico';
 else if(/^investigacion/.test(txt))modulo='investigacion';
 else if(/^base de datos|^datos\b|^tabla|^fila|^columna/.test(txt))modulo='base_datos';
 else if(/^planeacion|^mes\b|^hito|^panel\b/.test(txt))modulo='planeacion';
 else if(/^rol ia|^asistente ia/.test(txt))modulo='asistente_ia';
 else if(/^perfil/.test(txt))modulo='perfiles';
 const isCreate=/\b(creo|creado|creada|anadio|anadido|anadida|agrego|agregado|agregada|nuevo|nueva|registro|importo|duplico|sello|sellada)\b/.test(txt);
 trackGaEvent(isCreate?'elemento_creado':'elemento_modificado',{modulo,accion:isCreate?'crear':'modificar',origen:GA_ORIGIN});
}
function lg(s,once){
 const tk=syncToday(),e=D(tk),a=e.lg||(e.lg=[]),cs=clean(s),nowTs=Date.now();
 if(cs&&!(once&&a.some(x=>x.s===cs))){a.push({t:nowTs,s:cs});if(a.length>300)a.shift()}
 e.edits=(e.edits||0)+1;e.updatedAt=nowTs;
 if(cs)trackGrimorioLog(cs);
 mark(0,tk);
}

const TCFG={
 libros:{a:'Autor',f:'Fase de meta',p:'Propósito estratégico',j:'Justificación del orden',v:'Leyendo ahora'},
 audiolibros:{a:'Autor o narrador',f:'Capítulo actual',p:'Propósito estratégico',j:'Justificación del orden',v:'Escuchando ahora',ex:[['cu','Estado y cupo',SEED5.cu.audiolibros],['fm','Fase de meta'],['mp','Minuto en que quedé']]},
 series:{a:'Plataforma',f:'Temporada',p:'Sinopsis o motivo',j:'Notas',v:'Viendo ahora',ex:[['cu','Estado y cupo',['Activa (Base: 1)','En reserva (2x)','En banco','Completada','Pausada','Abandonada']],['sn','Señal de interés',SENAL],['du','Duración por episodio (min)'],['mp','Minuto pausado'],['nt','Nota (sobre 10)']]},
 mangas:{a:'Autor',f:'Tomo actual',p:'Arco actual y qué aporta',j:'Notas',v:'Leyendo ahora',ex:[['cu','Estado y cupo',['Activo (Base: 1)','En reserva (2x)','En banco','Completado','Al día (Esperando)','Abandonado']],['pb','Publicación',['En emisión','Finalizado','Hiatus']],['fa','Fuente o app'],['sn','Señal de interés',SENAL],['nt','Nota (sobre 10)']]},
 anime:{a:'Estudio',f:'Arco o temporada',p:'Sinopsis',j:'Guía de relleno y notas',v:'Viendo ahora',ex:[['cu','Estado y cupo',SEED5.cu.anime],['af','Audio o formato',['Subtitulado','Doblado','Película / OVA']],['pl','Plataforma'],['sn','Señal de interés',SENAL],['mp','Minuto pausado'],['nt','Nota (sobre 10)']]}
};
const D=k=>S.days[k]||(S.days[k]={bed:'',wake:'',h:{},c:{},r:{},p:{},l:{},lg:[],edits:0,updatedAt:0});

/* ==================== ACCESO GOOGLE Y PERFILES AISLADOS ==================== */
const ACCENTS={
 violet:['Violeta','#9E87FF'],
 blue:['Azul','#60A5FA'],
 emerald:['Esmeralda','#34D399'],
 amber:['Ámbar','#FBBF24']
};
const AUTH_MODE_KEY='grimorio:authMode';
const LOCAL_PROFILES_KEY='grimorio:local:profiles';
const LOCAL_ACTIVE_KEY='grimorio:local:activeProfile';

const authSt={
 enabled:document.body.hasAttribute('data-auth'),
 status:'loading', /* 'loading' | 'signedOut' | 'local' | 'signedIn' */
 stage:'Verificando sesión de Google…',
 cloudReady:false,
 busy:false,
 slow:false,
 switching:false,
 linkingFromLocal:false,
 domain:null,
 checkingDomain:false,
 user:null,
 pendingUid:'',
 profiles:[],
 activeProfileId:'',
 editingId:'',
 err:''
};
let bridge=null,authSeq=0,authSlowTimer=null,authInitTimer=null,cloudRetryInFlight=false;

function isUnlocked(){
 return !authSt.enabled||authSt.status==='signedIn'||authSt.status==='local';
}
function clearAuthSlow(){
 clearTimeout(authSlowTimer);
 authSlowTimer=null;
 authSt.slow=false;
}
function armAuthSlow(delayMs=3800){
 clearTimeout(authSlowTimer);
 authSt.slow=false;
 authSlowTimer=setTimeout(()=>{
  if(authSt.status==='loading'||authSt.busy){
   authSt.slow=true;
   renderAuthGate();
  }
 },delayMs);
}

function defaultLocalProfiles(){
 return [{id:'principal',ownerId:'local',name:'Principal',tagline:'Guardado en este navegador',accent:'violet'}];
}
function loadLocalProfiles(){
 try{
  const raw=JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY)||'null');
  if(Array.isArray(raw)&&raw.length){
   return raw.filter(p=>p&&p.id&&p.name).map(p=>({
    id:String(p.id),
    ownerId:'local',
    name:clean(String(p.name)).slice(0,60)||'Principal',
    tagline:clean(String(p.tagline||'')).slice(0,140),
    accent:ACCENTS[p.accent]?p.accent:'violet'
   }));
  }
 }catch(e){}
 return defaultLocalProfiles();
}
function saveLocalProfiles(list,activeId){
 try{
  localStorage.setItem(LOCAL_PROFILES_KEY,JSON.stringify(list));
  if(activeId)localStorage.setItem(LOCAL_ACTIVE_KEY,activeId);
 }catch(e){}
}
function makeLocalProfileId(name){
 const slug=clean(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,32);
 return (slug||'perfil')+'-'+uid().slice(-5);
}

function curProfile(){
 return authSt.profiles.find(p=>p.id===authSt.activeProfileId)||authSt.profiles[0]||null;
}
function userInitials(name,email){
 const src=clean(name||email||'G').trim();
 const parts=src.split(/\s+/).filter(Boolean);
 if(parts.length>=2)return (parts[0][0]+parts[1][0]).toUpperCase();
 return src.slice(0,2).toUpperCase()||'G';
}
function storageKey(){
 const pid=authSt.activeProfileId||'principal';
 if(!authSt.enabled)return 'grimorio';
 if(authSt.status==='signedIn'&&authSt.user)return 'grimorio:'+authSt.user.uid+':'+pid;
 if(authSt.status==='local')return 'grimorio:local:'+pid;
 return 'grimorio';
}
function profileScope(){
 if(authSt.status==='signedIn'&&authSt.user&&authSt.activeProfileId){
  return authSt.user.uid+':'+authSt.activeProfileId;
 }
 return 'local:'+(authSt.activeProfileId||'principal');
}
function renderDomainNoticeHtml(){
 if(!(authSt.domain&&authSt.domain.checked&&!authSt.domain.authorized))return '';
 return `<div class="auth-domain-box" role="alert">
  <div class="auth-domain-title">Dominio pendiente de autorizar en Firebase</div>
  <p class="auth-domain-desc">Google bloquea la ventana emergente con <em>“The requested action is invalid”</em> porque este dominio aún no está en la lista permitida:</p>
  <div class="auth-domain-host">
   <code>${esc(authSt.domain.hostname)}</code>
   <button type="button" class="auth-domain-copy" data-a="authCopyHost">Copiar dominio</button>
  </div>
  <ol class="auth-domain-steps">
   <li>Abre Firebase Console en <strong>Authentication → Settings → Authorized domains</strong>.</li>
   <li>Pulsa <strong>Add domain</strong> y pega <code>${esc(authSt.domain.hostname)}</code>.</li>
   <li>Vuelve aquí y pulsa <strong>Reverificar dominio</strong>.</li>
  </ol>
  <div class="auth-domain-actions">
   <a class="auth-domain-link" href="${esc(authSt.domain.consoleUrl)}" target="_blank" rel="noopener noreferrer">Abrir Firebase Auth</a>
   <button type="button" class="auth-cancel-btn" data-a="authRecheckDomain"${authSt.checkingDomain?' disabled':''}>${authSt.checkingDomain?'Verificando…':'Reverificar dominio'}</button>
  </div>
 </div>`;
}

function renderAuthGate(){
 const gate=$('#authGate'),shell=$('#shell');
 if(!gate)return;
 if(isUnlocked()){
  clearAuthSlow();
  clearTimeout(authInitTimer);
  document.body.dataset.auth=authSt.status;
  gate.classList.remove('open');
  gate.innerHTML='';
  if(shell){shell.removeAttribute('aria-hidden');shell.inert=false}
  return;
 }
 document.body.dataset.auth=authSt.status;
 if(shell){shell.setAttribute('aria-hidden','true');shell.inert=true}
 gate.classList.add('open');
 const isLoading=authSt.status==='loading';
 const showCancel=authSt.slow&&(isLoading||authSt.busy);
 const domBox=renderDomainNoticeHtml();
 gate.innerHTML=`<div class="auth-card">
  <div class="auth-head">
   <span class="brand-mark auth-logo" aria-hidden="true">${BOOK_SVG_LG}</span>
   <div>
    <h1 class="auth-title">Grimorio</h1>
    <p class="auth-sub">Sincroniza con Google o guarda localmente en este navegador</p>
   </div>
  </div>
  <p class="auth-copy">Enlaza tu cuenta de Google para sincronizar tus perfiles en PC y celular, o continúa sin cuenta guardando todo directamente en este navegador.</p>
  <div class="auth-feats">
   <div class="auth-feat">${IC.users}<span>Múltiples perfiles independientes en la nube o en tu navegador</span></div>
   <div class="auth-feat">${IC.cloud}<span>Con Google: respaldo y sincronización automática en tiempo real</span></div>
   <div class="auth-feat">${IC.shield}<span>Sin cuenta: acceso inmediato con guardado local persistente</span></div>
  </div>
  ${domBox}
  ${!domBox&&authSt.err?`<div class="auth-err" role="alert">${esc(authSt.err)}</div>`:''}
  ${isLoading?`<div class="auth-loading" role="status"><span class="auth-spin" aria-hidden="true"></span><span>${esc(authSt.stage||'Verificando sesión de Google…')}</span></div>`:`<button type="button" class="google-btn" data-a="authSignIn"${authSt.busy?' disabled':''}>${GOOGLE_SVG}<span>${authSt.busy?'Conectando con Google…':'Continuar con Google'}</span></button>`}
  ${showCancel?`<div class="auth-cancel-row"><button type="button" class="auth-cancel-btn" data-a="authCancel">Cancelar y reintentar</button></div>`:''}
  <div class="auth-or"><span>o bien</span></div>
  <button type="button" class="local-btn" data-a="authLocal">Continuar sin cuenta (guardar en este navegador)</button>
  <p class="auth-note">Podrás enlazar tu cuenta de Google en cualquier momento desde el menú de perfiles sin perder tus datos locales.</p>
 </div>`;
}

function renderProfileWidget(){
 const box=$('#sbProf'),mobBtn=$('#mobProfBtn');
 if(!authSt.enabled||!isUnlocked()){
  if(box)box.innerHTML='';
  if(mobBtn)mobBtn.hidden=true;
  return;
 }
 const pr=curProfile();
 const accColor=(ACCENTS[pr&&pr.accent]||ACCENTS.violet)[1];
 if(authSt.status==='signedIn'&&authSt.user){
  const u=authSt.user;
  const ini=userInitials(u.displayName,u.email);
  const av=u.photoUrl?`<img src="${esc(u.photoUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><span style="display:none">${esc(ini)}</span>`:`<span>${esc(ini)}</span>`;
  const subTxt=authSt.cloudReady?u.email:'Modo local · pendiente de sincronizar';
  if(box){
   box.innerHTML=`<div class="prof-card">
    <button type="button" class="prof-main" data-a="openModal" data-m="profiles" title="Cambiar o gestionar perfiles (${esc(pr?pr.name:'Principal')})">
     <span class="prof-av" aria-hidden="true">${av}<i class="prof-dot" style="background:${accColor}"></i></span>
     <span class="prof-meta">
      <span class="prof-name">${esc(pr?clean(pr.name):'Principal')}</span>
      <span class="prof-mail">${esc(subTxt)}</span>
     </span>
    </button>
    <button type="button" class="ib prof-out" data-a="authSignOut" aria-label="Cerrar sesión de Google" title="Cerrar sesión">${IC.logout}</button>
   </div>`;
  }
  if(mobBtn){
   mobBtn.hidden=false;
   mobBtn.setAttribute('aria-label','Perfil activo: '+(pr?clean(pr.name):'Principal')+'. Toca para gestionar perfiles');
   mobBtn.innerHTML=`<span class="mob-prof-ini">${esc(ini)}</span><i class="prof-dot" style="background:${accColor}"></i>`;
  }
  return;
 }
 /* Modo navegador (sin cuenta de Google) */
 const locIni=userInitials(pr?pr.name:'Local','L');
 if(box){
  box.innerHTML=`<div class="prof-card prof-card-local">
   <button type="button" class="prof-main" data-a="openModal" data-m="profiles" title="Perfiles locales y enlace con Google">
    <span class="prof-av" aria-hidden="true"><span>${esc(locIni)}</span><i class="prof-dot" style="background:${accColor}"></i></span>
    <span class="prof-meta">
     <span class="prof-name">${esc(pr?clean(pr.name):'Principal')}</span>
     <span class="prof-mail">Modo navegador</span>
    </span>
   </button>
   <button type="button" class="prof-link-btn" data-a="authLinkGoogle" title="Enlazar cuenta de Google"${authSt.busy?' disabled':''}>${authSt.busy?'…':'Google'}</button>
  </div>`;
 }
 if(mobBtn){
  mobBtn.hidden=false;
  mobBtn.setAttribute('aria-label','Modo navegador ('+(pr?clean(pr.name):'Principal')+'). Toca para gestionar perfiles o enlazar Google');
  mobBtn.innerHTML=`<span class="mob-prof-ini">${esc(locIni)}</span><i class="prof-dot" style="background:${accColor}"></i>`;
 }
}

/* Persistencia inmediata por día + respaldo local y nube (Firestore por perfil) */
function saveLocal(){
 if(!isUnlocked())return;
 try{localStorage.setItem(storageKey(),JSON.stringify(S))}catch(e){}
}
function mark(core,k){
 if(!isUnlocked())return;
 const tk=k||syncToday(),e=D(tk);
 e.updatedAt=Date.now();
 if(core)dirty.core=true;
 dirty.days[tk]=true;
 saveLocal();
 clearTimeout(mark.t);mark.t=setTimeout(flush,650);
}
async function flush(){
 if(!isUnlocked())return;
 saveLocal();
 if(authSt.enabled&&authSt.status==='signedIn'&&!authSt.cloudReady){
  void AuthFlow.retryCloudSync();
  return;
 }
 if(!authSt.enabled||authSt.status!=='signedIn'||!authSt.cloudReady||!bridge||!authSt.user||!authSt.activeProfileId)return;
 const uidVal=authSt.user.uid,pid=authSt.activeProfileId,sc=profileScope();
 try{
  if(dirty.core){
   dirty.core=false;
   const {med,gen,mes,imgs:omitImgs,tbl,...rest}=S.core;
   const parts={core:rest,med:{med,gen},mes:{mes},tbl:{tbl}};
   for(const k of Object.keys(parts)){
    const sig=JSON.stringify(parts[k]);
    const lk=sc+':'+k;
    if(last[lk]!==sig){
     last[lk]=sig;
     await bridge.saveProfileSection(uidVal,pid,k,parts[k]);
    }
   }
  }
  const dayKeys=Object.keys(dirty.days);
  for(const dk of dayKeys){
   delete dirty.days[dk];
   const payload=S.days[dk];
   if(!payload)continue;
   const sig=JSON.stringify(payload);
   const lk=sc+':d:'+dk;
   if(last[lk]!==sig){
    last[lk]=sig;
    await bridge.saveProfileDay(uidVal,pid,dk,payload);
   }
  }
 }catch(e){
  console.warn('Sync warning:',e);
  if(bridge&&e&&String(e.message||'').toLowerCase().includes('quota')){
   toast('Cuota de Firestore alcanzada; tus cambios se mantienen guardados localmente');
  }
 }
}

function readStoredState(k){
 try{
  const raw=localStorage.getItem(k);
  if(!raw)return null;
  const parsed=JSON.parse(raw);
  if(parsed&&parsed.core&&parsed.days)return parsed;
 }catch(e){}
 return null;
}

function activateLocalProfile(profileId){
 authSt.activeProfileId=profileId;
 saveLocalProfiles(authSt.profiles,profileId);
 dirty.core=false;
 Object.keys(dirty.days).forEach(k=>{delete dirty.days[k]});
 ui.datOpen='';ui.xo=ui.vo=ui.ro=null;ui.ly=null;

 let loaded=readStoredState('grimorio:local:'+profileId);
 if(!loaded&&profileId==='principal'){
  loaded=readStoredState('grimorio');
 }
 S=loaded||dflt();
 D(today);
 ensureSeed();
 saveLocal();
}

async function activateProfile(profileId,opts){
 if(authSt.status==='local'){
  activateLocalProfile(profileId);
  return;
 }
 if(!bridge||!authSt.user)return;
 const localOnly=!!(opts&&opts.localOnly);
 const uidVal=authSt.user.uid;
 authSt.activeProfileId=profileId;
 dirty.core=false;
 Object.keys(dirty.days).forEach(k=>{delete dirty.days[k]});
 ui.datOpen='';ui.xo=ui.vo=ui.ro=null;ui.ly=null;

 let remote={hasRemoteData:false,sections:{},days:{}};
 if(!localOnly){
  try{
   remote=await bridge.loadProfileData(uidVal,profileId);
  }catch(err){
   if(bridge.isRecoverableFirestoreError&&bridge.isRecoverableFirestoreError(err)){
    console.warn('Cloud profile load fallback to local cache:',err);
   }else{
    throw err;
   }
  }
 }
 const localParsed=readStoredState(storageKey());

 if(remote.hasRemoteData){
  const n=dflt();
  const sec=remote.sections||{};
  if(sec.core&&typeof sec.core==='object')Object.assign(n.core,sec.core);
  if(sec.med&&typeof sec.med==='object'){
   if(sec.med.med)n.core.med=sec.med.med;
   if(sec.med.gen)n.core.gen=sec.med.gen;
  }
  if(sec.mes&&typeof sec.mes==='object'&&sec.mes.mes)n.core.mes=sec.mes.mes;
  if(sec.tbl&&typeof sec.tbl==='object'&&sec.tbl.tbl)n.core.tbl=sec.tbl.tbl;
  if(localParsed&&localParsed.core&&localParsed.core.imgs){
   n.core.imgs=localParsed.core.imgs;
  }
  Object.keys(remote.days||{}).forEach(dk=>{n.days[dk]=remote.days[dk]});
  S=n;
  D(today);
  ensureSeed();
  const hydratedCloud=typeof trnHydrateAllCycles==='function'?trnHydrateAllCycles():0;
  const sc=profileScope();
  const {med,gen,mes,imgs:omitImgs,tbl,...rest}=S.core;
  const parts={core:rest,med:{med,gen},mes:{mes},tbl:{tbl}};
  Object.keys(parts).forEach(k=>{last[sc+':'+k]=JSON.stringify(parts[k])});
  Object.keys(S.days).forEach(dk=>{last[sc+':d:'+dk]=JSON.stringify(S.days[dk])});
  dirty.core=hydratedCloud>0;
  if(hydratedCloud>0)delete last[sc+':core'];
  Object.keys(dirty.days).forEach(k=>{delete dirty.days[k]});
  saveLocal();
  if(hydratedCloud>0&&!localOnly&&authSt.cloudReady){
   setTimeout(()=>{void flush()},400);
  }
 }else{
  let migrated=localParsed;
  if(!migrated&&profileId==='principal'){
   migrated=readStoredState('grimorio:local:principal')||readStoredState('grimorio');
  }
  S=migrated||dflt();
  D(today);
  ensureSeed();
  if(typeof trnHydrateAllCycles==='function')trnHydrateAllCycles();
  saveLocal();
  if(!localOnly&&authSt.cloudReady){
   dirty.core=true;
   Object.keys(S.days).forEach(dk=>{dirty.days[dk]=true});
   setTimeout(()=>{void flush()},250);
  }
 }
}

/* ==================== FLUJO ORGANIZADO DE AUTENTICACIÓN Y ENLACE GOOGLE ==================== */
const AuthFlow={
 init(api){
  if(bridge)return;
  bridge=api;
  void AuthFlow.verifyDomain(false);
  clearTimeout(authInitTimer);
  authInitTimer=setTimeout(()=>{
   if(authSt.status==='loading'&&!authSt.user){
    clearAuthSlow();
    if(AuthFlow.prefersLocal()){
     AuthFlow.enterLocalMode(true);
    }else{
     authSt.status='signedOut';
     authSt.busy=false;
     renderAuthGate();
    }
   }
  },6000);
  api.subscribeAuth(user=>{void AuthFlow.handleGoogleUser(user)});
 },

 prefersLocal(){
  try{return localStorage.getItem(AUTH_MODE_KEY)==='local'}catch(e){return false}
 },

 async verifyDomain(forceRefresh){
  if(!bridge||typeof bridge.checkAuthorizedDomain!=='function')return null;
  authSt.checkingDomain=true;
  if(forceRefresh){
   if(!isUnlocked())renderAuthGate();
   if(ui.modal==='profiles')renderModal();
  }
  try{
   const res=await bridge.checkAuthorizedDomain(!!forceRefresh);
   authSt.domain=res;
   if(res&&res.authorized&&authSt.err&&authSt.err.includes('autorizado')){
    authSt.err='';
   }
   return res;
  }finally{
   authSt.checkingDomain=false;
   if(!isUnlocked())renderAuthGate();
   if(ui.modal==='profiles')renderModal();
  }
 },

 enterLocalMode(silent){
  authSeq++;
  clearAuthSlow();
  clearTimeout(authInitTimer);
  authSt.busy=false;
  authSt.linkingFromLocal=false;
  authSt.cloudReady=false;
  authSt.err='';
  authSt.stage='';
  authSt.user=null;
  authSt.pendingUid='';
  authSt.editingId='';
  authSt.status='local';
  try{localStorage.setItem(AUTH_MODE_KEY,'local')}catch(e){}
  const list=loadLocalProfiles();
  let savedActive='principal';
  try{savedActive=localStorage.getItem(LOCAL_ACTIVE_KEY)||list[0].id}catch(e){}
  if(!list.some(p=>p.id===savedActive))savedActive=list[0].id;
  authSt.profiles=list;
  activateLocalProfile(savedActive);
  closeModal();
  renderAuthGate();
  render();
  tick();
  if(!silent)toast('Modo navegador activo · tus datos se guardan localmente');
 },

 showAuthGate(){
  clearTimeout(mark.t);
  saveLocal();
  try{localStorage.removeItem(AUTH_MODE_KEY)}catch(e){}
  authSeq++;
  clearAuthSlow();
  authSt.busy=false;
  authSt.linkingFromLocal=false;
  authSt.cloudReady=false;
  authSt.status='signedOut';
  authSt.stage='';
  authSt.user=null;
  authSt.pendingUid='';
  authSt.editingId='';
  closeModal();
  renderAuthGate();
  renderProfileWidget();
 },

 async startGoogleSignIn(fromLocal){
  if(authSt.busy)return;
  if(!bridge){
   const msg='El módulo de acceso de Google aún se está cargando. Espera un momento o recarga la página.';
   if(fromLocal)toast(msg);
   else{authSt.err=msg;renderAuthGate()}
   return;
  }
  if(authSt.domain&&authSt.domain.checked&&!authSt.domain.authorized){
   const refreshed=await AuthFlow.verifyDomain(true);
   if(refreshed&&refreshed.checked&&!refreshed.authorized){
    if(fromLocal){
     ui.modal='profiles';renderModal();
    }
    toast('Agrega '+refreshed.hostname+' en Firebase Auth → Authorized domains para enlazar Google');
    return;
   }
   toast('Dominio autorizado. Pulsa de nuevo para abrir la ventana de Google.');
   return;
  }
  const seq=authSeq;
  authSt.busy=true;
  authSt.err='';
  authSt.linkingFromLocal=!!fromLocal;
  if(!fromLocal){
   armAuthSlow(4000);
   renderAuthGate();
  }else{
   renderProfileWidget();
   if(ui.modal==='profiles')renderModal();
  }
  try{
   const signedUser=await bridge.signInGoogle();
   authSt.busy=false;
   if(seq!==authSeq)return;
   const targetUser=signedUser||(bridge.getCurrentUser&&bridge.getCurrentUser())||null;
   if(targetUser&&authSt.status!=='signedIn'){
    void AuthFlow.handleGoogleUser(targetUser);
   }else if(!targetUser&&authSt.status!=='signedIn'){
    clearAuthSlow();
    authSt.linkingFromLocal=false;
    if(fromLocal){
     renderProfileWidget();
     if(ui.modal==='profiles')renderModal();
    }else{
     renderAuthGate();
    }
   }
  }catch(err){
   clearAuthSlow();
   authSt.busy=false;
   const msg=bridge.formatAuthError(err);
   if(authSt.status!=='signedIn'){
    if(fromLocal){
     authSt.linkingFromLocal=false;
     renderProfileWidget();
     if(ui.modal==='profiles')renderModal();
     toast(msg);
    }else{
     authSt.status='signedOut';
     authSt.err=msg;
     renderAuthGate();
    }
   }
  }
 },

 async handleGoogleUser(user){
  clearTimeout(authInitTimer);
  if(user&&((authSt.status==='signedIn'&&authSt.user&&authSt.user.uid===user.uid)||(authSt.status==='loading'&&authSt.pendingUid===user.uid))){
   clearAuthSlow();
   authSt.busy=false;
   authSt.linkingFromLocal=false;
   return;
  }
  const seq=++authSeq;
  const wasLocal=authSt.status==='local'||authSt.linkingFromLocal;
  if(!user){
   clearAuthSlow();
   authSt.busy=false;
   authSt.linkingFromLocal=false;
   authSt.cloudReady=false;
   authSt.pendingUid='';
   if(AuthFlow.prefersLocal()){
    AuthFlow.enterLocalMode(true);
    return;
   }
   authSt.status='signedOut';
   authSt.stage='';
   authSt.user=null;
   authSt.profiles=[];
   authSt.activeProfileId='';
   authSt.editingId='';
   S=dflt();
   closeModal();
   renderAuthGate();
   renderProfileWidget();
   return;
  }
  if(wasLocal)saveLocal();
  authSt.pendingUid=user.uid;
  authSt.status='loading';
  authSt.stage='Verificando cuenta y perfiles de Google…';
  authSt.err='';
  armAuthSlow(3800);
  renderAuthGate();
  try{
   let res;
   let localFallback=false;
   try{
    res=await bridge.bootstrapUserAndProfiles(user);
   }catch(err){
    if(bridge.isRecoverableFirestoreError&&bridge.isRecoverableFirestoreError(err)&&bridge.bootstrapLocalFallback){
     console.warn('Firestore bootstrap fallback:',err);
     res=bridge.bootstrapLocalFallback(user);
     localFallback=true;
    }else{
     throw err;
    }
   }
   if(seq!==authSeq)return;
   try{localStorage.removeItem(AUTH_MODE_KEY)}catch(e){}
   authSt.user=res.user;
   authSt.profiles=res.profiles;
   authSt.activeProfileId=res.activeProfileId;
   authSt.cloudReady=!localFallback;
   authSt.stage='Cargando tus datos y perfiles…';
   renderAuthGate();
   authSt.status='signedIn';
   authSt.busy=false;
   authSt.linkingFromLocal=false;
   await activateProfile(res.activeProfileId,{localOnly:localFallback});
   if(seq!==authSeq)return;
   authSt.pendingUid='';
   clearAuthSlow();
   closeModal();
   renderAuthGate();
   render();
   tick();
   if(localFallback){
    toast('Google verificado en modo local; sincronizará con la nube al reconectar');
   }else if(wasLocal){
    toast('Cuenta de Google enlazada: '+res.user.email);
   }
  }catch(err){
   if(seq!==authSeq)return;
   console.error(err);
   clearAuthSlow();
   const msg=bridge.formatAuthError(err);
   authSt.busy=false;
   authSt.linkingFromLocal=false;
   authSt.cloudReady=false;
   authSt.pendingUid='';
   if(wasLocal){
    AuthFlow.enterLocalMode(true);
    toast(msg);
   }else{
    authSt.err=msg;
    authSt.status='signedOut';
    authSt.stage='';
    renderAuthGate();
   }
  }
 },

 async retryCloudSync(){
  if(cloudRetryInFlight||!bridge||authSt.status!=='signedIn'||authSt.cloudReady)return;
  const curUser=bridge.getCurrentUser&&bridge.getCurrentUser();
  if(!curUser)return;
  cloudRetryInFlight=true;
  try{
   const res=await bridge.bootstrapUserAndProfiles(curUser);
   authSt.profiles=res.profiles;
   authSt.cloudReady=true;
   dirty.core=true;
   Object.keys(S.days).forEach(dk=>{dirty.days[dk]=true});
   renderProfileWidget();
   await flush();
   toast('Sincronización con la nube restablecida');
  }catch(e){
   console.warn('Cloud retry deferred:',e);
  }finally{
   cloudRetryInFlight=false;
  }
 },

 cancelPending(){
  const returnToLocal=authSt.linkingFromLocal||AuthFlow.prefersLocal();
  authSeq++;
  clearAuthSlow();
  clearTimeout(authInitTimer);
  authSt.busy=false;
  authSt.linkingFromLocal=false;
  authSt.pendingUid='';
  if(returnToLocal){
   AuthFlow.enterLocalMode(true);
   toast('Conexión con Google cancelada; sigues en modo navegador');
   return;
  }
  authSt.status='signedOut';
  authSt.stage='';
  authSt.err='Conexión cancelada. Si la ventana de Google quedó abierta en segundo plano, ciérrala y vuelve a pulsar Continuar con Google.';
  renderAuthGate();
 },

 async signOut(){
  clearTimeout(mark.t);
  try{
   await flush();
   try{localStorage.removeItem(AUTH_MODE_KEY)}catch(e){}
   if(bridge&&authSt.status==='signedIn'){
    await bridge.signOutGoogle();
   }
   if(authSt.status!=='signedOut'){
    AuthFlow.showAuthGate();
   }
   toast('Sesión cerrada');
  }catch(err){
   toast(bridge?bridge.formatAuthError(err):'No se pudo cerrar sesión');
  }
 }
};

function connectFirebaseBridge(api){
 AuthFlow.init(api);
 if(api&&typeof api.trackEvent==='function'){
  while(gaQueue.length){
   const item=gaQueue.shift();
   if(item)try{api.trackEvent(item[0],item[1])}catch(e){}
  }
 }
}
window.__grimorioOnBridgeReady=connectFirebaseBridge;
window.addEventListener('online',()=>{if(authSt.status==='signedIn'&&!authSt.cloudReady)void AuthFlow.retryCloudSync()});

if(!authSt.enabled){
 try{const o=JSON.parse(localStorage.getItem('grimorio'));if(o&&o.core&&o.days)S=o}catch(e){}
}

/* Utilidades lunares (sin emojis) y métrica lírica */
const MOON_PHASES=['Luna nueva','Creciente','Cuarto creciente','Gibosa creciente','Luna llena','Gibosa menguante','Cuarto menguante','Menguante'];
const moonLabel=()=>{const L=29.530588853,a=(((Date.now()-Date.UTC(2000,0,6,18,14))/864e5)%L+L)%L;return MOON_PHASES[Math.floor(a/L*8+.5)%8]};
const SV='aeiouáéíóúü',ST='aeoáéíóú';
function syl(w){let n=0,p=0;for(const c of w.toLowerCase()){if(!SV.includes(c)){p=0;continue}const s=ST.includes(c)?2:1;if(!p||(p===2&&s===2))n++;p=s}return n}
const rima=w=>(w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[aeiou]/g)||[]).slice(-2).join('');
const hue=s=>'hsl('+(230+[...s].reduce((a,c)=>a+c.charCodeAt(0),0)%75)+' 78% 76%)';
const cur=()=>S.core.lyr.find(x=>x.id===ui.ly);
const has=e=>e.bed||e.wake||Object.keys(e.h).some(k=>e.h[k])||Object.keys(e.c).some(k=>e.c[k])||Object.keys(e.r).some(k=>e.r[k])||Object.keys(e.p).length>0||Object.keys(e.l).length>0||(e.lg&&e.lg.length>0)||(e.invs&&e.invs.length>0)||(e.ex&&Object.keys(e.ex).some(L=>e.ex[L].fin||Object.keys(e.ex[L].c).some(i=>e.ex[L].c[i])))||(e.trn&&((e.trn.note&&e.trn.note.trim())||(e.trn.ck&&Object.keys(e.trn.ck).some(k=>e.trn.ck[k]))));

function setDone(it,nv){
 const o=it.done;nv=Math.max(0,Math.round(nv)||0);if(it.tot&&nv>it.tot)nv=it.tot;if(nv===o)return;
 it.done=nv;it.at=Date.now();
 if(it.x&&it.tot&&clean(it.x.s)!=='Pausado')it.x.s=nv>=it.tot?'Completado':nv>0?'Leyendo':clean(it.x.s);
 const e=D(today),p=e.p[it.id]||(e.p[it.id]={t:it.t,k:ui.mt,n:0});p.n+=nv-o;
 lg(TYPES[ui.mt][0]+': '+it.t+' '+(nv>o?'+':'')+(nv-o)+' '+TYPES[ui.mt][1]);
 mark(1,today);render();
}

/* Helper de Acordeón con persistencia de estado abierto */
const acc=(id,icon,title,stat,body,desc='')=>`<details class="acc" data-acc="${esc(id)}"${ui.openAcc[id]?' open':''}><summary><span class="acc-l">${icon?`<span class="acc-ico">${IC[icon]||''}</span>`:''}<span class="acc-t">${esc(title)}</span>${desc?`<span class="acc-desc">${esc(desc)}</span>`:''}</span><span class="acc-r">${stat?`<span class="acc-stat">${esc(stat)}</span>`:''}<span class="chev">${IC.chev}</span></span></summary><div class="acc-body">${body}</div></details>`;
const subAcc=(id,title,stat,body)=>`<details class="sub-acc" data-acc="${esc(id)}"${ui.openAcc[id]?' open':''}><summary><span>${esc(title)}</span><span class="acc-r">${stat?`<span class="acc-stat">${esc(stat)}</span>`:''}<span class="chev">${IC.chev}</span></span></summary><div class="sub-body">${body}</div></details>`;

/* Navegación Lateral y Breadcrumbs */
function activeNavKey(){
 if(ui.tab==='pan'){
  if(ui.mv==='dat')return 'dat';
  if(ui.mv==='sel'||ui.mv==='alm'||ui.mv==='fec'||ui.mv==='cfg')return 'plan';
  return 'pan';
 }
 return ui.tab;
}
function renderNav(){
 const ak=activeNavKey();
 $('#sbNav').innerHTML=NAV_CLUSTERS.map(cl=>`<div class="sb-grp"><div class="sb-grp-lbl">${esc(cl.label)}</div>${cl.items.map(it=>`<button type="button" class="sb-btn${ak===it.id?' on':''}" data-a="nav" data-tab="${it.tab}" data-mv="${it.mv}" title="${esc(it.label)}">${IC[it.icon]}<span class="sb-lbl">${esc(it.label)}</span></button>`).join('')}</div>`).join('');
 let clName='Estrategia y Análisis',itName='Panel del periodo';
 NAV_CLUSTERS.forEach(cl=>cl.items.forEach(it=>{if(it.id===ak){clName=cl.label;itName=it.label}}));
 const openTbl=ak==='dat'&&ui.datOpen&&TB()[ui.datOpen]?clean(TB()[ui.datOpen].n):'';
 $('#crumb').innerHTML=`<span class="crumb-cl">${esc(clName)}</span><span class="crumb-sep" aria-hidden="true">/</span><span class="crumb-cur">${esc(openTbl||itName)}</span>`;
 let cta='';
 if(ak==='lib')cta=`<button type="button" class="btn" data-a="openModal" data-m="addMedia">${IC.plus}<span>Añadir título</span></button>`;
 else if(ak==='dat'&&ui.datOpen)cta=`<button type="button" class="btn" data-a="openModal" data-m="addRow">${IC.plus}<span>Nueva fila</span></button>`;
 else if(ak==='dat')cta=`<button type="button" class="btn" data-a="datEnter">${IC.arrowRight}<span>Entrar a tabla</span></button>`;
 else if(ak==='rut'&&!ui.xo&&!ui.vo&&!ui.ro)cta=`<button type="button" class="btn" data-a="openModal" data-m="addRut">${IC.plus}<span>Nueva rutina</span></button>`;
 else if(ak==='trn')cta=`<button type="button" class="btn" data-a="openModal" data-m="addTrnGoal">${IC.plus}<span>Nuevo objetivo</span></button>`;
 else if(ak==='lyr')cta=`<button type="button" class="btn" data-a="lnew">${IC.plus}<span>Nueva letra</span></button>`;
 else if(ak==='hoy')cta=`<button type="button" class="btn-s" data-a="openModal" data-m="editHoy">${IC.sliders}<span>Configurar lista</span></button>`;
 $('#topCta').innerHTML=cta;
 const mn=$('#mobNav');
 if(mn){
  const mobItems=[
   {id:'pan',tab:'pan',mv:'pan',label:'Panel',icon:'panel'},
   {id:'hoy',tab:'hoy',mv:'',label:'Hoy',icon:'today'},
   {id:'trn',tab:'trn',mv:'',label:'Entreno',icon:'dumbbell'},
   {id:'dat',tab:'pan',mv:'dat',label:'Datos',icon:'db'}
  ];
  const inMore=['lib','rut','plan','his','lyr'].includes(ak);
  mn.innerHTML=`<div class="mob-pill">${mobItems.map(it=>`<button type="button" class="mob-tab${ak===it.id?' on':''}" data-a="nav" data-tab="${it.tab}" data-mv="${it.mv}" aria-current="${ak===it.id?'page':'false'}">${IC[it.icon]}<span>${it.label}</span></button>`).join('')}<button type="button" class="mob-tab${inMore?' on':''}" data-a="sbOpen" aria-label="Más módulos">${IC.menu}<span>Más</span></button></div>`;
 }
}

/* ==================== VISTAS ==================== */
const V={};

/* 1. OPERACIÓN DIARIA: HOY */
V.hoy=()=>{
 const e=D(today),c=S.core,h=hrsOf(e);
 const hDone=c.hab.filter(x=>e.h[x.id]).length;
 const cTot=c.con.reduce((s,x)=>s+(e.c[x.id]||0),0);
 const habBtns=c.hab.map(x=>`<button type="button" class="hab-btn${e.h[x.id]?' on':''}" data-a="hab" data-id="${x.id}" aria-pressed="${e.h[x.id]?'true':'false'}"><span>${esc(clean(x.n))}</span><span class="hab-ck">${IC.check}</span></button>`).join('');
 const conRows=c.con.map(x=>`<div class="ct-row"><span>${esc(clean(x.n))}</span><div class="ct-ctrl"><button type="button" class="ib" data-a="cons" data-id="${x.id}" data-d="-1" aria-label="Reducir ${esc(clean(x.n))}">−</button><span class="ct-val">${e.c[x.id]||0}</span><button type="button" class="ib" data-a="cons" data-id="${x.id}" data-d="1" aria-label="Aumentar ${esc(clean(x.n))}">+</button></div></div>`).join('');
 const sleepForm=`<div class="grid-2"><label class="field"><span class="field-lbl">Hora al acostarse</span><input type="time" value="${e.bed}" data-c="bed"></label><label class="field"><span class="field-lbl">Hora al levantarse</span><input type="time" value="${e.wake}" data-c="wake"></label></div>`;
 return `<div class="page-hd"><div><h1>Registro de hoy</h1><p>Captura operativa diaria con enfoque en lo esencial.</p></div></div>
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">Descanso</span><span class="kpi-val">${h?h.toFixed(1)+' h':'—'}</span><span class="kpi-sub">${e.bed&&e.wake?e.bed+' – '+e.wake:(c.pend?'Desde '+hm(new Date(c.pend)):'Sin registrar')}</span></div>
  <div class="kpi"><span class="kpi-lbl">Hábitos</span><span class="kpi-val">${hDone}/${c.hab.length}</span><span class="kpi-sub">${c.hab.length?Math.round(hDone/c.hab.length*100)+'%':'0%'} completado</span></div>
  <div class="kpi"><span class="kpi-lbl">Consumos</span><span class="kpi-val">${cTot}</span><span class="kpi-sub">${c.con.length} categorías</span></div>
 </div>
 <section class="card">
  <div class="card-hd"><h2>Hábitos diarios</h2><span class="mono sec" style="font-size:12px">${hDone}/${c.hab.length}</span></div>
  <div class="hab-grid">${habBtns||'<p class="empty">Sin hábitos definidos. Usa Configurar lista.</p>'}</div>
 </section>
 <section class="card">
  <div class="card-hd"><h2>Control de descanso</h2><span class="mono sec" style="font-size:12px">${h?h.toFixed(1)+' h registradas':'Registro rápido'}</span></div>
  <div class="row"><button type="button" class="btn" data-a="bed">${c.pend?'Durmiendo desde '+hm(new Date(c.pend)):'Me acuesto'}</button><button type="button" class="btn-s" data-a="wake">Me levanto</button></div>
 </section>
 ${acc('hoy-sleep','today','Ajuste manual de horario',e.bed||e.wake?(e.bed||'--:--')+' / '+(e.wake||'--:--'):'Sin horas',sleepForm)}
 ${acc('hoy-cons','activity','Registro de consumos',cTot+' unidades',conRows||'<p class="empty">Sin consumos configurados.</p>')}`;
};

/* 2. CONOCIMIENTO: BIBLIOTECA */
V.lib=()=>{
 const t=ui.mt,C=S.core,L=C.med[t],isB=t==='libros',T=TCFG[t],un=TYPES[t][1],cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const seg=Object.keys(TYPES).map(k=>`<button type="button" class="sg${k===t?' on':''}" data-a="mt" data-t="${k}">${TYPES[k][0]}</button>`).join('');
 const X=i=>i.x||{},sum=(a,f)=>a.reduce((s,i)=>s+(f(i)||0),0);
 const now=L.filter(i=>clean(X(i).s)==='Leyendo');
 const done=L.filter(i=>clean(X(i).s)==='Completado');
 const rd=sum(L,i=>i.done),tot=sum(L,i=>i.tot),gs=[...new Set(L.map(i=>clean(X(i).g)).filter(Boolean))];
 const secMetrics=[
  ['Géneros activos',gs.length],
  [cap(un)+' por terminar (activos)',sum(now,i=>Math.max(0,i.tot-i.done))],
  [cap(un)+' avanzadas',rd],
  [cap(un)+' totales',tot],
  [cap(un)+' restantes',Math.max(0,tot-rd)],
  isB?['Con PDF disponible',L.filter(i=>X(i).pdf).length]:['Pausados',L.filter(i=>clean(X(i).s)==='Pausado').length]
 ];
 const secGrid=`<div class="kpi-strip cols-3" style="margin-bottom:0">${secMetrics.map(k=>`<div class="kpi"><span class="kpi-lbl">${esc(k[0])}</span><span class="kpi-val">${k[1]}</span></div>`).join('')}</div>`;
 const op=(arr,cur)=>arr.map(s=>`<option value="${esc(s)}"${cur===s?' selected':''}>${esc(s)}</option>`).join('');
 const filtersBody=`<div class="grid-3">
  <label class="field" style="margin:0"><span class="field-lbl">Género</span><select data-c="lf" data-w="fg"><option value="">Todos los géneros</option>${op(isB?C.gen.map(g=>clean(g.n)):gs,ui.fg)}</select></label>
  <label class="field" style="margin:0"><span class="field-lbl">Estado</span><select data-c="lf" data-w="fs"><option value="">Todos los estados</option>${ESTADOS.map(s=>`<option value="${esc(s)}"${ui.fs===s?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
  <label class="field" style="margin:0"><span class="field-lbl">${esc(T.f)}</span><select data-c="lf" data-w="ff"><option value="">Todas</option>${op([...new Set(L.map(i=>clean(X(i).f)).filter(Boolean))],ui.ff)}</select></label>
 </div>`;
 const activeFilters=(ui.fg?1:0)+(ui.fs?1:0)+(ui.ff?1:0);
 return `<div class="page-hd"><div><h1>Biblioteca</h1><p>Catálogo dirigido de lectura, audio y medios audiovisuales.</p></div><div class="page-actions"><button type="button" class="btn-s" data-a="openAiFill" data-target="biblioteca">${IC.spark}<span>Rellenar con IA</span></button></div></div>
 <div class="seg">${seg}</div>
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">${TYPES[t][0]}</span><span class="kpi-val">${L.length}</span><span class="kpi-sub">Total en catálogo</span></div>
  <div class="kpi"><span class="kpi-lbl">${esc(T.v)}</span><span class="kpi-val">${now.length}</span><span class="kpi-sub">En progreso activo</span></div>
  <div class="kpi"><span class="kpi-lbl">Completados</span><span class="kpi-val">${done.length}</span><span class="kpi-sub">${L.length?Math.round(done.length/L.length*100)+'%':'0%'} del total</span></div>
 </div>
 ${acc('lib-kpi','his','Métricas detalladas',tot?Math.round(rd/tot*100)+'% avance global':'0%',secGrid)}
 <div class="card" style="padding:14px 16px"><input data-i="lq" placeholder="Buscar por título, ${T.a.toLowerCase()} o notas…" value="${esc(ui.q)}" aria-label="Buscar en biblioteca"></div>
 ${acc('lib-flt','sliders','Filtros avanzados',activeFilters?activeFilters+' activos':'Sin filtros',filtersBody)}
 ${isB?genPanel():''}
 <section class="card"><div id="lst">${libList()}</div></section>`;
};

function isLibDone(item){
 const s=String((item&&item.x&&item.x.s)||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 return s==='completado'||s==='terminado'||s==='finalizado';
}
function resolveAnyMedia(media){
 if(typeof trnResolveMedia==='function')return trnResolveMedia(media);
 const raw=String(media||'').trim();
 if(!raw)return '';
 if(raw.startsWith('local-img:'))return (S&&S.core&&S.core.imgs&&S.core.imgs[raw.slice(10)])||'';
 if(raw.startsWith('./')||raw.startsWith('/')||raw.startsWith('https://')||raw.startsWith('http://')||raw.startsWith('data:image/'))return raw;
 return '';
}

function libList(){
 const t=ui.mt,C=S.core,un=TYPES[t][1],isB=t==='libros',T=TCFG[t],q=(ui.q||'').toLowerCase();
 let L=C.med[t].slice().sort((a,b)=>((a.x&&a.x.o)||0)-((b.x&&b.x.o)||0));
 if(q)L=L.filter(i=>(i.t+' '+(i.x?(i.x.a||'')+' '+(i.x.p||''):'')).toLowerCase().includes(q));
 if(ui.fg)L=L.filter(i=>i.x&&clean(i.x.g)===ui.fg);
 if(ui.fs)L=L.filter(i=>(clean(i.x&&i.x.s)||ESTADOS[0])===ui.fs);
 if(ui.ff)L=L.filter(i=>i.x&&clean(i.x.f)===ui.ff);
 const doneInScope=L.filter(isLibDone).length;
 let hiddenDone=0;
 if(ui.libHideDone){
  const prevLen=L.length;
  L=L.filter(i=>!isLibDone(i));
  hiddenDone=prevLen-L.length;
 }
 const star=t==='libros'||t==='audiolibros',pk=star?(PL(MK()).pick[t==='libros'?'p-libros':'p-audiolibro']||[]):[],n=L.length;
 const gl=[...new Set(C.med[t].map(i=>i.x&&clean(i.x.g)).filter(Boolean))];
 const rows=L.slice(0,ui.lim).map(i=>{
  const x=i.x||{},p=i.tot?Math.min(100,i.done/i.tot*100):0,st=clean(x.s)||ESTADOS[0];
  const imgSrc=resolveAnyMedia(x.img);
  const when=i.at?'Actualizado '+new Date(i.at).toLocaleString('es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Sin avances registrados';
  const fi=(lb,f,v,ta)=>`<label class="field"><span class="field-lbl">${esc(lb)}</span>${ta?`<textarea class="sm" data-i="xf" data-id="${i.id}" data-f="${f}">${esc(clean(v))}</textarea>`:`<input data-i="xf" data-id="${i.id}" data-f="${f}" value="${esc(clean(v))}">`}</label>`;
  const gen=isB?`<div class="grid-2"><label class="field"><span class="field-lbl">Género</span><select data-c="xs" data-id="${i.id}" data-f="g">${C.gen.map(g=>{const gn=clean(g.n);return `<option value="${esc(gn)}"${clean(x.g)===gn?' selected':''}>${esc(gn)}</option>`}).join('')}</select></label><label class="field"><span class="field-lbl">Orden</span><input type="number" data-c="xs" data-id="${i.id}" data-f="o" value="${x.o||0}"></label></div>`:`<label class="field"><span class="field-lbl">Género</span><input list="dg" data-i="xf" data-id="${i.id}" data-f="g" value="${esc(clean(x.g))}"></label>`;
  const imgBtnRow=`<div class="row" style="margin-bottom:10px"><button type="button" class="btn-s" data-a="refImgEdit" data-scope="lib" data-id="${esc(i.id)}">${IC.img}<span>${imgSrc?'Cambiar imagen de referencia':'Añadir imagen de referencia'}</span></button></div>`;
  const det=subAcc('lib-item-'+i.id,'Detalle y edición',when,`${imgBtnRow}${fi(T.a,'a',x.a)}${fi(T.f,'f',x.f)}${fi(T.p,'p',x.p,1)}${fi(T.j,'j',x.j,1)}${gen}${(T.ex||[]).map(e=>e[2]?`<label class="field"><span class="field-lbl">${esc(e[1])}</span><select data-c="xs" data-id="${i.id}" data-f="${e[0]}"><option value=""></option>${e[2].map(o=>{const co=clean(o);return `<option value="${esc(co)}"${clean(x[e[0]])===co?' selected':''}>${esc(co)}</option>`}).join('')}</select></label>`:`<label class="field"><span class="field-lbl">${esc(e[1])}</span><input data-i="xf" data-id="${i.id}" data-f="${e[0]}" value="${esc(clean(x[e[0]]))}"></label>`).join('')}${isB?`<label class="row" style="margin-top:4px"><input type="checkbox" data-c="xs" data-id="${i.id}" data-f="pdf"${x.pdf?' checked':''}><span>Tengo el PDF disponible</span></label>`:''}`);
  const metaParts=[clean(x.a),clean(x.g),x.pdf?'PDF':'',clean(x.cu)].filter(Boolean);
  return `<article class="item-row">
   <div class="lib-row-hd">
    ${imgSrc?`<button type="button" class="ref-thumb is-lib" data-a="refImgView" data-scope="lib" data-id="${esc(i.id)}" aria-label="Ver imagen de ${esc(clean(i.t))}"><img src="${esc(imgSrc)}" alt="Referencia de ${esc(clean(i.t))}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
    <div class="grow" style="min-width:0">
     <div class="row-nowrap" style="justify-content:space-between;align-items:flex-start">
      <div class="grow" style="min-width:0">
       <div class="item-title">${x.o?`<span class="item-num">#${x.o}</span>`:''}${esc(clean(i.t))}</div>
       <div class="meta-line">${stBadge(st)}${metaParts.length?`<span class="meta-sep">·</span>${metaParts.map(m=>`<span>${esc(m)}</span>`).join('<span class="meta-sep">·</span>')}`:''}</div>
      </div>
      <div class="row-nowrap" style="gap:6px">
       <button type="button" class="ib${imgSrc?' on':''}" data-a="refImgEdit" data-scope="lib" data-id="${esc(i.id)}" aria-label="Imagen de referencia para ${esc(clean(i.t))}" title="${imgSrc?'Cambiar imagen de referencia':'Añadir imagen de referencia'}">${IC.img}</button>
       ${star?`<button type="button" class="ib${pk.includes(i.id)?' on':''}" data-a="star" data-id="${i.id}" aria-label="${pk.includes(i.id)?'Quitar del mes':'Escoger para este mes'}" title="Escoger para este mes">${pk.includes(i.id)?IC.starOn:IC.star}</button>`:''}
       <button type="button" class="ib" data-a="del" data-k="med" data-id="${i.id}" aria-label="Borrar ${esc(clean(i.t))}">${IC.x}</button>
      </div>
     </div>
     ${i.tot?`<div class="bar"><i style="width:${p}%"></i></div>`:''}
     <div class="row" style="margin:10px 0 8px">
      <button type="button" class="btn-s mono" data-a="bump" data-id="${i.id}" data-d="-1">-1</button>
      <button type="button" class="btn-s mono" data-a="bump" data-id="${i.id}" data-d="1">+1</button>
      <button type="button" class="btn-s mono" data-a="bump" data-id="${i.id}" data-d="10">+10</button>
      <input class="num-inp" type="number" min="0" value="${i.done}" data-c="set" data-id="${i.id}" aria-label="Avance de ${esc(clean(i.t))}">
      <span class="mono mu" style="font-size:12px">${i.tot?'/ '+i.tot+' ':''}${un}${i.tot?' ('+Math.round(p)+'%)':''}</span>
      <select class="st-sel" data-c="xs" data-id="${i.id}" data-f="s" aria-label="Estado de ${esc(clean(i.t))}" style="margin-left:auto">${ESTADOS.map(s=>`<option value="${esc(s)}"${st===s?' selected':''}>${esc(s)}</option>`).join('')}</select>
     </div>
    </div>
   </div>
   ${det}
  </article>`;
 }).join('')||`<p class="empty">${ui.libHideDone&&hiddenDone>0?'Todos los registros filtrados están completados. Pulsa Mostrar completados para verlos.':'Sin registros que coincidan con el criterio actual.'}</p>`;
 const hideBtnLbl=ui.libHideDone?('Mostrar completados'+(hiddenDone?' ('+hiddenDone+')':'')):('Ocultar completados'+(doneInScope?' ('+doneInScope+')':''));
 return `<datalist id="dg">${gl.map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
 <div class="card-hd" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
  <div class="row" style="gap:10px">
   <h2>Listado</h2>
   <span class="mono mu" style="font-size:12px">${n} ${n===1?'resultado':'resultados'}${hiddenDone?' · '+hiddenDone+' ocultos':''}</span>
  </div>
  <button type="button" class="btn-s${ui.libHideDone?' on':''}" data-a="libHideDone">${esc(hideBtnLbl)}</button>
 </div>
 ${rows}
 ${n>ui.lim?`<button type="button" class="btn-s" data-a="more" style="width:100%;margin-top:12px">Cargar más (${n-ui.lim} restantes)</button>`:''}`;
}

function genPanel(){
 const C=S.core,L=C.med.libros;
 const rows=C.gen.map((g,gi)=>{
  const gn=clean(g.n),b=L.filter(i=>i.x&&clean(i.x.g)===gn),tot=b.reduce((s,i)=>s+(i.tot||0),0),rd=b.reduce((s,i)=>s+(i.done||0),0);
  return `<div class="fd-row"><div class="grid-2" style="margin-bottom:8px"><input data-i="gn" data-n="${gi}" data-f="n" value="${esc(gn)}" aria-label="Nombre de género"><input data-i="gn" data-n="${gi}" data-f="k" value="${esc(clean(g.k))}" aria-label="Tipo de categoría"></div><textarea class="sm" data-i="gn" data-n="${gi}" data-f="e" placeholder="Enfoque estratégico">${esc(clean(g.e))}</textarea><div class="meta-line mono"><span>${b.length} libros</span><span class="meta-sep">·</span><span>${tot} págs.</span><span class="meta-sep">·</span><span>${rd} leídas</span><span class="meta-sep">·</span><span>${Math.max(0,tot-rd)} restantes</span></div></div>`;
 }).join('');
 const body=`${rows}<div class="row" style="margin-top:12px"><input id="ngen" class="grow" placeholder="Nuevo género"><button type="button" class="btn" data-a="gadd">Añadir</button></div>`;
 return acc('lib-gen','layers','Catálogo de géneros',C.gen.length+' categorías',body);
}

/* 3. OPERACIÓN DIARIA: RUTINAS, EJERCICIO Y MÉTODOS DE INVESTIGACIÓN */
const LET=['A','B','C','D'];
const EXD={
 A:[['Empuje tren superior (3 × 10)','Core básico (3 × 15)'],['Movilidad articular (5 min)']],
 B:[['Tracción o espalda (3 × 10)','Estabilidad central (3 × 30 s)'],['Estiramiento tren superior (5 min)']],
 C:[['Tren inferior básico (3 × 12)','Zancadas o estabilidad (3 × 10)'],['Movilidad de cadera (5 min)']],
 D:[['Circuito metabólico ligero (10 min)','Core complementario (2 × 15)'],['Flexibilidad general (8 min)']]
};
const EXP=()=>S.core.ex||(S.core.ex={next:0,plan:LET.reduce((o,L)=>{o[L]={l:EXD[L][0].map((t,i)=>({id:L+'l'+i,t})),r:EXD[L][1].map((t,i)=>({id:L+'r'+i,t}))};return o},{})});
const EX=L=>{const e=D(today);e.ex=e.ex||{};return e.ex[L]||(e.ex[L]={c:{},fin:0})};
const rEx=()=>{let r=S.core.rut.find(x=>x.ex);if(!r){r=S.core.rut.find(x=>/ejercicio/i.test(x.n));if(r)r.ex=1}return r};

const cfgMeta=r=>[r.t?r.t:'',r.dur?r.dur+' min':'',r.rp?r.rp+(r.sr?' × '+r.sr+' series':' rep'):''].filter(Boolean);
const cfgHTML=r=>`<label class="field"><span class="field-lbl">Nombre</span><input data-i="rcf" data-id="${r.id}" data-p="n" value="${esc(clean(r.n))}"></label>
<div class="grid-2"><label class="field"><span class="field-lbl">Hora</span><input type="time" data-i="rcf" data-id="${r.id}" data-p="t" value="${r.t||''}"></label><label class="field"><span class="field-lbl">Tiempo previsto (min)</span><input type="number" min="0" data-i="rcf" data-id="${r.id}" data-p="dur" value="${r.dur||''}" placeholder="30"></label></div>
<div class="seg">${WK.map(d=>`<button type="button" class="sg${r.d.includes(d)?' on':''}" data-a="rdy" data-id="${r.id}" data-d="${d}">${DN[d]}</button>`).join('')}</div>
<label class="row" style="margin-bottom:10px"><input type="checkbox" data-c="rtg" data-id="${r.id}" data-p="rp"${r.rp?' checked':''}><span>Repeticiones (opcional)</span></label>
${r.rp?`<div class="row" style="margin-bottom:10px"><input type="number" min="1" class="num-inp" data-i="rcf" data-id="${r.id}" data-p="rp" value="${r.rp}"><span class="mu">repeticiones</span></div>
<label class="row" style="margin-bottom:10px"><input type="checkbox" data-c="rtg" data-id="${r.id}" data-p="sr"${r.sr?' checked':''}><span>Series</span></label>
${r.sr?`<div class="row"><input type="number" min="1" class="num-inp" data-i="rcf" data-id="${r.id}" data-p="sr" value="${r.sr}"><span class="mu">series</span></div>`:''}`:''}`;

const EX_ROT_META={
 A:{cat:'push',lbl:'Empuje / Base'},
 B:{cat:'pull',lbl:'Tracción / Control'},
 C:{cat:'core',lbl:'Tren inferior'},
 D:{cat:'mob',lbl:'Metabólico / Flex'}
};
function exSplitSpec(raw){
 const s=clean(raw||'').trim();
 const m=/^(.*?)\s*\(([^()]+)\)\s*$/.exec(s);
 if(m&&/\d/.test(m[2]))return {name:m[1].trim(),spec:m[2].trim()};
 return {name:s,spec:''};
}
function xHome(){
 const X=EXP(),L=LET[X.next],st=EX(L),all=X.plan[L].l.concat(X.plan[L].r),n=all.filter(x=>st.c[x.id]).length,fin=LET.filter(l=>EX(l).fin);
 const tiles=LET.map(l=>{
  const m=EX_ROT_META[l]||{cat:'push',lbl:'Rutina'};
  const p=X.plan[l],tot=p.l.length+p.r.length,dn=p.l.concat(p.r).filter(x=>EX(l).c[x.id]).length;
  return `<button type="button" class="ex-rot-tile${l===L?' on':''}" style="--cat-color:var(--cat-${m.cat})" data-a="xopen" data-l="${l}"><strong>Día ${l} · ${m.lbl}</strong><span>${EX(l).fin?'Completado':dn+'/'+tot+' ejercicios'}</span></button>`;
 }).join('');
 const body=`<div class="row" style="justify-content:space-between;margin-bottom:4px"><div><div style="font-weight:600">${fin.length?'Hoy completado: Día '+fin.join(', '):'Rotación actual: Día '+L}</div><div class="mono sec" style="font-size:12px;margin-top:2px">${fin.length?'Próxima sesión: Día '+L:n+'/'+all.length+' ejercicios marcados'}</div></div><button type="button" class="btn" data-a="xopen" data-l="${L}">Abrir Día ${L}</button></div>
 <div class="ex-rot-strip">${tiles}</div>`;
 return acc('rut-ex','activity','Ejercicio · Rotación A / B / C / D',fin.length?'Día '+fin.join(', ')+' listo':'Toca Día '+L,body);
}
function xView(L){
 const X=EXP(),rx=rEx(),P=X.plan[L],st=EX(L),all=P.l.concat(P.r),n=all.filter(x=>st.c[x.id]).length,full=all.length>0&&n===all.length,ed=ui.xe;
 const rotM=EX_ROT_META[L]||{cat:'push',lbl:'Base'};
 const pct=all.length?Math.round((n/all.length)*100):0;
 const col=(s,tt,catKey,catLbl)=>`<section class="trn-bento-card trn-cat-${catKey}">
  <div class="trn-blk-hd" style="margin-bottom:12px;padding-bottom:10px">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${catLbl}</span>
    <h3 class="trn-blk-title" style="font-size:15px">${tt}</h3>
   </div>
   <span class="mono sec" style="font-size:12px">${P[s].filter(x=>st.c[x.id]).length}/${P[s].length}</span>
  </div>
  <div class="trn-ex-list">${P[s].map((x,i)=>{
   if(ed)return `<div class="row-nowrap" style="margin-bottom:4px"><input data-i="xe" data-l="${L}" data-s="${s}" data-n="${i}" value="${esc(clean(x.t))}"><button type="button" class="ib" data-a="refImgEdit" data-scope="ex" data-l="${L}" data-s="${s}" data-n="${i}" aria-label="Imagen de referencia">${IC.img}</button><button type="button" class="ib" data-a="xdel" data-l="${L}" data-s="${s}" data-n="${i}" aria-label="Quitar ejercicio">${IC.x}</button></div>`;
   const sp=exSplitSpec(x.t);
   const on=!!st.c[x.id];
   if(ui.xHideDone&&on)return '';
   const imgSrc=resolveAnyMedia(x.img);
   return `<div class="trn-spec-row${on?' is-done':''}${imgSrc?' has-media':''}">
    <button type="button" class="ck-btn${on?' on':''}" data-a="xck" data-l="${L}" data-id="${x.id}" aria-label="Marcar ${esc(clean(x.t))}">${IC.check}</button>
    ${imgSrc?`<button type="button" class="ref-thumb is-ex" data-a="refImgView" data-scope="ex" data-l="${L}" data-s="${s}" data-n="${i}" aria-label="Ver imagen de ${esc(sp.name)}"><img src="${esc(imgSrc)}" alt="Referencia de ${esc(sp.name)}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
    <div class="trn-spec-body"><div class="trn-ex-title">${esc(sp.name)}</div></div>
    <div class="trn-spec-side">
     ${sp.spec?`<div class="trn-spec-metrics"><div class="trn-spec-cell is-primary"><span class="trn-spec-lbl">Objetivo</span><span class="trn-spec-val">${esc(sp.spec)}</span></div></div>`:''}
     <button type="button" class="trn-ex-edit-btn" data-a="refImgEdit" data-scope="ex" data-l="${L}" data-s="${s}" data-n="${i}" title="Imagen de referencia" aria-label="Imagen para ${esc(sp.name)}">${IC.img}</button>
    </div>
   </div>`;
  }).join('')||(ui.xHideDone?'<div class="trn-block-empty"><span>Ejercicios completados ocultos.</span><button type="button" class="btn-s" data-a="xHideDone">Mostrar</button></div>':'')}</div>
  ${ed?`<button type="button" class="btn-s" data-a="xadd" data-l="${L}" data-s="${s}" style="margin-top:10px">${IC.plus}<span>Añadir ejercicio</span></button>`:''}
 </section>`;
 return `<div class="seg"><button type="button" class="btn-s" data-a="xback">${IC.left}<span>Rutinas</span></button>${LET.map(l=>`<button type="button" class="sg${l===L?' on':''}" data-a="xopen" data-l="${l}">Día ${l}</button>`).join('')}</div>
 <section class="trn-bento-card trn-cat-${rotM.cat}" style="margin-bottom:14px">
  <div class="trn-blk-hd" style="margin-bottom:10px;padding-bottom:10px">
   <div>
    <span class="trn-cat-tag"><i class="trn-cat-swatch" aria-hidden="true"></i>${rotM.lbl}</span>
    <h2 class="trn-blk-title">Ejercicio · Día ${L}</h2>
    ${rx&&!ed?`<div class="meta-line mono" style="margin-top:4px">${cfgMeta(rx).join(' · ')||'Sin configuración horaria'}</div>`:''}
   </div>
   <div class="row-nowrap"><span class="mono" style="font-size:13px;font-weight:600;color:var(--cat-color)">${n}/${all.length} (${pct}%)</span><button type="button" class="btn-s${ui.xHideDone?' on':''}" data-a="xHideDone">${ui.xHideDone?'Mostrar completados':'Ocultar completados'}</button><button type="button" class="btn-s${ed?' on':''}" data-a="xed">${ed?'Listo':'Editar'}</button></div>
  </div>
  <div class="trn-bento-bar" style="margin-bottom:${ed?'14px':'2px'}"><i style="width:${pct}%"></i></div>
  ${rx&&ed?cfgHTML(rx):''}
 </section>
 <div class="ex-bento-grid" style="margin-bottom:14px">${col('l','Ejercicios base',rotM.cat,rotM.lbl)}${col('r','Complemento / técnica','mob','Movilidad y cierre')}</div>
 ${st.fin?`<div class="trn-bento-card trn-cat-mob"><div class="row" style="justify-content:space-between"><div><strong class="st-done">Día ${L} terminado</strong><div class="mono sec" style="font-size:12px;margin-top:2px">Próxima sesión: Día ${LET[X.next]}</div></div><button type="button" class="btn-s" data-a="xre">Reabrir</button></div></div>`:`<button type="button" class="btn" data-a="xfin" data-l="${L}"${full?'':' disabled'} style="width:100%">Terminar Día ${L}</button>`}`;
}
function rView(id){
 const r=S.core.rut.find(x=>x.id===id);if(!r){ui.ro=null;return ''}
 const e=D(today),ns=r.sr||0,sd=(e.rs&&e.rs[id])||0,done=!!e.r[id],ed=ui.re,full=!ns||sd>=ns;
 const tabs=`<div class="seg"><button type="button" class="btn-s" data-a="rback">${IC.left}<span>Rutinas</span></button>${S.core.rut.filter(x=>!x.ex&&!/ejercicio/i.test(x.n)).map(x=>`<button type="button" class="sg${x.id===id?' on':''}" data-a="ropen" data-id="${x.id}">${esc(clean(x.n))}</button>`).join('')}</div>`;
 const meta=cfgMeta(r).concat([WK.filter(d=>r.d.includes(d)).map(d=>DN[d]).join(' ')]);
 const view=`<div class="meta-line mono" style="margin-bottom:14px">${meta.filter(Boolean).join(' · ')}</div>${ns?`<div class="field-lbl" style="margin-bottom:8px">Series de ${r.rp} repeticiones</div><div class="row">${Array.from({length:ns},(_,k)=>`<button type="button" class="ck-btn${k<sd?' on':''}" data-a="rser" data-id="${id}" data-n="${k+1}" aria-label="Serie ${k+1}">${IC.check}</button>`).join('')}</div>`:(r.rp?`<div class="mono mu">${r.rp} repeticiones objetivo</div>`:'<div class="mu" style="font-size:13px">Sin repeticiones ni series definidas. Usa Editar para configurar.</div>')}`;
 return tabs+`<section class="card"><div class="card-hd"><h2>${esc(clean(r.n))}</h2><div class="row-nowrap"><span class="mono mu" style="font-size:12px">${ns?sd+'/'+ns:(done?'1/1':'0/1')}</span><button type="button" class="btn-s${ed?' on':''}" data-a="red">${ed?'Listo':'Editar'}</button></div></div>${ed?cfgHTML(r):view}</section>
 ${done?`<div class="card"><div class="row" style="justify-content:space-between"><strong class="st-done">${esc(clean(r.n))} terminada hoy</strong><button type="button" class="btn-s" data-a="rre" data-id="${id}">Reabrir</button></div></div>`:`<button type="button" class="btn" data-a="rfin" data-id="${id}"${full?'':' disabled'} style="width:100%">Terminar rutina</button>`}`;
}

/* Métodos de Investigación */
const INV0=[
 {t:'Triangulación',w:'Cuando necesitas validar un dato o una afirmación importante antes de decidir.',s:['Reúne 3 fuentes independientes sobre la misma pregunta','Compara dónde coinciden y dónde se contradicen','Pregúntate por qué difieren (sesgo, fecha o método)','Decide qué conclusión resiste a las tres fuentes']},
 {t:'Feynman Inverso',w:'Cuando crees dominar un tema y quieres detectar tus vacíos de comprensión.',s:['Toma una explicación experta o un texto técnico','Reescríbela con palabras simples, como para enseñarla','Marca los puntos donde no puedes simplificar','Vuelve a la fuente solo para cerrar esos vacíos']},
 {t:'Ingeniería Inversa',w:'Cuando quieres entender cómo funciona un producto, sistema o estrategia a partir de su resultado.',s:['Define el resultado final que vas a desarmar','Divídelo en componentes y flujos principales','Deduce la función y el motivo de cada pieza','Reconstruye tu versión y compárala con el original']},
 {t:'Auditoría Forense',w:'Cuando algo no cuadra (cifras, procesos o decisiones) y necesitas evidencia.',s:['Define qué hecho o cifra vas a verificar','Reúne la evidencia primaria con su fecha','Reconstruye la línea de tiempo y busca inconsistencias','Concluye con lo probado y lo que sigue sin probar']},
 {t:'Comparativo PICO',w:'Cuando comparas alternativas y necesitas una pregunta clara y medible.',s:['Define la Población o el contexto (P)','Define la Intervención o alternativa a evaluar (I)','Define la Comparación o punto de referencia (C)','Define el Resultado que medirás (O) y pesa la evidencia']},
 {t:'Socrático 5 Capas',w:'Cuando quieres llegar a la raíz de una idea o decisión cuestionándola por niveles.',s:['Capas 1 y 2: aclara qué significa y en qué evidencia o supuestos se apoya','Capa 3: mira otras perspectivas, ¿quién lo vería distinto?','Capa 4: explora consecuencias, ¿qué pasa si es cierto y si no lo es?','Capa 5: formula la pregunta que todavía no te has hecho']}
];
const INVD=()=>S.core.inv||(S.core.inv={methods:INV0.map((m,i)=>({id:'i'+(i+1),t:m.t,w:m.w,s:m.s.map((x,k)=>({id:'i'+(i+1)+'s'+k,t:x}))}))});
const ivM=id=>INVD().methods.find(m=>m.id===id);
function ivHome(){
 const M=INVD().methods,n=(D(today).invs||[]).length;
 const body=`<div class="row" style="gap:8px">${M.map(m=>`<button type="button" class="btn-s" data-a="ivopen" data-id="${m.id}">${esc(clean(m.t))}</button>`).join('')}<button type="button" class="btn-s on" data-a="ivnew">${IC.plus}<span>Nuevo método</span></button></div>`;
 return acc('rut-inv','compass','Métodos de Investigación',n?n+(n>1?' selladas hoy':' sellada hoy'):M.length+' protocolos',body);
}
function ivView(id){
 const M=ivM(id);if(!M){ui.vo=null;return ''}
 const e=D(today);e.iv=e.iv||{};const st=e.iv[id]||(e.iv[id]={c:{},s:''}),n=M.s.filter(x=>st.c[x.id]).length,tot=M.s.length,ok=tot>0&&n===tot,go=ok&&st.s.trim()!=='';
 const head=`<div class="seg"><button type="button" class="btn-s" data-a="ivback">${IC.left}<span>Volver a Rutinas</span></button></div>`;
 if(ui.ve)return head+`<section class="card"><div class="card-hd"><h2>Editar método</h2><button type="button" class="btn-s on" data-a="ived">Listo</button></div><label class="field"><span class="field-lbl">Título</span><input data-i="ivt" data-id="${id}" data-f="t" value="${esc(clean(M.t))}"></label><label class="field"><span class="field-lbl">Cuándo usarlo</span><textarea class="sm" data-i="ivt" data-id="${id}" data-f="w">${esc(clean(M.w))}</textarea></label><div class="field-lbl" style="margin-bottom:8px">Pasos del protocolo</div>${M.s.map((x,i)=>`<div class="row-nowrap" style="margin-bottom:8px"><input data-i="ivs" data-id="${id}" data-n="${i}" value="${esc(clean(x.t))}"><button type="button" class="ib" data-a="ivdel" data-id="${id}" data-n="${i}" aria-label="Quitar paso">${IC.x}</button></div>`).join('')}<div class="row" style="margin-top:12px"><button type="button" class="btn-s" data-a="ivadd" data-id="${id}">${IC.plus}<span>Añadir paso</span></button><button type="button" class="btn-s danger" data-a="ivrm" data-id="${id}" style="margin-left:auto">Eliminar método</button></div></section>`;
 return head+`<section class="card" id="ivc"><div class="card-hd"><h2>${esc(clean(M.t))}</h2><div class="row-nowrap"><span class="mono mu" id="ivl" style="font-size:12px">Sello ${n}/${tot}</span><button type="button" class="btn-s" data-a="ived">Editar</button></div></div><p class="sec" style="margin:0 0 10px;font-size:13px">${esc(clean(M.w))}</p><div class="sello"><i id="ivb" style="width:${tot?n/tot*100:0}%"></i></div>${M.s.map(x=>`<div class="list-row"><button type="button" class="ck-btn iv${st.c[x.id]?' on':''}" data-a="ivck" data-id="${id}" data-s="${x.id}" aria-label="Marcar paso">${IC.check}</button><span>${esc(clean(x.t))}</span></div>`).join('')}<label class="field" style="margin-top:14px;margin-bottom:0"><span class="field-lbl">Hallazgo o decisión de hoy</span><textarea id="ivsyn" class="sm syn${ok?' ready':''}" data-i="ivsy" data-id="${id}" placeholder="Sintetiza tu conclusión verificada en una frase…">${esc(st.s)}</textarea></label></section><button type="button" id="ivseal" class="btn" data-a="ivseal" data-id="${id}"${go?'':' disabled'} style="width:100%">Sellar investigación</button>`;
}
function ivSync(){
 const M=ivM(ui.vo),st=(D(today).iv||{})[ui.vo],b=$('#ivseal');if(!M||!st||!b)return;
 const go=M.s.length>0&&M.s.every(x=>st.c[x.id])&&st.s.trim()!=='';b.disabled=!go;
}

V.rut=()=>{
 if(ui.xo)return xView(ui.xo);
 if(ui.vo)return ivView(ui.vo);
 if(ui.ro)return rView(ui.ro);
 const wd=new Date().getDay(),e=D(today),now=hm();
 const dueCount=S.core.rut.filter(r=>r.d.includes(wd)).length;
 const doneCount=S.core.rut.filter(r=>r.d.includes(wd)&&e.r[r.id]).length;
 const doneAllCount=S.core.rut.filter(r=>e.r[r.id]).length;
 const listRut=S.core.rut.slice().sort((a,b)=>a.t<b.t?-1:1).filter(r=>!(ui.rutHideDone&&e.r[r.id]));
 const hiddenRut=S.core.rut.length-listRut.length;
 const rows=listRut.map(r=>{
  const on=r.d.includes(wd),dn=e.r[r.id],late=on&&!dn&&r.t<=now;
  const exTag=(r.ex||/ejercicio/i.test(r.n))?'Día '+LET[EXP().next]:'';
  const meta=[r.t,WK.filter(d=>r.d.includes(d)).map(d=>DN[d]).join(' '),exTag,r.dur?r.dur+' min':'',r.rp?r.rp+(r.sr?' × '+r.sr+'s':' rep'):''].filter(Boolean);
  const imgSrc=resolveAnyMedia(r.img);
  return `<div class="list-row${on?'':' off'}">
   <button type="button" class="ck-btn${dn?' on':''}" data-a="rdone" data-id="${r.id}" aria-label="Marcar ${esc(clean(r.n))}">${IC.check}</button>
   ${imgSrc?`<button type="button" class="ref-thumb is-rut" data-a="refImgView" data-scope="rut" data-id="${esc(r.id)}" aria-label="Ver imagen de ${esc(clean(r.n))}"><img src="${esc(imgSrc)}" alt="Referencia de ${esc(clean(r.n))}" loading="lazy"><span class="trn-media-zoom">Ver</span></button>`:''}
   <button type="button" class="grow" data-a="ropen" data-id="${r.id}" style="background:none;border:0;padding:0;text-align:left;cursor:pointer;color:inherit">
    <div style="font-weight:600;font-size:14px">${esc(clean(r.n))}</div>
    <div class="meta-line mono">${meta.join(' · ')}</div>
   </button>
   ${late?'<span class="st-txt st-warn">Pendiente</span>':(!on?'<span class="st-txt st-idle">Hoy no toca</span>':(dn?'<span class="st-txt st-done">Hecha</span>':''))}
   <button type="button" class="ib${imgSrc?' on':''}" data-a="refImgEdit" data-scope="rut" data-id="${esc(r.id)}" aria-label="Imagen de referencia para ${esc(clean(r.n))}" title="Imagen de referencia">${IC.img}</button>
   <button type="button" class="ib" data-a="del" data-k="rut" data-id="${r.id}" aria-label="Borrar ${esc(clean(r.n))}">${IC.x}</button>
  </div>`;
 }).join('');
 const rutHideLbl=ui.rutHideDone?(hiddenRut>0?`Mostrar completadas (${hiddenRut})`:'Mostrar completadas'):(doneAllCount>0?`Ocultar completadas (${doneAllCount})`:'Ocultar completadas');
 return `<div class="page-hd"><div><h1>Rutinas y métodos</h1><p>Ejecución programada, entrenamiento físico y protocolos de análisis.</p></div></div>
 <section class="card">
  <div class="card-hd">
   <h2>Rutinas programadas</h2>
   <div class="row-nowrap" style="gap:8px">
    <span class="mono mu" style="font-size:12px">${doneCount}/${dueCount} hoy</span>
    <button type="button" class="btn-s${ui.rutHideDone?' on':''}" data-a="rutHideDone">${esc(rutHideLbl)}</button>
   </div>
  </div>
  ${rows||(S.core.rut.length?'<p class="empty">Todas las rutinas completadas están ocultas. Pulsa «Mostrar completadas» para verlas.</p>':'<p class="empty">Sin rutinas configuradas. Crea una con Nueva rutina.</p>')}
 </section>
 ${xHome()}
 ${ivHome()}`;
};

/* 4. CONOCIMIENTO Y CREACIÓN: ESTUDIO LÍRICO */
V.lyr=()=>{
 const L=S.core.lyr;let n=cur();if(!n&&L.length){n=L[0];ui.ly=n.id}
 const chips=L.map(x=>`<button type="button" class="sg${x.id===ui.ly?' on':''}" data-a="lsel" data-id="${x.id}">${esc(clean(x.t)||'Sin título')}</button>`).join('');
 const editor=n?`<section class="card">
  <div class="row-nowrap" style="margin-bottom:12px;justify-content:space-between">
   <input data-i="lt" value="${esc(clean(n.t))}" placeholder="Título de la composición" style="font-weight:600;font-size:15px" aria-label="Título de la letra">
   <button type="button" class="btn-s danger" data-a="del" data-k="lyr" data-id="${n.id}">Borrar</button>
  </div>
  <textarea data-i="lb" placeholder="Escribe tus versos línea por línea…" spellcheck="false" style="font-family:var(--mono);font-size:14px">${esc(n.b)}</textarea>
  <div class="meta-line mono" style="margin-top:8px"><span id="lc">0 versos</span></div>
 </section>
 ${acc('lyr-met','activity','Análisis métrico · sílabas y rima','En tiempo real','<div id="met"></div>')}`:`<div class="card"><p class="empty">Aún no hay composiciones. Usa Nueva letra en la barra superior.</p></div>`;
 return `<div class="page-hd"><div><h1>Estudio lírico</h1><p>Espacio aislado para escritura creativa, conteo silábico y rima asonante.</p></div></div>
 ${L.length?`<div class="seg">${chips}</div>`:''}
 ${editor}`;
};

function metrica(){
 const n=cur(),m=$('#met');if(!n)return;
 const ls=n.b.split('\n').filter(l=>l.trim());
 const lc=$('#lc');if(lc)lc.textContent=ls.length+(ls.length===1?' verso':' versos');
 if(!m)return;
 m.innerHTML=ls.length?ls.map(l=>{
  const ws=l.trim().split(/\s+/),s=ws.reduce((a,w)=>a+syl(w),0),r=rima(ws[ws.length-1].replace(/[^\p{L}]/gu,''));
  return `<div class="ml"><b>${s}</b><span>${esc(l)}</span><i style="color:${hue(r)}">${esc(r||'—')}</i></div>`;
 }).join(''):'<p class="empty" style="padding:12px">Escribe al menos un verso para calcular sílabas y terminaciones asonantes.</p>';
}

/* 5. OPERACIÓN DIARIA: HISTORIAL */
V.his=()=>{
 const c=S.core,ks=Object.keys(S.days).filter(k=>k===today||has(S.days[k])).sort().reverse(),WD=['D','L','M','X','J','V','S'];
 const sl=ks.map(k=>hrsOf(S.days[k])).filter(Boolean);
 const avgSl=sl.length?(sl.reduce((a,b)=>a+b,0)/sl.length).toFixed(1)+' h':'—';
 const nmv=e=>Math.max((e.lg||[]).length,Object.keys(e.h).filter(k=>e.h[k]).length+Object.keys(e.r).filter(k=>e.r[k]).length+Object.keys(e.p).length+Object.keys(e.l).length+(hrsOf(e)?1:0)+Object.keys(e.ex||{}).filter(k=>e.ex[k].fin).length);
 const wk=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=key(d);wk.push([WD[d.getDay()],S.days[k]?nmv(S.days[k]):0,k===today])}
 const mx=Math.max(1,...wk.map(w=>w[1]));
 const row=(l,a)=>a.length?`<div class="fd-row"><span class="field-lbl">${l}</span><div style="margin-top:4px;font-size:13px">${a.map(x=>esc(clean(x))).join(', ')}</div></div>`:'';
 const items=ks.map(k=>{
  const e=S.days[k],q=k.split('-').map(Number),h=hrsOf(e);
  const hd=c.hab.filter(x=>e.h[x.id]).map(x=>x.n);
  const cs=c.con.filter(x=>e.c[x.id]).map(x=>clean(x.n)+' '+e.c[x.id]);
  const rd=c.rut.filter(x=>e.r[x.id]).map(x=>x.n);
  const pg=Object.values(e.p).filter(x=>x.n).map(x=>(x.n>0?'+':'')+x.n+' '+TYPES[x.k][1]+' de '+x.t);
  const ly=Object.keys(e.l).map(id=>c.lyr.find(x=>x.id===id)).filter(Boolean).map(x=>x.t||'Sin título');
  const exf=Object.keys(e.ex||{}).filter(L=>e.ex[L].fin).map(L=>'Día '+L+' terminado'),exp=Object.keys(e.ex||{}).filter(L=>!e.ex[L].fin&&Object.keys(e.ex[L].c).some(i=>e.ex[L].c[i])).map(L=>'Día '+L+' en curso');
  const trnDone=e.trn&&e.trn.ck?Object.values(e.trn.ck).filter(Boolean).length:0;
  const trnList=[];if(trnDone)trnList.push(trnDone+' bloques/ejercicios completados');if(e.trn&&e.trn.note&&e.trn.note.trim())trnList.push('Nota: '+e.trn.note.trim());
  const inv=(e.invs||[]).map(x=>x.m+': '+x.s);
  const lgs=(e.lg||[]).slice().reverse().slice(0,80).map(x=>`<div class="row-nowrap" style="gap:10px;font-size:12px;padding:4px 0;border-top:1px solid var(--border)"><span class="mono mu" style="min-width:44px">${hm(new Date(x.t))}</span><span>${esc(clean(x.s))}</span></div>`).join('');
  const summary=[h?h.toFixed(1)+' h':'',hd.length?hd.length+' hab':'',rd.length?rd.length+' rut':'',trnDone?trnDone+' entr':'',exf.length?exf.length+' ej':'',inv.length?inv.length+' inv':'',pg.length?pg.length+' av':'',ly.length?ly.length+' lyr':'',(e.lg||[]).length?(e.lg||[]).length+' mov':'',e.updatedAt?'guardado '+hm(new Date(e.updatedAt)):''].filter(Boolean).join(' · ')||'Sin actividad';
  const dtStr=fmt(new Date(q[0],q[1]-1,q[2]),{weekday:'long',day:'numeric',month:'long'});
  const body=`${h?`<div class="fd-row"><span class="field-lbl">Descanso</span><div class="mono" style="margin-top:4px;font-size:13px">${e.bed} – ${e.wake} (${h.toFixed(1)} h)</div></div>`:''}${row('Hábitos',hd)}${row('Consumos',cs)}${row('Rutinas',rd)}${row('Plan de entrenamiento',trnList)}${row('Ejercicio',exf.concat(exp))}${row('Investigaciones',inv)}${row('Avances',pg)}${row('Letras',ly)}${lgs?subAcc('his-lg-'+k,'Registro cronológico',(e.lg||[]).length+' eventos',lgs):''}`;
  return acc('his-'+k,'',dtStr.charAt(0).toUpperCase()+dtStr.slice(1),summary,body||'<p class="empty">Sin movimientos registrados.</p>');
 }).join('');
 return `<div class="page-hd"><div><h1>Historial</h1><p>Trazabilidad cronológica y volumen de actividad reciente.</p></div></div>
 <div class="kpi-strip cols-2">
  <div class="kpi"><span class="kpi-lbl">Días con registro</span><span class="kpi-val">${ks.length}</span><span class="kpi-sub">Histórico acumulado</span></div>
  <div class="kpi"><span class="kpi-lbl">Descanso medio</span><span class="kpi-val">${avgSl}</span><span class="kpi-sub">Promedio de horas registradas</span></div>
 </div>
 <section class="card">
  <div class="card-hd"><h2>Actividad de los últimos 7 días</h2><span class="mono mu" style="font-size:12px">Movimientos por jornada</span></div>
  <div class="wk">${wk.map(w=>`<div class="wk-col"><span class="wk-n">${w[1]}</span><div class="wk-bar${w[2]?' today':''}" style="height:${8+Math.round(w[1]/mx*76)}px"></div><span class="wk-d">${w[0]}</span></div>`).join('')}</div>
 </section>
 ${items}`;
};

/* ==================== ESTRATEGIA Y ANÁLISIS ==================== */
const TB=()=>S.core.tbl.tb;
const isFxCol=c=>!!(c&&(c.f||(c.fx&&String(c.fx).trim())));
function fxToExpr(c){
 if(!c)return '';
 if(c.fx&&String(c.fx).trim())return String(c.fx).trim();
 if(!c.f)return '';
 const [op,a,b,m]=c.f;
 if(op==='sub')return `[${a}] - [${b}]`;
 if(op==='div')return m&&m!==1?`([${a}] / [${b}]) * ${m}`:`[${a}] / [${b}]`;
 return `[${a}] / [${b}]`;
}
function tokenizeFx(expr){
 const toks=[];let i=0;
 while(i<expr.length){
  const ch=expr[i];
  if(/\s/.test(ch)){i++;continue}
  if(ch==='['){
   const end=expr.indexOf(']',i+1);if(end<0)return null;
   const k=expr.slice(i+1,end).trim();if(!k)return null;
   toks.push({t:'ref',v:k});i=end+1;continue;
  }
  if(/[0-9.]/.test(ch)){
   let j=i;while(j<expr.length&&/[0-9.]/.test(expr[j]))j++;
   const n=parseFloat(expr.slice(i,j));if(!Number.isFinite(n))return null;
   toks.push({t:'num',v:n});i=j;continue;
  }
  if(/[A-Za-z_]/.test(ch)){
   let j=i;while(j<expr.length&&/[A-Za-z0-9_]/.test(expr[j]))j++;
   toks.push({t:'id',v:expr.slice(i,j).toUpperCase()});i=j;continue;
  }
  const two=expr.slice(i,i+2);
  if(two==='>='||two==='<='||two==='=='||two==='!='){toks.push({t:'op',v:two});i+=2;continue}
  if('+-*/(),><'.includes(ch)){toks.push({t:'op',v:ch});i++;continue}
  return null;
 }
 return toks;
}
function evalCustomFx(expr,resolve){
 const toks=tokenizeFx(String(expr||''));
 if(!toks||!toks.length)return '';
 let pos=0;
 const pk=()=>toks[pos],cs=()=>toks[pos++];
 function pCmp(){
  let l=pAdd();
  while(pk()&&pk().t==='op'&&['==','!=','>=','<=','>','<'].includes(pk().v)){
   const op=cs().v,r=pAdd();
   l=op==='=='?(l===r?1:0):op==='!='?(l!==r?1:0):op==='>='?(l>=r?1:0):op==='<='?(l<=r?1:0):op==='>'?(l>r?1:0):(l<r?1:0);
  }
  return l;
 }
 function pAdd(){
  let l=pMul();
  while(pk()&&pk().t==='op'&&(pk().v==='+'||pk().v==='-')){const op=cs().v,r=pMul();l=op==='+'?l+r:l-r}
  return l;
 }
 function pMul(){
  let l=pUn();
  while(pk()&&pk().t==='op'&&(pk().v==='*'||pk().v==='/')){
   const op=cs().v,r=pUn();
   if(op==='/'){if(r===0)return NaN;l=l/r}else l=l*r;
  }
  return l;
 }
 function pUn(){
  if(pk()&&pk().t==='op'&&(pk().v==='+'||pk().v==='-')){const op=cs().v,v=pUn();return op==='-'?-v:v}
  return pPrim();
 }
 function pPrim(){
  const t=pk();if(!t)return NaN;
  if(t.t==='num'){cs();return t.v}
  if(t.t==='ref'){cs();return resolve(t.v)}
  if(t.t==='id'){
   const fn=cs().v;if(!pk()||pk().t!=='op'||pk().v!=='(')return NaN;
   cs();const args=[];
   if(!(pk()&&pk().t==='op'&&pk().v===')')){
    args.push(pCmp());
    while(pk()&&pk().t==='op'&&pk().v===','){cs();args.push(pCmp())}
   }
   if(!pk()||pk().t!=='op'||pk().v!==')')return NaN;
   cs();
   if(fn==='SUM')return args.reduce((a,b)=>a+b,0);
   if(fn==='AVG')return args.length?args.reduce((a,b)=>a+b,0)/args.length:NaN;
   if(fn==='MIN')return args.length?Math.min(...args):NaN;
   if(fn==='MAX')return args.length?Math.max(...args):NaN;
   if(fn==='ABS')return args.length?Math.abs(args[0]):NaN;
   if(fn==='ROUND'){const d=args.length>1?Math.max(0,Math.min(6,Math.round(args[1]))):0,m=10**d;return Math.round(args[0]*m)/m}
   if(fn==='CLAMP')return args.length>=3?Math.min(args[2],Math.max(args[1],args[0])):NaN;
   if(fn==='IF')return args.length>=3?(args[0]?args[1]:args[2]):NaN;
   return NaN;
  }
  if(t.t==='op'&&t.v==='('){cs();const v=pCmp();if(!pk()||pk().t!=='op'||pk().v!==')')return NaN;cs();return v}
  return NaN;
 }
 const out=pCmp();
 if(pos!==toks.length||!Number.isFinite(out))return '';
 return Math.round(out*100)/100;
}
function cget(r,c,T,vis){
 if(!isFxCol(c))return r[c.k];
 const seen=vis?new Set(vis):new Set();
 if(seen.has(c.k))return '';
 seen.add(c.k);
 const g=k=>{
  const cc=T.cols.find(x=>x.k===k);
  if(!cc)return 0;
  const raw=isFxCol(cc)?cget(r,cc,T,seen):r[k];
  return parseFloat(String(raw==null?'':raw).replace(',','.'))||0;
 };
 if(c.fx&&String(c.fx).trim())return evalCustomFx(c.fx,g);
 const f=c.f,b=g(f[2]);
 if(f[0]==='sub')return Math.round((g(f[1])-b)*100)/100;
 if(f[0]==='div')return b>0?Math.round(g(f[1])/b*(f[3]||1)*10)/10:'';
 return b>0?Math.round(g(f[1])/b*10)/10:'';
}
function colSuffix(c){
 if(c.suf)return clean(c.suf);
 if(c.t==='p'||(c.f&&c.f[3]===100)||/%/.test(clean(c.l)))return '%';
 return '';
}
function fmtFxVal(v,c){
 if(v===''||v==null)return '—';
 const s=colSuffix(c);
 return s?String(v)+(s==='%'?'%':' '+s):String(v);
}
function isPctCol(c){return c.t==='p'||colSuffix(c)==='%'||(c.f&&c.f[3]===100)}

function getFilteredTableRows(T){
 const q=(ui.ts||'').toLowerCase();
 let R=T.rows.slice();
 if(q)R=R.filter(r=>T.cols.some(c=>String(cget(r,c,T)??'').toLowerCase().includes(q)));
 if(ui.tf&&T.s)R=R.filter(r=>clean(r[T.s])===ui.tf);
 if(ui.datSort&&ui.datSort.k){
  const col=T.cols.find(c=>c.k===ui.datSort.k),dir=ui.datSort.dir||1;
  if(col){
   R.sort((a,b)=>{
    const va=cget(a,col,T),vb=cget(b,col,T);
    const na=parseFloat(String(va??'').replace(',','.')),nb=parseFloat(String(vb??'').replace(',','.'));
    if(!Number.isNaN(na)&&!Number.isNaN(nb))return (na-nb)*dir;
    return String(va??'').localeCompare(String(vb??''),'es',{sensitivity:'base'})*dir;
   });
  }
 }
 return R;
}

function tableSummaryVal(T,rows,c){
 if(c.k===T.h||c.k===T.s||c.t==='l'||c.t==='s')return '';
 if(c.t!=='n'&&c.t!=='p'&&!isFxCol(c))return '';
 const nums=rows.map(r=>{const v=cget(r,c,T);return v===''||v==null?NaN:parseFloat(String(v).replace(',','.'))}).filter(n=>Number.isFinite(n));
 if(!nums.length)return '—';
 const sum=nums.reduce((a,b)=>a+b,0);
 if(isPctCol(c)){
  const avg=Math.round((sum/nums.length)*10)/10;
  return 'Ø '+avg+'%';
 }
 const s=colSuffix(c);
 const tot=Math.round(sum*100)/100;
 return 'Σ '+tot+(s?' '+s:'');
}

function refreshLiveFormulas(cid,rowId){
 const T=TB()[cid];if(!T)return;
 const r=T.rows.find(x=>x.id===rowId);
 if(r){
  T.cols.filter(isFxCol).forEach(c=>{
   const val=fmtFxVal(cget(r,c,T),c);
   document.querySelectorAll(`[data-fx-row="${rowId}"][data-fx-col="${c.k}"]`).forEach(el=>{
    el.textContent=val;
    el.classList.remove('fx-flash');void el.offsetWidth;el.classList.add('fx-flash');
   });
  });
  const pc=T.cols.find(c=>c.t==='p'||(c.f&&c.f[3]===100)||colSuffix(c)==='%');
  if(pc){
   const pv=Math.max(0,Math.min(100,parseFloat(cget(r,pc,T))||0));
   document.querySelectorAll(`[data-prog-row="${rowId}"]`).forEach(el=>{el.style.width=pv+'%'});
   document.querySelectorAll(`[data-prog-lbl="${rowId}"]`).forEach(el=>{el.textContent=pv+'%'});
  }
 }
 const rows=getFilteredTableRows(T);
 T.cols.forEach(c=>{
  const sumEl=document.querySelector(`[data-fx-sum="${c.k}"]`);
  if(sumEl)sumEl.textContent=tableSummaryVal(T,rows,c);
 });
}

function tableDisplayCols(T){
 const base=T.cols.filter(c=>c.t!=='l');
 const cols=base.length>=2&&T.cols.length>5?base:T.cols.slice(0,7);
 const pri=cols.filter(c=>c.k===T.h);
 const st=cols.filter(c=>c.k===T.s&&c.k!==T.h);
 const numOrFx=cols.filter(c=>c.k!==T.h&&c.k!==T.s&&(c.t==='n'||c.t==='p'||isFxCol(c)));
 const rest=cols.filter(c=>c.k!==T.h&&c.k!==T.s&&c.t!=='n'&&c.t!=='p'&&!isFxCol(c));
 return pri.concat(st,numOrFx,rest);
}

function tDesktopTable(cid,T,R){
 const dCols=tableDisplayCols(T);
 const visRows=R.slice(0,ui.tl);
 const ths=dCols.map(c=>{
  const fx=isFxCol(c),sorted=ui.datSort&&ui.datSort.k===c.k;
  const dirTag=sorted?(ui.datSort.dir>0?' ↑':' ↓'):'';
  return `<th class="${c.k===T.h?'db-sticky ':''}${fx?'db-fx-th ':''}${c.t==='n'||c.t==='p'||fx?'num':''}">
   <button type="button" class="db-sort${sorted?' on':''}" data-a="datSort" data-k="${c.k}" title="${fx?'Fórmula en vivo: '+esc(fxToExpr(c)):'Ordenar por '+esc(clean(c.l))}">
    ${fx?'<span class="fx-tag">fx</span>':''}<span>${esc(clean(c.l))}${dirTag}</span>
   </button>
  </th>`;
 }).join('')+'<th class="db-act-th">Acciones</th>';

 const trs=visRows.map(r=>{
  const at=k=>`data-cid="${cid}" data-r="${r.id}" data-k="${k}"`;
  const cells=dCols.map(c=>{
   const v=cget(r,c,T),cv=clean(v);
   if(isFxCol(c)){
    return `<td class="num db-fx-td"><span class="db-fx-val" data-fx-row="${r.id}" data-fx-col="${c.k}" title="${esc(fxToExpr(c))}">${esc(fmtFxVal(v,c))}</span></td>`;
   }
   if(c.k===T.h){
    return `<td class="db-sticky"><input class="db-inp db-inp-main" data-i="tc" ${at(c.k)} value="${esc(cv)}" aria-label="${esc(clean(c.l))}"></td>`;
   }
   if(c.t==='s'&&(c.o||[]).length){
    const tone=c.k===T.s?stTone(cv):'';
    return `<td><select class="db-sel${tone?' tone-'+tone:''}" data-c="tcs" ${at(c.k)} aria-label="${esc(clean(c.l))}"><option value=""></option>${c.o.map(o=>{const co=clean(o);return `<option value="${esc(co)}"${cv===co?' selected':''}>${esc(co)}</option>`}).join('')}</select></td>`;
   }
   if(c.t==='p'){
    return `<td class="num"><div class="db-pct-cell"><input class="db-inp num" type="number" min="0" max="100" step="5" data-i="tc" ${at(c.k)} value="${v===''||v==null?0:esc(v)}" aria-label="${esc(clean(c.l))}"><span>%</span></div></td>`;
   }
   if(c.t==='n'){
    return `<td class="num"><input class="db-inp num" type="number" step="any" data-i="tc" ${at(c.k)} value="${v===''||v==null?'':esc(v)}" aria-label="${esc(clean(c.l))}"></td>`;
   }
   return `<td><input class="db-inp" data-i="tc" ${at(c.k)} value="${esc(cv)}" aria-label="${esc(clean(c.l))}"></td>`;
  }).join('');
  return `<tr>${cells}<td class="db-act-td"><div class="row-nowrap" style="gap:4px;justify-content:flex-end"><button type="button" class="ib" data-a="datRowEdit" data-cid="${cid}" data-r="${r.id}" title="Abrir ficha completa" aria-label="Abrir ficha completa">${IC.edit}</button><button type="button" class="ib" data-a="trm" data-cid="${cid}" data-r="${r.id}" title="Borrar fila" aria-label="Borrar fila">${IC.x}</button></div></td></tr>`;
 }).join('');

 const tfoot=`<tfoot><tr>${dCols.map((c,i)=>i===0?`<td class="db-sticky mono mu">Resumen (${R.length})</td>`:`<td class="${c.t==='n'||c.t==='p'||isFxCol(c)?'num ':''}mono" data-fx-sum="${c.k}">${esc(tableSummaryVal(T,R,c))}</td>`).join('')}<td></td></tr></tfoot>`;

 return `<div class="db-table-wrap"><table class="db-table"><thead><tr>${ths}</tr></thead><tbody>${trs||`<tr><td colspan="${dCols.length+1}" class="empty">Sin filas que coincidan con el filtro.</td></tr>`}</tbody>${R.length?tfoot:''}</table></div>`;
}

function tMobileCards(cid,T,R){
 const sc=T.s&&T.cols.find(c=>c.k===T.s);
 const fxCols=T.cols.filter(isFxCol);
 const numCols=T.cols.filter(c=>!isFxCol(c)&&c.k!==T.h&&c.k!==T.s&&(c.t==='n'||c.t==='p'));
 const pc=T.cols.find(c=>c.t==='p'||(c.f&&c.f[3]===100)||colSuffix(c)==='%');
 const visRows=R.slice(0,ui.tl);
 return `<div class="db-mob-cards">${visRows.map(r=>{
  const at=k=>`data-cid="${cid}" data-r="${r.id}" data-k="${k}"`;
  const pv=pc?(parseFloat(cget(r,pc,T))||0):null;
  const ds=sc?`<select class="st-sel" data-c="tcs" ${at(sc.k)} aria-label="Estado">${(sc.o||[]).map(o=>{const co=clean(o);return `<option value="${esc(co)}"${clean(r[sc.k])===co?' selected':''}>${esc(co)}</option>`}).join('')}</select>`:'';
  const fxBar=fxCols.length?`<div class="db-mob-fx">${fxCols.map(c=>`<div class="db-mob-fx-it"><span>${esc(clean(c.l))}</span><strong class="mono" data-fx-row="${r.id}" data-fx-col="${c.k}">${esc(fmtFxVal(cget(r,c,T),c))}</strong></div>`).join('')}</div>`:'';
  const numGrid=numCols.length?`<div class="db-mob-nums">${numCols.slice(0,4).map(c=>`<label class="field" style="margin:0"><span class="field-lbl">${esc(clean(c.l))}</span><input type="number" step="any" data-i="tc" ${at(c.k)} value="${r[c.k]===''||r[c.k]==null?'':esc(r[c.k])}"></label>`).join('')}</div>`:'';
  return `<div class="db-mob-card">
   <div class="row-nowrap" style="gap:8px;margin-bottom:8px">
    <input data-i="tc" ${at(T.h)} value="${esc(clean(r[T.h]))}" style="font-weight:600" aria-label="Título de fila">
    <button type="button" class="ib" data-a="datRowEdit" data-cid="${cid}" data-r="${r.id}" aria-label="Ver ficha completa">${IC.edit}</button>
    <button type="button" class="ib" data-a="trm" data-cid="${cid}" data-r="${r.id}" aria-label="Borrar fila">${IC.x}</button>
   </div>
   ${ds?`<div style="margin-bottom:8px">${ds}</div>`:''}
   ${pv!==null?`<div class="bar"><i data-prog-row="${r.id}" style="width:${Math.min(100,pv)}%"></i></div><div class="mono mu" style="font-size:11px;margin:4px 0 8px" data-prog-lbl="${r.id}">${pv}%</div>`:''}
   ${fxBar}
   ${numGrid}
  </div>`;
 }).join('')||'<p class="empty">Sin filas que coincidan.</p>'}</div>`;
}

function tList(){
 const cid=ui.datOpen||ui.td,T=TB()[cid];
 if(!T)return '';
 const R=getFilteredTableRows(T);
 return `<div class="row" style="justify-content:space-between;margin-bottom:10px">
   <span class="mono mu" style="font-size:12px">${R.length} ${R.length===1?'registro':'registros'} · ${T.cols.length} columnas</span>
   ${T.cols.some(isFxCol)?`<span class="mono sec" style="font-size:11px">Fórmulas en vivo activas</span>`:''}
  </div>`
  +tDesktopTable(cid,T,R)
  +tMobileCards(cid,T,R)
  +(R.length>ui.tl?`<button type="button" class="btn-s" data-a="tmore" style="width:100%;margin-top:12px">Ver más (${R.length-ui.tl})</button>`:'');
}

function tableOptGroups(B,ord,selectedCid,filterGrp){
 const gs=[...new Set(ord.map(k=>clean(B[k].g)||'Otros'))].filter(g=>!filterGrp||g===filterGrp);
 return gs.map(g=>{
  const kids=ord.filter(k=>(clean(B[k].g)||'Otros')===g);
  return `<optgroup label="${esc(g)}">${kids.map(k=>{
   const fxN=B[k].cols.filter(isFxCol).length;
   const meta=B[k].rows.length+' filas'+(fxN?' · '+fxN+' fx':'');
   return `<option value="${esc(k)}"${k===selectedCid?' selected':''}>${esc(clean(B[k].n))} (${meta})</option>`;
  }).join('')}</optgroup>`;
 }).join('');
}

function mDatHub(B,ord){
 const gs=[...new Set(ord.map(k=>clean(B[k].g)||'Otros'))];
 const pool=ord.filter(k=>!ui.datGrp||(clean(B[k].g)||'Otros')===ui.datGrp);
 const cid=pool.includes(ui.td)?ui.td:(pool[0]||ord[0]);
 ui.td=cid;
 const T=B[cid];
 const fxCols=T.cols.filter(isFxCol);
 const totalRows=ord.reduce((s,k)=>s+(B[k]?B[k].rows.length:0),0);
 const totalFx=ord.reduce((s,k)=>s+(B[k]?B[k].cols.filter(isFxCol).length:0),0);

 const fxTags=fxCols.length
  ?`<div class="db-fx-list">${fxCols.map(c=>`<span class="db-fx-chip"><span class="fx-tag">fx</span><b>${esc(clean(c.l))}</b><code class="mono">${esc(fxToExpr(c))}</code></span>`).join('')}</div>`
  :`<p class="mu" style="font-size:12px;margin:8px 0 0">Esta tabla no tiene fórmulas aún. Puedes crear fórmulas personalizadas en vivo al entrar.</p>`;

 const dirBody=gs.map(g=>{
  const items=ord.filter(k=>(clean(B[k].g)||'Otros')===g);
  return `<div class="db-dir-grp"><div class="field-lbl" style="margin-bottom:6px">${esc(g)}</div><div class="db-dir-grid">${items.map(k=>{
   const t=B[k],fn=t.cols.filter(isFxCol).length;
   return `<button type="button" class="db-dir-item" data-a="datEnter" data-cid="${esc(k)}"><span class="db-dir-n">${esc(clean(t.n))}</span><span class="mono mu" style="font-size:11px">${t.rows.length} filas${fn?' · '+fn+' fx':''}</span></button>`;
  }).join('')}</div></div>`;
 }).join('');

 return `<div class="page-hd"><div><h1>Base de datos</h1><p>Elige una tabla estructurada desde el menú desplegable para entrar a su interfaz de edición con fórmulas en vivo.</p></div><div class="page-actions"><button type="button" class="btn-s" data-a="openAiFill" data-target="tablas">${IC.spark}<span>Rellenar con IA</span></button></div></div>
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">Tablas</span><span class="kpi-val">${ord.length}</span><span class="kpi-sub">${gs.length} categorías</span></div>
  <div class="kpi"><span class="kpi-lbl">Registros totales</span><span class="kpi-val">${totalRows}</span><span class="kpi-sub">Datos consolidados</span></div>
  <div class="kpi"><span class="kpi-lbl">Fórmulas en vivo</span><span class="kpi-val">${totalFx}</span><span class="kpi-sub">Cálculo automático</span></div>
 </div>
 <section class="card db-hub-card" data-testid="db-selector-hub">
  <div class="card-hd"><h2>Selector de tabla estructurada</h2><span class="mono sec" style="font-size:12px">${esc(clean(T.g)||'Otros')}</span></div>
  <div class="db-picker-grid">
   <label class="field" style="margin:0">
    <span class="field-lbl">1. Filtrar categoría</span>
    <select id="datGrpSel" data-c="datGrp" aria-label="Filtrar categoría de tablas">
     <option value="">Todas las categorías (${ord.length})</option>
     ${gs.map(g=>{const cnt=ord.filter(k=>(clean(B[k].g)||'Otros')===g).length;return `<option value="${esc(g)}"${ui.datGrp===g?' selected':''}>${esc(g)} (${cnt})</option>`}).join('')}
    </select>
   </label>
   <label class="field" style="margin:0">
    <span class="field-lbl">2. Seleccionar tabla</span>
    <select id="datTableSel" data-c="datPick" aria-label="Seleccionar tabla estructurada">
     ${tableOptGroups(B,ord,cid,ui.datGrp)}
    </select>
   </label>
  </div>
  <div class="db-preview">
   <div class="row" style="justify-content:space-between;align-items:flex-start">
    <div>
     <div style="font-size:15px;font-weight:600;color:var(--text)">${esc(clean(T.n))}</div>
     <div class="mono mu" style="font-size:12px;margin-top:2px">${T.rows.length} registros · ${T.cols.length} columnas · ${fxCols.length} ${fxCols.length===1?'fórmula en vivo':'fórmulas en vivo'}</div>
    </div>
    <div class="row-nowrap">
     <button type="button" class="btn-s" data-a="openModal" data-m="editCols">${IC.sliders}<span>Fórmulas</span></button>
     <button type="button" class="btn" data-a="datEnter" data-cid="${esc(cid)}" data-testid="db-enter-btn">${IC.arrowRight}<span>Entrar a la tabla</span></button>
    </div>
   </div>
   ${fxTags}
  </div>
 </section>
 ${acc('dat-dir','layers','Directorio rápido por categoría',ord.length+' tablas',dirBody)}`;
}

function mDatWorkspace(B,ord,cid){
 const T=B[cid];
 ui.td=cid;
 const sc=T.s&&T.cols.find(c=>c.k===T.s);
 const fxCols=T.cols.filter(isFxCol);
 const activeRows=sc?T.rows.filter(r=>stTone(r[sc.k])==='active').length:T.rows.length;
 const doneRows=sc?T.rows.filter(r=>stTone(r[sc.k])==='done').length:0;

 return `<div class="db-subbar" data-testid="db-workspace">
  <div class="db-subbar-l">
   <button type="button" class="btn-s" data-a="datBack" data-testid="db-back-btn">${IC.arrowLeft}<span>Base de datos</span></button>
   <select class="db-switcher" data-c="datSwitch" aria-label="Cambiar de tabla directamente">
    ${tableOptGroups(B,ord,cid,'')}
   </select>
  </div>
  <div class="db-subbar-r">
   <button type="button" class="btn-s" data-a="openAiFill" data-target="tablas">${IC.spark}<span>Rellenar con IA</span></button>
   <button type="button" class="btn-s" data-a="openModal" data-m="editCols" data-testid="db-cols-btn">${IC.fx}<span>Columnas y fórmulas (${fxCols.length})</span></button>
   <button type="button" class="btn" data-a="openModal" data-m="addRow">${IC.plus}<span>Nueva fila</span></button>
  </div>
 </div>
 <div class="page-hd" style="margin-bottom:14px">
  <div>
   <h1>${esc(clean(T.n))}</h1>
   <p>${esc(clean(T.g)||'Otros')} · Edita cualquier celda numérica y observa las fórmulas recalcularse en vivo.</p>
  </div>
 </div>
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">Registros</span><span class="kpi-val">${T.rows.length}</span><span class="kpi-sub">${doneRows?doneRows+' completados':T.cols.length+' columnas'}</span></div>
  <div class="kpi"><span class="kpi-lbl">Activos</span><span class="kpi-val">${activeRows}</span><span class="kpi-sub">${sc?'En seguimiento':'Total en tabla'}</span></div>
  <div class="kpi"><span class="kpi-lbl">Fórmulas en vivo</span><span class="kpi-val">${fxCols.length}</span><span class="kpi-sub">${fxCols.length?fxCols.map(c=>clean(c.l)).slice(0,2).join(', '):'Sin fórmulas'}</span></div>
 </div>
 <section class="card db-sheet-card">
  <div class="row" style="margin-bottom:12px">
   <input class="grow" data-i="tq" placeholder="Buscar en ${esc(clean(T.n))}…" value="${esc(ui.ts)}" aria-label="Buscar en tabla">
   ${sc?`<select class="st-sel" data-c="tfl" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${(sc.o||[]).map(o=>{const co=clean(o);return `<option value="${esc(co)}"${ui.tf===co?' selected':''}>${esc(co)}</option>`}).join('')}</select>`:''}
  </div>
  <div id="tl">${tList()}</div>
 </section>`;
}

function mDat(){
 const B=TB(),ord=S.core.tbl.ord;
 if(ui.datOpen&&B[ui.datOpen])return mDatWorkspace(B,ord,ui.datOpen);
 ui.datOpen='';
 return mDatHub(B,ord);
}

function critCard(){
 const T=S.core.tbl&&TB().criterios;if(!T||!T.s)return '';
 const a=T.rows.find(r=>stTone(r[T.s])==='active'),pc=T.cols.find(c=>c.t==='p');
 if(!a||!pc)return '<div class="fd-row"><span class="mu" style="font-size:12px">Sin criterio activo: actívalo en Base de datos → Criterios del periodo.</span></div>';
 const v=a[pc.k]||0;
 return `<div class="fd-row"><span class="field-lbl">Criterio activo · base 1, reserva 2x</span><div style="font-weight:600;margin:4px 0">${esc(clean(a[T.h]))}</div><div class="mu" style="font-size:12px">${esc(clean(a.regla_de_juicio||''))}</div><div class="row-nowrap" style="margin-top:10px"><input type="range" class="rg grow" min="0" max="100" step="5" value="${v}" data-c="tcs" data-cid="criterios" data-r="${a.id}" data-k="${pc.k}" aria-label="Progreso del criterio"><span class="mono" style="font-weight:600;min-width:42px;text-align:right">${v}%</span></div></div>`;
}

/* Gestor mensual y Panel del periodo */
const MK=()=>ui.mm||(ui.mm=key().slice(0,7));
const PL=mk=>{const m=S.core.mes;return m.plan[mk]||(m.plan[mk]={ctx:{},pick:{},st:{},cierre:{}})};
const mLabel=mk=>{const p=mk.split('-'),s=new Date(+p[0],+p[1]-1,1).toLocaleDateString('es',{month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1)};
const poolK=f=>f.pool||f.k;
const poolItems=f=>{
 let a=f.src==='hab'?S.core.hab.map(h=>({id:h.id,t:clean(h.n)})):f.src&&S.core.med[f.src]?S.core.med[f.src].map(i=>({id:i.id,t:clean(i.t)})):(S.core.mes.pool[poolK(f)]||[]).map(x=>({id:x.id,t:clean(x.t)}));
 const T=f.tb&&S.core.tbl&&S.core.tbl.tb[f.tb];
 if(T)a=T.rows.filter(r=>!f.fl||clean(r[f.fc||'tipo'])===f.fl).map(r=>({id:r.id,t:clean(r[T.h])})).concat(a);
 return a;
};
const itemName=(f,id)=>{const r=poolItems(f).find(x=>x.id===id);return r?r.t:null};
const fieldOf=k=>{const pf=PF.find(x=>x.k===k);if(pf)return pf;for(const b of S.core.mes.cfg.bloques){const f=b.f.find(x=>x.k===k);if(f)return f}return null};
const conf=(k,t)=>{if(ui.cf!==k){ui.cf=k;const o=t.innerHTML;t.textContent='¿Confirmar?';setTimeout(()=>{ui.cf='';if(t.isConnected)t.innerHTML=o},2500);return false}ui.cf='';return true};

function togglePick(f,id){
 const pl=PL(MK()),a=pl.pick[f.k]||(pl.pick[f.k]=[]),i=a.indexOf(id);
 if(i>=0)a.splice(i,1);else{if(a.length>=f.max){toast('Máximo '+f.max+' en “'+clean(f.l)+'”');return false}a.push(id)}
 lg('Panel: '+(i>=0?'quitó ':'eligió ')+clean(f.l)+' — '+(itemName(f,id)||''));mark(1);return true;
}
function addPool(pk,txt){
 const ct=clean(txt);if(!ct)return;
 if(pk==='hab'){const hid=uid();S.core.hab.push({id:hid,n:ct});const hf=fieldOf(ui.pk);if(hf)togglePick(hf,hid);mark(1);render();if(ui.modal==='pick')renderModal();return}
 const m=S.core.mes,id=uid();(m.pool[pk]||(m.pool[pk]=[])).push({id,t:ct});
 const f=fieldOf(ui.pk);if(f&&!f.src&&poolK(f)===pk)togglePick(f,id);
 mark(1);render();if(ui.modal==='pick')renderModal();
}
function pickList(f){
 const ids=PL(MK()).pick[f.k]||[],q=(ui.pq||'').toLowerCase();
 return poolItems(f).filter(x=>!q||x.t.toLowerCase().includes(q)).slice(0,80).map(x=>`<button type="button" class="pk-opt${ids.includes(x.id)?' on':''}" data-a="pick" data-k="${f.k}" data-id="${x.id}"><span>${esc(x.t)}</span>${ids.includes(x.id)?IC.check:''}</button>`).join('')||'<p class="empty">Sin opciones. Agrega una nueva debajo.</p>';
}

const PF=[
 {k:'p-habitos',l:'Hábitos',max:2,src:'hab',tb:'habitos'},
 {k:'p-blanda',l:'Habilidad blanda',max:1,pool:'habilidad-blanda',tb:'habilidades',fl:'Blanda'},
 {k:'p-dura',l:'Habilidad dura',max:1,pool:'habilidad-dura',tb:'habilidades',fl:'Dura'},
 {k:'p-curso',l:'Curso',max:1,pool:'curso',tb:'cursos'},
 {k:'p-libros',l:'Libros',max:2,src:'libros'},
 {k:'p-audiolibro',l:'Audiolibro',max:1,src:'audiolibros'},
 {k:'p-podcasts',l:'Podcasts',max:5,pool:'podcasts-de-referencia',tb:'podcasts'},
 {k:'p-pildoras',l:'Píldoras informativas',max:15,pool:'15-pildoras-de-estudio',tb:'pildoras'},
 {k:'p-documental',l:'Documental',max:1,pool:'documental',tb:'documentales'},
 {k:'p-teoria',l:'Teoría',max:1,pool:'teoria-aplicable',tb:'teorias'}
];
const INF=['Revisión mensual de objetivos','Balance de progreso','Plan del próximo periodo'];
const INFX=()=>{const T=S.core.tbl&&TB().informes_activos,pc=T&&T.cols.find(c=>c.t==='p');return T&&T.rows.length?T.rows.map(r=>({n:clean(r[T.h]),p:pc&&r[pc.k]!==''&&r[pc.k]!==undefined?(parseFloat(r[pc.k])||0):null})):INF.map(n=>({n,p:null}))};
const DS=pl=>{const d=pl.dash||(pl.dash={});d.cri=d.cri||'';d.proy=d.proy||{t:'',d:''};d.ag=d.ag||{n:'',d:''};d.prog=d.prog||'';d.ref=d.ref||{t:'',i:''};d.est=d.est||['',''];d.inf=d.inf||{};d.infAt=d.infAt||{};return d};
const ROL=()=>S.core.mes.rol||(S.core.mes.rol={cats:[],regs:[]});
function packImg(file,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,720/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',0.68))};im.src=r.result};r.readAsDataURL(file)}

function selField(k,pl){
 const f=fieldOf(k),ids=pl.pick[k]||[];
 const chips=ids.map(id=>`<span class="sel-item"><span>${esc(itemName(f,id)||'(eliminado)')}</span><button type="button" data-a="unpick" data-k="${k}" data-id="${id}" aria-label="Quitar selección">${IC.x}</button></span>`).join('')||'<span class="mu" style="font-size:12px">Sin elegir</span>';
 return `<div class="fd-row"><div class="fd-hd"><span class="field-lbl">${esc(clean(f.l))} <span class="mono mu">(${ids.length}/${f.max})</span></span><button type="button" class="btn-s" data-a="openPick" data-k="${k}">Elegir</button></div><div class="sel-list">${chips}</div></div>`;
}

function rolHTML(mk){
 const R=ROL(),cat=R.cats.includes(ui.rc)?ui.rc:'',regs=R.regs.filter(g=>g.m===mk&&(!cat||g.c===cat)).sort((a,b)=>b.ts-a.ts);
 const chips=`<button type="button" class="sg${cat===''?' on':''}" data-a="rcat" data-n="-1">Todas</button>`+R.cats.map((c,i)=>`<button type="button" class="sg${cat===c?' on':''}" data-a="rcat" data-n="${i}">${esc(clean(c))}</button>`).join('');
 const body=`<div class="seg">${chips}</div>
  <input data-addr="cat" placeholder="Crear categoría nueva y pulsar Enter" style="margin-bottom:8px">
  <textarea class="sm" id="rtx" placeholder="Escribe el cambio o la nota técnica…" style="margin-bottom:8px"></textarea>
  <div class="row" style="margin-bottom:12px">
   <select id="rsel" class="grow">${R.cats.map(c=>`<option${c===cat?' selected':''}>${esc(clean(c))}</option>`).join('')}</select>
   <button type="button" class="btn" data-a="rreg">Registrar</button>
   ${cat?'<button type="button" class="btn-s danger" data-a="rcdel">Quitar categoría</button>':''}
  </div>
  ${regs.slice(0,ui.rl).map(g=>`<div class="fd-row"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mono sec" style="font-size:11px">${esc(clean(g.c))} · ${new Date(g.ts).toLocaleString('es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span><button type="button" class="ib" data-a="rdel" data-id="${g.id}" aria-label="Borrar registro">${IC.x}</button></div><textarea class="sm" data-i="rtx2" data-id="${g.id}">${esc(clean(g.t))}</textarea></div>`).join('')}
  ${regs.length>ui.rl?'<button type="button" class="btn-s" data-a="rmore">Ver más</button>':''}`;
 return subAcc('pan-rol','Rol IA · registro de cambios',regs.length+' registros',body);
}

function monthBar(mk,q){
 const M=S.core.mes;
 return `<section class="card" style="padding:12px 16px"><div class="row" style="justify-content:space-between">
  <div class="row-nowrap">
   <button type="button" class="ib" data-a="mmv" data-d="-1" aria-label="Mes anterior">${IC.left}</button>
   <strong style="min-width:140px;text-align:center;font-size:14px">${mLabel(mk)}</strong>
   <button type="button" class="ib" data-a="mmv" data-d="1" aria-label="Mes siguiente">${IC.right}</button>
   <span class="meta-sep">·</span>
   <span class="mono sec" style="font-size:12px">${esc(clean(M.cfg.trim[q-1]||''))}</span>
  </div>
  <div class="row-nowrap">
   <button type="button" class="btn-s" data-a="mhoy">Este mes</button>
   <button type="button" class="btn-s" data-a="mdup">Copiar anterior</button>
  </div>
 </div></section>`;
}

function daysInMonth(mk){
 const p=mk.split('-');
 return new Date(+p[0]||2026,+p[1]||1,0).getDate();
}

function infMilestonesHTML(mk,d,X){
 const dim=daysInMonth(mk),total=X.length;
 const todayDay=today.slice(0,7)===mk?Math.min(dim,Math.max(1,+today.slice(8,10)||1)):null;
 const nodes=X.map((x,i)=>{
  const name=clean(x.n);
  const sn=name.replace(/^Informe\s+de\s+/i,'').trim()||name;
  const shortName=sn.charAt(0).toUpperCase()+sn.slice(1);
  const targetDay=Math.max(1,Math.min(dim,Math.round(((i+1)/(total+1))*dim)));
  const done=!!d.inf[i];
  const rawDate=typeof d.infAt[i]==='string'?d.infAt[i]:'';
  const actualDay=done&&rawDate&&rawDate.slice(0,7)===mk?Math.min(dim,Math.max(1,+rawDate.slice(8,10)||targetDay)):(done?(todayDay||targetDay):null);
  return {idx:i,name,shortName,targetDay,actualDay,plotDay:actualDay||targetDay,done,p:x.p,dateStr:rawDate};
 });
 const doneNodes=nodes.filter(n=>n.done).sort((a,b)=>(a.actualDay||a.targetDay)-(b.actualDay||b.targetDay));
 const doneCount=doneNodes.length,pct=total?Math.round(doneCount/total*100):0;

 /* Curva escalonada acumulada a lo largo del mes */
 const byDay={};
 doneNodes.forEach(n=>{const dy=n.actualDay||n.targetDay;byDay[dy]=(byDay[dy]||0)+1});
 const sortedDays=Object.keys(byDay).map(Number).sort((a,b)=>a-b);
 const steps=[{day:1,c:0,pct:0}];
 let accC=0;
 sortedDays.forEach(dy=>{
  accC+=byDay[dy];
  const p=total?Math.round(accC/total*100):0;
  if(dy===1)steps[0]={day:1,c:accC,pct:p};
  else steps.push({day:dy,c:accC,pct:p});
 });
 const endDay=todayDay?Math.max(todayDay,sortedDays[sortedDays.length-1]||1):dim;
 const lastS=steps[steps.length-1];
 if(lastS.day<endDay)steps.push({day:endDay,c:lastS.c,pct:lastS.pct});

 /* Geometría SVG */
 const W=880,H=232,padL=52,padR=28,padT=28,padB=44;
 const plotW=W-padL-padR,plotH=H-padT-padB;
 const xOf=day=>padL+((Math.max(1,Math.min(dim,day))-1)/Math.max(1,dim-1))*plotW;
 const yOf=p=>padT+plotH-(Math.max(0,Math.min(100,p))/100)*plotH;

 /* Rutas SVG escalonadas */
 let lineD=`M ${xOf(steps[0].day).toFixed(1)} ${yOf(steps[0].pct).toFixed(1)}`;
 for(let i=1;i<steps.length;i++){
  const x=xOf(steps[i].day).toFixed(1),yPrev=yOf(steps[i-1].pct).toFixed(1),yCur=yOf(steps[i].pct).toFixed(1);
  lineD+=` L ${x} ${yPrev} L ${x} ${yCur}`;
 }
 const areaD=lineD+` L ${xOf(steps[steps.length-1].day).toFixed(1)} ${yOf(0).toFixed(1)} L ${xOf(steps[0].day).toFixed(1)} ${yOf(0).toFixed(1)} Z`;

 /* Rejilla Y (0%, 25%, 50%, 75%, 100%) */
 const yGrid=[0,25,50,75,100].map(v=>{
  const y=yOf(v).toFixed(1);
  return `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#28283B" stroke-width="1" stroke-dasharray="${v===0?'':'3 4'}"/>`
   +`<text x="${padL-10}" y="${(+y+3.5).toFixed(1)}" text-anchor="end" fill="#797594" font-family="JetBrains Mono, monospace" font-size="10">${v}%</text>`;
 }).join('');

 /* Marcas X del mes */
 const xTickDays=[1,8,15,22,dim].filter((v,i,a)=>v<=dim&&a.indexOf(v)===i);
 const xTicks=xTickDays.map(dy=>{
  const x=xOf(dy).toFixed(1);
  return `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT+plotH}" stroke="#1F1F2E" stroke-width="1"/>`
   +`<text x="${x}" y="${H-14}" text-anchor="middle" fill="#797594" font-family="JetBrains Mono, monospace" font-size="10">D${pad(dy)}</text>`;
 }).join('');

 /* Línea de referencia de hoy */
 const todayLine=todayDay?`<line x1="${xOf(todayDay).toFixed(1)}" y1="${padT-6}" x2="${xOf(todayDay).toFixed(1)}" y2="${padT+plotH}" stroke="#8F75F0" stroke-width="1.25" stroke-dasharray="4 3"/>`
  +`<text x="${xOf(todayDay).toFixed(1)}" y="${padT-11}" text-anchor="middle" fill="#B29CFF" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600">Hoy · D${pad(todayDay)}</text>`:'';

 /* Posición acumulada de cada hito en Y */
 const doneRank={};
 doneNodes.forEach((n,idx)=>{doneRank[n.idx]=idx+1});
 /* Evitar superposición horizontal cuando varios hitos caen el mismo día */
 const dayOffsetCount={};
 const nodeEls=nodes.map(n=>{
  const keyD=n.plotDay+'-'+(n.done?1:0);
  const stackIdx=dayOffsetCount[keyD]||0;
  dayOffsetCount[keyD]=stackIdx+1;
  const cx=xOf(n.plotDay);
  const basePct=n.done?(doneRank[n.idx]/Math.max(1,total))*100:((n.idx+1)/Math.max(1,total))*100;
  const cy=yOf(basePct)+(n.done?0:(stackIdx%2===0?0:-14));
  const fill=n.done?'#34D399':'#171722';
  const stroke=n.done?'#34D399':'#6C52D4';
  const txtFill=n.done?'#0B0B10':'#ABA7C4';
  const dayTag=n.done?'D'+pad(n.actualDay||n.targetDay):'D'+pad(n.targetDay);
  return `<g class="ms-node" role="button" tabindex="0" data-a="infToggle" data-n="${n.idx}" aria-label="${esc(n.name)}: ${n.done?'completado el día '+(n.actualDay||n.targetDay):'pendiente, meta día '+n.targetDay}. Pulsa para cambiar estado.">
   <title>${esc(n.name)} · ${n.done?'Completado ('+dayTag+')':'Pendiente · Meta '+dayTag}</title>
   ${n.done?`<circle class="ms-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="15" fill="rgba(52, 211, 153, 0.14)" stroke="rgba(52, 211, 153, 0.45)" stroke-width="1" opacity="0.85"/>`:`<circle class="ms-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13.5" fill="rgba(143, 117, 240, 0.08)" stroke="#3D385C" stroke-width="1" stroke-dasharray="2 2" opacity="0.7"/>`}
   <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
   <text x="${cx.toFixed(1)}" y="${(cy+3.5).toFixed(1)}" text-anchor="middle" fill="${txtFill}" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600">${pad(n.idx+1)}</text>
  </g>`;
 }).join('');

 const legend=nodes.map(n=>{
  const dayLbl=n.done?'D'+pad(n.actualDay||n.targetDay):'Meta D'+pad(n.targetDay);
  return `<button type="button" class="ms-item${n.done?' done':''}" data-a="infToggle" data-n="${n.idx}" aria-pressed="${n.done?'true':'false'}">
   <span class="ms-item-l"><span class="ms-dot" aria-hidden="true"></span><span class="ms-item-name">${pad(n.idx+1)} · ${esc(n.shortName)}</span></span>
   <span class="ms-item-day">${dayLbl}</span>
  </button>`;
 }).join('');

 return `<section class="card ms-card" aria-labelledby="msTitle" data-testid="milestones-chart">
  <div class="ms-hd">
   <div>
    <h2 id="msTitle">Mapa de hitos · Informes del mes</h2>
    <p>Progreso acumulado de los informes a lo largo de ${esc(mLabel(mk))}. Pulsa un hito para marcar o desmarcar su entrega.</p>
   </div>
   <div class="ms-stats">
    <span>${doneCount}/${total} informes</span>
    <span class="meta-sep">·</span>
    <span style="color:${pct===100?'var(--ok)':'var(--accent-hi)'}">${pct}%</span>
   </div>
  </div>
  <div class="ms-svg-wrap">
   <svg class="ms-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de hitos de informes por crear durante ${esc(mLabel(mk))}: ${doneCount} de ${total} completados (${pct}%)">
    <defs>
     <linearGradient id="msAreaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8F75F0" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#8F75F0" stop-opacity="0.02"/>
     </linearGradient>
     <linearGradient id="msStrokeGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#7458DC"/>
      <stop offset="60%" stop-color="#B29CFF"/>
      <stop offset="100%" stop-color="#34D399"/>
     </linearGradient>
    </defs>
    ${yGrid}
    ${xTicks}
    <path d="${areaD}" fill="url(#msAreaGrad)"/>
    <path d="${lineD}" fill="none" stroke="url(#msStrokeGrad)" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
    ${todayLine}
    ${nodeEls}
   </svg>
  </div>
  <div class="ms-legend">${legend}</div>
 </section>`;
}

function mPan(mk,pl,q){
 const d=DS(pl),n=k=>(pl.pick[k]||[]).length,sf=k=>selField(k,pl);
 const nF=n('p-habitos')+n('p-blanda')+n('p-dura')+(d.cri.trim()?1:0);
 const nD=['p-curso','p-libros','p-audiolibro','p-podcasts','p-pildoras','p-documental','p-teoria'].reduce((s,k)=>s+n(k),0);
 const img=d.ref.i&&S.core.imgs[d.ref.i],X=INFX(),nI=X.filter((x,i)=>d.inf[i]).length;
 const forjaBody=`${sf('p-habitos')}${sf('p-blanda')}${sf('p-dura')}${critCard()}<label class="field" style="margin-top:10px;margin-bottom:0"><span class="field-lbl">Notas de criterios</span><textarea class="sm" data-i="dcri" placeholder="Escribe aquí tus criterios del periodo…">${esc(d.cri)}</textarea></label>`;
 const dietaBody=['p-curso','p-libros','p-audiolibro','p-podcasts','p-pildoras','p-documental','p-teoria'].map(sf).join('');
 const ingBody=`${rolHTML(mk)}
  ${subAcc('pan-proy','Proyecto general',d.proy.t?'Definido':'Vacío',`<label class="field"><span class="field-lbl">Título</span><input data-i="dp" data-f="t" placeholder="Título del proyecto" value="${esc(d.proy.t)}"></label><label class="field" style="margin:0"><span class="field-lbl">Descripción</span><textarea class="sm" data-i="dp" data-f="d" placeholder="Descripción">${esc(d.proy.d)}</textarea></label>`)}
  ${subAcc('pan-ag','Agente de IA',d.ag.n?'Definido':'Vacío',`<label class="field"><span class="field-lbl">Nombre</span><input data-i="dag" data-f="n" placeholder="Nombre del agente" value="${esc(d.ag.n)}"></label><label class="field" style="margin:0"><span class="field-lbl">Descripción</span><textarea class="sm" data-i="dag" data-f="d" placeholder="Descripción">${esc(d.ag.d)}</textarea></label>`)}
  ${subAcc('pan-prog','Programación',d.prog?'Definido':'Vacío',`<label class="field" style="margin:0"><span class="field-lbl">Título</span><input data-i="dprog" placeholder="Proyecto de software" value="${esc(d.prog)}"></label>`)}
  ${subAcc('pan-ref','Reforma en la casa',d.ref.t?'Definido':'Vacío',`<label class="field"><span class="field-lbl">Título</span><input data-i="dref" placeholder="Mejora o reforma" value="${esc(d.ref.t)}"></label>${img?`<img src="${img}" alt="Reforma en la casa" style="width:100%;max-height:320px;object-fit:cover;border-radius:8px;margin-bottom:10px;border:1px solid var(--border)">`:''}<div class="row"><label class="btn-s" style="cursor:pointer">${IC.img}<span>${img?'Cambiar imagen':'Añadir imagen'}</span><input type="file" accept="image/*" data-c="rimg" style="display:none"></label>${img?'<button type="button" class="btn-s danger" data-a="rimg">Quitar imagen</button>':''}</div>`)}
  ${subAcc('pan-est','Estudios de mercado',(d.est[0]||d.est[1])?'En curso':'Vacío',`<div class="grid-2"><label class="field" style="margin:0"><span class="field-lbl">Estudio 1</span><textarea class="sm" data-i="dest" data-n="0" placeholder="Estudio 1">${esc(d.est[0])}</textarea></label><label class="field" style="margin:0"><span class="field-lbl">Estudio 2</span><textarea class="sm" data-i="dest" data-n="1" placeholder="Estudio 2">${esc(d.est[1])}</textarea></label></div>`)}`;
 const infBody=X.map((x,i)=>{
  const dt=d.inf[i]&&d.infAt[i]?d.infAt[i].slice(8,10)+'/'+d.infAt[i].slice(5,7):'';
  return `<label class="list-row" style="cursor:pointer"><input type="checkbox" data-c="inf" data-n="${i}"${d.inf[i]?' checked':''}><span class="grow">${esc(x.n)}</span>${dt?`<span class="mono st-done" style="font-size:11px">${dt}</span>`:''}${x.p!==null?`<span class="mono sec" style="font-size:12px">${x.p}%</span>`:''}</label>`;
 }).join('');
 return `<div class="page-hd"><div><h1>Panel del periodo</h1><p>Resumen ejecutivo por frentes. Despliega cada bloque para editar elecciones.</p></div></div>
 ${monthBar(mk,q)}
 <div class="kpi-strip">
  <div class="kpi"><span class="kpi-lbl">Forja personal</span><span class="kpi-val">${nF}/5</span><span class="kpi-sub">Hábitos, habilidades y criterio</span></div>
  <div class="kpi"><span class="kpi-lbl">Dieta intelectual</span><span class="kpi-val">${nD}/26</span><span class="kpi-sub">Consumo dirigido del ciclo</span></div>
  <div class="kpi"><span class="kpi-lbl">Informes por crear</span><span class="kpi-val">${nI}/${X.length}</span><span class="kpi-sub">${X.length?Math.round(nI/X.length*100)+'%':'0%'} completados</span></div>
 </div>
 ${acc('pan-forja','target','Forja personal',nF+'/5',forjaBody)}
 ${acc('pan-dieta','layers','Dieta intelectual',nD+'/26',dietaBody)}
 ${acc('pan-ing','cpu','Ingeniería, hogar y sistema','6 módulos',ingBody)}
 ${acc('pan-inf','file','Informes por crear',nI+'/'+X.length,infBody)}
 ${infMilestonesHTML(mk,d,X)}`;
}

/* Planeación mensual (Plantilla, Almacén, Fechas, Ajustes) */
function mSel(mk,pl,mo,q){
 const M=S.core.mes,cfg=M.cfg,fe=M.fechas[mo-1]||{};
 const df=k=>/mes-y-ano/.test(k)?mLabel(mk):/trimestre/.test(k)?clean(cfg.trim[q-1]||''):/fechas/.test(k)?clean(fe.f||''):/semestre/.test(k)?'Semestre '+(mo<7?1:2):'';
 const ctx=cfg.ctx.map(r=>`<label class="field"><span class="field-lbl">${esc(clean(r.l))}</span><textarea class="sm" data-i="mctx" data-k="${r.k}" placeholder="${esc(clean(r.h))}">${esc(pl.ctx[r.k]!==undefined?pl.ctx[r.k]:df(r.k))}</textarea></label>`).join('');
 let ok=0,no=0;
 const stMap={ok:'Cumplido',no:'No cumplido',pe:'Pendiente'};
 const blocks=cfg.bloques.map(b=>{
  const s=pl.st[b.id]||'pe';if(s==='ok')ok++;if(s==='no')no++;
  const fields=b.f.map(f=>selField(f.k,pl)).join('');
  const stCtrl=`<div class="row" style="margin-bottom:12px;justify-content:space-between"><span class="mu" style="font-size:12px">${esc(clean(b.q))}</span><div class="row-nowrap" style="gap:4px">${[['ok','Cumplido'],['no','No cumplido'],['pe','Pendiente']].map(z=>`<button type="button" class="btn-s${s===z[0]?' on':''}" data-a="bst" data-b="${b.id}" data-s="${z[0]}">${z[1]}</button>`).join('')}</div></div>`;
  return acc('sel-'+b.id,'',clean(b.n),stMap[s],stCtrl+fields);
 }).join('');
 const auto=(ok+no)?Math.round(ok/(ok+no)*100)+'%':'';
 const cier=cfg.cierre.map((r,i)=>`<label class="field"><span class="field-lbl">${esc(clean(r.l))}</span><input data-i="mci" data-k="${r.k}" value="${esc(pl.cierre[r.k]!==undefined?pl.cierre[r.k]:(i===0?auto:''))}"${/avance/.test(r.k)?' type="number" min="1" max="10"':''}></label>`).join('');
 return monthBar(mk,q)+acc('sel-ctx','plan','Alineación del mes',cfg.ctx.length+' campos',ctx)+blocks+acc('sel-cierre','file','Cierre mensual',ok+'/'+cfg.bloques.length+' cumplidos',`<p class="mono mu" style="font-size:12px;margin:0 0 12px">${ok} cumplidos · ${no} no cumplidos</p>${cier}`);
}

function mAlm(){
 const M=S.core.mes,pools=[],seen={};
 [].concat(PF,...M.cfg.bloques.map(b=>b.f)).forEach(f=>{const pk=poolK(f);if(!seen[pk]){seen[pk]=1;pools.push({pk,l:clean(f.l).replace(/\s*\d+$/,''),src:f.src})}});
 const curP=pools.find(x=>x.pk===ui.pl)||pools.find(x=>!x.src)||pools[0];
 let body;
 if(!curP)body='<p class="empty">No hay campos configurados.</p>';
 else if(curP.src==='hab')body='<p class="empty">Los hábitos se gestionan en Operación Diaria → Registro de hoy → Configurar lista.</p>';
 else if(curP.src)body=`<p class="empty">“${esc(curP.l)}” se almacena directamente en Biblioteca (${TYPES[curP.src][0]}), donde puedes marcar favoritos para el mes.</p>`;
 else{
  const usos=id=>Object.keys(M.plan).filter(m=>Object.values(M.plan[m].pick).some(a=>a.includes(id))).map(mLabel);
  const items=(M.pool[curP.pk]||[]).map(x=>{const u=usos(x.id);return `<div class="fd-row"><div class="row-nowrap"><input data-i="pit" data-p="${curP.pk}" data-id="${x.id}" value="${esc(clean(x.t))}"><button type="button" class="ib" data-a="pdel" data-p="${curP.pk}" data-id="${x.id}" aria-label="Borrar opción">${IC.x}</button></div><div class="meta-line">${u.length?'Elegido en '+u.join(', '):'Guardado en almacén'}</div></div>`}).join('')||'<p class="empty">Aún no hay elementos guardados en este almacén.</p>';
  body=`${items}<div style="margin-top:12px"><input data-addp="${curP.pk}" placeholder="Escribir elemento nuevo y pulsar Enter"></div>`;
 }
 return `<section class="card"><div class="card-hd"><h2>Almacén de opciones</h2></div><label class="field"><span class="field-lbl">Repositorio</span><select data-c="plsel">${pools.map(x=>`<option value="${esc(x.pk)}"${curP&&x.pk===curP.pk?' selected':''}>${esc(x.l)}</option>`).join('')}</select></label>${body}</section>`;
}

function mFec(mo){
 return S.core.mes.fechas.map((f,i)=>{
  const body=`<label class="field"><span class="field-lbl">Trimestre</span><input data-i="mfe" data-n="${i}" data-f="q" value="${esc(clean(f.q))}"></label><label class="field"><span class="field-lbl">Fechas relevantes</span><textarea class="sm" data-i="mfe" data-n="${i}" data-f="f">${esc(clean(f.f))}</textarea></label><label class="field" style="margin:0"><span class="field-lbl">Uso sugerido</span><input data-i="mfe" data-n="${i}" data-f="u" value="${esc(clean(f.u))}" placeholder="Uso sugerido para planear el mes"></label>`;
  return acc('fec-'+i,'',clean(f.m)+(i+1===mo?' · Mes actual':''),clean(f.q),body);
 }).join('');
}

function mCfg(){
 const c=S.core.mes.cfg;
 const inp=(w,x,y,p,v,ph)=>`<input data-i="mcf" data-w="${w}" data-x="${x}" data-y="${y}" data-p="${p}" value="${esc(clean(v))}" placeholder="${esc(ph||'')}">`;
 const del=(w,x,y)=>`<button type="button" class="ib" data-a="cdel" data-w="${w}" data-x="${x}" data-y="${y}" aria-label="Eliminar">${IC.x}</button>`;
 const bl=c.bloques.map((b,bi)=>`<div class="fd-row"><div class="row-nowrap" style="margin-bottom:8px">${inp('b',bi,0,'n',b.n,'Nombre del bloque')}${del('b',bi,0)}</div><textarea class="sm" data-i="mcf" data-w="b" data-x="${bi}" data-y="0" data-p="q" placeholder="Descripción del bloque" style="margin-bottom:8px">${esc(clean(b.q))}</textarea>${b.f.map((f,fi)=>`<div class="row-nowrap" style="margin-bottom:6px">${inp('f',bi,fi,'l',f.l,'Etiqueta del campo')}<input type="number" class="num-inp" min="1" max="99" data-i="mcf" data-w="f" data-x="${bi}" data-y="${fi}" data-p="max" value="${f.max}" aria-label="Máximo">${del('f',bi,fi)}</div>`).join('')}<button type="button" class="btn-s" data-a="cadd" data-w="f" data-x="${bi}" style="margin-top:6px">${IC.plus}<span>Añadir campo</span></button></div>`).join('');
 return acc('cfg-trim','','Enfoque por trimestre','4 trimestres',`<div class="grid-2">${c.trim.map((t,i)=>inp('trim',i,0,'',t)).join('')}</div>`)
  +acc('cfg-ctx','','Encabezado del mes',c.ctx.length+' filas',`${c.ctx.map((r,i)=>`<div class="row-nowrap" style="margin-bottom:8px">${inp('ctx',i,0,'l',r.l,'Etiqueta')}${inp('ctx',i,0,'h',r.h,'Pista')}${del('ctx',i,0)}</div>`).join('')}<button type="button" class="btn-s" data-a="cadd" data-w="ctx">${IC.plus}<span>Añadir fila</span></button>`)
  +acc('cfg-blk','','Bloques y campos',c.bloques.length+' bloques',`${bl}<button type="button" class="btn-s" data-a="cadd" data-w="b" style="margin-top:10px">${IC.plus}<span>Añadir bloque</span></button>`)
  +acc('cfg-cie','','Cierre mensual',c.cierre.length+' filas',`${c.cierre.map((r,i)=>`<div class="row-nowrap" style="margin-bottom:8px">${inp('cierre',i,0,'l',r.l,'Etiqueta')}${del('cierre',i,0)}</div>`).join('')}<button type="button" class="btn-s" data-a="cadd" data-w="cierre">${IC.plus}<span>Añadir fila</span></button>`)
  +`<div style="margin-top:14px"><button type="button" class="btn-s danger" data-a="mrst">Restaurar configuración original</button></div>`;
}

V.pan=()=>{
 const mk=MK(),p=mk.split('-'),pl=PL(mk),mo=+p[1],q=Math.ceil(mo/3);
 if(ui.mv==='dat')return mDat();
 if(ui.mv==='pan')return mPan(mk,pl,q);
 const subSeg=[['sel','Plantilla'],['alm','Almacén'],['fec','Fechas clave'],['cfg','Ajustes']].map(z=>`<button type="button" class="sg${ui.mv===z[0]?' on':''}" data-a="mv" data-v="${z[0]}">${z[1]}</button>`).join('');
 const body=ui.mv==='alm'?mAlm():ui.mv==='fec'?mFec(mo):ui.mv==='cfg'?mCfg():mSel(mk,pl,mo,q);
 return `<div class="page-hd"><div><h1>Planeación mensual</h1><p>Arquitectura de ciclos, almacén de opciones, calendario y reglas.</p></div></div>
 <div class="seg">${subSeg}</div>${body}`;
};

/* __TRAINING_PLACEHOLDER__ */

/* ==================== MODALES (REVELACIÓN PROGRESIVA) ==================== */
function openModal(type){ui.modal=type;renderModal();$('#modalBg').classList.add('open');const f=$('#modalBox input:not([type="checkbox"]), #modalBox textarea');if(f&&type!=='notifications')setTimeout(()=>f.focus(),40)}
function closeModal(){ui.modal=null;ui.pk='';$('#modalBg').classList.remove('open');const box=$('#modalBox');box.classList.remove('modal-wide');box.innerHTML=''}

function renderModal(){
 const m=ui.modal,box=$('#modalBox');if(!m){box.classList.remove('modal-wide');box.innerHTML='';return}
 box.classList.toggle('modal-wide',m==='notifications'||m==='aiFill');
 const hd=t=>`<div class="modal-hd"><h3 id="modalTitle">${esc(t)}</h3><button type="button" class="ib" data-a="closeModal" aria-label="Cerrar modal">${IC.x}</button></div>`;
 if(m==='pick'){
  const f=fieldOf(ui.pk);if(!f){closeModal();return}
  const ids=PL(MK()).pick[f.k]||[];
  const foot=f.src==='hab'?'<input data-addp="hab" placeholder="Crear hábito nuevo y pulsar Enter">':f.src?'<span class="mu" style="font-size:12px">Este catálogo se gestiona en Biblioteca (icono estrella).</span>':`<input data-addp="${poolK(f)}" placeholder="Añadir nueva opción al almacén y pulsar Enter">`;
  box.innerHTML=`${hd(clean(f.l)+' ('+ids.length+'/'+f.max+')')}<div class="modal-bd"><input data-i="pq" data-k="${f.k}" placeholder="Filtrar opciones…" value="${esc(ui.pq)}"><div class="pk-list" id="pkl">${pickList(f)}</div>${foot}</div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }else if(m==='addMedia'){
  const t=ui.mt;
  box.innerHTML=`${hd('Añadir a '+TYPES[t][0])}<div class="modal-bd"><label class="field"><span class="field-lbl">Título</span><input id="mtt" placeholder="Nombre del título"></label><label class="field" style="margin:0"><span class="field-lbl">Total (${TYPES[t][1]})</span><input id="mtot" type="number" min="1" placeholder="Ej. 300"></label></div><div class="modal-ft"><button type="button" class="btn-s" data-a="closeModal">Cancelar</button><button type="button" class="btn" data-a="madd">Añadir</button></div>`;
 }else if(m==='addRut'){
  const days=WK.map(d=>`<button type="button" class="sg${ui.rd.includes(d)?' on':''}" data-a="rd" data-d="${d}">${DN[d]}</button>`).join('');
  box.innerHTML=`${hd('Nueva rutina')}<div class="modal-bd"><label class="field"><span class="field-lbl">Nombre</span><input id="rn" placeholder="Aseo, ejercicio, investigación…" value="${esc(ui.rn)}"></label><label class="field"><span class="field-lbl">Hora programada</span><input id="rtm" type="time" value="${ui.rt}"></label><div class="field" style="margin:0"><span class="field-lbl">Días activos</span><div class="seg" style="margin:0">${days}</div></div></div><div class="modal-ft"><button type="button" class="btn-s" data-a="closeModal">Cancelar</button><button type="button" class="btn" data-a="radd">Crear rutina</button></div>`;
 }else if(m==='editHoy'){
  const c=S.core;
  const hList=c.hab.map(x=>`<div class="row-nowrap" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--border)"><span>${esc(clean(x.n))}</span><button type="button" class="ib" data-a="del" data-k="hab" data-id="${x.id}" aria-label="Borrar hábito">${IC.x}</button></div>`).join('');
  const cList=c.con.map(x=>`<div class="row-nowrap" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--border)"><span>${esc(clean(x.n))}</span><button type="button" class="ib" data-a="del" data-k="con" data-id="${x.id}" aria-label="Borrar consumo">${IC.x}</button></div>`).join('');
  box.innerHTML=`${hd('Configurar hábitos y consumos')}<div class="modal-bd"><div class="field-lbl">Hábitos</div>${hList}<input data-add="hab" placeholder="Nuevo hábito y pulsar Enter"><div class="field-lbl" style="margin-top:8px">Consumos</div>${cList}<input data-add="con" placeholder="Nuevo consumo y pulsar Enter"></div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }else if(m==='addRow'){
  const cid=ui.datOpen||ui.td,T=TB()[cid];if(!T){closeModal();return}
  const sc=T.s&&T.cols.find(c=>c.k===T.s);
  box.innerHTML=`${hd('Nueva fila en '+clean(T.n))}<div class="modal-bd"><label class="field"><span class="field-lbl">${esc(clean((T.cols.find(c=>c.k===T.h)||{}).l||'Título principal'))}</span><input id="ntitle" placeholder="Nombre o descripción principal"></label>${sc?`<label class="field" style="margin:0"><span class="field-lbl">${esc(clean(sc.l))}</span><select id="nstat">${(sc.o||[]).map(o=>`<option value="${esc(clean(o))}">${esc(clean(o))}</option>`).join('')}</select></label>`:''}</div><div class="modal-ft"><button type="button" class="btn-s" data-a="closeModal">Cancelar</button><button type="button" class="btn" data-a="tadd" data-cid="${cid}">Crear fila</button></div>`;
 }else if(m==='editRow'){
  const cid=ui.datOpen||ui.td,T=TB()[cid],r=T&&T.rows.find(x=>x.id===ui.datRow);
  if(!T||!r){closeModal();return}
  const at=k=>`data-cid="${cid}" data-r="${r.id}" data-k="${k}"`;
  const fields=T.cols.map(c=>{
   const v=cget(r,c,T),cv=clean(v);
   if(isFxCol(c))return `<div class="field"><span class="field-lbl"><span class="fx-tag">fx</span> ${esc(clean(c.l))} <code class="mono mu" style="font-size:10px">${esc(fxToExpr(c))}</code></span><div class="db-fx-box mono" data-fx-row="${r.id}" data-fx-col="${c.k}">${esc(fmtFxVal(v,c))}</div></div>`;
   if(c.t==='l')return `<label class="field"><span class="field-lbl">${esc(clean(c.l))}</span><textarea class="sm" data-i="tc" ${at(c.k)}>${esc(cv)}</textarea></label>`;
   if(c.t==='s'&&(c.o||[]).length)return `<label class="field"><span class="field-lbl">${esc(clean(c.l))}</span><select data-c="tcs" ${at(c.k)}><option value=""></option>${c.o.map(o=>{const co=clean(o);return `<option value="${esc(co)}"${cv===co?' selected':''}>${esc(co)}</option>`}).join('')}</select></label>`;
   if(c.t==='p')return `<label class="field"><span class="field-lbl">${esc(clean(c.l))}: <span class="mono" data-prog-lbl="${r.id}">${v||0}%</span></span><input type="range" class="rg" min="0" max="100" step="5" value="${v||0}" data-c="tcs" ${at(c.k)}></label>`;
   return `<label class="field"><span class="field-lbl">${esc(clean(c.l))}</span><input ${c.t==='n'?'type="number" step="any"':''} data-i="tc" ${at(c.k)} value="${esc(cv)}"></label>`;
  }).join('');
  box.innerHTML=`${hd(clean(r[T.h])||'Detalle de registro')}<div class="modal-bd">${fields}</div><div class="modal-ft"><button type="button" class="btn-s danger" data-a="trm" data-cid="${cid}" data-r="${r.id}">Borrar fila</button><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }else if(m==='editCols'){
  const cid=ui.datOpen||ui.td,T=TB()[cid];if(!T){closeModal();return}
  const sampleRow=T.rows[0]||{};
  const numRefCols=T.cols.filter(c=>c.t==='n'||c.t==='p'||isFxCol(c));
  const fxRows=T.cols.filter(isFxCol).map(c=>{
   const ex=fxToExpr(c),pv=fmtFxVal(cget(sampleRow,c,T),c);
   return `<div class="fx-item">
    <div class="row-nowrap" style="margin-bottom:6px">
     <input data-i="tcl" data-cid="${cid}" data-k="${c.k}" value="${esc(clean(c.l))}" placeholder="Nombre">
     <input data-i="tcsuf" data-cid="${cid}" data-k="${c.k}" value="${esc(c.suf||'')}" placeholder="Unidad (%, h)" style="width:94px;flex:none">
     <button type="button" class="ib" data-a="tcrm" data-cid="${cid}" data-k="${c.k}" aria-label="Quitar fórmula">${IC.x}</button>
    </div>
    <div class="row-nowrap">
     <input class="mono" style="font-size:12px" data-i="tcfx" data-cid="${cid}" data-k="${c.k}" value="${esc(ex)}" placeholder="Ej: ([hechas_h] / [duracion_h]) * 100">
     <span class="fx-prev mono" data-fx-prev="${c.k}">${esc(pv)}</span>
    </div>
   </div>`;
  }).join('');
  const refChips=numRefCols.map(c=>`<button type="button" class="fx-chip" data-a="fxInsert" data-ref="[${esc(c.k)}]">[${esc(c.k)}] <span class="mu">${esc(clean(c.l))}</span></button>`).join('');
  const dataRows=T.cols.filter(c=>!isFxCol(c)).map(c=>`<div class="row-nowrap"><input data-i="tcl" data-cid="${cid}" data-k="${c.k}" value="${esc(clean(c.l))}"><select data-c="tct" data-cid="${cid}" data-k="${c.k}" style="width:124px;flex:none">${[['t','Texto'],['l','Texto largo'],['n','Número'],['p','Porcentaje'],['s','Lista']].map(z=>`<option value="${z[0]}"${c.t===z[0]?' selected':''}>${z[1]}</option>`).join('')}</select><button type="button" class="ib" data-a="tcrm" data-cid="${cid}" data-k="${c.k}" aria-label="Quitar columna">${IC.x}</button></div>`).join('');
  box.innerHTML=`${hd('Columnas y fórmulas · '+clean(T.n))}<div class="modal-bd">
   <div class="fx-sec">
    <div class="field-lbl" style="margin-bottom:6px">Fórmulas en vivo (${T.cols.filter(isFxCol).length})</div>
    ${fxRows||'<p class="mu" style="font-size:12px;margin:0 0 8px">Aún no hay fórmulas en esta tabla.</p>'}
    <div class="fx-builder">
     <div class="field-lbl" style="margin-bottom:6px">Nueva fórmula personalizada</div>
     <div class="row-nowrap" style="margin-bottom:6px">
      <input id="nfxName" placeholder="Nombre (ej. Progreso real)" style="flex:1">
      <input id="nfxSuf" placeholder="Unidad (%, h)" style="width:98px;flex:none">
     </div>
     <div class="row" style="margin-bottom:6px;gap:6px">
      <button type="button" class="btn-s" data-a="fxPreset" data-cid="${cid}" data-p="sub">Resta</button>
      <button type="button" class="btn-s" data-a="fxPreset" data-cid="${cid}" data-p="pct">Porcentaje %</button>
      <button type="button" class="btn-s" data-a="fxPreset" data-cid="${cid}" data-p="sum">Suma</button>
      <button type="button" class="btn-s" data-a="fxPreset" data-cid="${cid}" data-p="avg">Promedio</button>
     </div>
     ${refChips?`<div class="fx-chips">${refChips}</div>`:''}
     <div class="row-nowrap" style="margin-top:6px">
      <input id="nfxExpr" class="mono" style="font-size:12px" data-i="fxDraft" data-cid="${cid}" placeholder="Ej: ([col1] / [col2]) * 100 · Funciones: ROUND, SUM, AVG, MIN, MAX, IF">
      <span class="fx-prev mono" id="nfxPrev">—</span>
     </div>
     <button type="button" class="btn" data-a="tcaddFx" data-cid="${cid}" style="margin-top:8px;width:100%">${IC.plus}<span>Añadir columna con fórmula en vivo</span></button>
    </div>
   </div>
   <div class="fx-sec" style="border-top:1px solid var(--border);padding-top:12px">
    <div class="field-lbl" style="margin-bottom:6px">Columnas de datos (${T.cols.filter(c=>!isFxCol(c)).length})</div>
    ${dataRows}
    <div class="row-nowrap" style="margin-top:8px">
     <input id="ncl" placeholder="Nombre de nueva columna">
     <select id="nclt" style="width:116px;flex:none"><option value="t">Texto</option><option value="n">Número</option><option value="p">Porcentaje</option><option value="s">Lista</option><option value="l">Texto largo</option></select>
     <button type="button" class="btn" data-a="tcadd" data-cid="${cid}">Añadir</button>
    </div>
   </div>
  </div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }else if(m==='profiles'){
  const isLocalMode=authSt.status==='local';
  const u=authSt.user;
  if(!isLocalMode&&!u){closeModal();return}
  const accOpts=cur=>Object.keys(ACCENTS).map(k=>`<option value="${k}"${cur===k?' selected':''}>${ACCENTS[k][0]}</option>`).join('');
  const list=authSt.profiles.map(p=>{
   const isOn=p.id===authSt.activeProfileId;
   const isEd=authSt.editingId===p.id;
   const dotColor=(ACCENTS[p.accent]||ACCENTS.violet)[1];
   if(isEd){
    return `<div class="prof-item on">
     <div class="grow" style="display:grid;gap:8px">
      <div class="grid-2">
       <label class="field" style="margin:0"><span class="field-lbl">Nombre</span><input id="epName" maxlength="60" value="${esc(clean(p.name))}"></label>
       <label class="field" style="margin:0"><span class="field-lbl">Acento</span><select id="epAcc">${accOpts(p.accent)}</select></label>
      </div>
      <label class="field" style="margin:0"><span class="field-lbl">Descripción breve</span><input id="epTag" maxlength="140" value="${esc(clean(p.tagline))}" placeholder="Objetivo o contexto de este perfil"></label>
      <div class="row" style="justify-content:flex-end">
       <button type="button" class="btn-s" data-a="profEditCancel">Cancelar</button>
       <button type="button" class="btn" data-a="profSave" data-id="${esc(p.id)}"${authSt.switching?' disabled':''}>Guardar</button>
      </div>
     </div>
    </div>`;
   }
   return `<div class="prof-item${isOn?' on':''}">
    <div class="row-nowrap grow" style="min-width:0">
     <span class="prof-swatch" style="background:${dotColor}" aria-hidden="true"></span>
     <div class="grow" style="min-width:0">
      <div class="prof-it-name">${esc(clean(p.name))}${isOn?' <span class="st-txt st-active">Activo</span>':''}</div>
      ${p.tagline?`<div class="prof-it-tag">${esc(clean(p.tagline))}</div>`:''}
     </div>
    </div>
    <div class="row-nowrap" style="gap:6px">
     ${isOn?'':`<button type="button" class="btn-s" data-a="profSwitch" data-id="${esc(p.id)}"${authSt.switching?' disabled':''}>Usar</button>`}
     <button type="button" class="ib" data-a="profEdit" data-id="${esc(p.id)}" aria-label="Editar perfil ${esc(clean(p.name))}">${IC.edit}</button>
     ${authSt.profiles.length>1?`<button type="button" class="ib" data-a="profDel" data-id="${esc(p.id)}" aria-label="Eliminar perfil ${esc(clean(p.name))}">${IC.x}</button>`:''}
    </div>
   </div>`;
  }).join('');
  let acctBlock='';
  if(isLocalMode){
   const domBox=renderDomainNoticeHtml();
   acctBlock=`<div class="prof-modal-acct prof-modal-local">
    <span class="prof-av" aria-hidden="true"><span>L</span></span>
    <div class="grow" style="min-width:0">
     <div style="font-weight:600">Modo navegador (sin cuenta)</div>
     <div class="mono mu" style="font-size:11px">Tus cambios se guardan localmente en este dispositivo</div>
    </div>
    <button type="button" class="btn-s" data-a="authShowGate">Pantalla de acceso</button>
   </div>
   ${domBox}
   <button type="button" class="google-btn" data-a="authLinkGoogle"${authSt.busy?' disabled':''}>${GOOGLE_SVG}<span>${authSt.busy?'Conectando con Google…':'Enlazar cuenta de Google'}</span></button>`;
  }else{
   const ini=userInitials(u.displayName,u.email);
   const av=u.photoUrl?`<img src="${esc(u.photoUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><span style="display:none">${esc(ini)}</span>`:`<span>${esc(ini)}</span>`;
   acctBlock=`<div class="prof-modal-acct">
    <span class="prof-av" aria-hidden="true">${av}</span>
    <div class="grow" style="min-width:0">
     <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(clean(u.displayName))}</div>
     <div class="mono mu" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.email)}</div>
    </div>
    <button type="button" class="btn-s danger" data-a="authSignOut">${IC.logout}<span>Cerrar sesión</span></button>
   </div>
   ${!authSt.cloudReady?`<div class="auth-domain-box"><div class="auth-domain-title">Sincronización en la nube pendiente</div><p class="auth-domain-desc">Tus datos están guardados localmente en este navegador. Puedes reintentar la conexión con Firestore ahora.</p><div class="auth-domain-actions"><button type="button" class="auth-cancel-btn" data-a="authRetryCloud">Reintentar sincronización</button></div></div>`:''}`;
  }
  box.innerHTML=`${hd(isLocalMode?'Perfiles locales y enlace Google':'Perfiles de tu cuenta Google')}<div class="modal-bd">
   ${acctBlock}
   <div class="field-lbl" style="margin-top:2px">${isLocalMode?'Tus perfiles en este navegador':'Tus perfiles aislados'} (${authSt.profiles.length})</div>
   <div class="prof-list">${list}</div>
   <div class="fx-builder" style="margin-top:4px">
    <div class="field-lbl" style="margin-bottom:8px">Crear nuevo perfil</div>
    <div class="grid-2" style="margin-bottom:8px">
     <input id="npName" maxlength="60" placeholder="Ej. Trabajo, Estudio, Creativo">
     <select id="npAcc" aria-label="Color de acento">${accOpts('violet')}</select>
    </div>
    <div class="row-nowrap">
     <input id="npTag" maxlength="140" placeholder="Descripción opcional del perfil">
     <button type="button" class="btn" data-a="profAdd"${authSt.switching?' disabled':''}>${IC.plus}<span>Crear</span></button>
    </div>
   </div>
  </div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Listo</button></div>`;
 }else if(m==='addTrnGoal'||m==='editTrnGoal'||m==='cfgTrn'||m==='editTrnItem'||m==='viewTrnMedia'||m==='setupTrn'){
  box.innerHTML=renderTrnModal(m,hd);
 }else if(m==='editRefImg'||m==='viewRefImg'){
  box.innerHTML=renderRefImgModal(m,hd);
 }else if(m==='aiFill'){
  box.innerHTML=renderAiFillModal(hd);
 }else if(m==='notifications'){
  box.innerHTML=renderNotifModal(hd);
 }
}

/* ==================== SISTEMA DE NOTIFICACIONES (PC + CELULAR / PWA) ==================== */
function NTF(){
 if(!S.core.notif||typeof S.core.notif!=='object'){
  S.core.notif=GrimorioNotifCore.createDefaultNotifConfig();
 }else{
  S.core.notif=GrimorioNotifCore.normalizeNotifConfig(S.core.notif);
 }
 return S.core.notif;
}

const NotifSys=(()=>{
 let swReg=null;
 let pwaPrompt=null;
 let delayedTimer=null;
 let banners=[];

 function isStandalone(){
  try{
   return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  }catch(_){return false}
 }
 function isIos(){
  try{
   const ua=navigator.userAgent||'';
   return /iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  }catch(_){return false}
 }
 function supportsOsNotif(){
  return typeof window!=='undefined'&&'Notification' in window;
 }
 function perm(){
  if(!supportsOsNotif())return 'unsupported';
  try{return Notification.permission||'default'}catch(_){return 'unsupported'}
 }

 function firedStorageKey(tk){return 'grimorio_notif_fired_'+(tk||today)}
 function loadFired(tk){
  try{
   const raw=localStorage.getItem(firedStorageKey(tk));
   return raw?JSON.parse(raw):{};
  }catch(_){return {}}
 }
 function saveFired(tk,map){
  try{localStorage.setItem(firedStorageKey(tk),JSON.stringify(map))}catch(_){}
 }

 function initSw(){
  if(!('serviceWorker' in navigator))return;
  if(location.protocol!=='https:'&&location.protocol!=='http:')return;
  navigator.serviceWorker.register('./sw.js').then(reg=>{
   swReg=reg;
   syncBell();
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('message',ev=>{
   const msg=ev&&ev.data;
   if(msg&&msg.type==='NOTIF_NAV'&&msg.tab){
    goTab(msg.tab);
   }
  });
 }

 function initInstallPrompt(){
  window.addEventListener('beforeinstallprompt',e=>{
   e.preventDefault();
   pwaPrompt=e;
   if(ui.modal==='notifications')renderModal();
  });
  window.addEventListener('appinstalled',()=>{
   pwaPrompt=null;
   toast('Grimorio instalado en este dispositivo');
   if(ui.modal==='notifications')renderModal();
  });
 }

 function handleHashTab(){
  try{
   const m=/tab=([a-z]+)/i.exec(location.hash||'');
   if(m&&m[1]){
    goTab(m[1]);
   }
  }catch(_){}
 }

 function goTab(tab){
  const valid=['pan','hoy','trn','rut','his','lib','lyr'];
  if(!valid.includes(tab))return;
  ui.tab=tab;
  if(tab==='pan')ui.mv='pan';
  if(isUnlocked()){render()}
 }

 function buildContext(){
  const tk=today;
  const wd=new Date().getDay();
  const e=D(tk);
  const c=S.core;
  const pendingHabitsCount=(c.hab||[]).filter(h=>!(e.h&&e.h[h.id])).length;
  let training={isRestDay:true,hasMorning:false,hasNight:false,morningDone:false,nightDone:false};
  try{
   if(typeof curTrn==='function'&&typeof trnDayBlocks==='function'&&typeof trnDayLog==='function'){
    const cy=curTrn();
    if(cy&&Array.isArray(cy.weekPlan)&&cy.weekPlan.length){
     const curWk=typeof trnCurrentWeek==='function'?trnCurrentWeek(cy):1;
     const {wp,blocks}=trnDayBlocks(cy,wd,curWk);
     const log=trnDayLog(tk);
     const mBlk=blocks[0],nBlk=blocks[1];
     const mHas=!!(mBlk&&(mBlk.items.length||mBlk.summary));
     const nHas=!!(nBlk&&(nBlk.items.length||nBlk.summary));
     const mDone=!!(mBlk&&mBlk.items.length>0&&mBlk.items.every(it=>log.ck&&log.ck[it.key]));
     const nDone=!!(nBlk&&nBlk.items.length>0&&nBlk.items.every(it=>log.ck&&log.ck[it.key]));
     training={
      isRestDay:!!(wp&&wp.rest),
      hasMorning:mHas,
      hasNight:nHas,
      morningTitle:mBlk?clean(mBlk.summary):'',
      nightTitle:nBlk?clean(nBlk.summary):'',
      morningDone:mDone,
      nightDone:nDone
     };
    }
   }
  }catch(_){}
  return {
   todayKey:tk,
   weekday:wd,
   routines:(c.rut||[]).map(r=>({id:r.id,n:clean(r.n),t:r.t,d:Array.isArray(r.d)?r.d:[]})),
   doneRoutineIds:e.r||{},
   training,
   pendingHabitsCount,
   hasBedTime:!!e.bed
  };
 }

 function playChime(){
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   const ctx=new AC();
   const now=ctx.currentTime;
   [587.33,880].forEach((freq,i)=>{
    const osc=ctx.createOscillator();
    const gain=ctx.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(freq,now+i*0.13);
    gain.gain.setValueAtTime(0.001,now+i*0.13);
    gain.gain.exponentialRampToValueAtTime(0.08,now+i*0.13+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+i*0.13+0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now+i*0.13);
    osc.stop(now+i*0.13+0.36);
   });
   setTimeout(()=>{try{ctx.close()}catch(_){}},700);
  }catch(_){}
 }

 function renderBanners(){
  const host=$('#notifBannerHost');
  if(!host)return;
  const tabLabels={pan:'Panel',hoy:'Registro de hoy',trn:'Entrenamiento',rut:'Rutinas',lib:'Biblioteca',his:'Historial',lyr:'Estudio lírico'};
  host.innerHTML=banners.map(b=>`<div class="notif-card" data-testid="notif-banner" role="alert">
   <div class="notif-card-hd">
    <div class="notif-card-title">
     <span class="notif-card-ico" aria-hidden="true">${IC.bell}</span>
     <span>${esc(clean(b.title))}</span>
    </div>
    <button type="button" class="ib" data-a="ntfDismiss" data-id="${esc(b.id)}" aria-label="Cerrar alerta">${IC.x}</button>
   </div>
   ${b.body?`<p class="notif-card-body">${esc(clean(b.body))}</p>`:''}
   <div class="notif-card-ft">
    <span class="notif-card-meta">${esc(b.time||hm())} · ${esc(tabLabels[b.tab]||'Grimorio')}</span>
    <button type="button" class="btn-s" data-a="ntfJump" data-id="${esc(b.id)}" data-tab="${esc(b.tab||'hoy')}">Abrir</button>
   </div>
  </div>`).join('');
 }

 function dismissBanner(id){
  banners=banners.filter(b=>b.id!==id);
  renderBanners();
 }

 function showBanner(item){
  const id='nb_'+uid();
  banners=[{id,title:item.title,body:item.body,time:item.time||hm(),tab:item.tab||'hoy'},...banners].slice(0,3);
  renderBanners();
  setTimeout(()=>dismissBanner(id),12000);
 }

 async function showOsNotification(item,cfg){
  if(perm()!=='granted')return false;
  const payload={
   title:clean(item.title)||'Grimorio',
   body:clean(item.body)||'',
   tag:item.tag||'grimorio-alert',
   tab:item.tab||'hoy',
   silent:!cfg.sound,
   vibrate:cfg.vibrate?[120,60,140]:[]
  };
  try{
   let reg=swReg;
   if(!reg&&'serviceWorker' in navigator){
    reg=await Promise.race([
     navigator.serviceWorker.ready,
     new Promise(r=>setTimeout(()=>r(null),600))
    ]);
    if(reg)swReg=reg;
   }
   if(reg&&typeof reg.showNotification==='function'){
    const opts={
     body:payload.body,
     icon:'./pwa-192x192.png',
     badge:'./pwa-192x192.png',
     tag:payload.tag,
     renotify:true,
     silent:payload.silent,
     data:{tab:payload.tab,url:'./#tab='+encodeURIComponent(payload.tab)}
    };
    if(payload.vibrate.length)opts.vibrate=payload.vibrate;
    await reg.showNotification(payload.title,opts);
    return true;
   }
  }catch(_){}
  try{
   const n=new Notification(payload.title,{
    body:payload.body,
    icon:'./pwa-192x192.png',
    tag:payload.tag,
    silent:payload.silent
   });
   n.onclick=()=>{window.focus();goTab(payload.tab);n.close()};
   return true;
  }catch(_){return false}
 }

 async function dispatch(item){
  const cfg=NTF();
  showBanner(item);
  if(cfg.sound)playChime();
  if(cfg.vibrate&&navigator.vibrate){try{navigator.vibrate([120,60,140])}catch(_){}}
  await showOsNotification(item,cfg);
 }

 async function requestPermission(){
  if(!supportsOsNotif()){
   toast(isIos()&&!isStandalone()
    ?'En iPhone/iPad primero añade Grimorio a la pantalla de inicio para activar alertas.'
    :'Este navegador no admite notificaciones del sistema; verás avisos dentro de Grimorio.');
   if(ui.modal==='notifications')renderModal();
   return;
  }
  try{
   const res=await Notification.requestPermission();
   syncBell();
   if(ui.modal==='notifications')renderModal();
   if(res==='granted'){
    toast('Notificaciones activadas en este dispositivo');
    await dispatch({
     title:'Grimorio conectado',
     body:'Las notificaciones ya están listas en este dispositivo.',
     time:hm(),
     tab:ui.tab||'hoy',
     tag:'grimorio-welcome'
    });
   }else if(res==='denied'){
    toast('Permiso bloqueado. Actívalo desde el candado o ajustes del navegador.');
   }
  }catch(_){
   toast('No se pudo solicitar el permiso de notificaciones.');
  }
 }

 async function installApp(){
  if(!pwaPrompt)return;
  try{
   pwaPrompt.prompt();
   const choice=await pwaPrompt.userChoice;
   if(choice&&choice.outcome==='accepted'){
    toast('Instalando Grimorio en tu dispositivo…');
   }
   pwaPrompt=null;
   if(ui.modal==='notifications')renderModal();
  }catch(_){}
 }

 function testNow(){
  dispatch({
   title:'Prueba de notificación · Grimorio',
   body:'Así recibirás tus alertas configuradas en PC y celular.',
   time:hm(),
   tab:ui.tab||'hoy',
   tag:'grimorio-test-'+Date.now()
  });
 }

 function testDelayed(ms=5000){
  clearTimeout(delayedTimer);
  const secs=Math.round(ms/1000);
  toast('Notificación programada en '+secs+' segundos. Puedes minimizar la ventana para probarla.');
  delayedTimer=setTimeout(()=>{
   dispatch({
    title:'Alerta programada · Grimorio',
    body:'Notificación enviada tras '+secs+' segundos para verificar avisos en segundo plano.',
    time:hm(),
    tab:'hoy',
    tag:'grimorio-test-delay-'+Date.now()
   });
  },ms);
 }

 function evaluate(nowDate){
  if(!isUnlocked())return;
  const cfg=NTF();
  syncBell();
  if(!cfg.enabled)return;
  const ctx=buildContext();
  const fired=loadFired(ctx.todayKey);
  const due=GrimorioNotifCore.evaluateDueNotifications(cfg,ctx,nowDate||new Date(),fired,2);
  if(!due.length)return;
  due.forEach(item=>{
   fired[item.key]=true;
   dispatch(item);
  });
  saveFired(ctx.todayKey,fired);
 }

 function syncBell(){
  const btn=$('#notifBellBtn');
  if(!btn)return;
  const cfg=S&&S.core?NTF():null;
  const on=!!(cfg&&cfg.enabled);
  const granted=perm()==='granted';
  btn.classList.toggle('is-on',on);
  btn.classList.toggle('is-ready',on&&granted);
  btn.title=on
   ?(granted?'Notificaciones activas en PC/celular':'Notificaciones activas en pantalla (pulsa para activar en el dispositivo)')
   :'Notificaciones pausadas';
 }

 function canInstall(){return !!pwaPrompt&&!isStandalone()}

 initSw();
 initInstallPrompt();
 handleHashTab();
 window.addEventListener('hashchange',handleHashTab);

 return {
  perm,
  isStandalone,
  isIos,
  canInstall,
  supportsOsNotif,
  buildContext,
  requestPermission,
  installApp,
  testNow,
  testDelayed,
  dismissBanner,
  goTab,
  evaluate,
  syncBell,
  handleHashTab
 };
})();

function renderNotifModal(hd){
 const cfg=NTF();
 const p=NotifSys.perm();
 const standalone=NotifSys.isStandalone();
 const ios=NotifSys.isIos();
 const canInst=NotifSys.canInstall();
 const ctx=NotifSys.buildContext();
 const upcoming=GrimorioNotifCore.getUpcomingNotifications(cfg,ctx,new Date());

 const statusCls=p==='granted'?'is-granted':(p==='denied'?'is-denied':'');
 let statusTitle='Permiso pendiente en este dispositivo';
 let statusDesc='Activa el permiso para recibir ventanas emergentes en PC y celular incluso cuando Grimorio esté en segundo plano.';
 if(p==='granted'){
  statusTitle='Notificaciones del sistema activas';
  statusDesc='Este dispositivo recibirá alertas nativas del navegador/sistema además del aviso visual en pantalla.';
 }else if(p==='denied'){
  statusTitle='Notificaciones bloqueadas en este navegador';
  statusDesc='Puedes habilitarlas en el icono de candado/ajustes de la barra de dirección. Mientras tanto recibirás alertas dentro de Grimorio.';
 }else if(p==='unsupported'){
  statusTitle=ios&&!standalone?'Instala Grimorio en iPhone/iPad para alertas':'Modo avisos en pantalla';
  statusDesc=ios&&!standalone
   ?'En iOS, las notificaciones del celular se activan al pulsar Compartir y elegir "Añadir a pantalla de inicio".'
   :'Este navegador no soporta avisos nativos del sistema; recibirás todas tus alertas dentro de la app.';
 }

 const pwaBanner=!standalone&&(canInst||ios)?`<div class="notif-pwa-card">
  <div class="notif-pwa-copy">
   <strong>${canInst?'Instala Grimorio en tu PC o celular':'Usa Grimorio como app en tu iPhone/iPad'}</strong>
   <span>${canInst
    ?'Al instalarla como app tendrás icono en pantalla de inicio y mejor entrega de notificaciones en el celular.'
    :'Toca el botón Compartir de Safari y selecciona "Añadir a pantalla de inicio" para habilitar notificaciones en iOS.'}</span>
  </div>
  ${canInst?`<button type="button" class="btn" data-a="ntfInstall">${IC.download}<span>Instalar app</span></button>`:`<span class="notif-up-tag">${IC.smartphone}</span>`}
 </div>`:'';

 const sw=(k,checked,extra='')=>`<label class="notif-switch"><input type="checkbox" data-c="${k}" ${extra}${checked?' checked':''}><span class="notif-switch-track"></span></label>`;

 const leadOpts=[0,5,10,15,30].map(m=>`<option value="${m}"${cfg.leadMinutes===m?' selected':''}>${m===0?'A la hora exacta':m+' min antes'}</option>`).join('');
 const tabOpts=[['hoy','Registro de hoy'],['trn','Entrenamiento'],['rut','Rutinas'],['lib','Biblioteca'],['pan','Panel']].map(z=>`<option value="${z[0]}"${ui.ntfDraftTab===z[0]?' selected':''}>${z[1]}</option>`).join('');
 const dayChips=WK.map(d=>`<button type="button" class="sg${ui.ntfDays.includes(d)?' on':''}" data-a="ntfDay" data-d="${d}">${DN[d]}</button>`).join('');

 const chLbl={rutinas:'Rutina',entrenamiento:'Entreno',habitos:'Hábitos',descanso:'Descanso',custom:'Personal'};

 const customListHtml=cfg.custom.length
  ?cfg.custom.map(c=>{
   const daysTxt=c.days.length===7?'Todos los días':WK.filter(d=>c.days.includes(d)).map(d=>DN[d]).join(' ');
   return `<div class="notif-custom-item${c.enabled?'':' is-off'}" data-testid="notif-custom-item">
    <div class="grow" style="min-width:0">
     <div class="notif-row-title">${esc(clean(c.title))}</div>
     ${c.body?`<div class="notif-row-sub">${esc(clean(c.body))}</div>`:''}
     <div class="notif-custom-meta">
      <span class="notif-time-tag">${esc(c.time)}</span>
      <span>${esc(daysTxt)}</span>
     </div>
    </div>
    <div class="row-nowrap">
     ${sw('ntfCustomToggle',c.enabled,`data-id="${esc(c.id)}"`)}
     <button type="button" class="ib" data-a="ntfCustomDel" data-id="${esc(c.id)}" aria-label="Eliminar recordatorio">${IC.x}</button>
    </div>
   </div>`;
  }).join('')
  :'<p class="mu" style="margin:0;font-size:12px">Aún no tienes recordatorios personalizados. Crea uno abajo para cualquier horario o día.</p>';

 const upcomingHtml=!cfg.enabled
  ?'<p class="mu" style="margin:0;font-size:12px">Las notificaciones están pausadas globalmente.</p>'
  :(upcoming.length
   ?`<div class="notif-upcoming-list">${upcoming.map(u=>`<div class="notif-up-row${u.passed?' is-passed':''}${u.silenced?' is-silenced':''}">
     <div class="notif-up-left">
      <span class="notif-time-tag">${esc(u.time)}</span>
      <span class="notif-up-title">${esc(clean(u.title))}</span>
     </div>
     <span class="notif-up-tag">${u.silenced?'Silenciada':(u.passed?'Pasada':(chLbl[u.channel]||'Alerta'))}</span>
    </div>`).join('')}</div>`
   :'<p class="mu" style="margin:0;font-size:12px">No quedan alertas pendientes para el resto de hoy.</p>');

 return `${hd('Centro de Notificaciones · PC y Celular')}
 <div class="modal-bd" data-testid="notif-modal-body">
  <div class="notif-status-card ${statusCls}">
   <div class="notif-status-top">
    <div class="grow">
     <div class="notif-status-badge"><span class="notif-status-dot" aria-hidden="true"></span><span>${esc(statusTitle)}</span></div>
     <p class="notif-status-desc">${esc(statusDesc)}</p>
    </div>
   </div>
   <div class="notif-actions">
    ${p==='default'?`<button type="button" class="btn" data-a="ntfPerm" data-testid="ntf-perm-btn">${IC.bell}<span>Activar en este dispositivo</span></button>`:(p==='denied'?`<button type="button" class="btn-s" data-a="ntfPerm" data-testid="ntf-perm-btn">${IC.bell}<span>Reintentar permiso</span></button>`:'')}
    <button type="button" class="btn-s" data-a="ntfTestNow" data-testid="ntf-test-now">Probar ahora</button>
    <button type="button" class="btn-s" data-a="ntfTestDelay" data-testid="ntf-test-delay">Probar en 5 s</button>
   </div>
  </div>

  ${pwaBanner}

  <div class="notif-sec">
   <div class="notif-sec-hd"><h4>Ajustes generales</h4><span>Sincronizados con tu cuenta</span></div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Notificaciones activas</div>
     <div class="notif-row-sub">Activa o pausa todas las alertas automáticas en PC y celular.</div>
    </div>
    <div class="notif-row-ctrl">${sw('ntfEnabled',cfg.enabled,'data-testid="ntf-master-toggle"')}</div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Antelación del aviso</div>
     <div class="notif-row-sub">Cuánto tiempo antes avisar para tus rutinas y bloques de entrenamiento.</div>
    </div>
    <div class="notif-row-ctrl">
     <select data-c="ntfLead" data-testid="ntf-lead-select" style="width:154px">${leadOpts}</select>
    </div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Sonido suave y vibración</div>
     <div class="notif-row-sub">Tono discreto en PC/celular y vibración háptica en dispositivos móviles.</div>
    </div>
    <div class="notif-row-ctrl">
     <label class="notif-time-chip"><span>Sonido</span>${sw('ntfSound',cfg.sound)}</label>
     <label class="notif-time-chip"><span>Vibrar</span>${sw('ntfVibrate',cfg.vibrate)}</label>
    </div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Modo silencio</div>
     <div class="notif-row-sub">Evita cualquier notificación dentro de esta franja horaria.</div>
    </div>
    <div class="notif-row-ctrl">
     <div class="notif-time-pair">
      <label class="notif-time-chip"><span>De</span><input type="time" data-c="ntfTime" data-f="quietStart" value="${esc(cfg.quietStart)}"></label>
      <label class="notif-time-chip"><span>a</span><input type="time" data-c="ntfTime" data-f="quietEnd" value="${esc(cfg.quietEnd)}"></label>
     </div>
     ${sw('ntfQuiet',cfg.quietEnabled,'data-testid="ntf-quiet-toggle"')}
    </div>
   </div>
  </div>

  <div class="notif-sec">
   <div class="notif-sec-hd"><h4>Alertas por módulo</h4><span>Elige qué avisos recibir</span></div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Rutinas programadas</div>
     <div class="notif-row-sub">Usa la hora y días configurados en cada rutina si aún no la marcas hecha.</div>
    </div>
    <div class="notif-row-ctrl">${sw('ntfCh',cfg.channels.rutinas,'data-ch="rutinas" data-testid="ntf-ch-rutinas"')}</div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Entrenamiento</div>
     <div class="notif-row-sub">Avisa en días activos si tu bloque de mañana o noche sigue pendiente.</div>
    </div>
    <div class="notif-row-ctrl">
     <div class="notif-time-pair">
      <label class="notif-time-chip"><span>Mañana</span><input type="time" data-c="ntfTime" data-f="trainMorning" value="${esc(cfg.trainMorning)}"></label>
      <label class="notif-time-chip"><span>Noche</span><input type="time" data-c="ntfTime" data-f="trainNight" value="${esc(cfg.trainNight)}"></label>
     </div>
     ${sw('ntfCh',cfg.channels.entrenamiento,'data-ch="entrenamiento" data-testid="ntf-ch-entrenamiento"')}
    </div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Hábitos pendientes</div>
     <div class="notif-row-sub">Recordatorio diario si aún quedan hábitos sin completar.</div>
    </div>
    <div class="notif-row-ctrl">
     <label class="notif-time-chip"><input type="time" data-c="ntfTime" data-f="habitsTime" value="${esc(cfg.habitsTime)}"></label>
     ${sw('ntfCh',cfg.channels.habitos,'data-ch="habitos" data-testid="ntf-ch-habitos"')}
    </div>
   </div>
   <div class="notif-row">
    <div class="notif-row-info">
     <div class="notif-row-title">Descanso y sueño</div>
     <div class="notif-row-sub">Avisa a tu hora objetivo si aún no registraste "Me acuesto".</div>
    </div>
    <div class="notif-row-ctrl">
     <label class="notif-time-chip"><input type="time" data-c="ntfTime" data-f="sleepTime" value="${esc(cfg.sleepTime)}"></label>
     ${sw('ntfCh',cfg.channels.descanso,'data-ch="descanso" data-testid="ntf-ch-descanso"')}
    </div>
   </div>
  </div>

  <div class="notif-sec">
   <div class="notif-sec-hd"><h4>Recordatorios personalizados</h4><span>${cfg.custom.length} configurados</span></div>
   ${customListHtml}
   <div class="notif-custom-form">
    <div class="field-lbl" style="margin:0">Añadir nuevo recordatorio</div>
    <div class="notif-custom-grid">
     <input id="ntfTitle" data-i="ntfDraft" data-f="ntfDraftTitle" value="${esc(ui.ntfDraftTitle)}" maxlength="80" placeholder="Título (ej. Hidratación, Revisar pendientes)">
     <input id="ntfTime" type="time" data-c="ntfDraft" data-f="ntfDraftTime" value="${esc(ui.ntfDraftTime)}">
    </div>
    <div class="notif-custom-grid-2">
     <input id="ntfBody" data-i="ntfDraft" data-f="ntfDraftBody" value="${esc(ui.ntfDraftBody)}" maxlength="180" placeholder="Mensaje opcional del aviso">
     <select id="ntfTab" data-c="ntfDraft" data-f="ntfDraftTab" aria-label="Módulo al abrir">${tabOpts}</select>
    </div>
    <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
     <div class="seg" style="margin:0">${dayChips}</div>
     <button type="button" class="btn" data-a="ntfCustomAdd" data-testid="ntf-custom-add">${IC.plus}<span>Añadir</span></button>
    </div>
   </div>
  </div>

  <div class="notif-sec">
   <div class="notif-sec-hd"><h4>Próximas alertas de hoy</h4><span>Orden cronológico</span></div>
   ${upcomingHtml}
  </div>
 </div>
 <div class="modal-ft">
  <button type="button" class="btn" data-a="closeModal">Listo</button>
 </div>`;
}

/* ==================== ASISTENTE IA (EXCEL -> GRIMORIO) ==================== */
function aiCountPlan(plan){
 if(!plan)return {tbl:0,tblRows:0,bib:0,trn:0,hab:0,total:0};
 const tbl=(plan.tables||[]).length;
 const tblRows=(plan.tables||[]).reduce((s,t)=>s+((t.rows||[]).length),0);
 const bib=(plan.biblioteca||[]).length;
 const tr=plan.training||{};
 const trn=(tr.goals||[]).length+(tr.protocols||[]).length+(tr.weekPlan||[]).length+(tr.cycleName?1:0);
 const hab=(plan.habits||[]).length+(plan.counters||[]).length+(plan.routines||[]).length;
 return {tbl,tblRows,bib,trn,hab,total:tbl+bib+trn+hab};
}

function renderAiFillModal(hd){
 const af=aiFill,res=af.result,cnt=aiCountPlan(res);
 const hasInput=!!(af.fileBase64||(af.rawText&&af.rawText.trim()));
 const hasSelected=!!(res&&(
  (cnt.tbl>0&&af.sel.tablas)||
  (cnt.bib>0&&af.sel.biblioteca)||
  (cnt.trn>0&&af.sel.entrenamiento)||
  (cnt.hab>0&&af.sel.habitos)
 ));
 const targetOpts=[
  ['auto','Auto-detectar módulos automáticamente'],
  ['tablas','Base de datos (Tablas y filas)'],
  ['biblioteca','Biblioteca (Libros, Audiolibros, Series, Mangas, Anime)'],
  ['entrenamiento','Entrenamiento (Objetivos, Semana, Protocolos)'],
  ['habitos','Hábitos, consumos y rutinas']
 ];

 let prevHtml='';
 if(af.busy){
  prevHtml=`<div class="ai-busy-bar" data-testid="ai-busy"><span class="auth-spin" aria-hidden="true"></span><span>Analizando estructura de columnas y rellenando campos con IA…</span></div>`;
 }else if(res){
  const sheetNames=af.meta&&Array.isArray(af.meta.sheets)?af.meta.sheets.map(s=>s.name).filter(Boolean):[];
  const metaTxt=af.meta?`${af.meta.sheetCount} ${af.meta.sheetCount===1?'hoja':'hojas'} · ${af.meta.totalRows} filas detectadas`+(sheetNames.length?' ('+sheetNames.join(', ')+')':''):'';
  const secCards=[];
  if(cnt.tbl>0){
   const samples=res.tables.slice(0,4).map(t=>`<li><strong>${esc(clean(t.name))}</strong> · ${(t.rows||[]).length} filas (${(t.columns||[]).length} columnas)</li>`).join('');
   secCards.push(`<div class="ai-sec-card"><div class="ai-sec-hd"><label><input type="checkbox" data-c="aiSec" data-k="tablas"${af.sel.tablas?' checked':''}><span>Base de datos</span></label><span class="mono sec" style="font-size:11px">${cnt.tbl} ${cnt.tbl===1?'tabla':'tablas'} · ${cnt.tblRows} filas</span></div><ul class="ai-sample">${samples}</ul></div>`);
  }
  if(cnt.bib>0){
   const samples=res.biblioteca.slice(0,5).map(b=>`<li><strong>${esc(clean(b.title))}</strong> · ${esc(TYPES[b.category]?TYPES[b.category][0]:b.category)}${b.author?' — '+esc(clean(b.author)):''} (${esc(clean(b.status))})</li>`).join('');
   secCards.push(`<div class="ai-sec-card"><div class="ai-sec-hd"><label><input type="checkbox" data-c="aiSec" data-k="biblioteca"${af.sel.biblioteca?' checked':''}><span>Biblioteca</span></label><span class="mono sec" style="font-size:11px">${cnt.bib} ${cnt.bib===1?'título':'títulos'}</span></div><ul class="ai-sample">${samples}${cnt.bib>5?`<li>+${cnt.bib-5} elementos adicionales</li>`:''}</ul></div>`);
  }
  if(cnt.trn>0){
   const tr=res.training||{};
   const parts=[];
   if(tr.cycleName)parts.push(`<li>Plan: <strong>${esc(clean(tr.cycleName))}</strong></li>`);
   (tr.goals||[]).slice(0,3).forEach(g=>parts.push(`<li>Objetivo: <strong>${esc(clean(g.title))}</strong> (Meta ${g.target} ${esc(clean(g.unit))})</li>`));
   (tr.protocols||[]).slice(0,3).forEach(p=>parts.push(`<li>Protocolo: <strong>${esc(clean(p.title))}</strong> (${(p.items||[]).length} ejercicios)</li>`));
   if((tr.weekPlan||[]).length)parts.push(`<li>Horario semanal: ${(tr.weekPlan||[]).length} días configurados</li>`);
   secCards.push(`<div class="ai-sec-card"><div class="ai-sec-hd"><label><input type="checkbox" data-c="aiSec" data-k="entrenamiento"${af.sel.entrenamiento?' checked':''}><span>Entrenamiento</span></label><span class="mono sec" style="font-size:11px">${cnt.trn} elementos</span></div><ul class="ai-sample">${parts.join('')}</ul></div>`);
  }
  if(cnt.hab>0){
   const parts=[];
   if((res.habits||[]).length)parts.push(`<li>Hábitos: ${res.habits.slice(0,5).map(h=>esc(clean(typeof h==='string'?h:h.name))).join(', ')}</li>`);
   if((res.counters||[]).length)parts.push(`<li>Consumos: ${res.counters.slice(0,5).map(c=>esc(clean(typeof c==='string'?c:c.name))).join(', ')}</li>`);
   if((res.routines||[]).length)parts.push(`<li>Rutinas: ${res.routines.slice(0,4).map(r=>esc(clean(r.name))+' ('+esc(r.time)+')').join(', ')}</li>`);
   secCards.push(`<div class="ai-sec-card"><div class="ai-sec-hd"><label><input type="checkbox" data-c="aiSec" data-k="habitos"${af.sel.habitos?' checked':''}><span>Hábitos y rutinas</span></label><span class="mono sec" style="font-size:11px">${cnt.hab} elementos</span></div><ul class="ai-sample">${parts.join('')}</ul></div>`);
  }
  prevHtml=`<div class="ai-preview" data-testid="ai-preview">
   <div class="ai-sum"><div>${esc(clean(res.summary||'Análisis completado.'))}</div>${metaTxt?`<div class="ai-sum-meta mono">${esc(metaTxt)}</div>`:''}</div>
   ${secCards.length?secCards.join(''):'<p class="empty">No se detectaron registros importables. Incluye encabezados de columna claros o escribe una instrucción adicional.</p>'}
  </div>`;
 }

 return `${hd('Asistente IA · Importar Excel')}
 <div class="modal-bd">
  <p class="sec" style="margin:0 0 12px;font-size:13px">Sube un archivo de Excel/CSV o pega una tabla copiada de tu hoja de cálculo. La IA interpretará columnas y filas para rellenar automáticamente los campos de tu Grimorio.</p>
  <label class="field">
   <span class="field-lbl">Destino sugerido</span>
   <select id="aiTarget" data-c="aiTarget" aria-label="Destino de importación IA">
    ${targetOpts.map(o=>`<option value="${o[0]}"${af.target===o[0]?' selected':''}>${o[1]}</option>`).join('')}
   </select>
  </label>
  <div class="ai-drop">
   <input type="file" id="aiFile" accept=".xlsx,.csv,.tsv,.txt" data-c="aiFilePick">
   <label class="ai-drop-info grow" for="aiFile" style="cursor:pointer">
    <span class="ai-drop-ico">${IC.file}</span>
    <span class="ai-drop-txt">
     <strong>${af.fileName?esc(af.fileName):'Seleccionar archivo Excel o CSV'}</strong>
     <span>${af.fileName?(Math.max(1,Math.round(af.fileSize/1024))+' KB · listo para analizar'):'Formatos admitidos: .xlsx, .csv, .tsv (máx. 5 MB)'}</span>
    </span>
   </label>
   ${af.fileName?`<button type="button" class="btn-s" data-a="aiClearFile">Quitar</button>`:`<label class="btn-s" for="aiFile" style="cursor:pointer">Elegir archivo</label>`}
  </div>
  <label class="field">
   <span class="field-lbl">O pega aquí una tabla desde Excel / Google Sheets</span>
   <textarea id="aiRawText" class="sm" data-i="aiRawText" placeholder="Ejemplo: Título, Autor, Género, Páginas, Estado&#10;Hábitos Atómicos, James Clear, Productividad, 320, Leyendo">${esc(af.rawText)}</textarea>
  </label>
  <label class="field" style="margin-bottom:0">
   <span class="field-lbl">Instrucciones opcionales para la IA</span>
   <input id="aiNotes" data-i="aiNotes" value="${esc(af.instructions)}" placeholder="Ej. Guardar en Base de datos como tabla de proyectos o importar a Entrenamiento">
  </label>
  ${af.err?`<div class="auth-err" style="margin-top:12px" role="alert">${esc(clean(af.err))}</div>`:''}
  ${prevHtml}
 </div>
 <div class="modal-ft">
  <button type="button" class="btn-s" data-a="closeModal"${af.busy?' disabled':''}>Cerrar</button>
  <button type="button" class="${hasSelected?'btn-s':'btn'}" data-a="aiAnalyze" data-testid="ai-analyze-btn"${af.busy||!hasInput?' disabled':''}>${IC.spark}<span>${af.busy?'Analizando…':(res?'Volver a analizar':'Analizar con IA')}</span></button>
  ${hasSelected?`<button type="button" class="btn" data-a="aiApply" data-testid="ai-apply-btn">${IC.check}<span>Aplicar a Grimorio</span></button>`:''}
 </div>`;
}

function safeImportKey(raw,existing){
 let k=clean(raw||'tabla').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,28)||'tabla';
 if(k==='__proto__'||k==='constructor'||k==='prototype')k='tabla_ia';
 if(!existing||!existing[k])return k;
 let n=2;
 while(existing[k+'_'+n])n++;
 return k+'_'+n;
}

function applyAiImportToState(plan,sel){
 const C=S.core;
 const stats={tables:0,rows:0,bib:0,trn:0,hab:0};
 let goTab='',goMv='',openCid='';

 if(sel.tablas&&(plan.tables||[]).length){
  const B=TB(),ord=C.tbl.ord;
  plan.tables.forEach(t=>{
   const tName=clean(t.name||'Tabla importada');
   const tKey=t.targetKey||t.key||'';
   const inCols=(t.columns||t.cols||[]).map(c=>({
    k:c.key||c.k||'col',
    l:clean(c.label||c.l||c.key||'Columna'),
    t:c.type||c.t||'t',
    o:(c.options||c.o)&&((c.options||c.o).length)?(c.options||c.o):undefined
   }));
   let matchKey=ord.find(k=>k===tKey||clean(B[k].n).toLowerCase()===tName.toLowerCase());
   if(matchKey&&B[matchKey]){
    const target=B[matchKey];
    const colKeys=new Set(target.cols.map(c=>c.k));
    inCols.forEach(col=>{
     if(!colKeys.has(col.k)&&col.k!=='__proto__'&&col.k!=='constructor'&&col.k!=='prototype'){
      target.cols.push(col.o?{k:col.k,l:col.l,t:col.t,o:col.o}:{k:col.k,l:col.l,t:col.t});
      colKeys.add(col.k);
     }
    });
    (t.rows||[]).forEach(r=>{
     const rowObj={id:uid()};
     Object.keys(r).forEach(k=>{if(k!=='id'&&k!=='__proto__'&&k!=='constructor'&&k!=='prototype')rowObj[k]=r[k]});
     target.rows.push(rowObj);
     stats.rows++;
    });
    stats.tables++;
    if(!openCid)openCid=matchKey;
   }else{
    const newKey=safeImportKey(tKey||tName,B);
    const cols=inCols.length?inCols:[{k:'item',l:'Elemento',t:'t'}];
    const hKey=cols[0].k;
    const statusCol=cols.find(c=>c.t==='s'||/estado/i.test(c.k));
    const sKey=statusCol?statusCol.k:'';
    const rows=(t.rows||[]).map(r=>{
     const rowObj={id:uid()};
     cols.forEach(c=>{rowObj[c.k]=r[c.k]!==undefined?r[c.k]:''});
     stats.rows++;
     return rowObj;
    });
    B[newKey]={n:tName,g:clean(t.group||'Importadas'),h:hKey,s:sKey,cols,rows};
    ord.push(newKey);
    stats.tables++;
    if(!openCid)openCid=newKey;
   }
  });
  if(openCid){goTab='pan';goMv='dat';ui.td=openCid;ui.datOpen=openCid;}
 }

 if(sel.biblioteca&&(plan.biblioteca||[]).length){
  let firstCat='';
  plan.biblioteca.forEach(item=>{
   const cat=TYPES[item.category]?item.category:'libros';
   const list=C.med[cat];
   const title=clean(item.title);
   if(!title)return;
   const totVal=Math.max(0,Number(item.total??item.tot)||0);
   const doneVal=Math.max(0,Number(item.done)||0);
   const dup=list.find(x=>clean(x.t).toLowerCase()===title.toLowerCase());
   if(dup){
    if(totVal&&!dup.tot)dup.tot=totVal;
    if(doneVal>dup.done)dup.done=doneVal;
    dup.x=Object.assign({},dup.x||{},{
     a:dup.x&&dup.x.a?dup.x.a:clean(item.author),
     f:dup.x&&dup.x.f?dup.x.f:clean(item.phase),
     s:clean(item.status)||(dup.x&&dup.x.s)||'Por Empezar',
     j:dup.x&&dup.x.j?dup.x.j:clean(item.notes)
    });
    dup.at=Date.now();
   }else{
    list.push({
     id:uid(),
     t:title,
     tot:totVal,
     done:doneVal,
     at:Date.now(),
     x:{
      o:list.length+1,
      a:clean(item.author),
      g:'',
      f:clean(item.phase),
      s:clean(item.status)||'Por Empezar',
      p:'',
      j:clean(item.notes)
     }
    });
   }
   stats.bib++;
   if(!firstCat)firstCat=cat;
  });
  if(firstCat&&!goTab){goTab='lib';ui.mt=firstCat;}
 }

 if(sel.entrenamiento&&plan.training){
  const tr=plan.training;
  const cy=curTrn();
  if(tr.cycleName){cy.name=clean(tr.cycleName);stats.trn++;}
  if(tr.subtitle){cy.subtitle=clean(tr.subtitle);}
  (tr.goals||[]).forEach(g=>{
   const title=clean(g.title);
   if(!title)return;
   const exists=cy.goals.find(x=>clean(x.title).toLowerCase()===title.toLowerCase());
   if(exists){
    exists.cur=Number(g.cur)||exists.cur;
    exists.target=Number(g.target)||exists.target;
    if(g.notes)exists.notes=clean(g.notes);
   }else{
    cy.goals.push({
     id:'g_'+uid(),
     title,
     cat:clean(g.cat||'Fuerza'),
     base:Number(g.base)||0,
     cur:Number(g.cur)||0,
     target:Number(g.target)||1,
     unit:clean(g.unit||'rep'),
     dir:g.dir==='down'?'down':'up',
     horizon:clean(g.horizon||'Ciclo 12 sem'),
     status:clean(g.status||'En curso'),
     notes:clean(g.notes||'')
    });
   }
   stats.trn++;
  });
  (tr.protocols||[]).forEach(p=>{
   const title=clean(p.title||p.name);
   if(!title)return;
   const pid='p_'+uid();
   cy.protocols[pid]={
    id:pid,
    cat:clean(p.cat||'Entrenamiento'),
    title,
    meta:clean(p.meta||'Personalizado'),
    zones:clean(p.zones||''),
    items:(p.items||[]).map((it,idx)=>({
     id:pid+'_'+(idx+1),
     n:clean(it.n||it.name),
     rx:clean(it.rx||it.sets||'3 × 10'),
     rest:clean(it.rest||'60 s'),
     cue:clean(it.cue||'')
    }))
   };
   stats.trn++;
  });
  (tr.weekPlan||[]).forEach(wd=>{
   const dayObj=cy.weekPlan.find(x=>x.d===wd.d);
   if(dayObj){
    if(wd.morning!==undefined)dayObj.morning=clean(wd.morning);
    if(wd.night!==undefined)dayObj.night=clean(wd.night);
    if(wd.sleep!==undefined)dayObj.sleep=clean(wd.sleep);
    if(wd.nutType)dayObj.nutType=wd.nutType;
    if(typeof wd.rest==='boolean')dayObj.rest=wd.rest;
    stats.trn++;
   }
  });
  if(stats.trn&&!goTab){goTab='trn';ui.trv='obj';}
 }

 if(sel.habitos){
  (plan.habits||[]).forEach(h=>{
   const nm=clean(typeof h==='string'?h:h.name);
   if(nm&&!C.hab.some(x=>clean(x.n).toLowerCase()===nm.toLowerCase())){
    C.hab.push({id:uid(),n:nm});
    stats.hab++;
   }
  });
  (plan.counters||[]).forEach(cn=>{
   const nm=clean(typeof cn==='string'?cn:cn.name);
   if(nm&&!C.con.some(x=>clean(x.n).toLowerCase()===nm.toLowerCase())){
    C.con.push({id:uid(),n:nm});
    stats.hab++;
   }
  });
  (plan.routines||[]).forEach(r=>{
   const nm=clean(r.name);
   if(nm&&!C.rut.some(x=>clean(x.n).toLowerCase()===nm.toLowerCase())){
    C.rut.push({id:uid(),n:nm,t:r.time||'08:00',d:Array.isArray(r.days)&&r.days.length?r.days:[1,2,3,4,5],dur:Number(r.durationMin??r.dur)||0});
    stats.hab++;
   }
  });
  if(stats.hab&&!goTab){goTab='hoy';}
 }

 const msgParts=[];
 if(stats.tables)msgParts.push(stats.tables+' tabla'+(stats.tables>1?'s':'')+' ('+stats.rows+' filas)');
 if(stats.bib)msgParts.push(stats.bib+' en Biblioteca');
 if(stats.trn)msgParts.push(stats.trn+' en Entrenamiento');
 if(stats.hab)msgParts.push(stats.hab+' hábitos/rutinas');
 const summary=msgParts.length?msgParts.join(' · '):'sin cambios nuevos';
 lg('Asistente IA importó: '+summary);
 mark(1,today);
 flush();
 closeModal();
 if(goTab){ui.tab=goTab;if(goMv)ui.mv=goMv;}
 render();
 toast('Importación IA aplicada: '+summary);
}

/* ==================== EXPORTACIÓN EXCEL (.XLSX NATIVO) ==================== */
const CRC32_T=(()=>{
 const t=new Uint32Array(256);
 for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[i]=c>>>0}
 return t;
})();
function crc32(bytes){
 let c=0xffffffff;
 for(let i=0;i<bytes.length;i++)c=CRC32_T[(c^bytes[i])&0xff]^(c>>>8);
 return (c^0xffffffff)>>>0;
}
function xmlEsc(v){
 return String(v==null?'':v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}
function colLetter(idx){
 let n=idx+1,o='';
 while(n>0){const r=(n-1)%26;o=String.fromCharCode(65+r)+o;n=Math.floor((n-1)/26)}
 return o;
}
function safeSheetName(raw,used){
 const base=(clean(raw||'Hoja').replace(/[\\/?*[\]:]/g,' ').replace(/^'+|'+$/g,'').replace(/\s{2,}/g,' ').trim()||'Hoja').slice(0,31).trim()||'Hoja';
 let c=base,n=2;
 while(used.has(c.toLowerCase())){const tag='_'+(n++);c=base.slice(0,Math.max(1,31-tag.length)).trim()+tag}
 used.add(c.toLowerCase());
 return c;
}
function buildSheetXml(sh){
 const all=[sh.headers].concat(sh.rows);
 const ws=sh.headers.map(h=>Math.min(48,Math.max(12,String(h).length+4)));
 sh.rows.slice(0,250).forEach(r=>{for(let c=0;c<sh.headers.length;c++){const l=String(r[c]==null?'':r[c]).length+3;if(l>ws[c])ws[c]=Math.min(48,l)}});
 const cols='<cols>'+ws.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>';
 const rows=all.map((r,ri)=>{
  const rn=ri+1,hd=ri===0;
  const cells=r.map((v,ci)=>{
   const ref=colLetter(ci)+rn,sa=hd?' s="1"':'';
   if(typeof v==='number'&&Number.isFinite(v))return `<c r="${ref}"${sa}><v>${v}</v></c>`;
   if(typeof v==='boolean')return `<c r="${ref}" t="inlineStr"${sa}><is><t>${v?'Sí':'No'}</t></is></c>`;
   return `<c r="${ref}" t="inlineStr"${sa}><is><t xml:space="preserve">${xmlEsc(v==null?'':v)}</t></is></c>`;
  }).join('');
  return `<row r="${rn}"${hd?' ht="22" customHeight="1"':''}>${cells}</row>`;
 }).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${rows}</sheetData></worksheet>`;
}
function buildXlsxBytes(sheetsIn){
 const enc=new TextEncoder(),used=new Set();
 const sheets=(sheetsIn.length?sheetsIn:[{name:'Datos',headers:['Sin datos'],rows:[]}]).map(s=>Object.assign({},s,{safe:safeSheetName(s.name,used)}));
 const files=[];
 const add=(name,text)=>files.push({name,data:enc.encode(text)});
 add('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
 add('_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
 add('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xmlEsc(s.safe)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
 add('xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
 add('xl/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B234A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`);
 sheets.forEach((s,i)=>add(`xl/worksheets/sheet${i+1}.xml`,buildSheetXml(s)));

 const locals=[],centrals=[];
 let off=0;
 files.forEach(f=>{
  const nb=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
  const lh=new Uint8Array(30+nb.length),lv=new DataView(lh.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);
  lv.setUint32(14,crc,true);lv.setUint32(18,sz,true);lv.setUint32(22,sz,true);lv.setUint16(26,nb.length,true);
  lh.set(nb,30);
  locals.push(lh,f.data);

  const ch=new Uint8Array(46+nb.length),cv=new DataView(ch.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,sz,true);cv.setUint32(24,sz,true);cv.setUint16(28,nb.length,true);cv.setUint32(42,off,true);
  ch.set(nb,46);
  centrals.push(ch);
  off+=lh.length+sz;
 });
 const csz=centrals.reduce((s,p)=>s+p.length,0);
 const eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);
 ev.setUint32(12,csz,true);ev.setUint32(16,off,true);
 const out=new Uint8Array(off+csz+22);
 let pos=0;
 locals.forEach(p=>{out.set(p,pos);pos+=p.length});
 centrals.forEach(p=>{out.set(p,pos);pos+=p.length});
 out.set(eocd,pos);
 return out;
}

function collectExcelSheets(){
 const c=S.core,M=c.mes,sheets=[];
 const allDays=Object.keys(S.days).filter(k=>k===today||has(S.days[k])).sort();
 const totalMed=Object.keys(TYPES).reduce((s,k)=>s+c.med[k].length,0);
 const months=[...new Set(Object.keys(M.plan).concat([MK()]))].sort();

 /* 1. Resumen General */
 sheets.push({
  name:'Resumen_General',
  headers:['Indicador','Valor'],
  rows:[
   ['Fecha de exportación',syncToday()+' '+hm()],
   ['Mes activo en panel',mLabel(MK())],
   ['Días con registro',allDays.length],
   ['Hábitos configurados',c.hab.length],
   ['Consumos configurados',c.con.length],
   ['Rutinas programadas',c.rut.length],
   ['Elementos en Biblioteca',totalMed],
   ['Géneros de libros',c.gen.length],
   ['Tablas en Base de datos',c.tbl.ord.length],
   ['Composiciones en Estudio lírico',c.lyr.length],
   ['Registros de Rol IA',ROL().regs.length]
  ]
 });

 /* 2. Panel Mensual */
 const pfHeaders=PF.map(f=>clean(f.l));
 const panRows=months.map(mk=>{
  const pl=PL(mk),d=DS(pl),mo=+(mk.split('-')[1]||1),q=Math.ceil(mo/3),X=INFX();
  const nI=X.filter((_,i)=>d.inf[i]).length;
  const picks=PF.map(f=>(pl.pick[f.k]||[]).map(id=>itemName(f,id)||'').filter(Boolean).join('; '));
  return [mk,mLabel(mk),clean(M.cfg.trim[q-1]||'')].concat(picks).concat([
   clean(d.cri),clean(d.proy.t),clean(d.proy.d),clean(d.ag.n),clean(d.ag.d),
   clean(d.prog),clean(d.ref.t),clean(d.est[0]),clean(d.est[1]),nI+'/'+X.length
  ]);
 });
 sheets.push({
  name:'Panel_Mensual',
  headers:['Código Mes','Mes','Trimestre'].concat(pfHeaders).concat(['Notas de criterios','Proyecto (Título)','Proyecto (Descripción)','Agente IA (Nombre)','Agente IA (Descripción)','Programación','Reforma en la casa','Estudio mercado 1','Estudio mercado 2','Informes completados']),
  rows:panRows
 });

 /* 3. Informes y Hitos */
 const infRows=[];
 const Xinf=INFX();
 months.forEach(mk=>{
  const pl=PL(mk),d=DS(pl),dim=daysInMonth(mk);
  Xinf.forEach((x,i)=>{
   const targetDay=Math.max(1,Math.min(dim,Math.round(((i+1)/(Xinf.length+1))*dim)));
   const done=!!d.inf[i];
   infRows.push([mk,mLabel(mk),i+1,clean(x.n),done?'Completado':'Pendiente',done?(d.infAt[i]||mk+'-'+pad(targetDay)):'','Día '+targetDay,x.p!==null?x.p:'']);
  });
 });
 sheets.push({
  name:'Informes_Hitos',
  headers:['Código Mes','Mes','N.º','Informe','Estado','Fecha entrega','Meta sugerida','Avance tabla (%)'],
  rows:infRows
 });

 /* 4. Planeación de Ciclos (Alineación, Bloques, Cierre) */
 const planRows=[];
 const stMap={ok:'Cumplido',no:'No cumplido',pe:'Pendiente'};
 months.forEach(mk=>{
  const pl=PL(mk);
  M.cfg.ctx.forEach(r=>{
   const val=pl.ctx[r.k];
   if(val!==undefined&&String(val).trim()!=='')planRows.push([mk,'Alineación',clean(r.l),'',clean(val)]);
  });
  M.cfg.bloques.forEach(b=>{
   const st=stMap[pl.st[b.id]||'pe'];
   const det=b.f.map(f=>{
    const vals=(pl.pick[f.k]||[]).map(id=>itemName(f,id)||'').filter(Boolean);
    return vals.length?clean(f.l)+': '+vals.join(', '):'';
   }).filter(Boolean).join(' | ');
   planRows.push([mk,'Bloque',clean(b.n),st,det]);
  });
  M.cfg.cierre.forEach(r=>{
   const val=pl.cierre[r.k];
   if(val!==undefined&&String(val).trim()!=='')planRows.push([mk,'Cierre mensual',clean(r.l),'',clean(val)]);
  });
 });
 sheets.push({
  name:'Planeacion_Ciclos',
  headers:['Mes','Sección','Elemento','Estado','Detalle / Respuesta'],
  rows:planRows
 });

 /* 5. Fechas Clave */
 sheets.push({
  name:'Fechas_Clave',
  headers:['Mes','Trimestre','Fechas relevantes','Uso sugerido'],
  rows:M.fechas.map(f=>[clean(f.m),clean(f.q),clean(f.f),clean(f.u)])
 });

 /* 6. Registro Diario */
 const dayRows=allDays.map(k=>{
  const e=S.days[k],h=hrsOf(e);
  const hd=c.hab.filter(x=>e.h[x.id]).map(x=>clean(x.n));
  const cs=c.con.filter(x=>e.c[x.id]).map(x=>clean(x.n)+': '+e.c[x.id]);
  const rd=c.rut.filter(x=>e.r[x.id]).map(x=>clean(x.n));
  const exf=Object.keys(e.ex||{}).filter(L=>e.ex[L].fin).map(L=>'Día '+L);
  const inv=(e.invs||[]).map(x=>clean(x.m)+': '+clean(x.s));
  const pg=Object.values(e.p||{}).filter(x=>x.n).map(x=>(x.n>0?'+':'')+x.n+' '+TYPES[x.k][1]+' de '+clean(x.t));
  const ly=Object.keys(e.l||{}).map(id=>c.lyr.find(x=>x.id===id)).filter(Boolean).map(x=>clean(x.t)||'Sin título');
  return [
   k,e.bed||'',e.wake||'',h?Math.round(h*10)/10:'',
   hd.join('; '),hd.length,cs.join('; '),rd.join('; '),
   exf.join('; '),inv.join(' | '),pg.join('; '),ly.join('; '),
   (e.lg||[]).length,e.updatedAt?hm(new Date(e.updatedAt)):''
  ];
 });
 sheets.push({
  name:'Registro_Diario',
  headers:['Fecha','Acostarse','Levantarse','Horas descanso','Hábitos completados','N.º hábitos','Consumos','Rutinas completadas','Ejercicio terminado','Investigaciones selladas','Avances biblioteca','Letras editadas','Eventos del día','Último guardado'],
  rows:dayRows
 });

 /* 7. Historial de Cambios por Día */
 const logRows=[];
 allDays.forEach(k=>{
  const e=S.days[k];
  (e.lg||[]).forEach(ev=>logRows.push([k,hm(new Date(ev.t)),clean(ev.s)]));
 });
 sheets.push({
  name:'Historial_Cambios',
  headers:['Fecha','Hora','Cambio registrado'],
  rows:logRows
 });

 /* 8. Rutinas, Ejercicio y Métodos de Investigación */
 const rutRows=c.rut.map(r=>[
  'Rutina',clean(r.n),r.t||'',WK.filter(d=>r.d.includes(d)).map(d=>DN[d]).join(' '),
  r.dur||'',r.rp||'',r.sr||''
 ]);
 const Xex=EXP();
 LET.forEach(L=>{
  rutRows.push(['Ejercicio · Día '+L,'Base','','',Xex.plan[L].l.map(x=>clean(x.t)).join('; '),'','']);
  rutRows.push(['Ejercicio · Día '+L,'Complemento / técnica','','',Xex.plan[L].r.map(x=>clean(x.t)).join('; '),'','']);
 });
 INVD().methods.forEach(m=>{
  rutRows.push(['Método Investigación',clean(m.t),'','',clean(m.w),m.s.map((s,i)=>(i+1)+'. '+clean(s.t)).join(' | '),m.s.length]);
 });
 sheets.push({
  name:'Rutinas_y_Metodos',
  headers:['Tipo','Nombre','Hora','Días','Duración / Enfoque','Repeticiones / Pasos','Series / N.º pasos'],
  rows:rutRows
 });

 /* 9. Biblioteca (Libros, Audiolibros, Series, Mangas, Anime) */
 const medRows=[];
 Object.keys(TYPES).forEach(tp=>{
  const T=TCFG[tp],un=TYPES[tp][1];
  c.med[tp].slice().sort((a,b)=>((a.x&&a.x.o)||0)-((b.x&&b.x.o)||0)).forEach(i=>{
   const x=i.x||{},pct=i.tot?Math.round(Math.min(100,i.done/i.tot*100)):0;
   const exTxt=(T.ex||[]).map(e=>x[e[0]]?e[1]+': '+clean(x[e[0]]):'').filter(Boolean).join(' | ');
   medRows.push([
    TYPES[tp][0],x.o||'',clean(i.t),clean(x.a),clean(x.s)||ESTADOS[0],
    i.done||0,i.tot||0,un,pct,clean(x.g),clean(x.f),tp==='libros'?!!x.pdf:'',
    clean(x.p),clean(x.j),exTxt,i.at?new Date(i.at).toLocaleString('es'):''
   ]);
  });
 });
 sheets.push({
  name:'Biblioteca_Medios',
  headers:['Categoría','Orden','Título','Autor / Plataforma','Estado','Avance','Total','Unidad','Progreso (%)','Género','Fase / Arco','PDF','Propósito / Sinopsis','Notas','Campos extra','Última actualización'],
  rows:medRows
 });

 /* 10. Catálogo de Géneros */
 const genRows=c.gen.map(g=>{
  const gn=clean(g.n),bs=c.med.libros.filter(i=>i.x&&clean(i.x.g)===gn);
  const tot=bs.reduce((s,i)=>s+(i.tot||0),0),rd=bs.reduce((s,i)=>s+(i.done||0),0);
  return [gn,clean(g.k),clean(g.e),bs.length,tot,rd,Math.max(0,tot-rd)];
 });
 sheets.push({
  name:'Generos_Libros',
  headers:['Género','Categoría','Enfoque estratégico','Libros','Páginas totales','Páginas leídas','Páginas restantes'],
  rows:genRows
 });

 /* 11. Estudio Lírico */
 sheets.push({
  name:'Estudio_Lirico',
  headers:['Título','Versos','Última edición','Contenido'],
  rows:c.lyr.map(x=>[clean(x.t)||'Sin título',x.b.split('\n').filter(l=>l.trim()).length,x.u?new Date(x.u).toLocaleString('es'):'',x.b])
 });

 /* 12. Rol IA · Registro de cambios */
 sheets.push({
  name:'Rol_IA_Cambios',
  headers:['Mes','Categoría','Fecha y hora','Cambio / Nota'],
  rows:ROL().regs.slice().sort((a,b)=>b.ts-a.ts).map(g=>[g.m||'',clean(g.c),g.ts?new Date(g.ts).toLocaleString('es'):'',clean(g.t)])
 });

 /* 13+. Todas las tablas de Base de datos con fórmulas calculadas */
 const B=TB();
 c.tbl.ord.forEach(cid=>{
  const T=B[cid];if(!T)return;
  const headers=T.cols.map(col=>clean(col.l));
  const rows=T.rows.map(r=>T.cols.map(col=>{
   const v=cget(r,col,T);
   if(typeof v==='number'&&Number.isFinite(v))return v;
   return clean(v);
  }));
  sheets.push({name:'BD_'+clean(T.n),headers,rows});
 });

 sheets.push(...collectTrainingExcelSheets());

 return sheets;
}

/* ==================== ACCIONES ==================== */
const A={
 nav(d){
  ui.tab=d.tab;if(d.mv)ui.mv=d.mv;if(d.mv==='dat')ui.datOpen='';ui.sbOpen=false;ui.xo=ui.vo=ui.ro=null;
  $('#shell').classList.remove('sb-open');
  render();
  const v=$('#v');v.classList.remove('in');void v.offsetWidth;v.classList.add('in');window.scrollTo(0,0);
 },
 sbToggle(){
  ui.sbCol=!ui.sbCol;
  $('#shell').classList.toggle('sb-col',ui.sbCol);
  const b=$('#sbToggleBot');
  if(b){
   const lbl=ui.sbCol?'Expandir menú lateral':'Colapsar menú lateral';
   b.setAttribute('aria-expanded',String(!ui.sbCol));
   b.setAttribute('aria-label',lbl);
   b.setAttribute('title',lbl);
  }
  const l=$('#sbToggleLbl');
  if(l)l.textContent=ui.sbCol?'Expandir menú':'Colapsar menú';
 },
 sbOpen(){ui.sbOpen=true;$('#shell').classList.add('sb-open')},
 sbClose(){ui.sbOpen=false;$('#shell').classList.remove('sb-open')},
 openModal(d){openModal(d.m)},
 closeModal(){closeModal()},
 openPick(d){ui.pk=d.k;ui.pq='';openModal('pick')},
 exportHtml(){
  const clone=document.documentElement.cloneNode(true);
  clone.querySelectorAll('script[src*="/@vite"],script[type="module"],#authGate').forEach(s=>s.remove());
  const clBody=clone.querySelector('body');if(clBody)clBody.removeAttribute('data-auth');
  const clShell=clone.querySelector('#shell');if(clShell){clShell.removeAttribute('aria-hidden');clShell.removeAttribute('inert')}
  const clProf=clone.querySelector('#sbProf');if(clProf)clProf.innerHTML='';
  const out='<!doctype html>\n'+clone.outerHTML;
  const blob=new Blob([out],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='Grimorio_Refactorizado.html';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  toast('Archivo HTML autocontenido descargado');
 },
 exportExcel(){
  const sheets=collectExcelSheets();
  const bytes=buildXlsxBytes(sheets);
  const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download='Grimorio_Datos_'+syncToday()+'.xlsx';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  lg('Exportó libro de Excel ('+sheets.length+' hojas)');
  toast('Excel descargado ('+sheets.length+' hojas)');
 },
 datEnter(d){
  const sel=$('#datTableSel');
  const cid=(d&&d.cid)||(sel&&sel.value)||ui.td||S.core.tbl.ord[0];
  if(!cid||!TB()[cid])return;
  ui.td=cid;ui.datOpen=cid;ui.ts='';ui.tf='';ui.tl=30;ui.datSort={k:'',dir:1};
  render();window.scrollTo(0,0);
 },
 datBack(){ui.datOpen='';ui.ts='';ui.tf='';render();window.scrollTo(0,0)},
 datSort(d){
  if(ui.datSort&&ui.datSort.k===d.k)ui.datSort.dir=-ui.datSort.dir;
  else ui.datSort={k:d.k,dir:1};
  const l=$('#tl');if(l)l.innerHTML=tList();
 },
 datRowEdit(d){ui.datRow=d.r;openModal('editRow')},
 fxInsert(d){
  const inp=$('#nfxExpr');if(!inp)return;
  const s=inp.selectionStart??inp.value.length,e=inp.selectionEnd??inp.value.length;
  inp.value=inp.value.slice(0,s)+d.ref+inp.value.slice(e);
  inp.focus();
  const pos=s+d.ref.length;inp.setSelectionRange(pos,pos);
  I.fxDraft(inp.value,{cid:inp.dataset.cid});
 },
 fxPreset(d){
  const T=TB()[d.cid];if(!T)return;
  const nums=T.cols.filter(c=>c.t==='n'||c.t==='p');
  const a=nums[0]?nums[0].k:'col1',b=nums[1]?nums[1].k:a;
  const inp=$('#nfxExpr'),nm=$('#nfxName'),sf=$('#nfxSuf');
  if(!inp)return;
  if(d.p==='sub'){inp.value=`[${a}] - [${b}]`;if(nm&&!nm.value)nm.value='Diferencia';if(sf)sf.value=''}
  else if(d.p==='pct'){inp.value=`ROUND(([${b}] / [${a}]) * 100, 1)`;if(nm&&!nm.value)nm.value='Avance %';if(sf)sf.value='%'}
  else if(d.p==='sum'){inp.value=`SUM([${a}], [${b}])`;if(nm&&!nm.value)nm.value='Total';if(sf)sf.value=''}
  else if(d.p==='avg'){inp.value=`AVG([${a}], [${b}])`;if(nm&&!nm.value)nm.value='Promedio';if(sf)sf.value=''}
  I.fxDraft(inp.value,{cid:d.cid});
 },
 tcaddFx(d){
  const T=TB()[d.cid];if(!T)return;
  const nm=($('#nfxName')?$('#nfxName').value:'').trim();
  const expr=($('#nfxExpr')?$('#nfxExpr').value:'').trim();
  const suf=($('#nfxSuf')?$('#nfxSuf').value:'').trim();
  if(!nm){toast('Escribe un nombre para la fórmula');return}
  if(!expr){toast('Escribe la expresión de la fórmula');return}
  const testVal=evalCustomFx(expr,()=>1);
  if(testVal===''&&!expr.includes('/')){toast('Revisa la sintaxis de la fórmula');return}
  const slug=clean(nm).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,18)||'fx';
  const colKey=T.cols.some(c=>c.k===slug)?slug+'_'+uid().slice(0,3):slug;
  const newCol={k:colKey,l:clean(nm),t:'n',fx:expr};
  if(suf)newCol.suf=clean(suf);
  T.cols.push(newCol);
  lg('Datos '+clean(T.n)+': creó fórmula en vivo '+clean(nm));
  mark(1,today);render();renderModal();toast('Fórmula en vivo añadida');
 },
 tgrp(d){const k=S.core.tbl.ord.find(x=>(clean(TB()[x].g)||'Otros')===d.g);if(k){ui.td=k;ui.ts='';ui.tf='';ui.tl=30;ui.to='';render()}},
 tsel(d){ui.td=d.cid;ui.ts='';ui.tf='';ui.tl=30;ui.to='';render()},
 tadd(d){
  const T=TB()[d.cid],r={id:uid()};
  const nt=$('#ntitle')?$('#ntitle').value.trim():'';
  const ns=$('#nstat')?$('#nstat').value:'';
  T.cols.forEach(c=>{if(!isFxCol(c))r[c.k]=''});
  r[T.h]=nt||'Nueva fila';
  if(T.s){const sc=T.cols.find(c=>c.k===T.s);r[T.s]=ns||clean((sc.o||[''])[0]||'')}
  T.rows.unshift(r);ui.datOpen=d.cid;
  lg('Datos '+clean(T.n)+': nueva fila');mark(1,today);closeModal();render();toast('Fila creada');
 },
 trm(d,t){if(!conf('t'+d.r,t))return;const T=TB()[d.cid];T.rows=T.rows.filter(r=>r.id!==d.r);lg('Datos '+clean(T.n)+': eliminó fila');mark(1,today);if(ui.modal==='editRow')closeModal();render()},
 tmore(){ui.tl+=30;const l=$('#tl');if(l)l.innerHTML=tList()},
 tcadd(d){const v=$('#ncl').value.trim(),tp=$('#nclt')?$('#nclt').value:'t';if(!v)return;const T=TB()[d.cid];const slug=clean(v).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,18)||'col';const colKey=T.cols.some(c=>c.k===slug)?'x'+uid().slice(0,5):slug;const nc={k:colKey,l:clean(v),t:tp};if(tp==='s')nc.o=['Pendiente','En curso','Completado'];T.cols.push(nc);lg('Datos '+clean(T.n)+': añadió columna '+clean(v));mark(1,today);render();renderModal()},
 tcrm(d,t){const T=TB()[d.cid];if(d.k===T.h||d.k===T.s){toast('Esa columna es la base de la tabla');return}if(!conf('tc'+d.k,t))return;T.cols=T.cols.filter(c=>c.k!==d.k);T.rows.forEach(r=>{delete r[d.k]});lg('Datos '+clean(T.n)+': eliminó columna');mark(1,today);render();renderModal()},
 ropen(d){const r=S.core.rut.find(x=>x.id===d.id);if(!r)return;if(r.ex||/ejercicio/i.test(r.n)){ui.xo=LET[EXP().next];ui.xe=false}else{ui.ro=d.id;ui.re=false}render();window.scrollTo(0,0)},
 rback(){ui.ro=null;ui.re=false;render()},
 red(){ui.re=!ui.re;render()},
 rdy(d){const r=S.core.rut.find(x=>x.id===d.id),n=Number(d.d);if(!r)return;r.d=r.d.includes(n)?r.d.filter(x=>x!==n):r.d.concat(n);lg('Rutina '+clean(r.n)+': actualizó días activos',1);mark(1,today);render()},
 rser(d){const e=D(syncToday());e.rs=e.rs||{};const k=Number(d.n);e.rs[d.id]=(e.rs[d.id]||0)>=k?k-1:k;lg('Rutina: serie '+e.rs[d.id]+' marcada',1);mark(0,today);render()},
 rfin(d){const r=S.core.rut.find(x=>x.id===d.id),e=D(syncToday());e.r[d.id]=true;lg('Rutina completada: '+clean(r.n)+(r.dur?' ('+r.dur+' min)':'')+(r.sr?', '+r.sr+' series':''));mark(0,today);render();toast('Rutina terminada')},
 rre(d){const e=D(syncToday());e.r[d.id]=false;if(e.rs)e.rs[d.id]=0;lg('Rutina reabierta');mark(0,today);render()},
 ivopen(d){ui.vo=d.id;ui.ve=false;render();window.scrollTo(0,0)},
 ivback(){ui.vo=null;ui.ve=false;render()},
 ived(){ui.ve=!ui.ve;render()},
 ivnew(){const id='i'+uid();INVD().methods.push({id,t:'Nuevo método',w:'',s:[1,2,3,4].map(k=>({id:id+'s'+k,t:'Paso '+k}))});ui.vo=id;ui.ve=true;lg('Investigación: creó método nuevo');mark(1,today);render()},
 ivadd(d){const M=ivM(d.id);M.s.push({id:uid(),t:'Nuevo paso'});lg('Investigación '+clean(M.t)+': añadió paso');mark(1,today);render()},
 ivdel(d,t){if(!conf('ivd'+d.id+d.n,t))return;const M=ivM(d.id);if(M.s.length<2){toast('Deja al menos un paso');return}M.s.splice(+d.n,1);lg('Investigación '+clean(M.t)+': quitó paso');mark(1,today);render()},
 ivrm(d,t){if(!conf('ivr'+d.id,t))return;const m=INVD();m.methods=m.methods.filter(x=>x.id!==d.id);ui.vo=null;ui.ve=false;lg('Investigación: eliminó método');mark(1,today);render()},
 ivck(d,t){
  const M=ivM(d.id),e=D(syncToday());e.iv=e.iv||{};const st=e.iv[d.id]||(e.iv[d.id]={c:{},s:''});
  st.c[d.s]=!st.c[d.s];mark(1,today);
  const n=M.s.filter(x=>st.c[x.id]).length,tot=M.s.length,ok=n===tot;
  t.classList.toggle('on',!!st.c[d.s]);
  $('#ivb').style.width=(tot?n/tot*100:0)+'%';$('#ivl').textContent='Sello '+n+'/'+tot;
  const sy=$('#ivsyn');sy.classList.toggle('ready',ok);
  if(ok){sy.classList.remove('vib');void sy.offsetWidth;sy.classList.add('vib');sy.focus()}
  ivSync();
 },
 ivseal(d){
  const M=ivM(d.id),e=D(syncToday()),st=e.iv&&e.iv[d.id];
  if(!M||!st||!M.s.every(x=>st.c[x.id])||!st.s.trim())return;
  const c=$('#ivc'),syn=st.s.trim();
  if(c){c.classList.add('flash');setTimeout(()=>c.classList.add('fade'),180)}
  setTimeout(()=>{
   (e.invs||(e.invs=[])).push({t:Date.now(),m:clean(M.t),s:syn});
   lg('Investigación sellada. '+clean(M.t)+': '+syn);
   e.iv[d.id]={c:{},s:''};ui.vo=null;ui.ve=false;mark(1,today);render();toast('Investigación sellada');
  },650);
 },
 xopen(d){ui.xo=d.l;ui.xe=false;render();window.scrollTo(0,0)},
 xback(){ui.xo=null;ui.xe=false;render()},
 xed(){ui.xe=!ui.xe;render()},
 xHideDone(){ui.xHideDone=!ui.xHideDone;render()},
 rutHideDone(){ui.rutHideDone=!ui.rutHideDone;render()},
 xck(d){const s=EX(d.l);s.c[d.id]=!s.c[d.id];lg('Ejercicio Día '+d.l+': marcó avance',1);mark(0,today);render()},
 xfin(d){const s=EX(d.l);s.fin=Date.now();EXP().next=(LET.indexOf(d.l)+1)%4;lg('Ejercicio Día '+d.l+' terminado');mark(1,today);render();toast('Día '+d.l+' terminado. Próxima sesión: Día '+LET[EXP().next])},
 xre(){const L=ui.xo;EX(L).fin=0;EXP().next=LET.indexOf(L);lg('Reabrió el Día '+L);mark(1,today);render()},
 xadd(d){EXP().plan[d.l][d.s].push({id:uid(),t:'Nuevo ejercicio'});lg('Ejercicio Día '+d.l+': añadió ejercicio');mark(1,today);render()},
 xdel(d,t){if(!conf('xd'+d.l+d.s+d.n,t))return;EXP().plan[d.l][d.s].splice(+d.n,1);lg('Ejercicio Día '+d.l+': quitó ejercicio');mark(1,today);render()},
 libHideDone(){ui.libHideDone=!ui.libHideDone;const l=$('#lst');if(l)l.innerHTML=libList();else render()},
 refImgEdit(d){
  const target=resolveRefTarget(d);
  if(!target){toast('Elemento no encontrado');return}
  ui.refEdit={...d,media:target.get()||''};
  openModal('editRefImg');
 },
 refImgView(d){
  const target=resolveRefTarget(d);
  if(!target)return;
  ui.refView={...d};
  openModal('viewRefImg');
 },
 refImgClear(){
  if(!ui.refEdit)return;
  ui.refEdit.media='';
  syncRefImgStage('','Imagen eliminada. Pulsa Guardar para confirmar.');
 },
 refImgSave(){
  if(!ui.refEdit)return;
  const target=resolveRefTarget(ui.refEdit);
  if(!target){closeModal();return}
  const urlInp=($('#refImgUrl')?$('#refImgUrl').value:'').trim();
  let val=ui.refEdit.media||'';
  if(urlInp&&urlInp!==val&&!val.startsWith('data:')&&!val.startsWith('local-img:'))val=urlInp;
  target.set(val);
  trackGaEvent('elemento_modificado',{modulo:ui.refEdit.scope||'general',accion:'imagen_referencia',origen:GA_ORIGIN});
  mark(1,today);
  closeModal();
  render();
  toast(val?'Imagen de referencia guardada':'Imagen de referencia eliminada');
 },
 rcat(d){const R=ROL();ui.rc=+d.n>=0?R.cats[+d.n]:'';render()},
 rcdel(d,t){if(!conf('rcdel',t))return;const R=ROL();R.cats=R.cats.filter(c=>c!==ui.rc);ui.rc='';lg('Rol IA: eliminó categoría');mark(1,today);render()},
 rreg(){const x=$('#rtx').value.trim(),s=$('#rsel'),c=s&&s.value;if(!c){toast('Crea primero una categoría');return}if(!x)return;ROL().regs.push({id:uid(),c:c,t:x,m:MK(),ts:Date.now()});lg('Rol IA ['+c+']: '+x.slice(0,50));mark(1,today);render();toast('Cambio registrado')},
 rdel(d,t){if(!conf('rd'+d.id,t))return;const R=ROL();R.regs=R.regs.filter(g=>g.id!==d.id);lg('Rol IA: eliminó registro');mark(1,today);render()},
 rmore(){ui.rl+=15;render()},
 rimg(d,t){if(!conf('rimg',t))return;DS(PL(MK())).ref.i='';lg('Panel: quitó imagen de Reforma');mark(1,today);render()},
 mv(d){ui.mv=d.v;ui.pk='';render()},
 mmv(d){const p=MK().split('-'),n=new Date(+p[0],+p[1]-1+Number(d.d),1);ui.mm=n.getFullYear()+'-'+pad(n.getMonth()+1);ui.pk='';render()},
 mhoy(){ui.mm=key().slice(0,7);render()},
 mdup(){
  const mk=MK(),p=mk.split('-'),pr=new Date(+p[0],+p[1]-2,1),pk=pr.getFullYear()+'-'+pad(pr.getMonth()+1),src=S.core.mes.plan[pk],curP=PL(mk);
  if(!src){toast('El mes anterior no tiene selección');return}
  if(Object.keys(curP.pick).some(k=>curP.pick[k].length)){toast('Este mes ya tiene elecciones');return}
  curP.pick=JSON.parse(JSON.stringify(src.pick));curP.ctx=JSON.parse(JSON.stringify(src.ctx));curP.st={};lg('Panel: copió selección del mes anterior');mark(1,today);render();toast('Selección copiada del mes anterior');
 },
 pick(d){const f=fieldOf(d.k);if(f&&togglePick(f,d.id)){render();if(ui.modal==='pick')renderModal()}},
 unpick(d){const f=fieldOf(d.k);if(f){togglePick(f,d.id);render()}},
 bst(d){PL(MK()).st[d.b]=d.s;const bb=S.core.mes.cfg.bloques.find(x=>x.id===d.b);lg('Bloque '+(bb?clean(bb.n):'')+' → '+({ok:'cumplido',no:'no cumplido',pe:'pendiente'}[d.s]));mark(1,today);render()},
 star(d){const f=fieldOf(ui.mt==='audiolibros'?'p-audiolibro':'p-libros');if(f&&togglePick(f,d.id))render()},
 more(){ui.lim+=30;$('#lst').innerHTML=libList()},
 gadd(){const n=$('#ngen').value.trim();if(!n)return;S.core.gen.push({n:clean(n),k:'Personal',e:''});lg('Biblioteca: añadió género '+clean(n));mark(1,today);render()},
 pdel(d,t){if(!conf('p'+d.id,t))return;const m=S.core.mes;m.pool[d.p]=(m.pool[d.p]||[]).filter(x=>x.id!==d.id);Object.keys(m.plan).forEach(k=>Object.keys(m.plan[k].pick).forEach(f=>{m.plan[k].pick[f]=m.plan[k].pick[f].filter(i=>i!==d.id)}));lg('Planeación: eliminó opción del almacén');mark(1,today);render()},
 cadd(d){
  const c=S.core.mes.cfg,x=+d.x;
  if(d.w==='b')c.bloques.push({id:'b'+uid(),n:'Nuevo bloque',q:'',t:'',f:[]});
  else if(d.w==='f')c.bloques[x].f.push({k:'f'+uid(),l:'Nuevo campo',max:1,pool:'p'+uid()});
  else if(d.w==='ctx')c.ctx.push({k:'c'+uid(),l:'Nueva fila',h:''});
  else if(d.w==='cierre')c.cierre.push({k:'x'+uid(),l:'Nueva fila'});
  lg('Planeación: añadió elemento de estructura');mark(1,today);render();
 },
 cdel(d,t){
  if(!conf('c'+d.w+d.x+d.y,t))return;
  const c=S.core.mes.cfg,x=+d.x,y=+d.y;
  if(d.w==='b')c.bloques.splice(x,1);else if(d.w==='f')c.bloques[x].f.splice(y,1);else if(d.w==='ctx')c.ctx.splice(x,1);else if(d.w==='cierre')c.cierre.splice(x,1);
  lg('Planeación: eliminó elemento de estructura');mark(1,today);render();
 },
 mrst(d,t){if(!conf('mrst',t))return;S.core.mes.cfg=JSON.parse(JSON.stringify(SEED.mes.cfg));lg('Planeación: restauró configuración original');mark(1,today);render();toast('Configuración restaurada')},
 hab(d){const e=D(syncToday());e.h[d.id]=!e.h[d.id];const hh=S.core.hab.find(x=>x.id===d.id);lg('Hábito '+(e.h[d.id]?'completado: ':'desmarcado: ')+(hh?clean(hh.n):''));mark(0,today);render()},
 cons(d){const e=D(syncToday());e.c[d.id]=Math.max(0,(e.c[d.id]||0)+Number(d.d));const cc=S.core.con.find(x=>x.id===d.id);lg('Consumo '+(cc?clean(cc.n):'')+': '+e.c[d.id]);mark(0,today);render()},
 bed(){S.core.pend=Date.now();lg('Me acuesto '+hm());mark(1,today);render();toast('Descanso iniciado. Al despertar, pulsa Me levanto.')},
 wake(){const e=D(syncToday()),c=S.core;e.wake=hm();lg('Me levanto '+hm());if(c.pend){e.bed=hm(new Date(c.pend));c.pend=0}mark(1,today);render();toast(e.bed?'Descanso registrado':'Despertar guardado. Ajusta la hora al acostarse si es necesario.')},
 mt(d){ui.mt=d.t;ui.q=ui.fg=ui.fs=ui.ff='';ui.lim=30;render()},
 madd(){
  const t=$('#mtt').value.trim();if(!t){toast('Escribe un título');return}
  S.core.med[ui.mt].unshift({id:uid(),t:clean(t),tot:parseInt($('#mtot').value)||0,done:0,at:0,x:{s:ESTADOS[0],a:'',g:'',f:'',p:'',j:''}});
  lg(TYPES[ui.mt][0]+': añadido “'+clean(t)+'”');mark(1,today);closeModal();render();toast('Título añadido');
 },
 bump(d){const it=S.core.med[ui.mt].find(x=>x.id===d.id);if(it)setDone(it,it.done+Number(d.d))},
 rd(d){if($('#rn'))ui.rn=$('#rn').value;if($('#rtm'))ui.rt=$('#rtm').value||'08:00';const n=Number(d.d);ui.rd=ui.rd.includes(n)?ui.rd.filter(x=>x!==n):ui.rd.concat(n);renderModal()},
 radd(){
  const n=$('#rn').value.trim();if(!n){toast('Escribe un nombre para la rutina');return}
  if(!ui.rd.length){toast('Selecciona al menos un día');return}
  S.core.rut.push({id:uid(),n:clean(n),t:$('#rtm').value||'08:00',d:ui.rd.slice()});
  ui.rn='';lg('Rutina creada: '+clean(n));mark(1,today);closeModal();render();toast('Rutina creada');
 },
 rdone(d){const e=D(today);e.r[d.id]=!e.r[d.id];const rr=S.core.rut.find(x=>x.id===d.id);lg('Rutina '+(e.r[d.id]?'completada: ':'desmarcada: ')+(rr?clean(rr.n):''));mark(0,today);$('#toast').classList.remove('on');render()},
 infToggle(d){
  const idx=+d.n,ds=DS(PL(MK())),next=!ds.inf[idx];
  ds.inf[idx]=next;
  ds.infAt[idx]=next?syncToday():'';
  const nm=(INFX()[idx]||{}).n||INF[idx]||'Informe';
  lg('Informe '+(next?'completado: ':'pendiente: ')+nm);
  mark(1,today);render();
  toast(next?'Hito completado: '+nm:'Hito marcado como pendiente');
 },
 lnew(){lg('Letra nueva');const n={id:uid(),t:'',b:'',u:Date.now()};S.core.lyr.unshift(n);ui.ly=n.id;mark(1,today);render()},
 lsel(d){ui.ly=d.id;render()},
 del(d,t){
  if(!conf(d.k+d.id,t))return;
  const c=S.core;
  if(d.k==='med'){const it=c.med[ui.mt].find(x=>x.id===d.id);c.med[ui.mt]=c.med[ui.mt].filter(x=>x.id!==d.id);lg('Biblioteca: eliminó '+(it?clean(it.t):'elemento'))}
  else{c[d.k]=c[d.k].filter(x=>x.id!==d.id);if(d.k==='lyr')ui.ly=null;lg('Eliminó elemento de '+d.k)}
  mark(1,today);render();if(ui.modal==='editHoy')renderModal();
 },
 async authSignIn(){
  await AuthFlow.startGoogleSignIn(false);
 },
 async authLinkGoogle(){
  await AuthFlow.startGoogleSignIn(true);
 },
 authLocal(){
  AuthFlow.enterLocalMode(false);
 },
 authShowGate(){
  AuthFlow.showAuthGate();
 },
 authRetryCloud(){
  void AuthFlow.retryCloudSync();
 },
 authCopyHost(){
  const host=(authSt.domain&&authSt.domain.hostname)||window.location.hostname||'';
  if(!host)return;
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(host).then(()=>toast('Dominio copiado: '+host)).catch(()=>toast('Copia este dominio: '+host));
  }else{
   toast('Copia este dominio: '+host);
  }
 },
 async authRecheckDomain(){
  if(!bridge||authSt.checkingDomain)return;
  const res=await AuthFlow.verifyDomain(true);
  if(res&&res.authorized){
   toast('Dominio verificado. Ya puedes iniciar sesión con Google.');
  }else if(res){
   toast('El dominio '+res.hostname+' aún no aparece en Authorized domains.');
  }
 },
 authCancel(){
  AuthFlow.cancelPending();
 },
 async authSignOut(){
  await AuthFlow.signOut();
 },
 async profSwitch(d){
  if(authSt.switching||d.id===authSt.activeProfileId)return;
  if(authSt.status==='local'){
   saveLocal();
   activateLocalProfile(d.id);
   authSt.editingId='';
   closeModal();render();
   const pr=curProfile();
   toast('Perfil local activo: '+(pr?clean(pr.name):d.id));
   return;
  }
  if(!bridge||!authSt.user)return;
  authSt.switching=true;renderModal();
  try{
   clearTimeout(mark.t);
   await flush();
   if(authSt.cloudReady)await bridge.setActiveProfile(authSt.user.uid,d.id);
   await activateProfile(d.id,{localOnly:!authSt.cloudReady});
   authSt.editingId='';
   closeModal();render();
   const pr=curProfile();
   toast('Perfil activo: '+(pr?clean(pr.name):d.id));
  }catch(err){
   toast(bridge.formatAuthError(err));
  }finally{
   authSt.switching=false;
   if(ui.modal==='profiles')renderModal();
  }
 },
 async profAdd(){
  if(authSt.switching)return;
  const nm=clean(($('#npName')?$('#npName').value:'').trim()).slice(0,60);
  const tag=clean(($('#npTag')?$('#npTag').value:'').trim()).slice(0,140);
  const accVal=$('#npAcc')?$('#npAcc').value:'violet';
  if(!nm){toast('Escribe un nombre para el perfil');return}
  if(authSt.status==='local'){
   saveLocal();
   const created={id:makeLocalProfileId(nm),ownerId:'local',name:nm,tagline:tag,accent:ACCENTS[accVal]?accVal:'violet'};
   authSt.profiles.push(created);
   activateLocalProfile(created.id);
   closeModal();render();
   toast('Perfil local creado: '+created.name);
   return;
  }
  if(!bridge||!authSt.user)return;
  authSt.switching=true;renderModal();
  try{
   clearTimeout(mark.t);
   await flush();
   const created=await bridge.createProfile(authSt.user.uid,{name:nm,tagline:tag,accent:accVal});
   authSt.profiles.push(created);
   await activateProfile(created.id);
   closeModal();render();
   toast('Perfil creado: '+clean(created.name));
  }catch(err){
   toast(bridge.formatAuthError(err));
  }finally{
   authSt.switching=false;
   if(ui.modal==='profiles')renderModal();
  }
 },
 profEdit(d){authSt.editingId=d.id;renderModal()},
 profEditCancel(){authSt.editingId='';renderModal()},
 async profSave(d){
  if(authSt.switching)return;
  const nm=clean(($('#epName')?$('#epName').value:'').trim()).slice(0,60);
  const tag=clean(($('#epTag')?$('#epTag').value:'').trim()).slice(0,140);
  const accVal=$('#epAcc')?$('#epAcc').value:'violet';
  if(!nm){toast('Escribe un nombre para el perfil');return}
  if(authSt.status==='local'){
   authSt.profiles=authSt.profiles.map(p=>p.id===d.id?Object.assign({},p,{name:nm,tagline:tag,accent:ACCENTS[accVal]?accVal:'violet'}):p);
   saveLocalProfiles(authSt.profiles,authSt.activeProfileId);
   authSt.editingId='';
   render();renderModal();
   toast('Perfil local actualizado');
   return;
  }
  if(!bridge||!authSt.user)return;
  authSt.switching=true;renderModal();
  try{
   const updated=await bridge.updateProfile(authSt.user.uid,d.id,{name:nm,tagline:tag,accent:accVal});
   authSt.profiles=authSt.profiles.map(p=>p.id===d.id?updated:p);
   authSt.editingId='';
   render();renderModal();
   toast('Perfil actualizado');
  }catch(err){
   toast(bridge.formatAuthError(err));
  }finally{
   authSt.switching=false;
   if(ui.modal==='profiles')renderModal();
  }
 },
 async profDel(d,t){
  if(authSt.switching)return;
  if(authSt.profiles.length<=1){toast('Debes conservar al menos un perfil');return}
  if(!conf('prof'+d.id,t))return;
  const remaining=authSt.profiles.filter(p=>p.id!==d.id);
  const fallback=remaining[0];
  if(authSt.status==='local'){
   try{localStorage.removeItem('grimorio:local:'+d.id)}catch(e){}
   authSt.profiles=remaining;
   if(authSt.editingId===d.id)authSt.editingId='';
   if(authSt.activeProfileId===d.id)activateLocalProfile(fallback.id);
   else saveLocalProfiles(authSt.profiles,authSt.activeProfileId);
   render();renderModal();
   toast('Perfil local eliminado');
   return;
  }
  if(!bridge||!authSt.user)return;
  authSt.switching=true;renderModal();
  try{
   clearTimeout(mark.t);
   if(d.id!==authSt.activeProfileId)await flush();
   await bridge.deleteProfile(authSt.user.uid,d.id,fallback.id);
   try{localStorage.removeItem('grimorio:'+authSt.user.uid+':'+d.id)}catch(e){}
   authSt.profiles=remaining;
   if(authSt.editingId===d.id)authSt.editingId='';
   if(authSt.activeProfileId===d.id){
    await activateProfile(fallback.id);
   }
   render();renderModal();
   toast('Perfil eliminado');
  }catch(err){
   toast(bridge.formatAuthError(err));
  }finally{
   authSt.switching=false;
   if(ui.modal==='profiles')renderModal();
  }
 },
 openAiFill(d){
  aiFill.target=(d&&d.target)||'auto';
  aiFill.err='';
  ui.sbOpen=false;
  $('#shell').classList.remove('sb-open');
  openModal('aiFill');
 },
 aiClearFile(){
  aiFill.fileName='';
  aiFill.fileSize=0;
  aiFill.fileBase64='';
  aiFill.err='';
  if(ui.modal==='aiFill')renderModal();
 },
 async aiAnalyze(){
  if(aiFill.busy)return;
  if(!aiFill.fileBase64&&!(aiFill.rawText&&aiFill.rawText.trim())){
   aiFill.err='Sube un archivo Excel/CSV o pega una tabla primero.';
   if(ui.modal==='aiFill')renderModal();
   return;
  }
  aiFill.busy=true;
  aiFill.err='';
  aiFill.result=null;
  aiFill.meta=null;
  if(ui.modal==='aiFill')renderModal();
  try{
   const B=TB(),ord=(S.core.tbl&&S.core.tbl.ord)||[];
   const existingTables=ord.slice(0,25).map(k=>({
    key:k,
    name:clean(B[k].n),
    columns:(B[k].cols||[]).slice(0,12).map(c=>({key:c.k,label:clean(c.l)}))
   }));
   const resp=await fetch('/api/ai/analyze-excel',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
     fileName:aiFill.fileName||undefined,
     fileBase64:aiFill.fileBase64||undefined,
     rawText:aiFill.rawText||undefined,
     target:aiFill.target||'auto',
     instructions:aiFill.instructions||undefined,
     existingTables
    })
   });
   const data=await resp.json().catch(()=>null);
   if(!resp.ok||!data||!data.ok){
    throw new Error((data&&data.error)||'No se pudo analizar la tabla con IA (error '+resp.status+').');
   }
   aiFill.result=data.plan;
   aiFill.meta=data.workbook||null;
   aiFill.sel={tablas:true,biblioteca:true,entrenamiento:true,habitos:true};
  }catch(err){
   const msg=err&&err.message?err.message:'No se pudo conectar con el servicio de IA.';
   aiFill.err=msg.includes('Failed to fetch')?'El servicio de IA no está disponible en modo archivo estático. Ábrelo desde la app en servidor.':msg;
  }finally{
   aiFill.busy=false;
   if(ui.modal==='aiFill'){
    renderModal();
    if(aiFill.result){
     const pv=$('[data-testid="ai-preview"]');
     if(pv&&pv.scrollIntoView)setTimeout(()=>pv.scrollIntoView({behavior:'smooth',block:'start'}),30);
    }
   }
  }
 },
 aiApply(){
  if(!aiFill.result)return;
  applyAiImportToState(aiFill.result,aiFill.sel);
  aiFill.result=null;
  aiFill.meta=null;
  aiFill.fileName='';
  aiFill.fileSize=0;
  aiFill.fileBase64='';
  aiFill.rawText='';
  aiFill.instructions='';
 },
 ntfPerm(){NotifSys.requestPermission()},
 ntfInstall(){NotifSys.installApp()},
 ntfTestNow(){NotifSys.testNow()},
 ntfTestDelay(){NotifSys.testDelayed(5000)},
 ntfDismiss(d){NotifSys.dismissBanner(d.id)},
 ntfJump(d){NotifSys.dismissBanner(d.id);NotifSys.goTab(d.tab||'hoy')},
 ntfDay(d){
  const n=+d.d;
  ui.ntfDays=ui.ntfDays.includes(n)?ui.ntfDays.filter(x=>x!==n):[...ui.ntfDays,n];
  if(!ui.ntfDays.length)ui.ntfDays=[n];
  if(ui.modal==='notifications')renderModal();
 },
 ntfCustomAdd(){
  const title=clean((($('#ntfTitle')?$('#ntfTitle').value:ui.ntfDraftTitle)||'').trim());
  const body=clean((($('#ntfBody')?$('#ntfBody').value:ui.ntfDraftBody)||'').trim());
  const time=($('#ntfTime')?$('#ntfTime').value:ui.ntfDraftTime)||'09:00';
  const tab=($('#ntfTab')?$('#ntfTab').value:ui.ntfDraftTab)||'hoy';
  if(!title){toast('Escribe un título para el recordatorio');return}
  const cfg=NTF();
  cfg.custom.push({
   id:'nc_'+uid(),
   title,
   body,
   time,
   days:ui.ntfDays.length?[...ui.ntfDays]:[1,2,3,4,5,6,0],
   tab,
   enabled:true
  });
  ui.ntfDraftTitle='';
  ui.ntfDraftBody='';
  lg('Notificaciones: creó recordatorio '+title);
  mark(1,today);
  NotifSys.syncBell();
  toast('Recordatorio añadido para las '+time);
  if(ui.modal==='notifications')renderModal();
 },
 ntfCustomDel(d){
  const cfg=NTF();
  const prev=cfg.custom.find(x=>x.id===d.id);
  cfg.custom=cfg.custom.filter(x=>x.id!==d.id);
  if(prev)lg('Notificaciones: eliminó recordatorio '+clean(prev.title));
  mark(1,today);
  NotifSys.syncBell();
  if(ui.modal==='notifications')renderModal();
 }
};

const C={
 datGrp(v){ui.datGrp=v;render()},
 datPick(v){ui.td=v;render()},
 datSwitch(v){if(!v||!TB()[v])return;ui.td=v;ui.datOpen=v;ui.ts='';ui.tf='';ui.tl=30;ui.datSort={k:'',dir:1};render()},
 tcs(v,d,el){
  const T=TB()[d.cid],r=T.rows.find(x=>x.id===d.r);if(!r)return;const rg=el.type==='range';
  r[d.k]=rg?Number(v):clean(v);
  if(d.cid==='criterios'&&T.s===d.k&&stTone(v)==='active')T.rows.forEach(x=>{if(x!==r&&stTone(x[T.s])==='active')x[T.s]='En reserva (2x)'});
  lg('Datos '+clean(T.n)+': '+clean(r[T.h])+' → '+(rg?v+'%':clean(v)));mark(1,today);
  if(ui.modal==='editRow'){refreshLiveFormulas(d.cid,d.r);return}
  render();
 },
 tfl(v){ui.tf=v;ui.tl=30;const l=$('#tl');if(l)l.innerHTML=tList()},
 tct(v,d){const T=TB()[d.cid],c=T.cols.find(x=>x.k===d.k);if(!c)return;c.t=v;if(v==='s'&&!c.o)c.o=[...new Set(T.rows.map(r=>clean(r[c.k])).filter(Boolean))];lg('Datos '+clean(T.n)+': tipo de columna '+clean(c.l),1);mark(1,today);render();if(ui.modal==='editCols')renderModal()},
 rtg(v,d,el){const r=S.core.rut.find(x=>x.id===d.id);if(!r)return;if(d.p==='rp'){r.rp=el.checked?(r.rp||10):0;if(!r.rp)r.sr=0}else r.sr=el.checked?(r.sr||3):0;lg('Rutina '+clean(r.n)+': ajustó series/repeticiones',1);mark(1,today);render()},
 rimg(v,d,el){const f=el.files&&el.files[0];if(!f)return;packImg(f,url=>{const ds=DS(PL(MK())),id=ds.ref.i||uid();S.core.imgs[id]=url;ds.ref.i=id;lg('Panel: actualizó imagen de Reforma');mark(1,today);render()})},
 inf(v,d,el){
  const idx=+d.n,ds=DS(PL(MK()));
  ds.inf[idx]=el.checked;
  ds.infAt[idx]=el.checked?syncToday():'';
  const nm=(INFX()[idx]||{}).n||INF[idx]||'Informe';
  lg('Informe '+(el.checked?'completado: ':'pendiente: ')+nm);
  mark(1,today);render();
 },
 lf(v,d){ui[d.w]=v;ui.lim=30;const l=$('#lst');if(l)l.innerHTML=libList()},
 xs(v,d,el){const it=findMed(d.id);if(!it)return;const x=it.x||(it.x={});x[d.f]=d.f==='pdf'?el.checked:(d.f==='o'?(parseInt(v)||0):clean(v));lg('Biblioteca “'+clean(it.t)+'”: '+(d.f==='s'?'estado → '+clean(v):'actualizó ficha'),d.f!=='s');mark(1,today);render()},
 plsel(v){ui.pl=v;render()},
 bed(v){D(syncToday()).bed=v;lg('Hora al acostarse: '+v);mark(0,today);render()},
 wake(v){D(syncToday()).wake=v;lg('Hora al levantarse: '+v);mark(0,today);render()},
 set(v,d){const it=S.core.med[ui.mt].find(x=>x.id===d.id);if(it)setDone(it,Number(v))},
 aiTarget(v){aiFill.target=v||'auto'},
 aiSec(v,d,el){aiFill.sel[d.k]=!!el.checked;if(ui.modal==='aiFill')renderModal()},
 aiFilePick(v,d,el){
  const f=el.files&&el.files[0];
  if(!f)return;
  if(f.size>5*1024*1024){
   aiFill.err='El archivo supera el límite de 5 MB.';
   if(ui.modal==='aiFill')renderModal();
   return;
  }
  const reader=new FileReader();
  reader.onload=()=>{
   const res=String(reader.result||'');
   const idx=res.indexOf(',');
   aiFill.fileName=f.name;
   aiFill.fileSize=f.size;
   aiFill.fileBase64=idx>=0?res.slice(idx+1):res;
   aiFill.err='';
   aiFill.result=null;
   if(ui.modal==='aiFill')renderModal();
  };
  reader.onerror=()=>{
   aiFill.err='No se pudo leer el archivo seleccionado.';
   if(ui.modal==='aiFill')renderModal();
  };
  reader.readAsDataURL(f);
 },
 refImgFile(v,d,el){
  const f=el&&el.files&&el.files[0];
  if(!f||!ui.refEdit)return;
  if(!/^image\//i.test(f.type||'')){toast('Selecciona una imagen o GIF válido');el.value='';return}
  if(f.size>2.5*1024*1024){toast('El archivo supera 2.5 MB. Usa una imagen más ligera o pega su URL.');el.value='';return}
  const applyVal=dataUrl=>{
   if(!ui.refEdit)return;
   if(dataUrl.length<=145000){
    ui.refEdit.media=dataUrl;
    syncRefImgStage(dataUrl,'Imagen lista para guardar y sincronizar en tu cuenta.');
   }else{
    S.core.imgs=S.core.imgs||{};
    const imgKey='ref_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5);
    S.core.imgs[imgKey]=dataUrl;
    ui.refEdit.media='local-img:'+imgKey;
    syncRefImgStage(ui.refEdit.media,'Imagen/GIF cargado con animación intacta (guardado localmente por su tamaño).');
   }
  };
  const keepAnimated=/image\/(gif|webp|svg\+xml)/i.test(f.type||'');
  if(keepAnimated){
   const r=new FileReader();
   r.onload=()=>{if(typeof r.result==='string')applyVal(r.result)};
   r.readAsDataURL(f);
  }else{
   const r=new FileReader();
   r.onload=()=>{
    const im=new Image();
    im.onload=()=>{
     const s=Math.min(1,680/Math.max(im.width||1,im.height||1));
     const c=document.createElement('canvas');
     c.width=Math.max(1,Math.round(im.width*s));
     c.height=Math.max(1,Math.round(im.height*s));
     c.getContext('2d').drawImage(im,0,0,c.width,c.height);
     applyVal(c.toDataURL('image/jpeg',0.78));
    };
    im.onerror=()=>{if(typeof r.result==='string')applyVal(r.result)};
    im.src=r.result;
   };
   r.readAsDataURL(f);
  }
  el.value='';
 },
 ntfEnabled(v,d,el){
  NTF().enabled=!!el.checked;
  lg('Notificaciones: '+(el.checked?'activadas':'pausadas'));
  mark(1,today);NotifSys.syncBell();
  if(ui.modal==='notifications')renderModal();
 },
 ntfLead(v){
  NTF().leadMinutes=Number(v)||0;
  lg('Notificaciones: antelación → '+v+' min');
  mark(1,today);
  if(ui.modal==='notifications')renderModal();
 },
 ntfSound(v,d,el){NTF().sound=!!el.checked;mark(1,today)},
 ntfVibrate(v,d,el){NTF().vibrate=!!el.checked;mark(1,today)},
 ntfQuiet(v,d,el){
  NTF().quietEnabled=!!el.checked;
  lg('Notificaciones: modo silencio '+(el.checked?'activo':'desactivado'));
  mark(1,today);
  if(ui.modal==='notifications')renderModal();
 },
 ntfTime(v,d){
  if(!v)return;
  const cfg=NTF();
  if(['quietStart','quietEnd','trainMorning','trainNight','habitsTime','sleepTime'].includes(d.f)){
   cfg[d.f]=v;
   lg('Notificaciones: actualizó horario '+d.f,1);
   mark(1,today);
   if(ui.modal==='notifications')renderModal();
  }
 },
 ntfCh(v,d,el){
  const cfg=NTF();
  if(d.ch&&Object.prototype.hasOwnProperty.call(cfg.channels,d.ch)){
   cfg.channels[d.ch]=!!el.checked;
   lg('Notificaciones: canal '+d.ch+' → '+(el.checked?'activo':'inactivo'));
   mark(1,today);
   if(ui.modal==='notifications')renderModal();
  }
 },
 ntfCustomToggle(v,d,el){
  const item=NTF().custom.find(x=>x.id===d.id);
  if(!item)return;
  item.enabled=!!el.checked;
  lg('Notificaciones: '+(el.checked?'activó':'pausó')+' '+clean(item.title));
  mark(1,today);
  if(ui.modal==='notifications')renderModal();
 },
 ntfDraft(v,d){if(d.f)ui[d.f]=v}
};

function resolveRefTarget(d){
 if(!d||!d.scope)return null;
 if(d.scope==='lib'){
  const it=findMed(d.id);
  if(!it)return null;
  const x=it.x||(it.x={});
  return {title:clean(it.t),sub:clean(x.a||x.g||'Biblioteca'),get:()=>x.img||'',set:v=>{x.img=v}};
 }
 if(d.scope==='prot'){
  const pr=typeof curTrn==='function'&&curTrn().protocols.find(p=>p.id===d.pid);
  if(!pr)return null;
  return {title:clean(pr.title),sub:clean(pr.meta||pr.cat||'Protocolo'),get:()=>pr.media||'',set:v=>{pr.media=v}};
 }
 if(d.scope==='goal'){
  const g=typeof curTrn==='function'&&curTrn().goals.find(x=>x.id===d.id);
  if(!g)return null;
  return {title:clean(g.title),sub:clean(g.cat||'Objetivo'),get:()=>g.media||'',set:v=>{g.media=v}};
 }
 if(d.scope==='rut'){
  const r=S.core.rut.find(x=>x.id===d.id);
  if(!r)return null;
  return {title:clean(r.n),sub:'Rutina programada',get:()=>r.img||'',set:v=>{r.img=v}};
 }
 if(d.scope==='ex'){
  const arr=EXP().plan[d.l]&&EXP().plan[d.l][d.s];
  const x=arr&&arr[+d.n];
  if(!x)return null;
  return {title:clean(x.t),sub:'Ejercicio Día '+d.l,get:()=>x.img||'',set:v=>{x.img=v}};
 }
 return null;
}

function syncRefImgStage(mediaVal,noteTxt){
 const st=$('#refImgStage');
 const src=resolveAnyMedia(mediaVal);
 if(st){
  st.innerHTML=src?`<img src="${esc(src)}" alt="Vista previa de referencia">`:`<div class="trn-media-empty">Sin imagen de referencia. Sube una foto/GIF o pega un enlace abajo.</div>`;
 }
 const urlEl=$('#refImgUrl');
 if(urlEl&&document.activeElement!==urlEl){
  urlEl.value=(mediaVal&&!mediaVal.startsWith('data:')&&!mediaVal.startsWith('local-img:'))?mediaVal:'';
 }
 const note=$('#refImgNote');
 if(note&&noteTxt)note.textContent=noteTxt;
}

function renderRefImgModal(m,hd){
 if(m==='editRefImg'){
  const ed=ui.refEdit||{};
  const target=resolveRefTarget(ed);
  if(!target)return `${hd('Imagen de referencia')}<div class="modal-bd"><p class="empty">Elemento no encontrado.</p></div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Cerrar</button></div>`;
  const curVal=ed.media!==undefined?ed.media:target.get();
  const src=resolveAnyMedia(curVal);
  const urlVal=(curVal&&!curVal.startsWith('data:')&&!curVal.startsWith('local-img:'))?curVal:'';
  return `${hd('Imagen de referencia')}<div class="modal-bd">
   <p class="sec" style="margin:0 0 10px;font-size:12.5px"><strong>${esc(target.title)}</strong>${target.sub?' · '+esc(target.sub):''}</p>
   <div id="refImgStage" class="trn-media-stage">
    ${src?`<img src="${esc(src)}" alt="Referencia de ${esc(target.title)}">`:`<div class="trn-media-empty">Sin imagen de referencia. Sube una foto/GIF o pega un enlace abajo.</div>`}
   </div>
   <div class="trn-media-tools">
    <label class="btn-s" style="cursor:pointer">${IC.img}<span>Subir imagen o GIF</span><input type="file" accept="image/gif,image/webp,image/png,image/jpeg,image/svg+xml" data-c="refImgFile" style="display:none"></label>
    <button type="button" class="btn-s danger" data-a="refImgClear">Quitar imagen</button>
   </div>
   <p id="refImgNote" class="trn-media-note">Admite imagen estática o GIF animado para reconocer este elemento al instante.</p>
   <label class="field" style="margin:10px 0 0"><span class="field-lbl">URL directa de imagen o GIF (opcional)</span><input id="refImgUrl" data-i="refImgUrl" value="${esc(urlVal)}" placeholder="https://..."></label>
  </div><div class="modal-ft">
   <button type="button" class="btn-s" data-a="closeModal">Cancelar</button>
   <button type="button" class="btn" data-a="refImgSave">Guardar imagen</button>
  </div>`;
 }
 const vw=ui.refView||{};
 const target=resolveRefTarget(vw);
 if(!target)return `${hd('Imagen de referencia')}<div class="modal-bd"><p class="empty">Elemento no encontrado.</p></div><div class="modal-ft"><button type="button" class="btn" data-a="closeModal">Cerrar</button></div>`;
 const src=resolveAnyMedia(target.get());
 const dataAttrs=Object.keys(vw).map(k=>`data-${k}="${esc(vw[k])}"`).join(' ');
 return `${hd(target.title)}<div class="modal-bd">
  ${target.sub?`<p class="sec" style="margin:0 0 10px;font-size:12.5px">${esc(target.sub)}</p>`:''}
  <div class="trn-media-stage is-viewer">
   ${src?`<img src="${esc(src)}" alt="Referencia de ${esc(target.title)}">`:`<div class="trn-media-empty">Sin imagen asignada.</div>`}
  </div>
 </div><div class="modal-ft">
  <button type="button" class="btn-s" data-a="refImgEdit" ${dataAttrs}>${IC.img}<span>Cambiar imagen</span></button>
  <button type="button" class="btn" data-a="closeModal">Listo</button>
 </div>`;
}

const I={
 refImgUrl(v){
  if(!ui.refEdit)return;
  const val=String(v||'').trim();
  ui.refEdit.media=val;
  syncRefImgStage(val,val?'Vista previa cargada desde URL.':'Sin imagen de referencia.');
 },
 tc(v,d){
  const T=TB()[d.cid],r=T.rows.find(x=>x.id===d.r);if(!r)return;
  const c=T.cols.find(x=>x.k===d.k);
  r[d.k]=c&&(c.t==='n'||c.t==='p')?(v===''?'':parseFloat(v)):v;
  lg('Datos '+clean(T.n)+': editó '+(clean(r[T.h])||'fila'),1);
  mark(1,today);
  refreshLiveFormulas(d.cid,d.r);
 },
 tq(v){ui.ts=v;ui.tl=30;const l=$('#tl');if(l)l.innerHTML=tList()},
 tcl(v,d){const c=TB()[d.cid].cols.find(x=>x.k===d.k);if(c){c.l=clean(v);lg('Datos: renombró columna',1);mark(1,today)}},
 tcfx(v,d){
  const T=TB()[d.cid],c=T.cols.find(x=>x.k===d.k);if(!c)return;
  c.fx=v.trim();if(c.fx)delete c.f;
  lg('Datos '+clean(T.n)+': actualizó fórmula '+clean(c.l),1);
  mark(1,today);
  const pvEl=document.querySelector(`[data-fx-prev="${c.k}"]`);
  if(pvEl)pvEl.textContent=fmtFxVal(cget(T.rows[0]||{},c,T),c);
  if(ui.datOpen===d.cid){const l=$('#tl');if(l)l.innerHTML=tList()}
 },
 tcsuf(v,d){
  const T=TB()[d.cid],c=T.cols.find(x=>x.k===d.k);if(!c)return;
  c.suf=clean(v);mark(1,today);
  const pvEl=document.querySelector(`[data-fx-prev="${c.k}"]`);
  if(pvEl)pvEl.textContent=fmtFxVal(cget(T.rows[0]||{},c,T),c);
  if(ui.datOpen===d.cid){const l=$('#tl');if(l)l.innerHTML=tList()}
 },
 fxDraft(v,d){
  const T=TB()[d.cid],el=$('#nfxPrev');if(!T||!el)return;
  const sample=T.rows[0]||{};
  const suf=($('#nfxSuf')?$('#nfxSuf').value:'').trim();
  const fakeCol={k:'__draft',l:'Draft',t:'n',fx:v.trim(),suf};
  const val=v.trim()?cget(sample,fakeCol,T):'';
  el.textContent=fmtFxVal(val,fakeCol);
 },
 rcf(v,d){const r=S.core.rut.find(x=>x.id===d.id);if(!r)return;if(d.p==='n'||d.p==='t')r[d.p]=v;else r[d.p]=Math.max(d.p==='dur'?0:1,parseInt(v)||0);lg('Rutina '+clean(r.n)+': actualizó configuración',1);mark(1,today)},
 ivt(v,d){const M=ivM(d.id);if(M){M[d.f]=v;lg('Investigación: editó método '+clean(M.t),1);mark(1,today)}},
 ivs(v,d){const M=ivM(d.id);if(M&&M.s[+d.n]){M.s[+d.n].t=v;lg('Investigación: editó pasos de '+clean(M.t),1);mark(1,today)}},
 ivsy(v,d){const e=D(syncToday());e.iv=e.iv||{};const st=e.iv[d.id]||(e.iv[d.id]={c:{},s:''});st.s=v;mark(0,today);ivSync()},
 xe(v,d){const x=EXP().plan[d.l][d.s][+d.n];if(x){x.t=v;lg('Ejercicio Día '+d.l+': editó rutina',1);mark(1,today)}},
 dcri(v){DS(PL(MK())).cri=v;lg('Panel: editó Criterios',1);mark(1,today)},
 dp(v,d){DS(PL(MK())).proy[d.f]=v;lg('Panel: editó Proyecto',1);mark(1,today)},
 dag(v,d){DS(PL(MK())).ag[d.f]=v;lg('Panel: editó Agente',1);mark(1,today)},
 dprog(v){DS(PL(MK())).prog=v;lg('Panel: editó Programación',1);mark(1,today)},
 dref(v){DS(PL(MK())).ref.t=v;lg('Panel: editó Reforma',1);mark(1,today)},
 dest(v,d){DS(PL(MK())).est[+d.n]=v;lg('Panel: editó Estudios de mercado',1);mark(1,today)},
 rtx2(v,d){const g=ROL().regs.find(x=>x.id===d.id);if(g){g.t=v;lg('Rol IA: editó registro',1);mark(1,today)}},
 lq(v){ui.q=v;ui.lim=30;const l=$('#lst');if(l)l.innerHTML=libList()},
 xf(v,d){const it=findMed(d.id);if(it){(it.x||(it.x={}))[d.f]=v;lg('Biblioteca: editó ficha de '+clean(it.t),1);mark(1,today)}},
 gn(v,d){const g=S.core.gen[+d.n];if(!g)return;if(d.f==='n'){const o=clean(g.n);S.core.med.libros.forEach(i=>{if(i.x&&clean(i.x.g)===o)i.x.g=v})}g[d.f]=v;lg('Biblioteca: editó género '+clean(g.n),1);mark(1,today)},
 pq(v,d){ui.pq=v;const f=fieldOf(d.k),l=$('#pkl');if(f&&l)l.innerHTML=pickList(f)},
 pit(v,d){const it=(S.core.mes.pool[d.p]||[]).find(x=>x.id===d.id);if(it){it.t=v;lg('Planeación: editó almacén',1);mark(1,today)}},
 mctx(v,d){PL(MK()).ctx[d.k]=v;lg('Planeación: editó alineación del mes',1);mark(1,today)},
 mci(v,d){PL(MK()).cierre[d.k]=v;lg('Planeación: editó cierre mensual',1);mark(1,today)},
 mfe(v,d){S.core.mes.fechas[+d.n][d.f]=v;lg('Planeación: editó fechas clave',1);mark(1,today)},
 mcf(v,d){
  const c=S.core.mes.cfg,x=+d.x,y=+d.y;
  if(d.w==='trim')c.trim[x]=v;else if(d.w==='ctx')c.ctx[x][d.p]=v;else if(d.w==='cierre')c.cierre[x].l=v;else if(d.w==='b')c.bloques[x][d.p]=v;
  else if(d.w==='f'){const f=c.bloques[x].f[y];if(d.p==='max')f.max=Math.max(1,Math.min(99,parseInt(v)||1));else f[d.p]=v}
  lg('Planeación: editó reglas de configuración',1);mark(1,today);
 },
 lt(v){const n=cur();if(!n)return;n.t=v;n.u=Date.now();lg('Estudio lírico: renombró composición',1);mark(1,today);const ch=document.querySelector('.sg.on[data-a="lsel"]');if(ch)ch.textContent=v||'Sin título'},
 lb(v){const n=cur();if(!n)return;n.b=v;n.u=Date.now();if(!D(syncToday()).l[n.id])lg('Letra: '+(n.t||'sin título'));D(today).l[n.id]=1;mark(1,today);metrica()},
 aiRawText(v){
  const had=!!(aiFill.rawText&&aiFill.rawText.trim());
  aiFill.rawText=v;
  const has=!!(v&&v.trim());
  const btn=$('[data-testid="ai-analyze-btn"]');
  if(btn&&!aiFill.busy)btn.disabled=!(aiFill.fileBase64||has);
  if(had!==has&&aiFill.err){aiFill.err=''}
 },
 aiNotes(v){aiFill.instructions=v},
 ntfDraft(v,d){if(d.f)ui[d.f]=v}
};
Object.assign(A,TRN_A);
Object.assign(C,TRN_C);
Object.assign(I,TRN_I);

/* Render, avisos y reloj */
function render(){
 const e=D(today),c=S.core,wd=new Date().getDay(),due=c.rut.filter(r=>r.d.includes(wd));
 const tot=c.hab.length+due.length,dn=c.hab.filter(h=>e.h[h.id]).length+due.filter(r=>e.r[r.id]).length,p=tot?Math.round(dn/tot*100):0;
 setTimeout(()=>$('#ring').style.setProperty('--p',p),40);
 $('#pct').textContent=p+'%';
 $('#pctMeta').textContent=dn+'/'+tot;
 $('#dt').textContent=fmt(new Date(),{weekday:'long',day:'numeric',month:'long'});
 $('#mn').innerHTML=IC.moon+'<span>'+moonLabel()+'</span>';
 renderNav();
 renderProfileWidget();
 NotifSys.syncBell();
 $('#v').innerHTML=V[ui.tab]();
 if(ui.tab==='lyr')metrica();
}
function toast(m,id){
 const t=$('#toast');
 t.innerHTML='<span>'+esc(clean(m))+'</span>'+(id?`<button type="button" class="btn" data-a="rdone" data-id="${id}">Hecho</button>`:'');
 t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),id?9000:3500);
}
function tick(){
 if(key()!==today){today=key();D(today);mark(0,today);render()}
 NotifSys.evaluate(new Date());
}

/* Animación interactiva del logo de libro */
let bkLast=0,bkTimer;
function pulseBookLogo(minGap=160){
 const now=Date.now();
 if(now-bkLast<minGap)return;
 bkLast=now;
 const marks=document.querySelectorAll('.brand-mark');
 marks.forEach(m=>{m.classList.remove('is-open');void m.offsetWidth;m.classList.add('is-open')});
 clearTimeout(bkTimer);
 bkTimer=setTimeout(()=>marks.forEach(m=>m.classList.remove('is-open')),600);
}

/* Eventos delegados */
document.addEventListener('click',e=>{
 if(e.target===$('#modalBg')){closeModal();pulseBookLogo();return}
 const t=e.target.closest('[data-a]');
 if(t&&A[t.dataset.a]){if(t.tagName==='A')e.preventDefault();A[t.dataset.a](t.dataset,t);pulseBookLogo();return}
 if(e.target.closest('button,summary,label'))pulseBookLogo();
});
document.addEventListener('change',e=>{const t=e.target.closest('[data-c]');if(t&&C[t.dataset.c]){C[t.dataset.c](t.value,t.dataset,t);pulseBookLogo()}});
document.addEventListener('input',e=>{const t=e.target.closest('[data-i]');if(t&&I[t.dataset.i]){I[t.dataset.i](t.value,t.dataset);pulseBookLogo(480)}});
document.addEventListener('toggle',e=>{
 const det=e.target;
 if(det&&det.dataset&&det.dataset.acc){ui.openAcc[det.dataset.acc]=det.open;pulseBookLogo()}
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&ui.modal){closeModal();pulseBookLogo();return}
 if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.closest&&e.target.closest('.ms-node[data-a]')){
  e.preventDefault();const nd=e.target.closest('.ms-node[data-a]');if(A[nd.dataset.a]){A[nd.dataset.a](nd.dataset,nd);pulseBookLogo()}return;
 }
 const k=e.target.dataset&&e.target.dataset.add,kp=e.target.dataset&&e.target.dataset.addp;
 if(e.key==='Enter'&&kp&&e.target.value.trim()){addPool(kp,e.target.value.trim());pulseBookLogo();return}
 if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.addr&&e.target.value.trim()){
  const R=ROL(),v=clean(e.target.value.trim());if(v&&!R.cats.includes(v))R.cats.push(v);ui.rc=v;lg('Rol IA: nueva categoría '+v);mark(1,today);render();pulseBookLogo();return;
 }
 if(e.key==='Enter'&&k&&e.target.value.trim()){
  const nv=clean(e.target.value.trim());S.core[k].push({id:uid(),n:nv});lg('Configuración: añadió '+nv);mark(1,today);render();if(ui.modal==='editHoy')renderModal();pulseBookLogo();
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(mark.t);flush()}else tick()});
window.addEventListener('pagehide',()=>{clearTimeout(mark.t);flush()});
window.addEventListener('beforeunload',()=>{clearTimeout(mark.t);flush()});

/* Configuración automática PC / Móvil según tamaño de pantalla */
function syncViewportMode(){
 const isMob=window.matchMedia('(max-width: 900px)').matches;
 document.body.dataset.layout=isMob?'mobile':'desktop';
 if(!isMob&&ui.sbOpen){ui.sbOpen=false;$('#shell').classList.remove('sb-open')}
}
const mqMob=window.matchMedia('(max-width: 900px)');
if(mqMob.addEventListener)mqMob.addEventListener('change',syncViewportMode);
else window.addEventListener('resize',syncViewportMode);
syncViewportMode();

let fbFallbackTried=false;
function loadFallbackBridge(){
 if(bridge||fbFallbackTried)return;
 fbFallbackTried=true;
 const s=document.createElement('script');
 s.type='module';
 s.src='./firebase-bridge.bundle.js';
 s.onerror=()=>{
  if(!bridge&&authSt.status==='loading'){
   clearAuthSlow();
   authSt.status='signedOut';
   authSt.err='No se pudo cargar el módulo de acceso de Google. Verifica tu conexión o recarga la página.';
   renderAuthGate();
  }
 };
 document.body.appendChild(s);
}
window.__grimorioLoadFallbackBridge=loadFallbackBridge;

if(authSt.enabled){
 armAuthSlow(4200);
 renderAuthGate();
 if(window.__grimorioBridge){
  connectFirebaseBridge(window.__grimorioBridge);
 }else{
  setTimeout(()=>{if(!bridge)loadFallbackBridge()},4200);
  setTimeout(()=>{
   if(!bridge&&authSt.status==='loading'){
    clearAuthSlow();
    if(AuthFlow.prefersLocal()){
     AuthFlow.enterLocalMode(true);
    }else{
     authSt.status='signedOut';
     authSt.err='El módulo de acceso de Google tardó demasiado. Puedes reintentar o continuar sin cuenta guardando en este navegador.';
     renderAuthGate();
    }
   }
  },10000);
 }
 setInterval(()=>{if(isUnlocked())tick()},20000);
}else{
 ensureSeed();D(today);render();setInterval(tick,20000);tick();
}
