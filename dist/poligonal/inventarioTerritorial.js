'use strict';

// Origen del recorte de la ortofoto del núcleo en la coordenada de la maqueta.
const territoryFromCore=([x,y])=>[668804.5345+x,2262379.2083-y];
const territoryVisit=new Set([
  'Pirámide de los Nichos','Juego de Pelota Sur','Juego de Pelota Norte',
  'Edificio 3','Edificio 4','Edificio 5','Edificio 6','Edificio 10','Edificio 11',
  'Edificio 12','Edificio 13','Edificio 14','Edificio 15','Edificio 16','Edificio 17',
  'Edificio 18','Edificio 19','Edificio 20','Edificio 22','Edificio 23','Edificio 24',
  'Edificio 25','Edificio 26','Edificio 27','Tajín Chico','Gran Xicalcoliuhqui',
  'Edificio A','Edificio B','Edificio C','Plaza del Arroyo'
]);

function buildTerritoryInventory(){
  const {catalog,historical,historicSectors,regionalSites,cerro}=entornoTerritorial;
  const records=new Map();
  function add(name,properties){records.set(name,{...records.get(name),name,...properties});}
  for(const entry of historical){
    add(entry.identificador_publicado,{sector:entry.sector,source:entry.fuente,note:entry.estado_documental});
  }
  for(const entry of catalog){
    add(entry.identificador,{sector:entry.sector,source:entry.fuente,note:entry.nota,
      kind:/residencia|casa/i.test(entry.tipo)?'house':'closed'});
  }
  for(const site of sites){
    if(site.access)continue;
    const poly=site.measured?[site.measured]:(site.shapes??[]).map(points);
    const extra=complexes[site.name]?.map(part=>part.poly)??[];
    const kind=territoryVisit.has(site.name)?'visit':'closed';
    add(site.name,{kind,source:site.refs?.[0]?.[1]??records.get(site.name)?.source,
      center:territoryFromCore(site.center),polys:[...poly,...extra].map(ring=>ring.map(territoryFromCore)),
      core:true,rise:modelRise(site),approx:Boolean(site.trace||site.limited)});
  }
  const rect=(x,y,w,h)=>[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
  function coreShape(name,poly,approx=false,rise=0){
    const center=poly.reduce(([x,y],[a,b])=>[x+a/poly.length,y+b/poly.length],[0,0]);
    add(name,{kind:territoryVisit.has(name)?'visit':records.get(name)?.kind??'closed',
      center:territoryFromCore(center),polys:[poly.map(territoryFromCore)],approx,rise});
  }
  ['A','B','C'].forEach((letter,i)=>{
    const {poly,rise}=chicoMeasured['chico-'+(i+3)];
    coreShape('Edificio '+letter,poly,false,rise);
  });
  [42,40,41].forEach((n,i)=>coreShape('Edificio '+n,columns[i+2].poly,true,columns[i+2].rise));
  coreShape('Edificio 9',westRemains[1].poly,true);
  coreShape('Edificio 33',grecaOuterRemains[0].poly,true);
  [82,83].forEach((n,i)=>coreShape('Edificio '+n,arroyoEastRemains[i].poly,true));

  // Figura 29, Pascual Soto. Ajuste orientativo contra A, B, C e I.
  const planChico={D:[347,854,23,12],E:[389,853,32,13],F:[475,780,57,34],
    G:[514,860,38,53],H:[562,916,23,25],J:[305,859,24,20],K:[225,735,37,14],
    L:[305,630,24,17],M:[278,651,16,13],N:[274,659,14,12],O:[268,668,13,12],
    P:[282,687,20,13],Q:[412,715,23,10],R:[328,717,15,13],S:[191,675,43,48],
    U:[237,619,31,15],V:[159,600,24,12]};
  const fitFig29=([x,y])=>[.0702*x+1.1678*y-474.064,-.5808*x-.3196*y+704.065];
  for(const [letter,[x,y,w,h]] of Object.entries(planChico)){
    const name='Edificio '+letter;
    coreShape(name,rect(x,y,w,h).map(fitFig29),true);
    add(name,{source:'https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=103',
      note:'Huella de referencia, ajustada de forma aproximada a partir de la figura 29.'});
  }
  add('T-UH02',{kind:'house',center:territoryFromCore([337,333]),approx:true,
    note:'Marcador del sector de la plaza T. La planta de esta vivienda existe, pero su encaje exacto con la cartografía aún debe verificarse.'});
  const [ax,ay]=columns[3].poly.reduce(([x,y],[u,v],_,ring)=>[x+u/ring.length,y+v/ring.length],[0,0]);
  coreShape('Edificio 40B',rect(ax+14,ay,10,19),true);
  add('Edificio 40B',{note:'Posición y huella aproximadas según la relación con la escalinata oriental del 40. Figura 28.'});

  for(const [name,center] of Object.entries(regionalSites)){
    const row=historicSectors.find(item=>item.sitio===name);
    add(name,{kind:'closed',center,region:true,approx:true,
      source:'https://tesiunamdocumentos.dgb.unam.mx/ptb2010/noviembre/0664544/0664544_A1.pdf#page=30',
      note:'Ubicación general orientativa del sitio en el plano regional.'+
        (row?' Reconocimiento histórico: '+row.estructuras_mayores+' estructuras mayores.':'')});
  }
  const [e,n]=regionalSites['Cerro Grande'];
  for(const [key,[x,y,w,h]] of Object.entries(cerro)){
    const name='Cerro Grande '+key;
    const convert=([u,v])=>[e+(u-482)*.268,n-(v-656)*.268];
    add(name,{kind:'closed',center:convert([x,y]),polys:[rect(x,y,w/.268,h/.268).map(convert)],
      region:true,approx:true,note:'Huella esquemática de la figura 8. Su ubicación absoluta y el alzado quedan por verificar.'});
  }
  const [me,mn]=regionalSites['Morgadal Grande'];
  const morgadal={ 'Plaza Sur':[472,756,38,26], 'Plataforma Norte':[366,419,63,34],
    'Plaza Oriente':[611,651,42,32] };
  for(const [name,[x,y,w,h]] of Object.entries(morgadal)){
    const convert=([u,v])=>[me+(u-480)*.45,mn-(v-660)*.45];
    add(name,{kind:'closed',center:convert([x,y]),polys:[rect(x,y,w/.45,h/.45).map(convert)],
      region:true,approx:true,sector:'Morgadal Grande',
      source:'https://biblat.unam.mx/hevila/EstudiosyfuentesdelarteenMexico/2004/no74/17.pdf#page=7',
      note:'Recinto orientativo a partir de la figura 4. Su encaje absoluto y límites requieren verificación.'});
  }
  return [...records.values()];
}
