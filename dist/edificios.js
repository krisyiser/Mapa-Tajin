'use strict';
const mecateReference=['Fotogrametría de 2023 · Laboratorio Mecate, UNAM','https://www.mecate.esteticas.unam.mx/el-tajin.html'];
const planReference=['Plano de Arturo Reséndiz, reproducido por Mair Sitton','https://tesiunamdocumentos.dgb.unam.mx/ptb2010/noviembre/0664544/0664544_A1.pdf#page=33'];
const arroyoReference=['Análisis morfológico · Valle Chavarría y colaboradores','https://www.scielo.org.mx/pdf/ns/v8n16/2007-0705-ns-8-16-00313.pdf'];
const pinaReference=['Piña Chan y Castillo Peña · Tajín, la ciudad del dios Huracán','https://www.academia.edu/33222918/TAJ%C3%8DN_LA_CIUDAD_DEL_DIOS_HURAC%C3%81N_Rom%C3%A1n_Pi%C3%B1a_Chan_y_Patricia_Castillo_Pe%C3%B1a_pdf'];
const inahPanorama=(scene,label)=>[label,'https://www.inah.gob.mx/images/recorridos-virtuales/tajin/?startscene=scene_'+scene+'_Pano_0rbis360'];
const grecaTrailReferences=[
  inahPanorama('012','Sendero exterior de la Plaza del Arroyo · INAH'),
  inahPanorama('037','Llegada a la Gran Greca · INAH'),
  ['Traza del sendero · OpenStreetMap','https://www.openstreetmap.org/way/53584107']
];
const centralRemains=[
  {name:'Altar de la Plaza de los Nichos',center:[398,485],shapes:['396,482 401,483 400,488 395,487'],
    model:{kind:'remains',rise:.85,tiers:2},refs:[planReference,pinaReference,inahPanorama('023','Altar frente a la Pirámide · INAH')],
    evidence:'Planta registrada de forma aproximada sobre el plano. El ancho y el alzado de la maqueta son estimados.'},
  {name:'Vestigio al norte del Edificio 4',center:[414,387],shapes:['400,385 426,376 430,382 404,393'],
    model:{kind:'remains',rise:.7},refs:[planReference,inahPanorama('027','Sector norte del núcleo monumental · INAH')],
    evidence:'Ubicación y altura aproximadas. La identificación del basamento sigue abierta.'},
  {name:'Vestigio junto al Edificio 5',center:[444,532],shapes:['441,529 447,529 447,535 441,535'],
    model:{kind:'remains',rise:.45},refs:[planReference],
    evidence:'Huella registrada de forma aproximada sobre el plano. Su función y altura original quedan por confirmar.'}
].map(site=>({...site,type:'Edificio',detailOnly:true}));

// Photo-visible footprints, numbered by the published site plan.
const mappedBuildings=[
  [2,'399,494 412,496 410,512 397,510','Basamento adosado al norte de la plataforma del Edificio 5. La publicación arqueológica da aproximadamente 16 × 13 m de base y 3,75 m de altura.'],
  [3,'444,470 479,478 470,512 436,504','Basamento al oriente de la Plaza de los Nichos, junto al Edificio 23.'],
  [4,'411,423 447,443 433,472 391,456','Basamento al norte del conjunto central. En la fotogrametría se distingue su plataforma y el espacio superior.'],
  [5,'373,498 426,505 433,513 430,553 367,553','Flanco norte del Juego de Pelota Sur. La monografía distingue una plataforma de 3 124 m² y 2,55 m de altura, además de tres cuerpos del edificio superior.'],
  [6,'364,565 425,566 423,584 415,593 380,597 362,587','Flanco sur del Juego de Pelota Sur. Las excavaciones documentaron graderías y accesos en sus extremos.'],
  [7,'344,570 359,576 354,587 340,581','Uno de los dos basamentos de la cancha 7–8, al oeste del Edificio 6.'],
  [8,'343,589 357,593 352,606 337,601','Uno de los dos basamentos de la cancha 7–8, al oeste del Edificio 6.'],
  [10,'310,529 346,538 337,563 300,555','Basamento del sector occidental de Tajín Grande.'],
  [11,'328,501 360,510 355,528 321,519','Basamento del juego de pelota al poniente de la plaza de los Nichos. El INAH documenta pintura mural en una subestructura.'],
  [12,'287,481 320,481 320,515 285,518','Basamento occidental de la plaza de los Nichos.'],
  [13,'423,578 439,581 438,619 419,617','Flanco occidental de la cancha 13–14, entre la zona central y el Grupo del Arroyo.'],
  [14,'446,579 463,581 461,624 444,621','Flanco oriental de la cancha 13–14.'],
  [15,'466,516 491,522 489,552 484,569 459,567 457,550','Estructura al oriente del Edificio 5, en la parte central del sitio.'],
  [16,'414,633 468,640 468,674 407,680','Basamento al norte de la Plaza del Arroyo. El estudio morfológico distingue cinco cuerpos y escalinatas al norte y al sur.'],
  [17,'480,600 502,607 497,653 474,651','Basamento al noreste del Grupo del Arroyo.'],
  [18,'482,693 518,704 506,778 468,766','Basamento al oriente de la Plaza del Arroyo. El estudio morfológico distingue siete cuerpos y restos de templos superiores.'],
  [19,'395,761 453,776 447,817 384,805','Basamento al sur de la Plaza del Arroyo. La planta publicada documenta escalinatas en los cuatro lados.'],
  [20,'358,673 394,682 387,747 351,739','Basamento al poniente de la Plaza del Arroyo según el plano de planta.'],
  [21,'327,638 337,636 347,709 338,712','Huella en el plano histórico. La vegetación reduce la certeza de su posición y altura.'],
  [22,'566,447 579,453 531,552 520,545','Basamento alargado al oriente del núcleo ceremonial.'],
  [23,'480,478 516,486 508,518 473,511','Basamento contiguo al Edificio 3, al oriente de la plaza central.'],
  [24,'442,432 468,420 474,428 449,442','Flanco del Juego de Pelota Norte, numerado 24 en el plano de Reséndiz.'],
  [25,'446,417 471,404 477,413 451,426','Flanco del Juego de Pelota Norte, numerado 25 en el plano de Reséndiz.'],
  [26,'481,661 510,662 505,689 478,683','Basamento bajo al noreste de la Plaza del Arroyo.'],
  [27,'509,608 530,619 520,660 501,654','Basamento al oriente del Edificio 17.'],
  [34,'329,802 365,791 371,802 334,814','Huella en planta de uno de los flancos de la cancha 34–35. La cobertura vegetal limita la verificación.'],
  [35,'333,769 370,757 374,768 338,782','Huella en planta del segundo flanco de la cancha 34–35. La cobertura vegetal limita la verificación.'],
  [36,'391,839 431,847 430,856 389,849','Basamento al sur del Grupo del Arroyo, documentado en el plano histórico.']
];
const liraReference=['Lira López · plano general, figura 1','https://www.mesoweb.com/Simposio/pdf/11/Lopez.1998.pdf#page=5'];
const sectionReference=['Perfiles transversales de Brüggemann · figura 22','https://biblioteca.utec.edu.sv/siab/virtual/tesis/941001110.pdf#page=103'];
const courtReference=['Medidas publicadas por Taladoire y colaboradores','https://www.academia.edu/78104294/Investigaciones_sobre_los_juegos_de_pelota_en_Mesoam%C3%A9rica_y_en_el_suroeste_de_Estados_Unidos'];
const orthoReference=['Ortofoto INEGI · F14D75c2','https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=889463272946'];
const courtStudies=[
  {numbers:[7,8],center:[351,589],angle:15,lengths:[24.2,25.2],widths:[5.3,4.6],depths:[11,13],rise:1.6,
    dimensions:'Lados de 24,2 y 25,2 m · anchos de 4,6 y 5,3 m · rumbo 105°'},
  {numbers:[35,34],center:[353,777],angle:22,lengths:[58,58],widths:[9.4,9.4],depths:[24,23],rise:2.1,
    dimensions:'Cancha de 58 × 9,4 m · rumbo 112°'}
];
const studiedBanks=new Map();
const studiedCourts=courtStudies.map(({numbers,center,angle,lengths,widths,depths,rise,dimensions})=>{
  const radians=angle*Math.PI/180, c=Math.cos(radians), s=Math.sin(radians);
  const toMap=(u,v)=>[center[0]+u*c-v*s,center[1]+u*s+v*c];
  const edges=numbers.map((number,index)=>{
    const side=index===0?-1:1;
    const length=lengths[index], depth=depths[index];
    const inner=[toMap(-length/2,side*widths[0]/2),toMap(length/2,side*widths[1]/2)];
    const outer=[toMap(-length/2,side*(widths[0]/2+depth)),toMap(length/2,side*(widths[1]/2+depth))];
    studiedBanks.set(number,{poly:[...inner,...outer.slice().reverse()],rise,
      short:numbers.includes(8),side:index===0?'norte':'sur'});
    return inner;
  });
  const label=numbers.slice().sort((a,b)=>a-b).join('–');
  return {name:'Juego de Pelota '+label,type:'Juego de pelota',center,court:true,bankNumbers:numbers,
    measured:[...edges[0],...edges[1].slice().reverse()],dimensions,
    info:'La planta combina las medidas publicadas del pasillo con su ubicación aproximada en el plano de Lira López.',
    refs:[courtReference,liraReference,sectionReference]};
});
const krotserTopo=['Levantamiento INAH 1969–1970 · plano de los Krotser','https://www.latinamericanstudies.org/tajin/el-tajin.pdf#page=2'];
const projectArchive=['Proyecto Tajín · referencia a los informes del Archivo Técnico del INAH','https://ciesas.repositorioinstitucional.mx/jspui/bitstream/1015/1489/1/TE%20H.G.%202022%20Metztli%20Sarai%20Hernandez%20Garcia.pdf#page=179'];
const restorationIndex=['Informe de restauración de 1992 · referencia bibliográfica, p. 279','https://www.academia.edu/14266902'];
// Simplified contour rings registered within the footprints, in local fractions.
// Heights are relative to the selected outer contour, not to the monument floor.
const terrainTraces={
  21:{outline:'327.4,613.6 340.8,612.5 345.5,728.7 329.1,728.8',dimensions:'Huella aproximada de 115 × 16 m',
    contours:[
      [[.25,.03],[.70,.02],[.91,.11],[.89,.82],[.77,.96],[.56,.99],[.22,.94],[.12,.83],[.11,.12],[.16,.06]],
      [[.28,.08],[.63,.07],[.79,.16],[.76,.79],[.68,.92],[.54,.95],[.33,.89],[.25,.76],[.23,.17],[.24,.10]],
      [[.36,.12],[.57,.11],[.67,.21],[.64,.82],[.59,.88],[.51,.90],[.43,.85],[.35,.71],[.34,.23],[.35,.15]]
    ],
    note:'Las curvas marcan un lomo estrecho y continuo. En el material público consultado queda sin verificar el alzado arquitectónico del Edificio 21.'},
  36:{outline:'339.3,816.2 437.8,845.4 434.1,859.8 335.6,830.6',dimensions:'Huella aproximada de 100 × 15 m',
    contours:[
      [[.03,.25],[.13,.03],[.35,.08],[.50,.20],[.62,.11],[.83,.12],[.97,.32],[.99,.69],[.87,.86],[.62,.93],[.48,.81],[.33,.97],[.13,.98],[.03,.75]],
      [[.09,.31],[.17,.16],[.34,.20],[.51,.37],[.64,.24],[.80,.24],[.92,.39],[.94,.65],[.84,.74],[.63,.78],[.48,.67],[.33,.83],[.17,.85],[.09,.66]],
      [[.14,.47],[.21,.28],[.34,.33],[.51,.49],[.65,.36],[.78,.35],[.87,.43],[.88,.58],[.80,.66],[.65,.67],[.49,.58],[.34,.70],[.21,.70],[.15,.59]]
    ],
    note:'Piña Chan y Castillo Peña usan el número 36 para la barrera que delimita Tajín Chico. La referencia de restauración de 1992 menciona esa barrera. Su correspondencia con esta huella del Arroyo queda sin comprobar.'}
};
// Perimeters redrawn against the INEGI orthophoto and the Mecate aerial view.
const arroyoPublishedFronts={16:70,18:147,19:75,20:110};
const tracedBuildingNumbers=new Set([2,3,4,5,6,10,11,12,13,14,15,16,17,18,19,20,22,23,26,27]);
const buildingSites=mappedBuildings.map(([number,outline,info])=>{
  const bank=studiedBanks.get(number), trace=terrainTraces[number];
  const limited=Boolean(bank || trace);
  outline=trace?.outline??outline;
  const poly=bank?.poly??outline.split(' ').map(pair=>pair.split(',').map(Number));
  const center=poly.reduce(([x,y],[a,b])=>[x+a/poly.length,y+b/poly.length],[0,0]);
  const name='Edificio '+number;
  const traced=tracedBuildingNumbers.has(number);
  const refs=[planReference];
  if(traced)refs.push(orthoReference,mecateReference);
  if([16,18,19,20].includes(number))refs.push(arroyoReference);
  if([2,3,4,5,6,10,12,15,17,23,27].includes(number))refs.push(pinaReference);
  if(number===5)refs.push(['El hallazgo de la escultura del Dios Tajín · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2268']);
  if(number===5)refs.push(['Fachada principal y anexos del Edificio 5 · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2276']);
  if(number===10)refs.push(['Escalinata del Edificio 10 · estudio UNAM','https://www.iifilologicas.unam.mx/estmesoam/uploads/Vol%C3%BAmenes/Volumen%2013/Mair_Sitton.pdf#page=13']);
  if(number===18)refs.push(...grecaTrailReferences);
  if([13,14].includes(number))refs.push(pinaReference);
  const facadeScene={3:'027',4:'024',5:'020',6:'021',16:'014',18:'012',19:'013',20:'014'}[number];
  if(facadeScene)refs.push(inahPanorama(facadeScene,'Comparación visual del sector · INAH'));
  if([3,23].includes(number))info+=' La monografía describe el Edificio 3 como más alto que el 23. En la muestra aérea la diferencia no se separa del desnivel de la base, así que sus alzados se representan con una misma altura aproximada.';
  if([5,6,13,14,17,24,25,27].includes(number))refs.push(sectionReference);
  if(number===11)refs.push(['La pintura mural del Edificio 11 · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2272']);
  if(limited)refs.push(liraReference,orthoReference,mecateReference);
  if(bank){
    refs.push(courtReference,sectionReference,pinaReference);
    info='Flanco '+bank.side+' de la cancha '+(bank.short?'7–8. El perfil publicado distingue dos cuerpos bajos.':'34–35. El corte publicado muestra una banqueta interior y un talud exterior.');
  }
  if(trace)refs.push(krotserTopo,projectArchive);
  if(number===36)refs.push(pinaReference,restorationIndex);
  if(trace)info=number===21?'Franja alargada al poniente del Grupo del Arroyo. El croquis documenta su forma en planta. La vegetación oculta buena parte de sus bordes.':'Franja al sur del Grupo del Arroyo, numerada 36 en los planos de Lira López y Reséndiz. La vegetación dificulta precisar sus límites.';
  return {name,type:'Edificio',center,shapes:[outline],surface:limited && number!==7?null:String(number),measured:bank?.poly,bank,trace,
    footprintBasis:traced?'Borde visible cotejado con el plano y las ortofotos. Las esquinas cubiertas y el pie erosionado son aproximados.':
      'Huella inferida del plano y las referencias disponibles. Perímetro aproximado.',
    dimensions:trace?.dimensions??(arroyoPublishedFronts[number]?
      'Frente publicado en el estudio morfológico: '+arroyoPublishedFronts[number]+' m. Es una longitud de fachada del estudio, distinta del área en planta y del borde conservado trazado.':null),
    evidence:number===5?'Basamento de 2,55 m y cuerpo principal de aproximadamente 31 × 25 m según la monografía. La monografía publica 3 124 m² para la plataforma, con nueve accesos. El área de esta maqueta mide el borde exterior conservado, con esquinas aproximadas y sin contar vuelos de las escalinatas. El alzado y los accesos secundarios son aproximados.':number===10?'Alzado, ancho de la escalinata y tamaño de los nichos aproximados.':bank?'Perfil aproximado · el ancho del flanco se estimó del plano y la altura del dibujo es ilustrativa.':trace?'Relieve aproximado · la altura constructiva y los taludes arquitectónicos siguen sin verificar.':null,
    detailOnly:number!==5, limited, info, refs};
});
const buildingFive=buildingSites.find(site=>site.name==='Edificio 5');
const courtSur={name:'Juego de Pelota Sur',type:'Juego de pelota',center:[397,560],shapes:[],
  measured:measuredRectangle(397,560,61.4,11,0),court:true,
  dimensions:'Cancha de 61,4 × 11 m según Piña Chan y Castillo Peña',
  info:'El pasillo central está entre los edificios 5 y 6. Sus banquetas conservan paneles esculpidos.',
  refs:[pinaReference,planReference,['El juego de pelota y sus relieves · INAH','https://lugares.inah.gob.mx/es/node/4343']]};
const courtNorte={name:'Juego de Pelota Norte',type:'Juego de pelota',center:[461,425],
  shapes:['444,423 468,411 474,419 450,432'],court:true,
  dimensions:'Cancha estimada en planta · edificios 24 y 25',
  info:'Los dos flancos se muestran por separado con los números del plano. La cancha es el espacio entre ambos.',
  refs:[planReference,pinaReference]};
