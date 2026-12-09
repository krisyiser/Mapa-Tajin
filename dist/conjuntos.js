'use strict';

// Coordinates are metres within the INEGI image crop. Named layouts use the
// sources linked in the corresponding monument cards.
function measuredRectangle(x,y,length,width,degrees) {
  const angle=degrees*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-length/2,-width/2],[length/2,-width/2],[length/2,width/2],[-length/2,width/2]]
    .map(([u,v])=>[x+c*u-s*v,y+s*u+c*v]);
}
const stone=(poly,rise=1,tiers=1)=>({poly,rise,tiers,kind:'stone'});
const surface=(poly,kind='patio')=>({poly,kind});
const mound=(poly,rise)=>({poly,rise,kind:'mound'});
function alignColumns(poly) {
  // Santiago 2019 grid ticks. 669060 E / 2262300 N is (255.5,79.2)
  // in the orthophoto crop. The plotted tick spacing is about 122 px per 20 m.
  return poly.map(([x,y])=>[255.5+(x-116)/6.12,79.2+(y-56)/6.12]);
}
function alignGreca(poly) {
  // Similarity fit to the two ends of the straight, visible wall.
  const [ax,ay]=[243,844], [bx,by]=[415,996];
  const [wx,wy]=[646,356], [vx,vy]=[720,269];
  const u=bx-ax,v=by-ay, dx=vx-wx,dy=vy-wy;
  const norm=u*u+v*v,c=(u*dx+v*dy)/norm,s=(u*dy-v*dx)/norm;
  return poly.map(([x,y])=>[wx+c*(x-ax)-s*(y-ay),wy+s*(x-ax)+c*(y-ay)]);
}
function wallStrips(path,width,heights,kind,anchored=false) {
  const normals=path.slice(1).map(([x,y],i)=>{
    const dx=x-path[i][0],dy=y-path[i][1],length=Math.hypot(dx,dy);
    return [-dy/length,dx/length];
  });
  const joints=path.map((point,i)=>{
    const a=normals[i-1]??normals[i],b=normals[i]??normals[i-1];
    const factor=1+a[0]*b[0]+a[1]*b[1];
    const offset=[(a[0]+b[0])/factor*width/2,(a[1]+b[1])/factor*width/2];
    return [point.map((n,axis)=>n+offset[axis]),point.map((n,axis)=>n-offset[axis])];
  });
  const rises=path.map((_,i)=>{
    if(anchored && i<=1)return heights[0];
    return ((heights[i-1]??heights[i])+(heights[i]??heights[i-1]))/2;
  });
  return heights.map((rise,i)=>{
    const [a,d]=joints[i],[b,c]=joints[i+1];
    return {poly:[a,b,c,d],kind,rise,endRises:[rises[i],rises[i+1]],
      caps:[i===0,i===heights.length-1],anchored:anchored && i===0,threshold:kind==='greca-wall' && anchored && i===0?[.035,.065]:null};
  });
}
function walls(poly,width,rise) {
  return wallStrips(poly,width,poly.slice(1).map(()=>rise),'joined-wall');
}
const chico=[
  surface([[421,220],[439,208],[487,232],[509,253],[494,287],[487,308],[496,327],[465,343],[437,326],[431,302],[447,272],[431,253]],'terrace'),
  surface([[438,233],[448,239],[467,242],[457,254],[444,272],[438,269],[432,258]],'open-court'),
  surface([[463,289],[477,290],[489,294],[486,302],[475,307],[462,303]],'plan-court'),
  stone([[439,219],[450,223],[455,229],[468,230],[478,239],[474,247],[459,241],[451,238],[434,231]],2.7),
  stone([[480,235],[503,250],[487,272],[468,261]],4),
  stone([[463,258],[486,271],[476,285],[456,292],[443,282]],3.8),
  stone([[454,298],[466,302],[462,308],[450,303]],1.4),
  stone([[444,301],[453,307],[437,326],[428,319]],1.3),
  stone([[490,321],[498,317],[501,323],[493,329]],1.2),
  ...walls([[421,220],[434,253],[445,273],[431,304],[437,326],[465,343],[493,328]],2.4,1.25)
];
// The measured model uses monograph dimensions where available. Survey overlays
// retain the unmodified polygons used to extract the point clouds.
const chicoMeasured={
  'chico-3':{poly:measuredRectangle(454,227,35,22,29),rise:5.5},
  'chico-4':{poly:measuredRectangle(487,247,30,16,-54),rise:5},
  'chico-5':{poly:measuredRectangle(468,276,28,23,-54),rise:4.8}
};
const columns=[
  surface(alignColumns([[115,866],[231,685],[355,351],[416,169],[596,188],[641,355],[618,524],[711,630],[673,803],[596,978],[411,933],[262,901]]),'terrace'),
  surface(alignColumns([[267,862],[365,634],[423,414],[546,427],[585,592],[665,691],[606,796],[564,949]]),'open-court'),
  mound(alignColumns([[651,356],[900,387],[994,473],[981,589],[909,615],[673,564],[606,518],[617,424]]),9.5),
  stone(alignColumns([[754,624],[817,643],[786,772],[743,801],[713,766],[728,703]]),2.4,1),
  mound(alignColumns([[710,809],[828,821],[871,896],[813,1028],[759,1072],[612,1023],[623,934],[659,851]]),8.5),
  ...walls(alignColumns([[130,843],[180,754],[224,723],[272,591],[305,466],[309,419],[373,300],[412,181]]),3.2,1.4),
  ...walls(alignColumns([[272,955],[388,985],[477,1028],[566,1060]]),3.5,1.6)
];
function grecaWalls(points,width,heights,firstRun=false) {
  return wallStrips(alignGreca(points),width,heights,'greca-wall',firstRun);
}
function grecaPassage(left,right){
  const near=(a,b)=>a.reduce((best,p,i)=>{
    const q=a[(i+1)%a.length];
    const center=b.reduce(([x,y],[u,v])=>[x+u/b.length,y+v/b.length],[0,0]);
    const distance=Math.hypot((p[0]+q[0])/2-center[0],(p[1]+q[1])/2-center[1]);
    return distance<best.distance?{edge:[p,q],distance}:best;
  },{distance:Infinity}).edge;
  const first=near(left,right),second=near(right,left);
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const paired=dist(first[1],second[0])<dist(first[1],second[1])?second:second.slice().reverse();
  return [...first,...paired];
}
const grecaCourtWest=[
  [[435,794],[445,802],[428,825],[417,818]],
  [[455,810],[465,818],[449,840],[438,833]]
];
// Paired traces near the inner return. Their identification as the second
// playing court is provisional, unlike the published count for the enclosure.
const grecaCourtEast=[
  [[353,908],[362,914],[348,934],[339,927]],
  [[371,922],[380,928],[365,951],[356,944]]
];
const greca=[
  surface(alignGreca([[243,844],[291,782],[339,821],[425,758],[537,834],[415,996]]),'terrace'),
  surface(alignGreca([[463,856],[506,849],[484,887],[435,954],[423,944],[453,890]]),'plan-court'),
  ...grecaWalls([[243,844],[415,996],[537,834],[425,758],[354,849],[337,834],[370,797]],3.3,[1,1.55,1.65,1.45,1.25,1.2],true),
  ...grecaWalls([[243,844],[291,782],[333,818],[339,829],[323,851],[308,840]],2.8,[1.35,1.35,1.15,1.2,1.08]),
  ...grecaCourtWest.map(poly=>({...stone(alignGreca(poly),1.05),kind:'greca-bank'})),
  surface(alignGreca([[427,837],[440,848],[417,874],[402,862]]),'greca-trace'),
  surface(alignGreca([[441,882],[455,895],[441,912],[426,900]]),'greca-trace'),
  surface(alignGreca([[386,899],[408,916],[392,938],[370,920]]),'greca-trace'),
  ...grecaCourtEast.map(poly=>surface(alignGreca(poly),'greca-trace')),
  ...[grecaCourtWest,grecaCourtEast].map(([a,b])=>surface(alignGreca(grecaPassage(a,b)),'greca-court')),
  surface(alignGreca([[390,839],[406,827],[425,840],[398,879],[377,862]]),'plan-court')
];
// Traces registered on the two orthophotos. Local rises approximate the
// differences at each wall; they do not represent a single absolute elevation.
function retainingRun(toe,crest,heights){
  return toe.slice(1).map((end,i)=>({
    kind:'north-retaining',poly:[toe[i],end,crest[i+1],crest[i]],rise:Math.max(heights[i],heights[i+1]),
    endRises:heights.slice(i,i+2)
  }));
}
function terraceStair(foot,head,width,rise,steps){
  const dx=head[0]-foot[0],dy=head[1]-foot[1],length=Math.hypot(dx,dy);
  const side=[-dy/length*width/2,dx/length*width/2];
  const corner=(point,sign)=>point.map((value,axis)=>value+side[axis]*sign);
  return {kind:'north-stair',poly:[corner(foot,1),corner(foot,-1),corner(head,-1),corner(head,1)],rise,steps};
}
const northTerraces=[
  // Side of the Pyramid and the angular return behind the ball court.
  surface([[345,461],[369,446],[395,421],[408,397],[434,372],[450,355],[468,372],
    [489,383],[503,386],[504,411],[491,425],[474,412],[464,399],[446,393],
    [431,411],[410,431],[386,450],[366,462]],'terrace'),
  ...retainingRun([[349,459],[371,451],[391,434],[408,412],[426,398],[444,381],[454,372]],
    [[345,454],[367,442],[385,424],[401,403],[419,387],[436,370],[450,355]],
    [1.25,1.5,2.05,2.8,3.5,4.75,5.2]),
  ...retainingRun([[454,372],[467,393],[481,408],[493,418],[504,411]],
    [[450,355],[478,380],[490,386],[501,388],[504,393]],
    [5.2,4.85,3.85,3.0,2.1]),
  surface([[394,394],[415,375],[430,362],[437,369],[427,389],[408,410],[399,420]],'open-court'),
  // The west platform and a short ledge are separate from the main retaining run.
  {...stone([[384,380],[414,354],[426,362],[403,386],[394,397],[385,393]],3.6,2),kind:'north-platform'},
  {...stone([[418,351],[426,343],[435,345],[433,352],[425,359]],1.25),kind:'north-platform'},
  // Close to the I, the stone rectangle on the orthophoto is a separate body.
  {...stone([[427,324],[449,305],[456,313],[437,331],[431,332]],2.4,2),kind:'north-platform'},
  ...retainingRun([[438,338],[451,343],[464,344],[474,343]],
    [[441,333],[454,337],[465,339],[474,338]],[2.1,2.15,1.5,1.25]),
  // Broken alignments behind Edificio 4, visible as low exposed masonry.
  ...[
    [[413,416],[418,412],[428,418],[425,422]],
    [[430,424],[433,421],[446,428],[445,432]],
    [[423,409],[427,405],[435,410],[433,414]],
    [[438,415],[441,412],[454,420],[452,424]]
  ].map(poly=>({...stone(poly,.45),kind:'north-platform'})),
  terraceStair([425,401],[416,391],4.2,3.5,13),
  terraceStair([487,420],[484,410],3.6,3.4,11),
  terraceStair([451,346],[454,337],3.4,2.15,8),
  // Lira López labels S, T and U farther back. Vegetation obscures these
  // footprints, so they remain on the ground plane as orientative traces.
  surface([[393,333],[413,318],[433,339],[412,357]],'north-trace'),
  surface([[316,311],[359,309],[360,351],[320,353]],'north-trace'),
  surface([[382,309],[389,304],[397,312],[389,319]],'north-trace'),
  surface([[304,468],[329,465],[345,454],[349,459],[331,470],[303,473]],'north-trace')
];
// Secondary remains transferred from the INAH plans with local control
// points. Where the photographs show only canopy, use a ground trace.
const surveyedTrace=poly=>surface(poly,'north-trace');
const surveyedPlatform=(poly,rise)=>({...stone(poly,rise),kind:'north-platform'});

chico.push(
  // The exposed return beside B is part of its terrace, without a separate ID.
  surveyedPlatform([[503,236],[514,244],[513,255],[507,262],[498,253]],.85)
);
columns.push(
  // Closed rise inside the western terrace in the Santiago 2019 survey.
  // Its archaeological outline is still uncertain, so leave it in plan.
  surveyedTrace(alignColumns([[441,397],[454,370],[482,365],[503,386],[501,420],[481,445],[454,434]]))
);

const westRemains=[
  surveyedPlatform([[325,490],[365,500],[364,505],[325,496]],.5),
  surveyedTrace([[316,560],[333,568],[328,588],[310,579]]), // Edificio 9
  surveyedTrace([[259,493],[270,487],[301,572],[292,578]]), // western bank
  surveyedTrace([[315,608],[325,608],[323,626],[315,625]]), // beside 21
  surveyedTrace([[329,771],[337,770],[335,796],[327,799]]) // beside 34–35
];

const arroyoEastRemains=[
  surveyedTrace([[615,613],[639,617],[629,685],[604,686]]), // Edificio 82
  surveyedTrace([[648,619],[676,625],[664,697],[636,694]]), // Edificio 83
  surveyedTrace([[574,603],[596,613],[590,629],[562,623]]),
  surveyedTrace([[584,691],[604,695],[601,712],[578,708]]),
  surveyedTrace([[576,717],[595,723],[584,753],[568,747]]),
  surveyedTrace([[614,739],[627,744],[613,789],[600,785]]),
  surveyedTrace([[547,788],[593,796],[591,810],[544,801]])
];

const grecaOuterRemains=[
  // Adjacent to the enclosure, never extruded from contour lines alone.
  surveyedTrace([[611,376],[640,396],[608,441],[580,427]]), // Edificio 33
  surveyedTrace([[552,353],[564,367],[555,376],[539,362]]),
  surveyedTrace([[602,118],[633,134],[601,181],[571,168]]),
  surveyedTrace([[649,142],[675,162],[644,208],[620,192]]),
  surveyedTrace([[564,181],[599,197],[572,271],[540,271],[530,254]]),
  surveyedTrace([[638,111],[656,119],[652,129],[633,120]]),
  surveyedTrace([[680,120],[701,130],[696,139],[675,131]]),
  surveyedTrace([[524,252],[587,107],[594,107],[530,253]])
];

const complexes = {
  'Terrazas al norte de los Nichos':northTerraces,
  'Tajín Chico':chico,
  'Conjunto de las Columnas':columns,
  'Gran Xicalcoliuhqui':greca,
  'Vestigios del poniente':westRemains,
  'Basamentos al oriente del Arroyo':arroyoEastRemains,
  'Vestigios alrededor de la Gran Greca':grecaOuterRemains
};
// Shared endpoints join the visible branches without capped lines on top of
// each other. Occluded approaches use a dashed axis and narrower emphasis.
const porticoAxis={south:[395,1115],north:[410,1035]};
const porticoWalk=[1098,1084,1076,1054].map(y=>[395+(1115-y)*15/80,y].join(',')).join(' ');
// Exposed flagstone sectors checked against INAH scenes 15, 24–27 and 36–38.
// The edges are approximate registrations to the aerial view.
const flagstoneAreas=[
  [[344,468],[352,458],[374,450],[392,456],[412,466],[417,478],
   [410,482],[399,480],[387,474],[380,490],[370,502],[351,508],[340,501],[339,486]],
  [[593,340],[606,331],[623,328],[642,343],[646,355],[635,360],[614,356],[604,353]]
];
const mappedPaths = [
  {width:4.7,paved:true,main:true,line:`403,1176 395,1173 390,1156 391,1136 ${porticoAxis.south.join(',')} ${porticoWalk} ${porticoAxis.north.join(',')} 415,1024 418,1010 418,993 411,974 413,953 421,934 428,915 434,896 438,877 442,861 444,846`},
  {width:2.6,paved:true,line:'379,1087 381,1083 386,1081 393,1084 400.8125,1084'},
  {width:2.6,paved:true,line:'400.8125,1084 407,1085 413,1087'},
  {width:4.6,line:'444,846 448,835 451,819 454,800 456,789 459,778',fadeEnd:true},
  {width:4.6,line:'473,682 471,666 470,651 470,638 473,617 474,597 475,581 474,572',fadeStart:true},
  {width:3.7,line:'474,572 462,573 451,572 442,567 437,558 437,543 438,527 435,514 429,503 427,494 423,489 416,487 408,486 405,486'},
  {width:3.1,line:'474,572 489,574 499,570 504,560 506,545'},
  {width:3.5,orientative:true,fadeEnd:true,line:'448,835 461,835 497,794 507,784 512,769 517,745 527,710 534,656 533,616 532,611 530,608 509,581 503,559 504,549 506,545 507,540 521,519 529,475 531,469 546,450 573,434 599,440 612,436 626,411 638,403 642,378 636,363 618,358'},
  {width:2.7,line:'446,340 458,343 473,345 490,349 506,353 522,355 534,360 543,370 550,382',fadeEnd:true}
];
// The INAH floor plan identifies the ticket booth under the visitor complex.
const visitorCampus={
  apron: [[388,1121],[388,1101],[398,1033],[412,1028],[428,1045],[434,1068],[432,1086],[417,1103],[400,1120]],
  roofs:[
    {poly:[[352,1055],[375,1054],[386,1051],[395,1053],[391,1065],[375,1066],[355,1064]],height:5.1,color:'#a46d53'},
    {poly:[[364,1063],[375,1065],[374,1086],[362,1086]],height:4.8,color:'#ad7658'},
    {poly:[[362,1086],[383,1086],[391,1088],[389,1097],[363,1098]],height:4.7,color:'#b27b5a',service:'restrooms'},
    {poly:[[413,1043],[419,1048],[425,1058],[428,1069],[427,1080],[424,1089],[418,1097],[409,1103],[399,1106],[404,1077]],height:5.4,color:'#b47a60',service:'museum'},
    {poly:measuredRectangle(402.5,1075,Math.hypot(15,80),6.5,-79.38),height:4.3,color:'#bf8d71',service:'portico'}
  ],
  booth:{poly:[[387,1080],[391,1079],[395,1081],[396,1084],[394,1088],[388,1089],[386,1085]],height:3.3,color:'#d0a773'}
};

const parkingArea=[[384,1156],[404,1152],[453,1153],[469,1158],[471,1170],[480,1176],[477,1194],[468,1199],[407,1196],[394,1184],[387,1182]];
const parkingRows=[
  [[407,1154],[459,1154],[468,1162],[469,1169],[409,1171],[404,1166]],
  [[406,1175],[470,1174],[478,1179],[475,1186],[409,1187]],
  [[416,1190],[474,1189],[469,1196],[418,1195]]
];
const arrivalCourt={center:[374,1133],radius:18};
const arrivalCourtGround=Array.from({length:24},(_,i)=>{
  const angle=i*Math.PI/12;
  return [arrivalCourt.center[0]+23*Math.cos(angle),arrivalCourt.center[1]+23*Math.sin(angle)];
});
const parkingIslands=[
  [[421,1164],[430,1163],[434,1166],[433,1170],[422,1171],[419,1168]],
  [[443,1163],[451,1162],[455,1164],[455,1168],[447,1170],[442,1168]],
  [[423,1185],[438,1183],[452,1183],[468,1184],[468,1188],[453,1190],[425,1189]]
];

const entryBridge={start:[442,861],end:[444,846],width:5.2};
const bridgeFootprint=measuredRectangle(443,853.5,Math.hypot(2,15),entryBridge.width,-82.4);

const partNames={
  'Terrazas al norte de los Nichos':[
    {name:'Muro junto a los Nichos',point:[377,444],rise:1.5},
    {name:'Basamento occidental',point:[402,374],rise:3.6},
    {name:'Escuadra de contención',point:[463,382],rise:4.6},
    {name:'Plataforma junto al I',point:[440,321],rise:2.4}
  ],
  'Tajín Chico':[
    {name:'Plazoleta de A, B y C',point:[448,251]}, {name:'Plaza junto al I · aprox.',point:[474,298]},
    {name:'Edificio A',point:[454,227],rise:5.5},
    {name:'Edificio B',point:[487,247],rise:5},
    {name:'Edificio C',point:[468,276],rise:4.8},
    {name:'Edificio I',point:[480,316],rise:2.5}
  ],
  'Conjunto de las Columnas':[
    {name:'Plaza',point:alignColumns([[430,698]])[0]},
    {name:'42 · Pórtico',point:alignColumns([[800,480]])[0],rise:9.5},
    {name:'40 · Galería en planta',point:alignColumns([[767,713]])[0],rise:2.4},
    {name:'41 · Huellas de templos',point:alignColumns([[764,931]])[0],rise:8.5}
  ],
  'Gran Xicalcoliuhqui':[
    {name:'Tramo con fotogrametría',point:[682,313],rise:1},
    {name:'Espacio abierto · aprox.',point:alignGreca([[464,886]])[0]},
    {name:'Patio interior · aprox.',point:alignGreca([[397,858]])[0]},
    {name:'Cancha · planta aprox.',point:alignGreca([[441,813]])[0]},
    {name:'Posible segunda cancha',point:alignGreca([[359,931]])[0]}
  ]
};
