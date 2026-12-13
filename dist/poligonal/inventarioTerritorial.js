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
  const {catalog,historical,historicSectors,regionalSites}=entornoTerritorial;
  const records=new Map();
  function add(name,properties){records.set(name,{...records.get(name),...properties,name});}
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

  const coreSurvey='https://www.latinamericanstudies.org/tajin/el-tajin.pdf#page=2';
  const painted11='https://revistas.inah.gob.mx/index.php/elcorreodelrestaurador/article/download/21307/22704/44505#page=2';
  const building11=sites.find(site=>site.name==='Edificio 11');
  const paintBase11=building11.measured??points(building11.shapes[0]);
  const [n11,e11,s11,w11]=paintBase11;
  const fitPainted11=([u,v])=>[
    (1-v)*((1-u)*n11[0]+u*e11[0])+v*((1-u)*w11[0]+u*s11[0]),
    (1-v)*((1-u)*n11[1]+u*e11[1])+v*((1-u)*w11[1]+u*s11[1])
  ];
  const paintedFaces11=[
    ['suroeste',[[.24,.67],[.76,.67],[.76,.74],[.24,.74]]],
    ['noroeste',[[.20,.26],[.24,.33],[.24,.67],[.20,.74]]],
    ['noreste',[[.20,.26],[.76,.26],[.76,.33],[.24,.33]]]
  ];
  for(const [side,ring] of paintedFaces11){
    const name='Edificio 11 · Talud pintado '+side;
    coreShape(name,ring.map(fitPainted11),true);
    add(name,{sector:'Poniente de la plaza de los Nichos',source:painted11,surfaceRise:modelRise(building11),
      note:'Uno de los tres taludes del basamento de la primera etapa documentados por el INAH. La ubicación señala el costado descrito; los límites y la altura de la subestructura son aproximados. El mural original se reenterró para su conservación.'});
  }
  add('Edificio 11 · Basamento de la primera etapa',{
    areaOf:'Edificio 11',kind:'closed',sector:'Poniente de la plaza de los Nichos',source:painted11,
    note:'Subestructura localizada en la parte superior del Edificio 11. El informe registra tres taludes liberados, pisos de estuco y unos 29 m² de superficie pintada en conjunto. El perímetro completo sigue pendiente.'});
  for(const [sector,parts,labels] of [
    ['Vestigios del poniente',westRemains,[
      [0,'Plataforma junto al Edificio 11'],[2,'Terraza de la barranca occidental'],
      [3,'Vestigio junto al Edificio 21'],[4,'Vestigio junto a la cancha 34–35']]],
    ['Basamentos al oriente del Arroyo',arroyoEastRemains,[
      [2,'Basamento al noroeste del Edificio 82'],[3,'Basamento menor al sur del Edificio 82'],
      [4,'Basamento alargado al suroeste del Edificio 82'],[5,'Basamento al sureste del Edificio 82'],
      [6,'Basamento transversal al oriente del Arroyo']]],
    ['Vestigios alrededor de la Gran Greca',grecaOuterRemains,[
      [7,'Traza de la terraza occidental de la Gran Greca']]]
  ]){
    // Group footprints are still available for framing and access to the
    // closer model. On the territorial map their members are drawn once.
    add(sector,{catalogOnly:true});
    for(const [i,name] of labels){
      coreShape(name,parts[i].poly,true,parts[i].rise);
      add(name,{sector,source:coreSurvey,
        note:'Huella orientativa del vestigio representado en la maqueta del núcleo. La clave y el perímetro preciso quedan pendientes.'});
    }
  }

  const exposedNorthPlatforms=northTerraces.filter(part=>part.kind==='north-platform');
  const northTerraceNames=[
    'Plataforma occidental al norte de los Nichos','Basamento menor de la terraza norte',
    'Basamento junto al Edificio de las Pinturas','Muro tras el Edificio 4 · tramo suroeste',
    'Muro tras el Edificio 4 · tramo sureste','Muro tras el Edificio 4 · tramo noroeste',
    'Muro tras el Edificio 4 · tramo noreste'
  ];
  add('Terrazas al norte de los Nichos',{polys:northTerraces
    .filter(part=>!['north-retaining','north-platform'].includes(part.kind))
    .map(part=>part.poly.map(territoryFromCore))});
  exposedNorthPlatforms.forEach((part,i)=>{
    const name=northTerraceNames[i];
    coreShape(name,part.poly,true,part.rise);
    add(name,{sector:'Terrazas al norte de los Nichos',source:sources.ortho,
      note:'Tramo o basamento individualizado a partir de la maqueta, con apoyo de la ortofoto. Su relación con las demás huellas y su altura son aproximadas.'});
  });

  // Figura 29 renderizada a 140 ppp. Ajuste por similitud con centros de
  // A, B, C, I, S y U. Conserva los ángulos de la planta publicada.
  const chicoPlan='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=103';
  const fitFig29=([x,y])=>[-.029338*x+.377086*y+71.113685,-.377086*x-.029338*y+464.264093];
  const chicoFootprints=[
    ['Edificio D',[[482,1161],[511,1182],[502,1194],[465,1174]]],
    ['Edificio E',[[535,1170],[546,1176],[550,1171],[559,1176],[556,1182],[570,1189],[558,1209],[519,1188]]],
    ['Edificio F',[[635,1043],[714,1092],[688,1138],[606,1081]]],
    ['Edificio G',[[735,1140],[756,1153],[740,1178],[754,1188],[725,1239],[709,1229],[695,1248],[671,1234],[682,1213],[672,1204],[703,1156],[716,1164]]],
    ['Edificio H',[[778,1246],[810,1266],[786,1307],[750,1284]]],
    ['Edificio J',[[428,1170],[447,1186],[416,1224],[399,1207]]],
    ['Edificio K',[[296,989],[310,1000],[314,996],[319,1002],[315,1006],[345,1034],[331,1051],[281,1006]]],
    ['Edificio L',[[414,854],[446,875],[430,897],[399,875]]],
    ['Edificio M',[[385,892],[407,906],[397,919],[376,905]]],
    ['Edificio N',[[376,905],[397,919],[387,933],[367,918]]],
    ['Edificio O',[[367,918],[387,933],[376,947],[355,933]]],
    ['Edificio P',[[389,940],[411,956],[401,968],[381,952]]],
    ['Edificio Q',[[560,976],[599,1004],[591,1015],[552,988]]],
    ['Edificio R',[[451,981],[472,997],[462,1011],[441,993]]],
    ['Edificio S',[[263,881],[319,925],[274,992],[213,949]]],
    ['Edificio U',[[318,835],[356,868],[340,889],[300,856]]],
    ['Edificio V',[[208,818],[243,833],[236,851],[200,837]]],
    ['Basamento entre V y U',[[274,832],[294,846],[285,858],[266,844]]],
    ['Basamento al noreste de F',[[729,1078],[776,1109],[767,1128],[717,1098]]],
    ['Basamento al extremo noreste de F',[[807,1088],[829,1101],[802,1150],[779,1136]]],
    ['Basamento entre I y J',[[345,1160],[373,1182],[363,1197],[335,1175]]],
    ['Saliente entre los edificios K y C',[[355,1067],[371,1080],[367,1087],[350,1075]]]
  ];
  for(const [name,ring] of chicoFootprints){
    coreShape(name,ring.map(fitFig29),true);
    add(name,{sector:'Tajín Chico',source:chicoPlan,
      note:'Contorno de la figura 29 con ajuste aproximado. La posición precisa, los límites conservados y el alzado siguen por comprobar.'});
  }
  add('Saliente entre los edificios K y C',{areaOf:'Terraza de los edificios I y J',
    note:'Rectángulo sin clave dibujado sobre el borde de la plaza entre K y C en la figura 29. El trazo y su encaje son aproximados. Falta comprobar si corresponde a un acceso, un adosamiento u otro remate de la terraza.'});
  for(const [name,ring,note,areaOf] of [
    ['Edificio L · Contorno superior',[[417,865],[435,878],[426,889],[407,878]],
      'La planta distingue un contorno superior retraído respecto al perímetro exterior de L.','Edificio L'],
    ['Edificio V · Contorno superior',[[211,824],[236,835],[232,845],[206,834]],
      'Contorno de la superficie superior del Edificio V, retraído respecto a los bordes de la base.','Edificio V'],
    ['Edificio R · Contorno superior',[[451,988],[466,998],[461,1005],[447,995]],
      'Línea interior del basamento R, en el extremo de la plataforma común con M, N, O y P.','Edificio R'],
    ['Edificio H · Contorno superior',[[777,1257],[799,1272],[785,1296],[762,1282]],
      'Contorno cuadrangular interior del basamento H, con un retiro visible en las cuatro caras.','Edificio H'],
    ['Edificio F · Contorno superior',[[635,1052],[702,1096],[685,1126],[620,1083]],
      'Superficie superior alargada delimitada por la línea interior del basamento F.','Edificio F'],
    ['Edificio G · Contorno superior',[[735,1145],[747,1153],[731,1180],[745,1191],[722,1229],[708,1219],[693,1239],[682,1232],[694,1211],[680,1202],[705,1165],[718,1173]],
      'Borde superior de planta quebrada, con entrantes y salientes en ambos extremos. El dibujo conserva la forma relativa de esos quiebres.','Edificio G'],
    ['Edificio C · Tramo escalonado hacia la plaza',[[427,1060],[448,1075],[441,1084],[421,1069]],
      'Tramo corto con peldaños dibujado en el flanco de la plaza, en la cara opuesta al vestigio de acceso poniente. El número exacto de peldaños y su conservación quedan por verificar.','Edificio C'],
    ['Edificio P · Contorno superior',[[390,944],[405,955],[400,962],[385,951]],
      'Línea interior del basamento P, en la plataforma compartida con M, N, O y R.','Edificio P'],
    ['Edificio D · Contorno interior',[[484,1167],[505,1182],[500,1189],[476,1174]],
      'Contorno retraído dibujado en la planta del Edificio D, junto al quiebre de la terraza. Su función y la posición del acceso quedan por comprobar.','Edificio D'],
    ['Edificio E · Saliente lateral',[[546,1176],[550,1171],[559,1176],[556,1182]],
      'Proyección corta en la cara del Edificio E opuesta al borde de la terraza. Falta comprobar si correspondía a un acceso.','Edificio E'],
    ['Alineación entre los edificios D y E',[[505,1182],[512,1177],[529,1188],[525,1194],[512,1185],[509,1188]],
      'Trazo angosto en el encuentro entre los dos basamentos. La planta indica su posición relativa. Falta verificar si conserva una unión de mampostería.','Edificio D'],
    ['Edificio K · Saliente hacia la plaza',[[310,1000],[314,996],[319,1002],[315,1006]],
      'Saliente rectangular dibujado en el costado del Edificio K que da a la plaza. Falta comprobar si corresponde a un acceso y si conserva peldaños.','Edificio K'],
    ['Basamento entre V y U · Contorno superior',[[275,837],[289,847],[283,851],[270,842]],
      'Línea interior del basamento menor dibujado entre V y U. El lado corto queda retraído respecto a la base.','Basamento entre V y U'],
    ['Basamento entre I y J · Contorno superior',[[345,1167],[366,1184],[362,1190],[341,1175]],
      'Cuerpo interior alargado del basamento dibujado entre I y J, paralelo al borde de la terraza.','Basamento entre I y J'],
    ['Basamento al noreste de F · Contorno superior',[[731,1088],[766,1111],[763,1119],[725,1094]],
      'Contorno interior del primero de los dos basamentos sin clave junto a F. Su eje sigue el del perímetro exterior.','Basamento al noreste de F'],
    ['Basamento al extremo noreste de F · Contorno superior',[[810,1097],[821,1104],[800,1140],[789,1134]],
      'Contorno interior del segundo basamento sin clave junto a F. Su eje es casi perpendicular al del basamento vecino.','Basamento al extremo noreste de F'],
    ['Edificio S · Cuerpo interior',[[285,914],[300,926],[269,971],[254,959]],
      'Contorno elevado dibujado dentro del perímetro del Edificio S, con espacio libre entre ambos bordes.','Edificio S'],
    ['Edificio U · Cuerpo interior',[[315,842],[349,868],[338,880],[307,855]],
      'Cuerpo menor legible dentro del basamento U. La planta permite distinguir su orientación respecto al perímetro exterior.','Edificio U'],
    ['Plataforma de los edificios M, N, O, P y R',[[334,933],[386,883],[499,966],[501,976],[459,1029],[349,945]],
      'La figura 29 dibuja una plataforma común bajo los cinco recintos, con un borde escalonado hacia la plaza.'],
    ['Banqueta al pie de los edificios M, N y O',[[348,931],[384,890],[407,907],[377,948],[369,945],[398,909],[385,900],[355,935]],
      'Banda estrecha dibujada alrededor de los tres recintos contiguos. El plano permite seguir su posición relativa; falta comprobar la diferencia de nivel y los tramos conservados.','Plataforma de los edificios M, N, O, P y R'],
    ['Borde de terraza entre los edificios L y F',[[392,877],[431,904],[495,951],[553,991],[631,1045],[625,1056],[544,1001],[487,961],[426,916],[388,887]],
      'Franja continua dibujada entre el Edificio L y el basamento F, junto al Edificio Q. Su identificación como muro y su altura quedan por comprobar.'],
    ['Terraza de los edificios I y J',[[226,973],[330,1070],[288,1134],[404,1240],[471,1170],[479,1180],[405,1254],[277,1135],[314,1081],[210,991]],
      'Tramo del borde de la terraza que gira alrededor de los edificios I y J y pasa junto al Edificio K. La figura muestra el borde y su talud en planta.'],
    ['Tramo de terraza al pie del Edificio Y',[[198,1006],[204,987],[217,980],[210,995]],
      'Tramo corto dibujado donde la plataforma de Y se encuentra con el borde de la plaza, en dirección al Edificio K. Se trazó con el mismo ajuste de la figura 29 que la terraza de los edificios I y J.','Terraza de los edificios I y J'],
    ['Borde de terraza desde los edificios D y E',[[520,1205],[640,1261],[742,1314],[819,1357],[806,1366],[746,1340],[643,1294],[638,1287],[517,1224]],
      'Franja del borde de la terraza desde el entorno de D y E. El extremo sigue hasta donde termina el dibujo publicado; su continuidad queda por comprobar.']
  ]){
    coreShape(name,ring.map(fitFig29),true);
    add(name,{underlay:!areaOf,areaOf,sector:'Tajín Chico',source:chicoPlan,
      note:note+' El perímetro y su encaje en la maqueta son aproximados. La altura y el estado de conservación requieren cotejo de campo.'});
  }
  const chicoTerraceProjection='Saliente de la terraza junto al Edificio D';
  coreShape(chicoTerraceProjection,[[506,1199],[528,1212],[519,1224],[500,1214]].map(fitFig29),true);
  add(chicoTerraceProjection,{sector:'Tajín Chico',source:chicoPlan,
    note:'Saliente rectangular dibujado donde el borde cambia de dirección, junto al Edificio D. Su trazo es aproximado. La figura permite ubicarlo respecto al edificio, pero no establece su función ni su altura.'});
  const chicoPlazaStudy='https://www.academia.edu/51634142/Tesis_Lic_UV_Luis_%C3%81ngel_H_Libreros_2017_Un_estudio_de_distribuci%C3%B3n_espacial_de_los_conjuntos_de_estructuras_arquitect%C3%B3nicas_en_la_regi%C3%B3n_centro_norte_de_Veracruz_y_parte_de_la_Sierra_Norte_de_Puebla_durante_el_periodo_Cl%C3%A1sico';
  for(const [letter,ring,note] of [
    ['A',[[450,207],[465,188],[489,194],[503,211],[497,219],[475,223]],
      'Espacio junto a los edificios A y E. La tabla 4 también lo relaciona con 6A y TC7, cuyas correspondencias en la maqueta siguen pendientes.'],
    ['B',[[436,233],[463,246],[473,255],[461,264],[451,279],[433,274],[424,257]],
      'Espacio entre A, B y C. El estudio usa además la clave TC20 en el borde sur.'],
    ['C',[[451,282],[440,304],[434,324],[414,315],[408,302],[419,292],[427,279]],
      'Franja entre C, K y S, con N y P en el borde poniente. La tabla 4 incluye también TC20.']
  ]){
    const name='Plaza Tajín Chico '+letter;
    coreShape(name,ring,true);
    add(name,{underlay:true,sector:'Tajín Chico',source:chicoPlazaStudy,
      note:note+' El perímetro es una interpretación de la distribución relativa, ajustada a la figura 29 y a las huellas del mapa.'});
  }
  const chicoTopographicPlan='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=261';
  // Figure 185, normalized to a 950 px page with a 119 px / 30 m scale.
  // Anchor the drawing to the modeled center of A and its existing axis.
  const fitChicoA=([x,y])=>[454+(x-306)*30/119,227+(y-214)*30/119];
  for(const [name,ring,note] of [
    ['Edificio A · Vestigio sur poniente',[[273,241],[286,247],[282,256],[267,252]],
      'Vestigio occidental al pie de la fachada sur.'],
    ['Edificio A · Vestigio sur oriente',[[287,247],[299,253],[294,265],[282,260]],
      'Vestigio oriental al pie de la fachada sur.'],
    ['Edificio A · Alineación en la ladera norponiente',[[207,147],[214,144],[216,151],[207,170],[196,188],[185,208],[178,205],[185,190],[197,172]],
      'Franja estrecha que cruza la pendiente al norponiente del basamento. El levantamiento permite seguir su dirección; queda por comprobar si corresponde a una contención o a otro elemento constructivo.'],
    ['Edificio A · Borde superior de la terraza norte',[[242,94],[248,95],[255,111],[263,132],[274,142],[293,149],[290,155],[271,151],[257,143],[249,121]],
      'Quiebre lineal dibujado entre la ladera y la cabecera de la terraza. Falta verificar si se conserva mampostería a lo largo de este borde.'],
    ['Edificio A · Adosamiento oriental',[[373,231],[382,235],[372,258],[364,253]],
      'Saliente visible al este del basamento principal.']
  ]){
    coreShape(name,ring.map(fitChicoA),true);
    add(name,{sector:'Tajín Chico',source:chicoTopographicPlan,
      note:note+' Huella leída en la figura 185. Identificación del componente, encaje y alzado por confirmar.'});
  }
  add('Edificio A',{note:'El levantamiento de 2022 distingue vestigios junto a la fachada sur y una saliente oriental. La publicación documenta varias etapas de la escalinata sur y conserva fotos anteriores a las intervenciones.',
    source:chicoTopographicPlan});
  // Adjacent components registered separately to the centers of B and C
  // to keep the surveyed features attached to their corresponding building.
  const chicoBCTraces=[
    ['Edificio B · Recinto superior norte',[393,307],[487,247],[[307,98],[323,104],[340,127],[361,139],[379,133],[347,207],[278,170],[268,158]],
      'Contorno interior parcial en la mitad norte de la cima. El levantamiento permite seguir varios bordes; queda por comprobar cómo cerraba el recinto y dónde estaba su acceso.'],
    ['Edificio B · Recinto superior sur',[393,307],[487,247],[[263,218],[337,262],[344,281],[320,317],[294,319],[268,332],[238,312],[209,307],[196,282],[212,253],[238,246]],
      'Superficie delimitada por trazos parciales en la mitad sur de la cima, junto al acceso oriental. La planta dibuja varios elementos pequeños dentro del recinto. Falta verificar sus muros y accesos.'],
    ['Edificio C · División interior de la cima',[356,430],[468,276],[[191,527],[205,526],[254,554],[244,565],[200,542],[133,632],[123,628]],
      'Alineación en ángulo dentro del recinto superior, legible entre las curvas del levantamiento. Falta comprobar si corresponde a una división de mampostería o a un cambio de nivel.'],
    ['Edificio B · Acceso oriental',[393,307],[487,247],[[384,333],[430,259],[474,280],[429,360]],
      'Tramo escalonado dibujado en el borde oriental del edificio.'],
    ['Edificio B · Basamento al noreste',[393,307],[487,247],[[555,140],[585,77],[606,85],[572,154]],
      'Huella estrecha dibujada en la terraza contigua al noreste. Su clave queda pendiente.'],
    ['Edificios B y C · Tramo de borde entre plataformas',[356,430],[468,276],[[334,432],[464,505],[456,525],[323,448]],
      'Franja dibujada entre los basamentos, en el borde del espacio abierto junto al acceso oriental de B. Sigue pendiente confirmar si corresponde a un muro o a un cambio de nivel.'],
    ['Edificio B · Borde de la terraza al noreste',[393,307],[487,247],[[683,104],[716,123],[741,168],[735,191],[647,365],[616,353],[661,267],[687,202],[702,168],[668,148]],
      'Banda exterior dibujada al otro lado del vestigio estrecho al noreste de B. El levantamiento registra el quiebre de la terraza; la identificación de su fábrica queda pendiente.'],
    ['Edificio C · Vestigio de acceso poniente',[356,430],[468,276],[[53,574],[75,531],[111,549],[86,591]],
      'Saliente en la esquina del acceso poniente, dibujada al pie del basamento.'],
    ['Edificio C · Tramo del borde oriental',[356,430],[468,276],[[433,508],[465,519],[429,585],[405,579]],
      'Tramo de borde visible al noreste de la plataforma del edificio.'],
    ['Edificio C · Vestigio adosado al oriente',[356,430],[468,276],[[393,590],[430,605],[390,664],[366,653]],
      'Traza irregular adosada al borde oriental. Su función queda por verificar.']
  ];
  const fitChicoBC=([sx,sy],[tx,ty])=>([x,y])=>[tx+(285+x/3-sx)*30/119,ty+(227+y/3-sy)*30/119];
  for(const [name,sourceAnchor,mapAnchor,ring,note] of chicoBCTraces){
    coreShape(name,ring.map(fitChicoBC(sourceAnchor,mapAnchor)),true);
    add(name,{sector:'Tajín Chico',source:chicoTopographicPlan,
      note:note+' Huella leída en la figura 185 y ajustada al edificio correspondiente. Encaje aproximado y altura por confirmar.'});
  }
  const southBSupports='Edificio B · Vestigios dentro del recinto sur';
  const supportRings=[
    [[257,271],[262,267],[279,276],[275,283]],
    [[306,265],[311,263],[325,270],[321,278]],
    [[244,290],[249,287],[264,296],[260,303]],
    [[295,291],[300,288],[310,293],[307,302]]
  ].map(ring=>ring.map(fitChicoBC([393,307],[487,247])));
  coreShape(southBSupports,supportRings[0],true);
  add(southBSupports,{polys:supportRings.map(ring=>ring.map(territoryFromCore)),
    areaOf:'Edificio B · Recinto superior sur',sector:'Tajín Chico',source:chicoTopographicPlan,
    note:'Cuatro huellas pequeñas dibujadas dentro del recinto sur en la figura 185. El trazado y el encaje son aproximados. Falta comprobar si funcionaban como apoyos u otros elementos constructivos.'});
  const fitSouthChico=([x,y])=>[468+(x-356)*30/119,276+(y-430)*30/119];
  for(const [name,ring,note] of [
    ['Terraza al sureste del Edificio C',[[350,547],[372,511],[399,529],[447,564],[451,576],[413,623],[384,602],[351,580],[340,569]],
      'Superficie casi plana delimitada al sureste del Edificio C en la figura 185. Su relación con las huellas rotuladas en la figura 29 sigue por comprobar.'],
    ['Borde inferior de la terraza al sureste del Edificio C',[[336,564],[352,575],[380,595],[414,621],[408,629],[375,607],[346,587],[329,575]],
      'Franja que limita la terraza hacia el punto donde se estrechan las curvas de nivel. Falta comprobar si conserva un muro y medir su alzado.']
  ]){
    coreShape(name,ring.map(fitSouthChico),true);
    add(name,{underlay:true,areaOf:'Edificio C',sector:'Tajín Chico',source:chicoTopographicPlan,
      note:note+' El encaje sobre la maqueta es aproximado.'});
  }
  // Fig. 28a is drawn with north at right. Register the two traces to
  // the east flank of the 40, using that flank as the local scale.
  const [flankNorth,flankSouth]=alignColumns([[817,643],[786,772]]);
  const [dx,dy]=[flankNorth[0]-flankSouth[0],flankNorth[1]-flankSouth[1]];
  const fit40B=([x,y])=>{
    const u=(x-357)/149,v=(y-266)/149;
    return [(flankNorth[0]+flankSouth[0])/2+u*dx-v*dy,
      (flankNorth[1]+flankSouth[1])/2+u*dy+v*dx];
  };
  const building40BPlan='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=101';
  const building40BWings=[
    [[289,282],[353,282],[353,300],[306,300],[306,328],[289,328]],
    [[366,282],[431,282],[431,328],[413,328],[413,300],[366,300]]
  ].map(ring=>ring.map(fit40B));
  coreShape('Edificio 40B',building40BWings[0],true);
  add('Edificio 40B',{center:territoryFromCore(fit40B([360,302])),
    polys:building40BWings.map(ring=>ring.map(territoryFromCore)),sector:'Conjunto de las Columnas',
    source:building40BPlan,
    note:'Posición y huella aproximadas. La figura 28a sitúa dos tramos en L al oriente del Edificio 40 y rotula sus pisos a +0.70 m respecto a la plaza. La figura 28b muestra el vestigio excavado. El dibujo se ajustó al flanco del 40. Alzado sin verificar.'});
  for(const [side,x] of [['sur',322],['norte',385]]){
    const name='Edificio 40B · Saliente '+side;
    coreShape(name,rect(x+6,279.5,12,5).map(fit40B),true);
    add(name,{areaOf:'Edificio 40B',sector:'Conjunto de las Columnas',source:building40BPlan,
      note:'Saliente rectangular dibujado en la figura 28a entre el tramo en L y el Edificio 40. Su huella y encaje son aproximados. Queda por comprobar su función y si conserva peldaños.'});
  }
  const eastStair40='Edificio 40 · Escalinata oriente';
  coreShape(eastStair40,[[353,266],[366,266],[366,282],[353,282]].map(fit40B),true);
  add(eastStair40,{areaOf:'Edificio 40',sector:'Conjunto de las Columnas',source:building40BPlan,
    note:'Sector candidato al pie de la fachada oriental, entre el Edificio 40 y los dos tramos del 40B. Pascual Soto documenta el acceso desde Tajín Chico. La franja marca el sector aproximado a partir de la figura 28a. El eje, el ancho, el recorrido cuesta abajo y los peldaños quedan por verificar.'});

  const plan40='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=86';
  const center40=columns[3].poly.reduce(([x,y],[u,v],_,ring)=>[x+u/ring.length,y+v/ring.length],[0,0]);
  const flankLength=Math.hypot(dx,dy);
  const fitPlan40=([east,north])=>[
    center40[0]+(north*dx-east*dy)/flankLength,
    center40[1]+(north*dy+east*dx)/flankLength
  ];
  for(const [side,west,east] of [['poniente',-3.62,-.48],['oriente',.48,3.02]]){
    const name='Edificio 40 · Galería '+side;
    coreShape(name,[[west,-10.6],[east,-10.6],[east,11.1],[west,11.1]].map(fitPlan40),true,columns[3].rise);
    add(name,{areaOf:'Edificio 40',underlay:true,sector:'Conjunto de las Columnas',source:plan40,
      note:'Espacio entre las alineaciones de mampostería de la figura 21. Las caras internas de los muros orientan el ancho. El trazo y el cierre de los extremos son aproximados; la división en aposentos queda por comprobar.'});
  }
  for(const [label,east,segments] of [
    ['Poniente',-4.1,[[-10.7,11.1]]],
    ['Central',0,[[-10.7,-6.5],[-5.3,6.0],[7.0,11.1]]],
    ['Oriente',3.5,[[-10.6,11.1]]]
  ]){
    const name='Edificio 40 · Muro '+label.toLowerCase()+' de la galería';
    const rings=segments.map(([south,north])=>
      [[east-.48,south],[east+.48,south],[east+.48,north],[east-.48,north]].map(fitPlan40));
    coreShape(name,rings[0],true);
    add(name,{polys:rings.map(ring=>ring.map(territoryFromCore)),surfaceRise:columns[3].rise,
      sector:'Conjunto de las Columnas',source:plan40,
      note:'Alineación de mampostería representada en la figura 21. El trazo sigue la orientación y la separación relativa de los muros excavados. Encaje y cota de representación aproximados; altura del muro sin verificar.'});
  }
  // The documented lengths are applied along the east-west axes of
  // the two shaded bands in figure 21, relative to the central wall.
  for(const [name,north,west,length,width,note] of [
    ['Edificio 40 · Ducto Norte',2.5,-7.5,16,.39,'Ducto 1 en la figura 21. La memoria registra hasta 16 m de largo y sus extremos quedan bajo las alfardas.'],
    ['Edificio 40 · Ducto Sur',-2.1,-4.2,12,.4,'Ducto 2 en la figura 21. El recorrido de unos 12 m se relaciona con la cámara T-U6. El ancho se representa de forma esquemática.']
  ]){
    const ring=[[west,north-width/2],[west+length,north-width/2],
      [west+length,north+width/2],[west,north+width/2]];
    coreShape(name,ring.map(fitPlan40),true);
    add(name,{sector:'Conjunto de las Columnas',source:plan40,
      note:note+' Conducto enterrado. Su ubicación en planta es aproximada y la profundidad queda por verificar.'});
  }
  // Relative locations in the west gallery and under the west stair,
  // using the gallery walls and stair axis as local controls.
  const cistas40='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=177';
  for(const [name,east,north,note] of [
    ['T-K3',-2.05,2.5,'Cista del Guerrero Jaguar, debajo del piso de la galería poniente.'],
    ['T-J1',-2.05,4.8,'Cista del Guerrero 2, a poco más de dos metros al norte de T-K3.'],
    ['T-J8',-2.05,-1.5,'Cista del Guerrero 3, unos cuatro metros al sur de T-K3.'],
    ['T-U6',-7.2,-2.1,'Cista de Lázaro, debajo de la alfarda sur de la escalinata poniente, junto al Ducto Sur.']
  ]){
    add(name,{areaOf:'Edificio 40',center:territoryFromCore(fitPlan40([east,north])),
      approx:true,kind:'closed',surfaceRise:columns[3].rise,source:name==='T-U6'?cistas40.replace('#page=177','#page=137'):cistas40,
      note:note+' El punto proyecta su posición aproximada sobre la maqueta. La cista es subterránea.'});
  }

  // Fig. 21 shows the west stair between the duct ends. The exterior
  // dimensions of T-U6 come from the excavation description and fig. 54.
  for(const [name,ring,source,note,atSummit] of [
    ['Edificio 40 · Escalinata poniente',rect(-8.05,.2,.55,4.1),plan40,
      'Franja del pie de la escalinata dibujada entre los extremos de los ductos en la figura 21. El ancho del tramo y su encaje son aproximados; falta el perfil completo.',false],
    ['T-U6',rect(-7.2,-2.1,2.1,1.4),cistas40.replace('#page=177','#page=137'),
      'Cista de Lázaro, debajo de la alfarda sur de la escalinata poniente. Su huella exterior de 2.10 por 1.40 m se proyecta en superficie con encaje aproximado. La cista es subterránea.',true]
  ]){
    coreShape(name,ring.map(fitPlan40),true);
    add(name,{sector:'Edificio 40 · Conjunto de las Columnas',source,note,
      surfaceRise:atSummit?columns[3].rise:0});
  }
  add('O-T6',{center:territoryFromCore(fitPlan40([-8.65,-2.1])),approx:true,kind:'closed',
    areaOf:'Edificio 40 · Escalinata poniente',sector:'Edificio 40 · Conjunto de las Columnas',
    source:plan40,note:'Ofrenda Roja, documentada al pie de la escalinata frente a la cista T-U6. El punto sitúa el sector del hallazgo de forma aproximada.'});

  const jaguarChamber='O-M4 · Cámara del Muro Central';
  const jaguarDuct='T-K3 · Ducto hacia O-M4';
  const jaguarChamberSource=cistas40.replace('#page=177','#page=183');
  for(const [name,offset,note] of [
    [jaguarChamber,[0,1.9],'Cavidad para una ofrenda en el Muro Central, documentada en la figura 105.'],
    [jaguarDuct,[-.65,1.9],'Conducto enterrado que baja por el Muro Central y gira hacia la esquina sureste de la cista del Guerrero Jaguar.']
  ]){
    add(name,{center:territoryFromCore(fitPlan40(offset)),approx:true,kind:'closed',
      sector:'Edificio 40 · Conjunto de las Columnas',areaOf:'T-K3',
      surfaceRise:columns[3].rise,source:jaguarChamberSource,
      note:note+' El punto indica el sector aproximado. Quedan pendientes el perímetro, el recorrido completo y la profundidad.'});
  }
  add('O-M4',{...records.get(jaguarChamber),aliasOf:jaguarChamber});

  const liraPlan='https://www.mesoweb.com/Simposio/pdf/11/Lopez.1998.pdf#page=5';
  const columnsPlan='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=67';
  const inahPainting='https://tajinedificioi.inah.gob.mx/index.php?a=edificio&c=publico&id=NA%3D%3D';
  const paintingPlan='https://tajinedificioi.inah.gob.mx/img/multimedia_etapas/1752247651.JPG';
  const paintingBuilding=sites.find(site=>site.name==='Edificio de las Pinturas');
  // Register the INAH plan to the site's 20 × 12.5 m base.
  const [p0,p1,,p3]=paintingBuilding.measured;
  const fitPainting=([x,y])=>[
    p0[0]+(p1[0]-p0[0])*(x-40)/2070+(p3[0]-p0[0])*(y-130)/1320,
    p0[1]+(p1[1]-p0[1])*(x-40)/2070+(p3[1]-p0[1])*(y-130)/1320
  ];
  for(const [label,ring,note] of [
    ['Muro interior longitudinal',[[885,919],[945,920],[957,954],[1072,971],[1266,952],[1346,934],[1343,1004],[889,1010]],
      'Tramo longitudinal destacado en la planta del INAH.'],
    ['Muro transversal izquierdo del acceso',[[625,954],[728,948],[738,1217],[730,1351],[612,1354],[603,1325]],
      'Arranque transversal a la izquierda del ingreso al mirar hacia el interior.'],
    ['Muro transversal derecho del acceso',[[1480,935],[1547,936],[1586,1206],[1600,1308],[1482,1320],[1464,1074]],
      'Arranque transversal a la derecha del ingreso al mirar hacia el interior.'],
    ['Muro lateral de la etapa III',[[2009,329],[2036,330],[2057,649],[2036,715],[2011,713],[2018,807],[2045,811],[2044,1015],[2030,1220],[2000,1218]],
      'Tramo lateral resaltado en la planta de la etapa III. La identificación se refiere a la posición en la lámina.'],
    ['Escalinata del acceso',[[888,1441],[1118,1429],[1127,1533],[887,1541]],
      'Escalones dibujados junto al vano del acceso en la planta del INAH.']
  ]){
    const name='Edificio I · '+label;
    coreShape(name,ring.map(fitPainting),true);
    add(name,{sector:'Tajín Chico',source:paintingPlan,
      surfaceRise:label.startsWith('Muro')?modelRise(paintingBuilding):0,
      note:note+' Contorno parcial ajustado a la base publicada. La posición fina y el alzado quedan pendientes.'});
  }
  const earlyPainting='Edificio I · Vestigios de la etapa antigua';
  const earlyPaintingRing=[[148,361],[218,361],[233,332],[288,313],[305,235],[345,246],[354,201],
    [379,197],[419,243],[454,292],[477,369],[869,370],[912,400],[916,469],[950,469],
    [950,631],[248,631],[205,490],[136,493]];
  coreShape(earlyPainting,earlyPaintingRing.map(fitPainting),true);
  add(earlyPainting,{underlay:true,sector:'Tajín Chico',source:'https://tajinedificioi.inah.gob.mx/img/multimedia_etapas/1752247579.JPG',
    note:'Área de la etapa I resaltada en la planta del INAH. El registro documenta taludes, banqueta y cornisa de la construcción anterior. La huella representa la extensión señalada en la lámina; el encaje es aproximado y no se reconstruye el perímetro completo del edificio antiguo.'});
  const paintingPhaseII='https://tajinedificioi.inah.gob.mx/index.php?a=etapa_edificio&c=publico&id=Mg%3D%3D';
  const northPaintingPortico='Edificio I · Pórtico norte de la etapa II';
  // The elevation identifies the long bay and returns, but has no
  // surveyed tie to the later-stage plan. Use an orientative north-side area.
  coreShape(northPaintingPortico,[[535,300],[1580,302],[1650,363],[1631,524],[1578,522],[1579,367],[538,369],[532,512],[481,502],[486,362]].map(fitPainting),true);
  add(northPaintingPortico,{underlay:true,sector:'Tajín Chico',source:paintingPhaseII,
    surfaceRise:modelRise(paintingBuilding),
    note:'El esquema del INAH documenta un pórtico longitudinal con retornos y dos accesos a un nivel superior. La huella es una hipótesis de encaje en el costado norte, pendiente de una planta de fase con puntos de control.'});
  for(const [label,note] of [
    ['Talud 1 del pórtico norte','Superficie con pintura del grupo de los Medallones, identificada como Talud 1 por el INAH.'],
    ['Talud 2 del pórtico norte','Segunda superficie distinguida por separado en el registro fotográfico de los Medallones.'],
    ['Nicho con alfarda de la etapa II','Detalle de la fase del pórtico identificado por el INAH como Nicho con Alfarda 1.']
  ]){
    add('Edificio I · '+label,{areaOf:northPaintingPortico,kind:'closed',sector:'Tajín Chico',source:paintingPhaseII,
      note:note+' Su posición individual dentro del conjunto queda pendiente.'});
  }
  for(const [name,target,source,note] of [
    ['Edificio 1','Pirámide de los Nichos',liraPlan,'Clave del edificio identificado como la Pirámide de los Nichos.'],
    ['Edificio I','Edificio de las Pinturas',inahPainting,'Clave del Edificio de las Pinturas en la documentación del INAH.'],
    ['Xicalcoliuhqui','Gran Xicalcoliuhqui',liraPlan,'Denominación del mismo recinto.'],
    ['Palacio de las Columnas','Edificio 42',columnsPlan,'Nombre histórico asociado al Edificio de las Columnas. La referencia enfoca el 42; el conjunto abarca más edificios.']
  ]){
    const original=records.get(target);
    add(name,{...original,aliasOf:target,source,note});
  }

  // Correspondencia con la huella provisional ya trazada en el sector de T.
  coreShape('Edificio T',[[316,311],[359,309],[360,351],[320,353]],true);
  add('Edificio T',{source:liraPlan,note:'Huella orientativa del basamento T en la figura 1. La ficha T-UH02 corresponde a una vivienda de su plaza.'});

  // Ajuste local de la figura 1 con A, B, C, I, Nichos y Edificio 4.
  const fitLira=([x,y])=>[1.0904*x+.0317*y-181.274,.0251*x+1.0271*y-378.602];
  coreShape('Edificio Y',[[494,737],[521,703],[535,712],[505,746]].map(fitLira),true);
  add('Edificio Y',{source:liraPlan,note:'Huella orientativa en el borde de la terraza, detrás de la plaza del Juego de Pelota Norte. Alzado pendiente.'});
  const [yEast,yNorth]=records.get('Edificio Y').center;
  const [yAnchorX,yAnchorY]=fitFig29([182,942]);
  const fitBuildingY=point=>{
    const [x,y]=fitFig29(point);
    return [yEast+x-yAnchorX,yNorth-y+yAnchorY];
  };
  const ySummit=[[157,907],[212,965],[204,972],[149,914]].map(fitBuildingY);
  const yTerrace=[[118,918],[135,897],[151,890],[132,912],[203,994],[227,973],[221,988],[198,1006]].map(fitBuildingY);
  add('Edificio Y · Plataforma exterior',{center:[yEast,yNorth],polys:[yTerrace],
    areaOf:'Edificio Y',underlay:true,approx:true,kind:'closed',sector:'Tajín Chico',source:chicoPlan,
    note:'La figura 29 dibuja un borde exterior alrededor del cuerpo alargado de Y, en el encuentro con la terraza. El trazo se ajustó a la huella de Lira López. Su encaje es aproximado y queda por comprobar la continuidad y el alzado del borde.'});
  add('Edificio Y · Contorno superior',{center:[yEast,yNorth],polys:[ySummit],
    areaOf:'Edificio Y',approx:true,kind:'closed',sector:'Tajín Chico',source:chicoPlan,
    note:'La figura 29 rotula Y en el cuerpo alargado del extremo de la terraza. El contorno superior se leyó de ese plano y se centró sobre la huella de Lira López. El encaje entre ambas plantas es aproximado y la altura queda por verificar.'});

  const court11Source='https://ciesas.repositorioinstitucional.mx/jspui/bitstream/1015/1489/1/TE%20H.G.%202022%20Metztli%20Sarai%20Hernandez%20Garcia.pdf#page=143';
  // The two parallel banks in the historical plan align with the existing
  // Edificio 11 outline and the low strip traced north of it in the imagery.
  coreShape('Juego 11–11 bis',[[329,497],[361,504],[360,510],[328,501]],true);
  add('Juego 11–11 bis',{underlay:true,sector:'Poniente de la plaza de los Nichos',source:court11Source,
    note:'Corredor entre el Edificio 11 y la franja paralela al norte. El croquis de Lira López muestra ambos flancos y la figura 3.4 identifica el par 11–11 bis. La anchura, los extremos y la identificación del flanco norte siguen siendo aproximados.'});
  add('Edificio 11 bis',{areaOf:'Plataforma junto al Edificio 11',kind:'closed',
    sector:'Poniente de la plaza de los Nichos',source:court11Source,
    note:'Clave documentada junto al Edificio 11. La ficha remite a la franja norte como huella candidata, pendiente de confirmar con una planta rotulada a mayor escala.'});

  const tStudy='https://www.academia.edu/119559230/Manzanilla_ed_2020_Las_sedes_del_poder_en_Mesoam%C3%A9rica';
  // Local translation to make the centre of T in Lira's sketch coincide
  // with the existing approximate footprint of T in the model.
  const fitPlazaT=point=>{
    const [x,y]=fitLira(point);
    return [x+18,y-2];
  };
  coreShape('Plaza del Edificio T',[[374,667],[413,654],[414,709],[466,711],[467,745],[446,770],[368,741]].map(fitPlazaT),true);
  add('Plaza del Edificio T',{underlay:true,sector:'Poniente de Tajín Chico',source:liraPlan,
    note:'Envolvente orientativa del sector de la plaza. Sus bordes y el trazado de los accesos requieren comprobación.'});
  const plazaTBasements=[
    [[357,670],[368,670],[369,692],[357,693]],
    [[371,685],[395,691],[391,704],[369,698]],
    [[353,699],[365,698],[365,718],[353,718]],
    [[377,702],[400,709],[395,724],[373,716]],
    [[360,720],[372,721],[372,739],[360,740]],
    [[407,628],[433,626],[434,644],[409,644]]
  ];
  plazaTBasements.forEach((ring,i)=>{
    const name='Plaza del Edificio T · Basamento '+(i+1);
    coreShape(name,ring.map(fitPlazaT),true);
    add(name,{sector:'Poniente de Tajín Chico',source:liraPlan,
      note:'Huella sin clave en el croquis de Lira López. Rótulo provisional; su relación con las viviendas excavadas y su función requieren comprobación.'});
  });
  const residenceTPlan='https://www.ebooks.esteticas.unam.mx/files/original/99a7c71f33e2fbd8a78198682d354fbb.pdf#page=96';
  // Figure 56a has north up and a 93 px / 5 m scale on this rendering.
  // Center the measured plan on the existing approximate residential point.
  const fitResidenceT=([x,y])=>[308+(x-322)*5/93,351+(y-244)*5/93];
  coreShape('T-UH02',[[182,147],[461,147],[461,340],[182,340]].map(fitResidenceT),true);
  add('T-UH02',{kind:'house',underlay:true,sector:'Plaza del Edificio T',source:residenceTPlan,
    note:'Planta del basamento de un cuerpo con tres habitaciones, trazada a escala de la figura 56a. Su posición junto a la plaza es orientativa y falta vincularla con el levantamiento general.'});
  for(const [label,ring] of [
    ['Cuarto poniente',[[218,182],[273,182],[273,308],[218,308]]],
    ['Salón central',[[284,182],[362,182],[362,308],[284,308]]],
    ['Cuarto oriente',[[373,182],[426,182],[426,308],[373,308]]]
  ]){
    const name='T-UH02 · '+label;
    coreShape(name,ring.map(fitResidenceT),true);
    add(name,{kind:'house',sector:'Plaza del Edificio T',source:residenceTPlan,
      note:'Contorno simplificado del recinto en la planta de excavación. Ubicación absoluta aproximada; altura de los muros por verificar.'});
  }
  for(const [face,ring] of [
    ['poniente',[[184,182],[202,177],[205,222],[201,268],[194,281],[181,270],[179,225]]],
    ['sur',[[241,326],[276,321],[295,325],[316,334],[317,353],[303,359],[266,357],[241,345]]],
    ['norte',[[372,127],[380,114],[391,121],[397,136],[397,160],[391,172],[373,169],[369,144]]]
  ]){
    const name='T-UH02 · Mampostería del frente '+face;
    coreShape(name,ring.map(fitResidenceT),true);
    add(name,{kind:'house',sector:'Plaza del Edificio T',source:residenceTPlan,
      note:'Tramo de mampostería visible en la planta de excavación de la figura 56a. El contorno simplifica el dibujo de las piedras. Su posición absoluta sigue siendo aproximada y queda por comprobar su altura.'});
  }
  const eastRoomWall='T-UH02 · Muro entre el salón y el cuarto oriente';
  coreShape(eastRoomWall,[[346,245],[358,239],[374,241],[375,280],[372,321],
    [348,324],[345,294]].map(fitResidenceT),true);
  add(eastRoomWall,{kind:'house',sector:'Plaza del Edificio T',source:residenceTPlan,
    note:'Tramo de mampostería que separa el cuarto oriente del salón central, según la figura 56a. La huella aproxima la parte excavada al sur de la abertura. El encaje general y el alzado quedan por comprobar.'});
  add('UH01a',{kind:'house',areaOf:'Plaza del Edificio T',sector:'Poniente de Tajín Chico',source:tStudy,
    note:'Plataforma habitacional documentada en la figura 7.5 a partir del levantamiento de 2019. Falta verificar su correspondencia con un contorno del croquis.'});

  const westPlan='https://www.ebooks.esteticas.unam.mx/files/original/fa4ef79da1eaa68e90fdcbdddefd7342.pdf#page=127';
  // Página 127 renderizada a 130 ppp. Los extremos de las dos líneas guía
  // del recuadro vinculan la ampliación con la planta general.
  const insetToHill=([x,y])=>{
    const u=x-396,v=y-805;
    return [638+.2923*u+.0365*v,872-.0365*u+.2923*v];
  };
  // Planta general → levantamiento de Krotser → cuadrícula métrica del mapa.
  const hillToCore=([x,y])=>{
    const u=.59728*x-.05552*y-133.44286;
    const v=.05552*x+.59728*y+24.72156;
    return [1.69637*u+.01437*v-204.08393,-.01437*u+1.69637*v-265.81438];
  };
  const westInset=[
    ['Co11',[[350,882],[394,893],[367,1010],[322,999]],'Basamento oriental del recuadro.'],
    ['Co12',[[275,941],[314,950],[303,993],[266,984]],'Basamento al sur de Co21.'],
    ['Co14',[[224,768],[396,805],[381,879],[209,842]],'Basamento del lado norte. La lámina sitúa aquí el sondeo EP1.'],
    ['Co21',[[245,860],[261,864],[238,961],[222,958]],'Basamento alargado en el lado oriental del corredor.'],
    ['Basamento entre Co21 y Co12',[[271,866],[287,870],[263,968],[247,965]],'Tercer basamento alargado de la ampliación, sin clave visible.'],
    ['Co23',[[200,849],[236,857],[206,981],[172,972]],'Flanco poniente de la cancha. La lámina sitúa aquí el sondeo EP1B.'],
    ['Cancha del Cerro del Oeste',[[236,857],[245,860],[222,958],[213,956]],'Corredor entre Co23 y el flanco oriental. Incluye el espacio de juego.']
  ];
  for(const [name,ring,note] of westInset){
    coreShape(name,ring.map(insetToHill).map(hillToCore),true);
    add(name,{source:westPlan,note:note+' Huella transferida de la ampliación. La vegetación impide verificar sus bordes en la ortofoto.'});
  }
  coreShape('Gran Plataforma',[[576,869],[638,872],[638,933],[615,943],[581,945],[554,939],[557,917]].map(hillToCore),true);
  add('Gran Plataforma',{underlay:true,source:westPlan,note:'Contorno interpretado de la terraza que sostiene el conjunto. Se cotejó la posición de la loma con el relieve y la cubierta vegetal con la ortofoto. El borde y el alzado quedan por verificar.'});

  // Northern ridge detail from the same plate, enlarged from (230, 85).
  const northHillTraces=[
    ['Recinto aterrazado de la cresta norte',[[298,57],[358,96],[426,156],[459,170],[515,257],[534,322],[511,343],[481,284],[453,247],[370,199],[335,165],[315,120]],true],
    ['Basamento 1 de la cresta norte',[[345,128],[363,113],[374,123],[356,139]]],
    ['Basamento 2 de la cresta norte',[[352,164],[362,155],[371,165],[362,174]]],
    ['Basamento 3 de la cresta norte',[[383,189],[421,162],[430,175],[392,203]]],
    ['Basamento 4 de la cresta norte',[[452,259],[462,249],[482,268],[473,278]]],
    ['Basamento 5 de la cresta norte',[[490,309],[496,304],[507,322],[499,328]]],
    ['Tramo transversal de la cresta norte',[[501,327],[532,311],[537,326],[511,343]]],
    ['Plataforma del extremo sur de la cresta norte',[[462,462],[484,460],[516,374],[560,364],[581,354],[607,463],[627,589],[478,603],[484,548],[469,524]],true],
    ['Basamento 1 de la plataforma de la cresta norte',[[522,370],[558,363],[562,381],[525,388]]],
    ['Basamento 2 de la plataforma de la cresta norte',[[536,389],[561,397],[554,416],[530,407]]],
    ['Basamento 3 de la plataforma de la cresta norte',[[516,418],[530,418],[530,476],[516,476]]],
    ['Basamento 4 de la plataforma de la cresta norte',[[559,416],[570,412],[583,463],[570,467]]],
    ['Basamento 5 de la plataforma de la cresta norte',[[529,490],[585,485],[586,499],[530,503]]],
    ['Basamento 6 de la plataforma de la cresta norte',[[616,512],[640,513],[640,528],[616,528]]],
    ['Franja escalonada al sur de la plataforma de la cresta norte',[[511,530],[537,526],[598,523],[602,541],[541,545],[507,553]]]
  ];
  for(const [label,ring,underlay] of northHillTraces){
    const name='Cerro del Oeste · '+label;
    coreShape(name,ring.map(([x,y])=>hillToCore([230+x/2,85+y/2])),true);
    add(name,{underlay,sector:'Cerro del Oeste',source:westPlan,
      note:'Trazo de la planta general de la página 127. Rótulo provisional; clave, contorno y encaje geográfico aproximados.'});
  }
  for(const [number,ring] of [
    [1,[[351,128],[364,117],[369,122],[356,134]]],
    [2,[[357,164],[362,159],[367,165],[362,170]]],
    [3,[[387,189],[421,166],[425,174],[393,197]]],
    [4,[[456,260],[462,254],[478,268],[473,273]]],
    [5,[[493,309],[496,307],[504,321],[500,324]]]
  ]){
    const parent='Cerro del Oeste · Basamento '+number+' de la cresta norte';
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(([x,y])=>hillToCore([230+x/2,85+y/2])),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Línea interior de un basamento del recinto alargado de la cresta norte. El encaje es aproximado. Falta comprobar su altura y su clave arqueológica.'});
  }

  for(const [number,ring] of [
    [1,[[526,374],[554,368],[556,376],[528,383]]],
    [2,[[537,394],[555,400],[551,410],[534,405]]],
    [3,[[519,425],[525,425],[525,470],[519,470]]],
    [4,[[562,421],[567,419],[578,458],[573,460]]],
    [5,[[533,494],[582,489],[582,495],[533,499]]],
    [6,[[620,516],[636,517],[636,524],[620,524]]]
  ]){
    const parent='Cerro del Oeste · Basamento '+number+' de la plataforma de la cresta norte';
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(([x,y])=>hillToCore([230+x/2,85+y/2])),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Contorno interior visible en la planta de la cresta norte. Su encaje es aproximado. La clave del basamento, la función y la altura del cuerpo interior siguen pendientes.'});
  }

  // Northwestern spur detail enlarged three times from (112, 20).
  const northwestHillTraces=[
    ['Recinto del extremo noroccidental',[[281,38],[296,40],[352,91],[424,143],[398,236],[287,234],[301,163]],true],
    ['Borde norte del recinto noroccidental',[[294,39],[319,61],[354,94],[392,121],[416,136],[414,143],[386,127],[350,101],[315,68],[290,46]]],
    ['Borde sur del recinto noroccidental',[[289,226],[339,226],[389,227],[393,234],[336,237],[288,234]]],
    ['Basamento 1 del extremo noroccidental',[[283,34],[295,34],[296,46],[282,46]]],
    ['Basamento 2 del extremo noroccidental',[[340,154],[382,165],[371,209],[328,198]]],
    ['Basamento 3 del extremo noroccidental',[[391,159],[402,162],[398,175],[387,171]]],
    ['Basamento 4 del extremo noroccidental',[[441,158],[475,163],[473,182],[438,176]]],
    ['Basamento 5 del extremo noroccidental',[[404,182],[432,184],[431,205],[402,204]]],
    ['Basamento 6 del extremo noroccidental',[[401,208],[421,217],[416,235],[394,227]]],
    ['Basamento 7 del extremo noroccidental',[[437,225],[470,235],[466,252],[430,242]]],
    ['Basamento 8 del extremo noroccidental',[[479,213],[505,196],[519,217],[492,238]]]
  ];
  for(const [label,ring,underlay] of northwestHillTraces){
    const name='Cerro del Oeste · '+label;
    coreShape(name,ring.map(([x,y])=>hillToCore([112+x/3,20+y/3])),true);
    add(name,{underlay,sector:'Cerro del Oeste',source:westPlan,
      note:'Trazo del extremo noroccidental de la planta general, p. 127. Identificación provisional; contorno y encaje geográfico aproximados.'});
  }

  for(const [number,ring] of [
    [2,[[349,166],[364,172],[361,191],[343,187]]],
    [4,[[447,164],[470,168],[468,176],[444,172]]],
    [5,[[410,187],[427,188],[427,200],[408,200]]],
    [6,[[403,213],[416,220],[413,230],[398,224]]],
    [7,[[439,231],[464,239],[462,245],[436,238]]],
    [8,[[488,215],[503,205],[511,216],[498,228]]]
  ]){
    const parent='Cerro del Oeste · Basamento '+number+' del extremo noroccidental';
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(([x,y])=>hillToCore([112+x/3,20+y/3])),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Detalle interior visible en la planta general del extremo noroccidental. Ubicación aproximada. La identidad y altura del cuerpo interior quedan por comprobar.'});
  }
  const northwestEdge='Cerro del Oeste · Alineación oriental del recinto noroccidental';
  coreShape(northwestEdge,[[412,143],[421,146],[398,230],[389,229]]
    .map(([x,y])=>hillToCore([112+x/3,20+y/3])),true);
  add(northwestEdge,{areaOf:'Cerro del Oeste · Recinto del extremo noroccidental',
    sector:'Cerro del Oeste',source:westPlan,
    note:'Alineación doble dibujada entre el recinto y los basamentos orientales. Contorno aproximado. Su altura y su identificación como muro construido quedan por verificar.'});

  const co14Plaza='Plaza de Co14';
  coreShape(co14Plaza,[[285,860],[346,873],[350,881],[334,943],[313,939],[301,935],[286,932],[276,931]].map(insetToHill).map(hillToCore),true);
  add(co14Plaza,{underlay:true,sector:'Cerro del Oeste',source:westPlan,
    note:'Espacio abierto frente a la fachada del Co14. El contorno sigue el espacio entre los basamentos del recuadro de la p. 127. Sus bordes y su relación con otras etapas siguen por verificar.'});
  for(const [name,ring,detail] of [
    ['Co14 · Sondeo EP1',[[317,821],[346,827],[340,855],[312,850]],
      'Zona del sondeo indicada en el recuadro. La excavación de Co14 documentó una plataforma anterior bajo el edificio.'],
    ['Co23 · Sondeo EP1B',[[221,854],[235,858],[231,873],[217,869]],
      'Sondeo en la esquina noreste del Co23, a nivel de la cancha, según la memoria de excavaciones.']
  ]){
    coreShape(name,ring.map(insetToHill).map(hillToCore),true);
    add(name,{sector:'Cerro del Oeste',source:westPlan,
      note:detail+' El trazo señala el recuadro de la lámina. Su encaje es aproximado.'});
  }
  // Register the p. 145 metre grid provisionally onto the axis of
  // Co23 and the locality of EP1B shown in the p. 127 inset.
  const co23ExcavationSource=westPlan.replace('#page=127','#page=145');
  const co23Anchor=records.get('Co23 · Sondeo EP1B').center;
  const [co23North,co23South]=[[236,857],[206,981]].map(insetToHill).map(hillToCore).map(territoryFromCore);
  const co23Direction=co23South.map((coordinate,i)=>coordinate-co23North[i]);
  const co23AxisLength=Math.hypot(...co23Direction);
  const co23ExcavationPoint=([x,y])=>{
    const right=(x-448)/131,south=(y-433)/131;
    const [east,north]=co23Direction;
    return [co23Anchor[0]+(right*-north+south*east)/co23AxisLength,
      co23Anchor[1]+(right*east+south*north)/co23AxisLength];
  };
  for(const [label,ring,note] of [
    ['Alineación de piedra I–J',[[499,266],[533,270],[516,337],[521,371],[511,486],[482,493],[484,390],[491,333]],
      'Alineación angosta de piedras que la planta registra entre las filas I y J.'],
    ['Piedras del sector K–L',[[252,526],[306,516],[379,505],[389,550],[363,617],[375,658],[372,750],[259,752]],
      'Agrupación de piedras en el costado occidental de la planta, alrededor de la columna 10.'],
    ['Vestigios de estuco K–L',[[467,515],[543,499],[571,496],[551,539],[517,555],[505,604],[482,626],[453,622]],
      'Sector que incluye las áreas rayadas que la leyenda identifica como estuco del estrato IIB.']
  ]){
    const polygon=ring.map(co23ExcavationPoint);
    const center=polygon.reduce(([e,n],[x,y])=>[e+x/polygon.length,n+y/polygon.length],[0,0]);
    add('Co23 · '+label,{center,polys:[polygon],areaOf:'Co23 · Sondeo EP1B',approx:true,kind:'closed',
      sector:'Cerro del Oeste',source:co23ExcavationSource,
      note:note+' Se representa la extensión parcial visible en la lámina. El giro y el desplazamiento respecto a EP1B son aproximados.'});
  }
  add('Co14 · Plataforma anterior',{areaOf:'Co14',sector:'Cerro del Oeste',kind:'closed',
    source:westPlan.replace('#page=127','#page=126'),
    note:'Subestructura de talud vertical documentada bajo los pisos de Co14. Los cortes comprueban una etapa anterior; falta delimitar la planta completa.'});
  // The report ties EP1 to grid cell W21 (p. 128). Use the metre
  // squares in the excavation sketch (p. 130) relative to that anchor.
  const co14GridSource=westPlan.replace('#page=127','#page=130');
  const co14GridOrigin=records.get('Co14 · Sondeo EP1').center;
  const [co14West,co14East]=[[224,768],[396,805]].map(insetToHill).map(hillToCore).map(territoryFromCore);
  const co14Axis=co14East.map((coordinate,i)=>coordinate-co14West[i]);
  const co14AxisLength=Math.hypot(...co14Axis);
  const co14GridPoint=([east,south])=>[
    co14GridOrigin[0]+(east*co14Axis[0]+south*co14Axis[1])/co14AxisLength,
    co14GridOrigin[1]+(east*co14Axis[1]-south*co14Axis[0])/co14AxisLength
  ];
  const co14GridRows='JKLMNÑOPQRSTUVW';
  for(const [label,cells] of [
    ['Sondeo EP1',['W21']],
    ['Cala occidental',['J15','K15','L15','L16','L17','L18','L19']],
    ['Cala del núcleo',['K21','L21','M21','N20','N21','N22','N23','N24','Ñ20','Ñ21','Ñ22','Ñ23','O20','O23','P21','P23','Q21','Q23','R21','R22','R23','R24']],
    ['Cala nororiental',['J24','K24']]
  ]){
    const polygons=cells.map(cell=>rect(Number(cell.slice(1))-21,
      co14GridRows.indexOf(cell[0])-co14GridRows.indexOf('W'),1,1).map(co14GridPoint));
    const corners=polygons.flat();
    const center=corners.reduce(([e,n],[x,y])=>[e+x/corners.length,n+y/corners.length],[0,0]);
    add('Co14 · '+label,{center,polys:polygons,areaOf:'Co14',approx:true,kind:'closed',sector:'Cerro del Oeste',
      source:co14GridSource,note:'Unidades de excavación de un metro por lado según la retícula publicada. La posición y orientación absolutas se aproximaron desde W21 (EP1) y el eje de Co14.'});
  }
  add('Co14 · Plataforma anterior',{areaOf:'Co14 · Cala del núcleo',
    note:'Subestructura de talud vertical registrada bajo los pisos de Co14. La retícula ubica el sector excavado; el perímetro de la plataforma anterior sigue por delimitar.'});
  // Pg. 157, grid at 64 px/m, extrapolated from J to W21.
  const paintedCo14Source=westPlan.replace('#page=127','#page=157');
  for(const [label,ring,note] of [
    ['Franja de mampostería en J–K',[[0,133],[104,149],[227,165],[287,180],[286,212],[204,193],[102,185],[0,168]],
      'Franja de restos dibujados en azul en el sector superior occidental de la lámina.'],
    ['Franja de mampostería en N–Ñ',[[292,339],[354,346],[423,366],[506,391],[507,428],[443,406],[360,387],[291,369]],
      'Franja de restos dibujados en azul en las unidades de la excavación EE10.']
  ]){
    const polygon=ring.map(([x,y])=>co14GridPoint([(x-195)/64,(y-1010)/64]));
    const center=polygon.reduce(([east,north],[x,y])=>[
      east+x/polygon.length,north+y/polygon.length
    ],[0,0]);
    add('Co14 · '+label,{center,polys:[polygon],areaOf:'Co14',kind:'closed',approx:true,
      sector:'Cerro del Oeste',source:paintedCo14Source,
      note:note+' El plano atribuye el registro azul al contacto IIIB–IV del edificio pintado. Se muestra una envolvente aproximada de los restos; falta delimitar el aposento completo.'});
  }
  add('Co14 · EE10',{...records.get('Co14 · Cala del núcleo'),aliasOf:'Co14 · Cala del núcleo',
    note:'Clave de la excavación citada en los perfiles de las páginas 137–142. La cala del núcleo muestra el sector de la retícula vinculado a esos perfiles.'});

  const westHillGroups=[
    ['Inmediaciones de la Gran Plataforma',[
      [[591,841],[599,845],[592,868],[584,865]],
      [[616,834],[631,835],[631,844],[615,843]],
      [[632,846],[639,848],[636,857],[629,855]],
      [[664,836],[672,840],[660,863],[653,860]],
      [[634,859],[655,863],[652,872],[632,867]],
      [[647,888],[654,888],[654,922],[647,922]],
      [[645,926],[654,926],[653,961],[645,960]],
      [[611,946],[632,946],[632,954],[611,954]],
      [[612,957],[642,957],[642,965],[612,965]],
      [[560,938],[571,938],[584,943],[583,949],[560,944]],
      [[542,941],[547,937],[554,942],[548,948]],
      [[559,916],[565,920],[553,939],[547,935]],
      [[571,914],[579,917],[573,925],[566,921]],
      [[524,924],[534,933],[526,941],[516,932]],
      [[511,937],[519,943],[504,960],[496,955]]
    ]],
    ['Loma intermedia',[
      [[535,699],[554,705],[550,730],[531,727]],
      [[558,704],[592,712],[590,721],[557,716]],
      [[582,728],[595,727],[600,758],[585,763]],
      [[565,756],[583,753],[585,764],[567,769]],
      [[607,739],[620,730],[636,752],[623,761]],
      [[599,763],[627,751],[642,781],[612,793]],
      [[651,785],[667,783],[671,795],[652,797]]
    ]],
    ['Enlace de la loma intermedia',[
      [[547,741],[552,737],[562,752],[557,756]],
      [[634,748],[639,744],[650,768],[645,772]],
      [[584,781],[590,779],[598,788],[594,797],[589,796]],
      [[613,794],[630,790],[633,801],[615,805]],
      [[666,796],[672,795],[676,829],[670,830]]
    ]],
    ['Espolón sur',[
      [[646,977],[656,977],[657,1005],[646,1005]],
      [[634,1022],[644,1022],[644,1050],[635,1050]],
      [[658,1021],[672,1022],[673,1051],[658,1051]],
      [[677,1041],[686,1041],[686,1058],[678,1058]],
      [[631,1051],[643,1051],[643,1085],[632,1085]],
      [[646,1053],[664,1053],[665,1064],[646,1064]],
      [[664,1059],[674,1058],[675,1086],[664,1087]],
      [[677,1069],[687,1069],[688,1093],[677,1093]],
      [[625,1093],[640,1093],[640,1104],[625,1104]],
      [[642,1106],[662,1105],[663,1117],[642,1117]],
      [[664,1134],[687,1134],[687,1144],[664,1144]],
      [[644,1173],[663,1173],[664,1187],[643,1187]]
    ]]
  ];
  for(const [group,rings] of westHillGroups){
    rings.forEach((ring,i)=>{
      const name='Cerro del Oeste · '+group+' '+(i+1);
      coreShape(name,ring.map(hillToCore),true);
      add(name,{sector:'Cerro del Oeste',source:westPlan,
        note:'Huella sin clave legible en la planta general de la página 127. Rótulo provisional; el perímetro y su encaje geográfico son aproximados.'});
    });
  }

  for(const [number,flank] of [[1,'poniente'],[2,'oriente']]){
    add('Cerro del Oeste · Enlace de la loma intermedia '+number,{
      note:'Franja rayada en el flanco '+flank+' de la terraza, visible en la planta de la p. 127. Es compatible con un acceso escalonado. La función, el número de peldaños y el alzado requieren comprobación.'});
  }
  for(const [number,ring] of [
    [3,[[586,783],[590,782],[593,787],[590,791]]],
    [4,[[616,796],[627,794],[629,798],[617,801]]],
    [5,[[668,801],[670,800],[674,825],[671,826]]]
  ]){
    const parent='Cerro del Oeste · Enlace de la loma intermedia '+number;
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(hillToCore),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Detalle interior legible en el enlace entre terrazas de la planta de la p. 127. El encaje es aproximado. Queda por verificar la identidad y la altura del rasgo.'});
  }

  for(const [number,ring] of [
    [1,[[594,845],[596,846],[590,863],[588,862]]],
    [2,[[617,837],[629,838],[629,842],[617,841]]],
    [3,[[632,849],[636,850],[634,854],[631,853]]],
    [4,[[665,839],[669,841],[659,860],[656,858]]],
    [5,[[635,862],[652,866],[651,869],[634,866]]],
    [6,[[649,891],[652,891],[652,919],[649,919]]],
    [7,[[648,929],[652,929],[651,958],[647,958]]],
    [8,[[613,948],[629,948],[629,952],[613,952]]],
    [9,[[615,959],[639,959],[638,963],[615,963]]],
    [10,[[563,940],[572,941],[580,944],[579,946],[563,943]]],
    [11,[[544,940],[549,943],[547,946],[542,943]]],
    [12,[[558,918],[562,920],[553,936],[550,934]]],
    [13,[[571,916],[576,918],[573,922],[568,920]]],
    [14,[[524,927],[530,933],[525,938],[520,932]]],
    [15,[[511,941],[515,945],[504,956],[501,953]]]
  ]){
    const parent='Cerro del Oeste · Inmediaciones de la Gran Plataforma '+number;
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(hillToCore),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Línea interior legible en la planta general junto a la Gran Plataforma. Huella aproximada. Su correspondencia con las claves Co y su altura quedan por verificar.'});
  }

  // Enlarged detail of the southern spur, origin (605, 965) in the plate.
  const spurPoint=([x,y])=>hillToCore([605+x/4,965+y/4]);
  for(const [number,ring] of [
    [1,[[187,56],[200,57],[199,149],[186,150]]],
    [2,[[136,242],[148,242],[148,325],[136,326]]],
    [3,[[230,242],[250,241],[251,322],[230,322]]],
    [4,[[297,317],[311,317],[311,355],[298,355]]],
    [5,[[137,356],[148,356],[148,447],[138,458]]],
    [7,[[241,360],[253,360],[257,455],[245,458]]],
    [8,[[298,432],[313,432],[313,500],[298,501]]],
    [9,[[92,527],[129,526],[129,546],[92,546]]],
    [10,[[152,582],[255,583],[253,600],[151,599]]],
    [12,[[166,859],[219,859],[218,880],[166,880]]]
  ]){
    const parent='Cerro del Oeste · Espolón sur '+number;
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(spurPoint),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Trazo interior legible en el espolón sur de la planta de la p. 127. El encaje es aproximado. Su clave arqueológica y su altura quedan por confirmar.'});
  }
  for(const [label,ring] of [
    ['norte',[[294,81],[324,81],[325,157],[293,158]]],
    ['sur',[[290,176],[325,177],[323,270],[292,271]]]
  ]){
    const name='Cerro del Oeste · Rasgo discontinuo '+label+' del espolón sur';
    coreShape(name,ring.map(spurPoint),true);
    add(name,{sector:'Cerro del Oeste',source:westPlan,
      note:'Contorno discontinuo dibujado al oriente de los basamentos de la plaza alta. El emplazamiento es aproximado y se desconoce si el trazo delimita restos constructivos.'});
  }

  for(const [label,ring,note] of [
    ['Borde poniente de la terraza alta del espolón sur',[[132,26],[143,25],[141,192],[151,204],[143,214],[130,206]],
      'Franja de línea continua que baja por el costado poniente del basamento alargado, antes de llegar a la plaza alta.'],
    ['Borde sur de la terraza alta del espolón sur',[[141,201],[206,201],[213,195],[218,207],[208,214],[143,214]],
      'Tramo transversal que el plano dibuja al pie del basamento alargado, en el encuentro con la plaza alta.'],
    ['Plataforma central del espolón sur',[[159,391],[228,391],[229,438],[159,438]],
      'Rectángulo de línea continua dibujado entre los basamentos laterales del espolón, inmediatamente al sur de la franja escalonada.'],
    ['Cuerpo inferior del espolón sur',[[151,478],[225,478],[234,494],[234,555],
      [149,555],[148,541]],'Contorno inferior al sur del cuerpo central. Los quiebres siguen los bordes visibles en el croquis.'],
    ['Espolón sur 11 · Contorno interior',[[245,690],[323,691],[322,702],[244,702]],
      'Contorno interior del basamento alargado entre los dos cambios de pendiente del extremo sur.']
  ]){
    const name='Cerro del Oeste · '+label;
    coreShape(name,ring.map(spurPoint),true);
    add(name,{sector:'Cerro del Oeste',source:westPlan,
      note:note+' Huella aproximada de la p. 127. Su función, clave y altura quedan por comprobar.'});
  }
  add('Cerro del Oeste · Espolón sur 6',{
    note:'Franja con líneas transversales en el borde de la plataforma central. El dibujo es compatible con una escalinata. Su emplazamiento es aproximado y quedan por confirmar la función y los peldaños.'});

  // Interior lines read in the intermediate hill crop from the same plan.
  for(const [number,ring] of [
    [1,[[544,711],[551,711],[548,725],[542,725]]],
    [2,[[562,708],[588,713],[586,718],[562,714]]],
    [3,[[585,731],[593,730],[597,756],[588,759]]],
    [4,[[569,758],[580,756],[582,761],[570,765]]],
    [5,[[612,740],[619,736],[631,750],[623,755]]],
    [6,[[607,766],[625,758],[635,778],[615,786]]],
    [7,[[654,787],[665,786],[666,791],[654,793]]]
  ]){
    const parent='Cerro del Oeste · Loma intermedia '+number;
    const name=parent+' · Contorno interior';
    coreShape(name,ring.map(hillToCore),true);
    add(name,{areaOf:parent,sector:'Cerro del Oeste',source:westPlan,
      note:'Línea interior visible en la planta de la loma intermedia. El encaje es aproximado. La clave del basamento y el desnivel de su cuerpo interior quedan por confirmar.'});
  }

  const middleBasement='Cerro del Oeste · Loma intermedia 6';
  for(const [side,ring] of [
    ['poniente',[[599,766],[604,764],[616,785],[612,789]]],
    ['oriente',[[619,756],[624,754],[636,778],[632,780]]]
  ]){
    const name=middleBasement+' · Franja interior '+side;
    coreShape(name,ring.map(hillToCore),true);
    add(name,{areaOf:middleBasement,sector:'Cerro del Oeste',source:westPlan,
      note:'Franja paralela al costado '+side+' del basamento central de la terraza inferior. El trazo y su encaje son aproximados. Falta comprobar si corresponde a un cuerpo escalonado.'});
  }
  for(const [label,ring,note] of [
    ['Plaza de la plataforma de la cresta norte',[[496,295],[509,293],[515,322],[521,327],[496,330]],
      'Espacio entre los basamentos de la plataforma situada al sur del recinto alargado de la cresta norte.'],
    ['Plaza de la loma intermedia',[[552,717],[579,723],[582,751],[565,756],[553,735],[548,727]],
      'Espacio central del grupo superior de la loma intermedia, delimitado por cuatro huellas y un quiebre de la terraza.'],
    ['Plaza alta del espolón sur',[[632,1005],[646,1006],[657,1005],[665,1018],[658,1022],[657,1051],[645,1052],[644,1022],[632,1022]],
      'Espacio entre los basamentos paralelos del espolón, al sur de la Gran Plataforma.']
  ]){
    const name='Cerro del Oeste · '+label;
    coreShape(name,ring.map(hillToCore),true);
    add(name,{underlay:true,sector:'Cerro del Oeste',source:westPlan,
      note:note+' La huella interpreta el espacio libre de la planta de la p. 127. La correspondencia con las claves A–J de Hernández Libreros queda pendiente.'});
  }

  for(const [name,ring] of [
    ['Terraza superior de la loma intermedia',[[535,700],[556,702],[591,707],[625,723],[633,735],[620,736],[594,762],[588,775],[560,775],[549,763],[531,727]]],
    ['Terraza inferior de la loma intermedia',[[592,763],[622,752],[638,757],[646,781],[648,802],[640,808],[629,809],[628,814],[620,815],[619,810],[605,813],[598,796]]]
  ]){
    coreShape('Cerro del Oeste · '+name,ring.map(hillToCore),true);
    add('Cerro del Oeste · '+name,{underlay:true,sector:'Cerro del Oeste',source:westPlan,
      note:'Borde interpretado del escalonamiento dibujado en la p. 127. La planta indica su relación con los basamentos; contorno, emplazamiento y desnivel por comprobar.'});
  }

  const westCourtyard='Cerro del Oeste · Recinto junto a la Gran Plataforma';
  coreShape(westCourtyard,[[578,875],[637,875],[638,926],[579,926]].map(hillToCore),true);
  add(westCourtyard,{underlay:true,sector:'Cerro del Oeste',source:westPlan,
    note:'Recinto cuadrangular en la planta general, inmediatamente al sur del borde de la Gran Plataforma. El perímetro y la correspondencia con claves publicadas siguen por cotejar.'});
  for(const [label,ring] of [
    ['Franja norte',[[594,880],[622,880],[622,887],[594,887]]],
    ['Franja poniente',[[586,890],[593,890],[593,917],[586,917]]],
    ['Recinto central',[[596,890],[608,890],[608,917],[596,917]]],
    ['Recinto sureste',[[609,906],[621,906],[621,918],[609,918]]],
    ['Franja oriente',[[623,890],[630,890],[630,918],[623,918]]]
  ]){
    const name=westCourtyard+' · '+label;
    coreShape(name,ring.map(hillToCore),true);
    add(name,{areaOf:westCourtyard,sector:'Cerro del Oeste',source:westPlan,
      note:'División interior visible en la planta general de la página 127. Su encaje es aproximado; la función y el alzado quedan por verificar.'});
  }

  const wall=northTerraces.filter(part=>part.kind==='north-retaining');
  add('Muro de contención',{center:territoryFromCore([426,393]),approx:true,source:'https://lugares.inah.gob.mx/es/node/6134',
    polys:wall.map(part=>part.poly.map(territoryFromCore)),note:'Tramo representado entre los Nichos y el Juego de Pelota Norte. Continuidad y dimensiones aproximadas.'});

  // Candidate at the west foot of the 42, based on Santiago's contours
  // (Fig. 1), read against the easting and northing ticks.
  const building43=[[669131.9,2262236.4],[669134.7,2262236.1],[669136.0,2262222.8],
    [669138.2,2262219.9],[669134.2,2262219.6],[669131.8,2262221.5],[669132.5,2262227.9]];
  add('Edificio 43',{center:[669134.2,2262228],polys:[building43],kind:'closed',approx:true,
    sector:'Conjunto de las Columnas',
    source:'https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=51',
    note:'Huella candidata adosada al poniente del Edificio 42, según la descripción del capítulo III y el resalte de las curvas de la figura 1. Contorno, escalinatas y altura pendientes de verificar.'});

  // Planta de Lira López reproducida en la figura 14. Se conserva la
  // distribución interna, con una traslación aproximada a la cima del 42.
  const fitCourt=([x,y])=>[367+(x-305)/6.8,148+(y-378)/6.8];
  for(const [name,ring] of [
    ['Patio Hundido del 42',[[207,314],[385,351],[356,444],[201,400]]],
    ['Pórtico Oriente del 42',[[385,351],[405,357],[375,451],[356,444]]],
    ['Pórtico Poniente del 42',[[191,310],[207,314],[201,400],[184,395]]]
  ]){
    coreShape(name,ring.map(fitCourt),true,columns[2].rise);
    add(name,{source:columnsPlan,note:'Componente de la planta superior del 42. Trazo simplificado y posición aproximada dentro del edificio.'});
  }

  for(const [name,ring,source,note] of [
    ['Edificio 42 · Muro norte del Patio Hundido',[[197,302],[283,314],[384,339],[414,347],[411,357],[379,350],[282,325],[195,313]],columnsPlan,
      'Tramo de mampostería que delimita el patio al norte en la planta de Lira López.'],
    ['Edificio 42 · Muro sur del Patio Hundido',[[201,390],[269,413],[324,430],[370,443],[366,457],[319,444],[264,428],[198,401]],columnsPlan,
      'Tramo de mampostería que delimita el patio al sur en la planta de Lira López.'],
    ['Edificio 42 · Alineación exterior al poniente',[[131,298],[137,299],[135,326],[133,351],[130,371],[125,378],[121,374],[125,350],[128,325]],columnsPlan,
      'Alineación de piedra dibujada al exterior del lado poniente del Patio Hundido, separada del pórtico. Su función y continuidad quedan por comprobar.'],
    ['Edificio 42 · Alineación en la esquina norponiente',[[183,270],[190,268],[191,284],[189,304],[185,320],[178,324],[176,320],[180,304],[182,286]],columnsPlan,
      'Tramo de mampostería que sobresale hacia el norte en el encuentro con el muro septentrional del patio. Queda por verificar a qué recinto pertenecía.'],
    ['Edificio 42 · Prolongación al sureste del Patio Hundido',[[370,453],[386,456],[382,479],[372,506],[360,533],[343,523],[355,496],[362,478]],columnsPlan,
      'Franja de mampostería que continúa hacia el sur desde la esquina oriental del patio según la planta de Lira López. Queda por comprobar su función y continuidad.'],
    ['Edificio 42 · Alineación exterior al oriente',[[591,363],[600,363],[590,392],[578,420],[566,447],[557,476],[547,505],[534,533],[526,532],[537,503],[548,473],[557,445],[570,417],[583,387]],columnsPlan,
      'Segmento del borde oriental dibujado junto al área de derrumbe. El trazo sigue la alineación visible en la planta; su relación con los recintos superiores queda pendiente.'],
    ['Edificio 42 · Pirámide adosada del Patio Hundido',[[363,418],[381,421],[374,446],[356,441]],columnsPlan.replace('#page=67','#page=83'),
      'Las fotografías y el capítulo III documentan una pirámide adosada de seis cuerpos, en el extremo oriente del patio. La huella indica su emplazamiento relativo junto al pórtico; los seis cuerpos se consignan en el catálogo.']
  ]){
    coreShape(name,ring.map(fitCourt),true);
    add(name,{sector:'Conjunto de las Columnas',source,surfaceRise:columns[2].rise,
      note:note+' El trazo y su encaje se muestran como aproximados; el elemento se representa sin altura propia.'});
  }

  const chambers42Study=columnsPlan.replace('#page=67','#page=104');
  // The south rooms share the patio wall axis. Dimensions are read in
  // meters and converted to the figure 14 scale (6.8 px/m).
  const fitSouth42=([east,south])=>fitCourt([
    220+6.8*(.965*east-.262*south),
    408+6.8*(.262*east+.965*south)
  ]);
  for(const [label,offset,width] of [
    ['poniente',0,4],['central',5.5,8],['oriente',15,5]
  ]){
    const southName='Edificio 42 · Aposento sur '+label;
    const ring=[[offset,0],[offset+width,0],[offset+width,5],[offset,5]];
    coreShape(southName,ring.map(fitSouth42),true);
    add(southName,{sector:'Conjunto de las Columnas',source:chambers42Study,surfaceRise:columns[2].rise,
      note:'Uno de los tres aposentos meridionales de la última etapa, con entrada independiente. El ancho publicado es de unos '+width+
        ' m. La planta es esquemática; el largo, el encaje y los límites conservados quedan indicados como aproximados.'});
    add('Edificio 42 · Aposento norte '+label,{areaOf:'Edificio 42 · Muro norte del Patio Hundido',
      sector:'Conjunto de las Columnas',kind:'closed',source:chambers42Study,
      note:'Uno de los tres accesos reconocidos en el costado norte. La mayor parte de los muros se perdió. La ficha indica el lado del patio; el perímetro individual queda pendiente.'});
  }

  // Use the labeled inventory in note 13; it distinguishes three
  // western, two northern and three southern ducts.
  for(const [side,letters,areaOf] of [
    ['poniente','ABC','Pórtico Poniente del 42'],
    ['norte','DE','Edificio 42 · Muro norte del Patio Hundido'],
    ['sur','FGH','Edificio 42 · Muro sur del Patio Hundido']
  ]){
    for(const letter of letters){
      add('Edificio 42 · Ducto '+letter,{sector:'Conjunto de las Columnas',kind:'closed',areaOf,
        source:columnsPlan.replace('#page=67','#page=88'),
        note:'Conducto bajo los aposentos del costado '+side+', identificado en la nota 13. Queda pendiente cotejar su boca y recorrido individual con una planta rotulada.'});
    }
  }

  const excavation42=columnsPlan.replace('#page=67','#page=75');
  // Approximate local axis at the stair foot identified by EP8A–B.
  // The southern flight uses the reported width and mean tread depth.
  const fitWest42=([run,offset])=>alignColumns([
    [613+6.12*(.99*run+.14*offset),466+6.12*(-.14*run+.99*offset)]
  ])[0];
  for(const [label,offset,width,note] of [
    ['sur',0,2.5,'El informe registra 2.5 m de ancho y 32 escalones, con huellas de 22 a 25 cm. El desarrollo en planta se estimó en 7.5 m.'],
    ['norte',-4.2,2.5,'El informe confirma este ramal, separado del sur por un talud. Su ancho y desarrollo se dibujan por aproximación con el tramo sur.']
  ]){
    const name='Edificio 42 · Ramal '+label+' de la escalinata poniente';
    const ring=[[0,offset-width/2],[7.5,offset-width/2],[7.5,offset+width/2],[0,offset+width/2]];
    coreShape(name,ring.map(fitWest42),true);
    add(name,{sector:'Conjunto de las Columnas',source:excavation42,
      note:note+' La huella aproxima el emplazamiento a partir del levantamiento general y del sector EP8. No se reconstruyen los peldaños.'});
  }
  const eastPorticoStair='Edificio 42 · Escalinata del Pórtico Oriente';
  const eastPorticoStairTrace=[[503,396],[520,404],[512,419],[501,443],[488,437],[492,423]];
  coreShape(eastPorticoStair,eastPorticoStairTrace.map(fitCourt),true,columns[2].rise);
  add(eastPorticoStair,{areaOf:'Pórtico Oriente del 42',sector:'Conjunto de las Columnas',
    source:columnsPlan.replace('#page=67','#page=82'),
    note:'La huella candidata sigue el tramo con líneas transversales en el frente oriental de la figura 14. La publicación describe alfardas y recoge interpretaciones distintas sobre la posición de la escalinata. Quedan por comprobar la identificación de este tramo, sus límites y el número de peldaños.'});
  // Positions refer to the sectors described in the report, registered
  // against the west façade of the Santiago survey. They are not grid corners.
  for(const [code,position,note] of [
    ['EP8A y EP8B',[613,466],'Dos sondeos parcialmente superpuestos al pie de la escalinata poniente. Comparten las unidades 73R′ y 74R′.'],
    ['EP8C',[604,466],'Sondeo en la banqueta que antecede a la escalinata, en las unidades 74S′ y 74T′.'],
    ['EP8D',[592,467],'Sondeo en la plaza frente a la fachada, en las unidades 75Q′, 75R′, 76Q′ y 76R′.'],
    ['EP8E',[632,394],'Sondeo en la esquina norte de la fachada poniente. El perfil registra taludes y pisos superpuestos.']
  ]){
    add(code,{center:territoryFromCore(alignColumns([position])[0]),approx:true,kind:'closed',
      sector:'Edificio 42 · Conjunto de las Columnas',source:excavation42,
      note:note+' El punto identifica el sector aproximado. Faltan puntos de control comunes con la retícula de Lira López.'});
  }
  for(const code of ['EP8A','EP8B']){
    add(code,{...records.get('EP8A y EP8B'),aliasOf:'EP8A y EP8B'});
  }
  for(const [name,areaOf,note,page] of [
    ['Estructura 42/I','Edificio 42','Última etapa constructiva del Edificio 42. La ficha remite al basamento que se conserva.',68],
    ['Subestructura 42/II','Patio Hundido del 42','Etapa en que se unieron las plataformas de la cima para formar el Patio Hundido. La extensión propia de esta fase sigue pendiente.',65],
    ['Subestructura 42/III','EP8E','Etapa anterior al Patio Hundido, con plataformas separadas en la cima y testimonios de talud en la fachada poniente.',69],
    ['Subestructura 42/IV','EP8E','Basamento temprano documentado de forma parcial en la esquina norte de la fachada poniente. El corte conserva la secuencia de pisos de su banqueta.',81]
  ]){
    add(name,{areaOf,kind:'closed',sector:'Edificio 42 · Conjunto de las Columnas',
      source:columnsPlan.replace('#page=67','#page='+page),note});
  }

  const columnSurvey='https://www.scielo.org.mx/pdf/aa/v57n1/2448-6221-aa-57-01-9.pdf#page=2';
  const plazaColumns='Plaza de las Columnas';
  // Open surface read against the grid ticks of Santiago's figure 1.
  const plazaColumnRim=[[153,647],[206,548],[239,390],[251,366],[319,384],[306,445],
    [308,520],[349,577],[323,625],[313,688],[290,690],[233,664]];
  coreShape(plazaColumns,plazaColumnRim.map(([x,y])=>alignColumns([[116+(x-119)*2.604,56+(y-327)*2.604]])[0]),true);
  add(plazaColumns,{underlay:true,sector:'Conjunto de las Columnas',source:chicoPlazaStudy,
    note:'Explanada en L descrita en la tabla 4. El borde aproxima la superficie abierta de la figura 1 del levantamiento de Diego de Santiago (2019). Queda por verificar la correspondencia de las claves TC11 a TC18 con las huellas del perímetro.'});
  for(const [name,areaOf] of [
    ...Array.from({length:8},(_,i)=>['TC'+(i+11),plazaColumns]),
    ['6A','Plaza Tajín Chico A'],['TC7','Plaza Tajín Chico A'],['TC20','Plaza Tajín Chico B']
  ]){
    add(name,{areaOf,sector:'Tajín Chico y Conjunto de las Columnas',kind:'closed',
      source:chicoPlazaStudy,note:'Clave citada en la tabla 4. Se indica la plaza relacionada mientras se comprueba qué huella corresponde a la clave.'});
  }
  const palatialStudy='https://www.academia.edu/119559230/Manzanilla_ed_2020_Las_sedes_del_poder_en_Mesoam%C3%A9rica';
  for(const [side,note] of [
    ['hacia la plaza interior','Pascual Soto propone una escalinata hacia el interior del conjunto.'],
    ['hacia la plazoleta norte','Pascual Soto propone un segundo acceso orientado hacia la plazoleta del norte.']
  ]){
    add('Edificio 43 · Posible escalinata '+side,{areaOf:'Edificio 43',catalogOnly:true,
      kind:'closed',sector:'Conjunto de las Columnas',source:palatialStudy,
      note:note+' La publicación presenta el acceso como hipótesis. Falta delimitar un tramo conservado.'});
  }
  // Coordinates read from the 596 px wide reproduction of the Santiago plan.
  const columnsSurveyPoint=([x,y])=>alignColumns([[116+(x-119)*2.604,56+(y-327)*2.604]])[0];
  const northForecourt='Plazoleta del acceso norte de las Columnas';
  coreShape(northForecourt,[[149,439],[165,437],[180,448],[180,466],[175,477],
    [148,479],[143,468]].map(columnsSurveyPoint),true);
  add(northForecourt,{underlay:true,sector:'Conjunto de las Columnas',source:palatialStudy,
    note:'El capítulo 7 documenta una pequeña plaza en el acceso norte y señala que el Edificio 43 estrechaba el paso. La envolvente aproxima el espacio abierto al noroeste del 42 en la topografía de 2019. Los bordes y el paso exacto requieren planta de excavación.'});
  const southPlazaRise='Resalte en el borde sur de la Plaza de las Columnas';
  coreShape(southPlazaRise,[[157,583],[166,583],[174,589],[178,598],[172,605],
    [164,605],[156,600],[153,591]].map(columnsSurveyPoint),true);
  add(southPlazaRise,{areaOf:plazaColumns,sector:'Conjunto de las Columnas',source:columnSurvey,
    note:'Resalte delimitado por curvas de nivel concéntricas en el borde meridional, al poniente del Edificio 41. Se muestra la huella topográfica aproximada. Falta comprobar si corresponde a un basamento y si tiene una clave de inventario.'});
  const eastPass='Pasillo histórico entre los edificios 40 y 42';
  coreShape(eastPass,[[355,166],[361,167],[367,168.3],[371,169.5],
    [370,174],[360,171.5],[355,172]],true);
  add(eastPass,{underlay:true,sector:'Conjunto de las Columnas',source:palatialStudy,
    note:'Paso estrecho documentado en el capítulo 7, entre el Edificio 40 y el 42. La franja se ajusta al espacio entre los dos basamentos trazados a partir del levantamiento de 2019. El ancho, el pavimento y los extremos del paso quedan por comprobar.'});
  add('Acceso sur histórico de las Columnas',{areaOf:'Plaza del Edificio T',catalogOnly:true,
    kind:'closed',sector:'Conjunto de las Columnas',source:palatialStudy,
    note:'El capítulo 7 describe un ascenso de casi 20 m desde la Plaza del Edificio T. Queda pendiente localizar el trazado y comprobar cómo se resolvía el desnivel.'});
  // Closed contour groups along the west edge of the Santiago 2019 survey.
  const westPlatforms=[
    ['Plataforma accesoria · extremo norte',[[431,151],[453,165],[438,203],[410,248],[385,255],[374,243],[395,190]]],
    ['Plataforma accesoria · poniente norte',[[360,282],[377,289],[376,325],[342,400],[322,413],[308,398],[319,361]]],
    ['Plataforma accesoria · poniente central',[[337,443],[353,458],[347,492],[325,544],[307,568],[291,567],[284,552],[295,509],[317,463]]],
    ['Plataforma accesoria · poniente sur',[[291,593],[304,608],[294,636],[273,684],[250,722],[224,731],[216,715],[239,667],[266,617]]],
    ['Plataforma accesoria · esquina suroeste',[[183,735],[203,737],[205,762],[186,822],[168,859],[147,878],[129,869],[122,840],[139,792],[160,751]]]
  ];
  for(const [name,ring] of westPlatforms){
    coreShape(name,alignColumns(ring),true);
    add(name,{sector:'Conjunto de las Columnas',source:columnSurvey,note:'Contorno aproximado del relieve en el levantamiento de 2019. La curva de nivel orienta el trazo; faltan la planta de excavación para delimitar muros y el cuadro de claves de 2018 para asignar un identificador.'});
  }
  // In the full-page survey image, the 669060 E / 2262300 N tick
  // intersection is (202, 1043); 20 m span about 61 pixels.
  for(const [side,ring] of [
    ['poniente central',[[307,1242],[314,1243],[314,1255],[304,1280],[296,1288],[291,1286],[295,1275],[300,1257]]],
    ['poniente sur',[[277,1321],[284,1317],[285,1326],[277,1346],[266,1362],[260,1366],[258,1363],[266,1345]]]
  ]){
    const parent='Plataforma accesoria · '+side;
    const name=parent+' · Contorno alto';
    coreShape(name,alignColumns(ring.map(([x,y])=>[116+(x-202)*2,56+(y-1043)*2])),true);
    add(name,{areaOf:parent,sector:'Conjunto de las Columnas',source:columnSurvey,
      note:'Curva interior del relieve delimitada en el levantamiento de 2019. El trazo aproxima la parte alta de la plataforma. Falta verificar qué perímetro corresponde a mampostería y asignar la clave de excavación.'});
  }
  const e506Sector=alignColumns([[325,475]])[0];
  add('E506',{center:territoryFromCore(e506Sector),areaOf:'Plataformas accesorias',approx:true,kind:'closed',
    sector:'Conjunto de las Columnas',source:palatialStudy,
    note:'Antiguo Edificio alfa (α). El capítulo 7 lo ubica frente al Edificio 42. El punto orienta hacia el borde poniente de la plaza frente a ese edificio. La plataforma poniente central es una candidata por su posición en el levantamiento de 2019. Falta verificar la clave y el perímetro con una lámina rotulada de 2018.'});
  add('Edificio alfa (α)',{...records.get('E506'),aliasOf:'E506'});
  add('Plataformas accesorias',{center:territoryFromCore(alignColumns([[296,519]])[0]),
    approx:true,source:palatialStudy,note:'Cinco basamentos documentados en el borde poniente. Sus contornos son lecturas aproximadas del relieve de 2019. Se conserva el rótulo topográfico de cada huella mientras se comprueban las claves de 2018. E506 señala el sector frente al Edificio 42.'});
  add('Cuartos sepultados frente a las plataformas accesorias',{
    sector:'Conjunto de las Columnas',kind:'closed',source:palatialStudy,catalogOnly:true,areaOf:'Plataformas accesorias',
    note:'El capítulo 7 documenta cuartos frente a los basamentos del poniente, sepultados al elevarse la plaza. Falta un plano que permita situarlos y distinguirlos individualmente.'});

  const templePlan='https://www.ebooks.esteticas.unam.mx/files/original/dfbfa3e9c0eaf15266b97063a878bfca.pdf#page=190';
  const southTempleExcavation=templePlan.replace('#page=190','#page=204');
  // Fig. 110 a 135 ppp. Escala de la lámina: 111 px por 10 m.
  // Se gira según su flecha norte y se ajusta a la cima del 41 en Santiago 2019.
  const templeOnSummit=([x,y])=>{
    const u=(x-545)/11.1,v=(y-316)/11.1;
    return alignColumns([[745+6.12*(-.19*u-.982*v),935+6.12*(.982*u-.19*v)]])[0];
  };
  const summitTraces=[
    ['Plataforma del Templo Norte del 41',[[384,247],[516,247],[528,260],[528,374],[384,374]],
      'Basamento bajo el recinto norte, según la figura 110.',templePlan,true],
    ['Plataforma del Templo Sur del 41',[[556,260],[565,247],[727,247],[727,374],[556,374]],
      'Basamento bajo el recinto sur, según la figura 110.',templePlan,true],
    ['Templo Norte del 41',[[426,272],[498,301],[481,344],[459,335],[455,345],[426,332],[432,322],[410,314]],
      'Contorno del recinto norte según el dibujo reconstructivo de la figura 110. Su planta oblicua se conserva en la maqueta; falta comprobar qué tramos de muro siguen en pie.',templePlan,false],
    ['Templo Sur del 41',[[578,300],[636,300],[636,312],[582,312],[582,353],[700,353],[700,312],[647,312],[647,300],[704,300],[704,357],[578,357]],
      'Trazo del recinto sur según la figura 110. La planta de excavación de la figura 125 distingue dos etapas y documenta el muro oriente y vestigios interiores en el área excavada.',southTempleExcavation,false],
    ['Interior del Templo Sur del 41',[[582,312],[636,312],[636,300],[647,300],[647,312],[700,312],[700,353],[582,353]],
      'Espacio interior con un vano hacia el pórtico de oriente, según el dibujo reconstructivo de la figura 110. La distribución de los restos excavados corresponde a la figura 125.',templePlan,true],
    ['Pórtico oriente del Templo Sur del 41',[[578,260],[705,260],[705,299],[578,299]],
      'El informe documenta un pórtico orientado al este, de unos 45 m², junto a un recinto de unos 12 × 4 m. La planta lo sitúa en la franja anterior del recinto; los bordes se estimaron ajustando esa superficie a la figura 110.',templePlan.replace('#page=190','#page=191'),true],
    ['Plataforma central del Edificio 41',[[516,289],[568,289],[557,301],[557,374],[528,374],[528,301]],
      'Tercera plataforma visible en la cima según el texto de Pascual Soto. Su perímetro procede del dibujo reconstructivo de la figura 110 y se desconoce su función.',templePlan,false]
  ];
  for(const [name,ring,note,source,underlay] of summitTraces){
    coreShape(name,ring.map(templeOnSummit),true);
    add(name,{sector:'Conjunto de las Columnas',source,underlay,surfaceRise:columns[4].rise,
      note:note+' El encaje sobre el Edificio 41 es aproximado. La huella se dibuja sin altura propia.'});
  }

  // Common scale and registration for the fragments in figure 125.
  const fitSouthExcavation=([x,y])=>templeOnSummit([
    596+(x-506)*11.1/58,351+(y-598)*11.1/58
  ]);
  for(const [label,ring,note] of [
    ['Muro oriente',[[312,119],[417,118],[425,131],[494,128],[512,146],[497,161],[416,148],[320,153]],
      'Tramo excavado y parcialmente consolidado. Se documentaron el talud y restos del tablero con nichos y cruces.'],
    ['Estructura I',[[398,150],[473,156],[521,152],[532,174],[515,204],[492,217],[447,200],[417,181]],
      'Mampostería dibujada junto al muro oriente, hacia el interior del pórtico.'],
    ['Subestructura II',[[431,283],[448,289],[454,305],[446,327],[450,348],[441,360],[431,351],[433,330],[426,311]],
      'Vestigio interior distinguido en la planta de la segunda etapa.']
  ]){
    const name=label+' · Templo Sur del 41';
    coreShape(name,ring.map(fitSouthExcavation),true);
    add(name,{sector:'Conjunto de las Columnas',source:southTempleExcavation,surfaceRise:columns[4].rise,
      note:note+' Trazo parcial leído en la figura 125, con encaje aproximado y sin altura reconstruida.'});
  }

  const excavation41=page=>templePlan.replace('#page=190','#page='+page);
  // Surface stair projections in figure 110, at the same scale and
  // on the same axis as the summit platforms.
  for(const [side,ring,note] of [
    ['poniente',[[443,393],[666,393],[665,485],[443,485]],
      'Escalinata central que mira hacia la plaza. El informe registra unos 20 m de ancho; J48 expuso una primera hilada de escalones al pie y encontró deteriorado el resto del tramo excavado.'],
    ['oriente',[[443,74],[666,74],[666,260],[443,260]],
      'La figura 110 reconstruye una escalinata en la fachada oriental sobre el desnivel. Su ancho, desarrollo y estado de conservación requieren comprobación independiente.']
  ]){
    const name='Edificio 41 · Escalinata '+side;
    coreShape(name,ring.map(templeOnSummit),true);
    add(name,{sector:'Conjunto de las Columnas',source:templePlan,
      note:note+' Se muestra su proyección aproximada en planta; los peldaños y el alzado quedan pendientes.'});
  }
  const taludV43='EP4C/V43 · Talud poniente del Edificio 41';
  coreShape(taludV43,[[670,454],[781,454],[781,467],[670,467]].map(templeOnSummit),true);
  add(taludV43,{sector:'Conjunto de las Columnas',source:excavation41(208),
    note:'La cala liberó 10 m del talud del primer cuerpo, de 1.30 m de alto, al sur de la escalinata poniente. La franja registra su longitud documentada; el ancho y el encaje sobre la figura 110 son aproximados.'});
  for(const [name,position,page,note] of [
    ['EP4C/J48',[448,470],210,'Cala en el costado norte de la rampa poniente. Expuso una hilada de escalones a nivel de plaza.'],
    ['EP4C/R64',[819,407],211,'Reapertura de una excavación en la fachada sur, con vestigios de una etapa constructiva anterior.'],
    ['EP4C/S46',[589,294],197,'Primera intervención en el extremo norte del pórtico oriental del Templo Sur.'],
    ['EP4C/Q46',[596,316],199,'Excavación en el extremo norte del recinto del Templo Sur, adyacente al pórtico.'],
    ['EP4C/L46',[596,363],202,'Excavación al pie del recinto, hacia el poniente y junto a Q46.']
  ]){
    add(name,{center:territoryFromCore(templeOnSummit(position)),approx:true,kind:'closed',
      sector:'Edificio 41 · Conjunto de las Columnas',source:excavation41(page),
      note:note+' Punto orientativo del sector descrito. El perímetro de la operación requiere cotejar la retícula de excavación.'});
  }
  // Figure 148: 112 px/m in the excavation plate, 11.1 px/m in
  // figure 110. Register its north arrow at the same R64 sector marker.
  const r64OnSouth=([x,y])=>templeOnSummit([
    819+(y-746)*11.1/112,407-(x-216)*11.1/112
  ]);
  for(const [label,ring,note] of [
    ['Talud',[[116,640],[201,637],[256,651],[316,718],[321,745],[116,744]],
      'Tramo de talud con vestigios de aplanado. El informe documenta más de 2 m de altura y una inclinación actual cercana a 35° tras la deformación del relleno.'],
    ['Banqueta',[[116,744],[321,745],[322,790],[120,796]],
      'Franja excavada de la banqueta entre el pie del talud antiguo y el piso de la plaza.']
  ]){
    const name='Subestructura 41/II · '+label+' de R64';
    coreShape(name,ring.map(r64OnSouth),true);
    add(name,{sector:'Edificio 41 · Conjunto de las Columnas',source:excavation41(215),
      note:note+' La figura 148 muestra la parte excavada, atribuida en el informe a la fase 41/II. Su encaje en la maqueta es aproximado.'});
  }
  add('Subestructura 41/II',{areaOf:'EP4C/R64',kind:'closed',sector:'Edificio 41 · Conjunto de las Columnas',
    source:excavation41(214),note:'Fase de la Gran Reforma. R64 documenta un tramo de la fachada meridional atribuido a esta fase; falta su perímetro completo.'});
  // Fig. 125 (58 px/m) shows the excavated segment at columns 45–46
  // and rows O–N. Fig. 130 identifies its face in those same rows.
  const earlySouthWall='Subestructura III · Templo Sur del 41';
  const earlyWallTrace=[[499,551],[514,553],[523,572],[524,618],[510,640],[491,644],[488,625],[494,599],[490,575]];
  coreShape(earlySouthWall,earlyWallTrace.map(fitSouthExcavation),true);
  add(earlySouthWall,{sector:'Conjunto de las Columnas',source:southTempleExcavation,surfaceRise:columns[4].rise,
    note:'Tramo de muro enterrado de la fase 41/TS/III, excavado en el sector L46. La figura 125 delimita el tramo en planta y la 130 muestra sus aplanados, molduras y arranque de cornisa. Su encaje sobre el templo es aproximado y falta el perímetro del cuarto.'});
  add('Subestructura 41/III',{areaOf:earlySouthWall,kind:'closed',sector:'Edificio 41 · Conjunto de las Columnas',
    source:excavation41(206),note:'Etapa temprana del Templo Sur. El tramo excavado en L46 conserva parte de un muro decorado; la relación con el muro de Q46 está documentada, pero el recinto completo sigue sin delimitarse.'});
  // Fig. 112 and fig. 125 use the excavation grid. Extend the grid
  // from the summit plan at 58 px/m to locate sectors below the surface.
  for(const [name,position,page,note] of [
    ['T-M50',[717,676],194,'Cámara funeraria bajo el Edificio 41. La figura 112 sitúa la cámara en torno a las unidades M49 y M50.'],
    ['EP4C/R49',[688,385],195,'Sondeo del tramo oriental del túnel funerario, bajo el recinto sur. La figura 112 sitúa la operación en la unidad R49.']
  ]){
    add(name,{center:territoryFromCore(fitSouthExcavation(position)),approx:true,kind:'closed',
      surfaceRise:columns[4].rise,sector:'Edificio 41 · Conjunto de las Columnas',source:excavation41(page),
      note:note+' El marcador indica una proyección orientativa sobre la maqueta. El vestigio es subterráneo y su cota queda pendiente.'});
  }

  // Fig. 114: chamber interior, about 2.5 by 1.3 m. Fig. 112:
  // surviving eastern stair run principally between grid columns R and X.
  for(const [name,ring,page,note] of [
    ['T-M50',rect(717,676,1.3*58,2.5*58),196,'Huella interior de la cámara, de unos 2.50 por 1.30 m, según la figura 114.'],
    ['T-M50 · Escalera oriental',[[653,385],[725,385],[725,66],[653,66]],195,
      'Franja de peldaños y vestigios de la escalera oriental, leída en la figura 112. La excavación documentó desplazamientos del relleno y daños en los peldaños.']
  ]){
    coreShape(name,ring.map(fitSouthExcavation),true);
    add(name,{surfaceRise:columns[4].rise,sector:'Edificio 41 · Conjunto de las Columnas',
      source:excavation41(page),note:note+' Vestigio subterráneo proyectado sobre la maqueta. Su encaje es aproximado y el dibujo no representa la profundidad.'});
  }

  // The early chamber underlies T-M50 and its walls were reused as
  // foundations. Both phases share the same plan reference point.
  add('T-L51',{center:records.get('T-M50').center,approx:true,kind:'closed',surfaceRise:columns[4].rise,
    sector:'Edificio 41 · Conjunto de las Columnas',source:excavation41(220),
    note:'Tumba de la Bóveda, debajo de T-M50. Su piso se documentó unos 60 cm por debajo del piso de la fase del Gran Gobernante. Se conserva el arranque de los muros reutilizados como cimientos y se recuperaron fragmentos de la bóveda. Su marcador aproxima el centro de la huella de T-M50; falta delimitar su extensión propia.'});

  for(const [name,center] of Object.entries(regionalSites)){
    const row=historicSectors.find(item=>item.sitio===name);
    add(name,{kind:'closed',center,region:true,approx:true,
      source:'https://tesiunamdocumentos.dgb.unam.mx/ptb2010/noviembre/0664544/0664544_A1.pdf#page=30',
      note:'Ubicación general orientativa del sitio en el plano regional.'+
        (row?' Reconocimiento histórico: '+row.estructuras_mayores+' estructuras mayores.':'')});
  }
  add('Parcela 126 · Yacimientos arqueológicos',{catalogOnly:true,kind:'closed',
    areaOf:'Tajín Congregación',sector:'Entorno de El Tajín',
    source:'https://www.revistas.inah.gob.mx/index.php/narrativasantropologicas/article/download/16939/18110/35957#page=15',
    note:'El estudio de ordenamiento del INAH registra yacimientos en la Parcela 126 y cita dos dictámenes. Su plano síntesis muestra áreas de restricción arqueológica. Las huellas y la función de estructuras individuales requieren el informe de salvamento y sus planos.'});
  add('Salvamento Agua Fría–Tajín · Amatitlán 3D',{catalogOnly:true,kind:'closed',
    sector:'Reconocimientos de la periferia de El Tajín',
    source:'https://www.academia.edu/14266902/PROGRAMA_INTERINSTITUCIONALDE_DOCTORADO_EN_ARQUITECTURA_PIDA_UNIVERSIDAD_AUT%C3%93NOMA_DE_AGUASCALIENTES_UNIVERSIDAD_DE_COLIMA_UNIVERSIDAD_DE_GUANAJUATO_UNIVERSIDAD_MICHOACANA_DE_SAN_NICOL%C3%81S_DE_HIDALGO_La_incidencia_del_Estado_en_la_conservaci%C3%B3n_de_las_zonas_arqueol%C3%B3gicas_patrimonio_mundial_en_M%C3%A9xico',
    note:'Referencia de archivo al rescate arqueológico de 2004, registrado en el inventario de intervenciones del INAH. El informe de campo y las láminas quedan por cotejar para confirmar si contienen estructuras que se puedan ubicar.'});
  const ojitalSource='https://ciesas.repositorioinstitucional.mx/jspui/bitstream/1015/1489/1/TE%20H.G.%202022%20Metztli%20Sarai%20Hernandez%20Garcia.pdf#page=165';
  const [nichosE,nichosN]=records.get('Pirámide de los Nichos').center;
  add('Pozo Ojital I · Referencia histórica',{center:[nichosE+410,nichosN-23],
    approx:true,kind:'closed',sector:'Entorno oriental de El Tajín',source:ojitalSource,
    note:'Referencia petrolera histórica. El punto se leyó en la figura 3.17 por su distancia y rumbo respecto a la Pirámide de los Nichos, usando la barra de 400 m. Su posición puede orientar el cotejo de los montículos citados en el expediente.'});
  add('Montículos y plataformas del entorno de Ojital I',{areaOf:'Pozo Ojital I · Referencia histórica',
    catalogOnly:true,kind:'closed',sector:'Entorno oriental de El Tajín',source:ojitalSource,
    note:'La documentación de 1935–1936 menciona montículos numerados y plataformas junto al acceso previsto al pozo. Queda pendiente cotejar el plano topográfico del expediente El Tajín, B/311.41, legajo 1, fojas 123–125, para distinguir las huellas.'});
  add('Balcones · Plataformas detectadas con LiDAR',{catalogOnly:true,kind:'closed',sector:'Partes altas de El Tajín',
    source:'https://patrimoniomundialmexico.inah.gob.mx/publico/lista_detalle.php?idLista=MTM%3D',
    note:'El INAH documentó dos plataformas mediante LiDAR en 2013, con bases de unos 10 × 15 m y alturas de 10 a 12 m. Guadalupe Zetina las sitúa en puntos altos del sector norte. Falta cotejar una planta con coordenadas para distinguir sus huellas.'});
  const survey2013='https://expansion.mx/entretenimiento/2013/03/22/arqueologos-descubren-nuevos-vestigios-en-el-tajin-con-el-uso-de-sensores';
  add('Tres canchas detectadas con sensores · 2013',{catalogOnly:true,kind:'closed',sector:'El Tajín',
    source:survey2013,
    note:'El anuncio del INAH registró tres posibles juegos de pelota en el levantamiento con sensores remotos. Falta cotejar sus identificadores y plantas con las canchas ya representadas para evitar duplicarlas.'});
  add('Sector habitacional poniente detectado con sensores · 2013',{catalogOnly:true,kind:'house',
    areaOf:'Cerro Habitacional 1',sector:'Poniente de El Tajín',source:survey2013,
    note:'El anuncio sitúa en lomeríos al poniente del núcleo los vestigios interpretados como residenciales. El Cerro Habitacional 1 sirve como referencia del sector amplio. Falta comprobar si ambos registros se refieren al mismo conjunto y localizar las huellas individuales.'});
  const mapping3DStudy='https://www.academia.edu/38066098/APLICACIONES_PR%C3%81CTICAS_DE_LOS_SISTEMAS_DE_INFORMACI%C3%93N_GEOGR%C3%81FICA_EN_LA_ARQUEOLOG%C3%8DA_MEXICANA_SEIS_ESTUDIOS_DE_CASO';
  add('Mapeo Digital 3D El Tajín · Cinco conjuntos del sector norte',{catalogOnly:true,kind:'closed',
    sector:'Norte de la poligonal de El Tajín',source:mapping3DStudy,
    note:'El balance de Guadalupe Zetina registra 91 estructuras nuevas en cinco conjuntos. La figura 4-5 muestra el cotejo con Krotser. Las fichas vectoriales del proyecto permitirían ubicar las huellas y comprobar qué registros coinciden con los cerros habitacionales y otros grupos ya representados.'});
  add('Mapeo Digital 3D El Tajín · Rasgos al norte de las Columnas',{catalogOnly:true,kind:'closed',
    areaOf:'Conjunto de las Columnas',sector:'Norte del Conjunto de las Columnas',source:mapping3DStudy,
    note:'El mismo balance registra 40 rasgos y estructuras en la porción norte del Complejo de las Columnas. La figura 4-7 ilustra el análisis de los cuadrantes septentrionales. Falta la capa georreferenciada para individualizar las huellas y cotejarlas con el catálogo.'});
  const peripheralReconnaissance='Reconocimiento periférico de Brüggemann · temporada 1997';
  const reconnaissanceSource='https://www.uv.mx/iihs/files/2012/11/Cuaderno15.pdf#page=45';
  add(peripheralReconnaissance,{catalogOnly:true,kind:'closed',sector:'Periferia de El Tajín',
    source:reconnaissanceSource,
    note:'El cuadro II reúne 151 estructuras mayores de 20 sitios levantados por Brüggemann. El total histórico de 356 incorpora además 105 edificios mayores y 100 estructuras menores de 1984–1985. Falta cotejar las plantas del reconocimiento de superficie de 1997 para individualizar los registros y revisar coincidencias.'});
  add('Coralillo · Reconocimiento periférico de 1997',{catalogOnly:true,kind:'closed',
    areaOf:peripheralReconnaissance,sector:'Periferia de El Tajín',
    source:reconnaissanceSource.replace('#page=45','#page=43'),
    note:'Jiménez Lara cita Coralillo entre los sitios reconocidos por Brüggemann. Falta comprobar si corresponde a los conjuntos de Corralillos documentados por el Proyecto Arqueológico Coatzintla.'});
  const tlahuanapaRegionalMap='https://tesiunamdocumentos.dgb.unam.mx/ptb2011/enero/0666045/0666045_A1.pdf#page=83';
  // Read from the symbols and degree ticks on the regional plan and
  // round to 100 m to reflect the precision of the printed map.
  for(const [name,center,note] of [
    ['El Chote · Sitio arqueológico',[674200,2257500],'Símbolo de sitio junto al cauce del corredor.'],
    ['Agua Dulce · Sitio arqueológico',[678100,2254400],'Símbolo arqueológico junto al Tlahuanapa. El rótulo de la localidad moderna se consulta por separado.'],
    ['PA8 Rancho El Suspiro',[682300,2256100],'Símbolo junto al tramo donde el Tlahuanapa alcanza el Tecolutla. PA8 es la clave usada en la memoria del proyecto.']
  ]){
    add(name,{center,region:true,approx:true,kind:'closed',sector:'Corredor Tlahuanapa',
      source:tlahuanapaRegionalMap,note:note+' Referencia regional aproximada leída en la cartografía publicada. Faltan plantas individuales.'});
  }
  const librerosStudy='https://www.academia.edu/51634142/Tesis_Lic_UV_Luis_%C3%81ngel_H_Libreros_2017_Un_estudio_de_distribuci%C3%B3n_espacial_de_los_conjuntos_de_estructuras_arquitect%C3%B3nicas_en_la_regi%C3%B3n_centro_norte_de_Veracruz_y_parte_de_la_Sierra_Norte_de_Puebla_durante_el_periodo_Cl%C3%A1sico';
  // Preserve the thesis numbering independently of the Co excavation keys.
  // The numbered figure is needed to identify the digitized footprints.
  for(const [letter,description] of [
    ['A','Edificios 4 al norte, 1 al sur, 3 al este y 2 al oeste.'],
    ['B','Sobre la plataforma 68. Edificios 28 al norte, 29 al sur, 30 y 31 al este y 27 al oeste.'],
    ['C','Entre la plataforma 68 y el desnivel de la meseta. El texto menciona las estructuras 13, 14, 15 y 17 a 20 como límites o componentes.'],
    ['D','Edificios 38 y 69 al norte, 35 al sur, 36 y 37 al este y 33 y 34 al oeste.'],
    ['E','Al norte de la plataforma 68, entre los edificios 32, 33, 34 y 35.'],
    ['F','Sobre la plataforma 69. Edificios 44 al norte, 47 al sur, 43 al este y 45 y 46 al oeste.'],
    ['G','Edificios 52 al norte, 48 al sur, 50 al este y 51 al oeste.'],
    ['H','Edificios 59 al norte, 56 al sur y 57 y 58 al oeste. Abierta hacia el borde oriental de la meseta.'],
    ['I','Edificios 60 al norte, 59 al sur y 61 al oeste. Abierta hacia el borde oriental de la meseta.'],
    ['J','Edificios 65 al norte, 67 al sur, 66 al este y 64 al oeste.']
  ]){
    add('Cerro del Oeste · Plaza '+letter+' (Hernández Libreros)',{
      kind:'closed',catalogOnly:true,sector:'Cerro del Oeste',source:librerosStudy,
      note:description+' El nombre y la numeración proceden de las páginas 159–161. La correspondencia con los trazos de la maqueta requiere cotejar la figura 82 rotulada.'
    });
  }
  // Published site references (pp. 122 and 178), converted to UTM 14N.
  // They anchor each plan provisionally, without implying surveyed controls.
  const [e,n]=[672224.4,2251844.4];
  const [me,mn]=[670111.7,2254314.3];
  for(const [name,center,page] of [
    ['Cerro Grande',[e,n],122],['Morgadal Grande',[me,mn],178]
  ]){
    add(name,{center,source:librerosStudy,
      note:'Punto de referencia publicado por Hernández Libreros (p. '+page+'). El encaje de las huellas del sitio sigue siendo aproximado.'});
  }
  const cerroPlan='https://biblat.unam.mx/hevila/EstudiosyfuentesdelarteenMexico/2004/no74/17.pdf#page=13';
  // Figure 8. The grid gives 25 m for about 93 px. Absolute position is provisional.
  const fromCerro=([x,y])=>[e+(x-482)*.268,n-(y-656)*.268];
  const cerro=[
    ['1',[[608,425],[669,401],[699,461],[633,486]]],
    ['2',[[554,535],[620,512],[634,555],[571,578]]],
    ['3',[[496,566],[542,546],[553,583],[510,605]]],
    ['4',[[379,504],[461,469],[496,552],[413,585]]],
    ['5',[[349,557],[375,545],[394,581],[369,592]]],
    ['15',[[351,490],[378,490],[382,540],[348,540]]],
    ['6',[[478,420],[549,388],[563,416],[487,447]]],
    ['9',[[438,595],[485,577],[491,588],[445,607]]],
    ['10',[[471,608],[484,601],[489,610],[475,615]]],
    ['11',[[506,605],[520,599],[528,614],[514,622]]],
    ['12',[[442,638],[494,638],[492,684],[442,683]]],
    ['13',[[429,606],[449,602],[452,631],[432,634]]],
    ['14',[[430,714],[482,707],[487,746],[431,750]]],
    ['16',[[382,590],[395,583],[403,601],[390,608]]],
    ['30',[[437,772],[490,770],[492,809],[440,810]]],
    ['31',[[401,812],[430,809],[434,851],[406,854]]],
    ['32',[[426,872],[429,864],[437,861],[445,865],[451,871],[450,879],[444,884],[434,882]]],
    ['33',[[462,868],[497,872],[492,896],[458,892]]],
    ['34',[[443,964],[549,975],[545,999],[439,987]]],
    ['35',[[539,780],[571,778],[584,952],[552,958]]],
    ['36',[[469,908],[493,911],[488,934],[465,931]]],
    ['37',[[465,946],[489,949],[485,972],[460,968]]],
    ['Basamento al noroeste',[[321,392],[378,394],[367,423],[322,424]]],
    ['7',[[589,384],[653,356],[673,387],[605,415]]],
    ['Altar de la Plaza Central',[[537,489],[554,481],[565,504],[544,512]]],
    ['Juego de Pelota 4–9',[[414,590],[488,553],[493,575],[434,602]],true],
    ['Juego de Pelota 1–7',[[605,415],[673,387],[677,398],[609,425]],true],
    ['Posible Juego de Pelota 14–30',[[434,753],[486,748],[489,769],[438,770]],true],
    ['Plaza Central',[[494,449],[607,421],[633,476],[612,512],[557,536],[492,550],[463,482]],true],
    ['Plaza Poniente',[[423,600],[535,598],[506,688],[428,688]],true],
    ['Plaza Sur',[[434,812],[538,804],[544,894],[499,895],[497,869],[451,859],[434,859]],true]
  ];
  for(const [label,ring,underlay] of cerro){
    const center=ring.reduce(([x,y],[u,v])=>[x+u/ring.length,y+v/ring.length],[0,0]);
    add('Cerro Grande '+label,{kind:'closed',center:fromCerro(center),polys:[ring.map(fromCerro)],underlay,
      region:true,approx:true,sector:'Cerro Grande',source:cerroPlan,
      note:'Contorno aproximado de la figura 8. El encaje absoluto parte de la referencia geográfica publicada por Hernández Libreros; el alzado queda por verificar.'});
  }
  // Details from the north and south crops of fig. 8, registered to
  // the same drawing as the basements.
  for(const [label,parent,ring,south,note] of [
    ['1 · Escalinata',1,[[682,207],[723,188],[737,214],[696,235]],false,'Escalinata que comunica el acceso lateral con la cima del Edificio 1.'],
    ['2 · Contorno superior',2,[[577,416],[667,382],[679,415],[587,445]],false,'Contorno superior alargado del Edificio 2.'],
    ['2 · Escalinata hacia la Plaza Central',2,[[603,379],[625,370],[637,397],[615,406]],false,'Tramo de peldaños dibujado entre el recinto superior y la Plaza Central.'],
    ['3 · Escalinata hacia la Plaza Central',3,[[453,440],[486,428],[494,440],[461,452]],false,'Tramo exterior de peldaños que mira a la Plaza Central.'],
    ['5 · Escalinata',5,[[121,463],[162,445],[174,469],[133,489]],false,'Escalinata lateral dibujada en el Edificio 5, junto al extremo poniente de la plaza.'],
    ['6 · Plataforma occidental de la cima',6,[[408,151],[438,142],[451,166],[422,181]],false,'Vestigio superior en el extremo occidental del Edificio 6.'],
    ['6 · Plataforma oriental de la cima',6,[[504,112],[532,98],[545,123],[517,137]],false,'Vestigio superior en el extremo oriental del Edificio 6.'],
    ['4 · Contorno de la plataforma occidental',4,[[244,356],[267,347],[295,426],[273,436]],false,'Franja interior del costado occidental del Edificio 4, junto a la cancha.'],
    ['7 · Contorno superior',7,[[654,75],[747,35],[760,63],[668,103]],false,'Línea interior de la plataforma que flanquea el corredor entre los edificios 1 y 7.'],
    ['Basamento al noroeste · Contorno superior','Basamento al noroeste',[[87,111],[127,111],[127,124],[87,125]],false,'Recinto interior del basamento sin numeral dibujado al noroeste de la Plaza Central.'],
    ['9 · Contorno superior',9,[[309,519],[389,489],[395,503],[315,535]],false,'Plataforma alargada del Edificio 9, junto al juego de pelota.'],
    ['10 · Contorno superior',10,[[376,544],[393,537],[398,548],[381,555]],false,'Contorno interior del pequeño basamento vecino al Edificio 9.'],
    ['11 · Contorno interior',11,[[446,546],[470,537],[482,564],[458,575]],false,'Línea interior visible alrededor del sector del Edificio 11 donde se indica la intervención EE1.'],
    ['13 · Contorno interior',13,[[296,550],[308,549],[311,587],[298,591]],false,'Franja interior del Edificio 13 junto a la excavación rotulada EP1/EE2.'],
    ['12 · Plataforma interior poniente',12,[[327,632],[354,633],[352,691],[327,693]],false,'Franja interior poniente del Edificio 12 en la Plaza Poniente.'],
    ['15 · Contorno superior',15,[[139,329],[165,328],[166,373],[140,376]],false,'Recinto interior del basamento 15, al poniente de la Plaza Central.'],
    ['16 · Contorno superior',16,[[188,515],[206,507],[216,529],[198,537]],false,'Contorno interior del basamento contiguo al Edificio 5.'],
    ['33 · Contorno superior',33,[[171,392],[213,396],[210,421],[168,416]],true,'Contorno interior del edificio 33 en la Plaza Sur.'],
    ['36 · Contorno superior',36,[[176,474],[211,477],[207,506],[174,504]],true,'Contorno interior del basamento entre los edificios 33 y 37.'],
    ['37 · Contorno superior',37,[[175,552],[205,553],[201,585],[170,582]],true,'Contorno interior del edificio situado junto al extremo occidental del 34.'],
    ['30 · Recinto superior poniente',30,[[138,205],[156,204],[157,222],[138,223]],true,'Uno de los dos pequeños recintos que se dibujan sobre el Edificio 30.'],
    ['30 · Recinto superior oriente',30,[[167,203],[184,202],[185,221],[168,222]],true,'Segundo recinto en la cima del Edificio 30.'],
    ['30 · Escalinata',30,[[153,229],[174,228],[178,253],[154,254]],true,'Escalinata en el costado que mira hacia la Plaza Sur.'],
    ['31 · Escalinata lateral',31,[[32,285],[47,282],[51,322],[37,325]],true,'Tramo de peldaños dibujado en el costado exterior del Edificio 31.']
  ]){
    const points=ring.map(([x,y])=>fromCerro([
      (south?387:291)+x*.475,(south?690:350)+y*.475
    ]));
    const center=points.reduce(([easting,northing],[x,y])=>[
      easting+x/points.length,northing+y/points.length
    ],[0,0]);
    add('Cerro Grande '+label,{kind:'closed',center,polys:[points],areaOf:'Cerro Grande '+parent,
      region:true,approx:true,sector:'Cerro Grande',source:cerroPlan,
      note:note+' Huella aproximada en planta según la figura 8. El alzado queda por verificar.'});
  }
  // Full-page reading of fig. 8 at 110 dpi, registered by its grid to
  // the 93 px / 25 m digitization above.
  for(const [label,area,ring,underlay,note] of [
    ['Borde occidental de la Plaza Central','Plaza Central',
      [[298,412],[420,411],[429,418],[303,419],[300,459],[329,514],[323,522],[296,461]],true,
      'Doble alineación que delimita el lado occidental de la Plaza Central. La lámina permite seguir su planta; falta confirmar su función constructiva.'],
    ['Borde sur de la Plaza Poniente','Plaza Poniente',
      [[378,561],[387,557],[399,639],[472,639],[488,575],[498,570],[480,649],[389,649]],true,
      'Borde dibujado alrededor de la Plaza Poniente y del Edificio 12. El trazo une los segmentos visibles de la lámina.'],
    ['14 · Contorno superior','14',[[407,670],[445,666],[448,680],[409,684]],false,
      'Contorno superior del Edificio 14 en el eje hacia la Plaza Sur.'],
    ['31 · Contorno superior','31',[[379,758],[394,756],[396,783],[380,786]],false,
      'Contorno superior del basamento del costado occidental de la Plaza Sur.'],
    ['35 · Contorno superior','35',[[506,728],[523,726],[535,877],[517,880]],false,
      'Plataforma superior alargada que flanquea el lado oriental de la Plaza Sur.'],
    ['34 · Contorno superior','34',[[416,898],[500,906],[498,918],[414,910]],false,
      'Contorno superior del basamento al sur de la Plaza Sur.']
  ]){
    const points=ring.map(([x,y])=>fromCerro([x*1.08,y*1.08]));
    const center=points.reduce(([easting,northing],[x,y])=>[
      easting+x/points.length,northing+y/points.length
    ],[0,0]);
    add('Cerro Grande '+label,{kind:'closed',center,polys:[points],underlay,
      areaOf:'Cerro Grande '+area,region:true,approx:true,sector:'Cerro Grande',source:cerroPlan,
      note:note+' Planta aproximada; el alzado queda por verificar.'});
  }
  // Fig. 8 places the two excavation symbols within Plaza Poniente.
  // EP3 is associated with Building 5 in the text, without a plotted cut.
  for(const [label,position,area,source,note] of [
    ['EP1/EE2',[451.6,620.3],'Plaza Poniente',cerroPlan,
      'Sector de excavación rotulado junto al Edificio 13. La figura 9 de Pascual Soto muestra la excavación y el texto registra superficies de ocupación de las fases Tecolutla y Cacahuatal.'],
    ['EE1',[511.4,615.1],'Plaza Poniente',cerroPlan,
      'Sector de excavación marcado junto al Edificio 11 en la figura 8.'],
    ['EP3',[372,568],'5',librerosStudy,
      'Excavación de prueba asociada al Edificio 5. El punto corresponde al centro del basamento como referencia del sector; la posición de la cala dentro del edificio sigue pendiente.']
  ]){
    add('Cerro Grande '+label,{center:fromCerro(position),kind:'closed',region:true,approx:true,
      sector:'Cerro Grande',areaOf:'Cerro Grande '+area,source,
      note:note+' Localización aproximada. El perímetro de la excavación queda por verificar.'});
  }
  const cerroAltar='Cerro Grande Altar de la Plaza Central';
  const cerroAltarReport='https://www.ebooks.esteticas.unam.mx/files/original/fa4ef79da1eaa68e90fdcbdddefd7342.pdf#page=37';
  const [altarEast,altarNorth]=records.get(cerroAltar).center;
  // F7–F8 plant at 90 dpi: 250 px / m, north up.
  for(const [label,ring,underlay,note] of [
    ['EP4 · Unidades F7–F8',[[151,377],[651,377],[651,628],[151,628]],true,
      'Dos unidades contiguas de un metro por lado dibujadas en la planta de la excavación EP4.'],
    ['EP4 · Alineación parcial de piedra',[[314,445],[366,426],[405,421],[446,412],[516,407],[632,382],[635,415],[565,434],[509,447],[435,450],[358,462],[315,471]],false,
      'Conjunto discontinuo de piedras dibujadas en la planta F7–F8. Se representa su extensión observada de forma esquemática.'],
    ['EP4 · Tramo de estuco',[[507,410],[527,398],[561,393],[585,392],[569,404],[542,411],[520,418]],false,
      'Uno de los fragmentos de estuco rayados y rotulados en el borde norte de F8.']
  ]){
    const polygon=ring.map(([x,y])=>[altarEast+(x-401)/250,altarNorth-(y-502)/250]);
    const center=polygon.reduce(([e,n],[x,y])=>[e+x/polygon.length,n+y/polygon.length],[0,0]);
    add('Cerro Grande '+label,{center,polys:[polygon],underlay,areaOf:cerroAltar,
      region:true,approx:true,kind:'closed',sector:'Cerro Grande',source:cerroAltarReport,
      note:note+' Encaje aproximado dentro del altar; falta un control común con la planta general.'});
  }

  const ep3Center=records.get('Cerro Grande EP3').center;
  const ep3Cells=[[-1,-1],[0,0],[1,0],[-1,1],[0,1],[1,1]];
  const ep3Report=cerroAltarReport.replace('#page=37','#page=30');
  add('Cerro Grande EP3',{source:ep3Report,
    polys:ep3Cells.map(([x,y])=>rect(ep3Center[0]+x,ep3Center[1]-y,1,1)),
    note:'Excavación en el aposento superior del Edificio 5. La planta distingue seis unidades de un metro por lado, de A4 a C2. La retícula se ancló provisionalmente al centro del basamento; su giro y ubicación exacta siguen pendientes.'});
  add('Cerro Grande 5 · Aposento superior',{center:ep3Center,kind:'closed',region:true,approx:true,
    areaOf:'Cerro Grande EP3',sector:'Cerro Grande',source:cerroAltarReport.replace('#page=37','#page=27'),
    note:'Aposento excavado del Edificio 5, con exterior pintado de rojo. Se registraron por lo menos tres fases de ocupación. El marcador indica el sector de EP3; el perímetro del aposento sigue pendiente.'});
  add('Cerro Grande EP4 · Unidad G8',{center:[altarEast-.5,altarNorth-1],
    polys:[rect(altarEast-.5,altarNorth-1,1,1)],underlay:true,areaOf:cerroAltar,
    region:true,approx:true,kind:'closed',sector:'Cerro Grande',source:cerroAltarReport.replace('#page=37','#page=39'),
    note:'Unidad de un metro por lado situada al sur de F7 en el esquema de EP4. Encaje aproximado dentro del altar.'});

  add('Cerro Grande 32',{note:'Rasgo de planta redondeada en la figura 8. Posición absoluta y función por confirmar.'});
  for(const [label,note] of [
    ['5','Edificio excavado mediante EP3. La huella sigue el basamento al sur del 15 que lleva la clave 5 en la figura 8.'],
    ['15','Basamento al norte del 5, en el borde poniente de la Plaza Central. La clave se cotejó con la figura 8.'],
    ['7','Basamento al norte del Edificio 1, identificado por la figura 8 y por su relación con la segunda cancha descrita en la tabla 3.'],
    ['Juego de Pelota 4–9','Primera cancha documentada. La tabla 3 publica 68 × 11 m y el estudio sitúa el Edificio 16 en un extremo.'],
    ['Juego de Pelota 1–7','Segunda cancha documentada. La tabla 3 publica 68 × 13 m.'],
    ['Posible Juego de Pelota 14–30','Corredor entre 14 y 30. Hernández Libreros (p. 132) propone su identificación como cancha.'],
    ['Plaza Sur','Plaza delimitada por los edificios 30, 31, 32, 33 y 35 según la tabla 3.']
  ]){
    add('Cerro Grande '+label,{source:librerosStudy,note:note+' Trazo y emplazamiento interpretados sobre la figura 8 de Pascual Soto.'});
  }
  const morgadalPlan='https://biblat.unam.mx/hevila/EstudiosyfuentesdelarteenMexico/2004/no74/17.pdf#page=7';
  const morgadalReport='https://www.ebooks.esteticas.unam.mx/files/original/fa4ef79da1eaa68e90fdcbdddefd7342.pdf';
  // Figure 4 at 155 dpi, digitized on a 1.6× crop starting at (350, 425).
  // Local metric scale comes from the grid (about 115 px per 25 m in the crop).
  const fromMorgadal=([x,y])=>[me+(x-432)*.216,mn-(y-684)*.216];
  const morgadal=[
    ['Plaza Norte',[[288,309],[405,240],[510,346],[514,441],[475,495],[280,477]],true],
    ['Plaza Central',[[390,603],[510,607],[511,745],[395,750]],true],
    ['Plaza Sur',[[344,799],[469,798],[503,875],[454,935],[342,933]],true],
    ['Plaza Oriente',[[623,634],[779,640],[772,802],[622,797]],true],
    ['Plataforma Norte',[[104,56],[376,173],[333,335],[16,236]],true],
    ['Plataforma C-Sur',[[174,995],[271,1002],[353,1074],[349,1153],[304,1222],[157,1181]],true],
    ['Plataforma Oriente',[[961,715],[1125,740],[1104,966],[927,945]],true],
    ['Morgadal Grande · Edificio 20',[[95,140],[151,159],[126,230],[69,211]],false,49],
    ['Morgadal Grande · Edificio 17',[[101,284],[228,329],[214,371],[88,325]],false],
    ['Morgadal Grande · Edificio 9',[[366,744],[519,742],[519,816],[366,817]]],
    ['Morgadal Grande · Edificio 10',[[371,833],[435,831],[437,880],[371,882]],false,84],
    ['Morgadal Grande · Altar de la Plaza Central',[[420,647],[452,648],[451,677],[418,676]],false],
    ['Morgadal Grande · Altar de la Plaza Norte',[[373,357],[412,359],[409,396],[371,394]],false,121],
    ['Morgadal Grande · Edificio 46',[[1035,856],[1102,872],[1094,899],[1029,883]],false],
    ['Morgadal Grande · Edificio 47',[[1032,754],[1053,758],[1048,800],[1025,796]],false],
    ['Morgadal Grande · Edificio 1',[[357,489],[500,503],[491,600],[352,589]]],
    ['Morgadal Grande · Edificio 2',[[322,485],[352,488],[341,565],[311,561]]],
    ['Morgadal Grande · Edificio 3',[[514,385],[606,391],[602,511],[511,491]]],
    ['Morgadal Grande · Edificio 4',[[518,515],[564,514],[561,636],[519,637]]],
    ['Morgadal Grande · Edificio 5',[[351,633],[390,636],[382,730],[343,728]]],
    ['Morgadal Grande · Edificio 7',[[565,628],[621,630],[615,669],[562,667]]],
    ['Morgadal Grande · Edificio 16',[[282,164],[311,172],[273,302],[239,300]]],
    ['Morgadal Grande · Edificio 18',[[323,183],[372,189],[329,332],[284,312]]],
    ['Morgadal Grande · Edificio 19',[[196,127],[267,153],[255,185],[185,158]]],
    ['Morgadal Grande · Edificio 27',[[636,737],[666,748],[654,781],[625,770]]],
    ['Morgadal Grande · Edificio 40',[[727,742],[744,736],[760,795],[741,804]]],
    ['Morgadal Grande · Edificio 42',[[446,220],[540,305],[520,324],[425,241]]],
    ['Morgadal Grande · Edificio 44',[[988,707],[1129,729],[1120,754],[982,732]]],
    ['Morgadal Grande · Edificio 45',[[1097,750],[1123,757],[1107,852],[1084,845]]],
    ['Morgadal Grande · Edificio 48',[[737,812],[757,813],[755,864],[731,864]]],
    ['Morgadal Grande · Edificio 50',[[698,862],[756,865],[755,959],[690,956]]],
    ['Morgadal Grande · Edificio 6',[[518,675],[559,676],[553,743],[508,733]]],
    ['Morgadal Grande · Edificio 8',[[585,680],[627,689],[612,789],[565,783]]],
    ['Morgadal Grande · Edificio 24',[[33,252],[68,268],[52,309],[17,293]]],
    ['Morgadal Grande · Edificio 25 (candidato poniente)',[[0,7],[49,26],[34,61],[0,44]]],
    ['Morgadal Grande · Edificio 37',[[631,684],[653,688],[653,726],[633,725]]],
    ['Morgadal Grande · Edificio 38',[[657,699],[684,700],[687,727],[657,730]]],
    ['Morgadal Grande · Edificio 39',[[700,731],[715,716],[733,738],[716,753]]],
    ['Morgadal Grande · Basamento al sur del Edificio 50',[[694,963],[717,971],[710,993],[688,984]]],
    ['Plaza Poniente de Morgadal Grande',[[143,139],[186,155],[260,189],[237,270],[128,236]],true],
    ['Plaza Sureste de Morgadal Grande',[[988,737],[1093,755],[1083,855],[1032,856],[1026,887],[944,867]],true],
    ['Morgadal Grande · Edificio 1 · Contorno superior',[[395,532],[460,538],[455,575],[392,572]]],
    ['Morgadal Grande · Edificio 3 · Contorno superior',[[538,410],[578,411],[576,477],[536,474]]],
    ['Morgadal Grande · Edificio 4 · Tramo escalonado',[[518,541],[532,541],[532,625],[519,628]]],
    ['Morgadal Grande · Edificio 5 · Contorno superior',[[359,647],[376,648],[371,716],[354,715]]],
    ['Morgadal Grande · Edificio 8 · Tramo escalonado',[[589,696],[623,698],[613,763],[584,762]]],
    ['Morgadal Grande · Edificio 16 · Contorno superior',[[284,173],[300,178],[264,290],[248,286]]],
    ['Morgadal Grande · Edificio 18 · Contorno superior',[[331,196],[361,204],[323,313],[296,304]]],
    ['Morgadal Grande · Edificio 20 · Contorno superior',[[108,165],[138,175],[119,216],[89,206]]],
    ['Morgadal Grande · Edificio 24 · Contorno superior',[[36,266],[57,274],[45,293],[27,287]]],
    ['Morgadal Grande · Edificio 17 · Contorno superior',[[123,302],[208,332],[201,348],[117,318]]],
    ['Morgadal Grande · Edificio 19 · Contorno superior',[[204,139],[254,156],[249,170],[199,153]]],
    ['Morgadal Grande · Edificio 27 · Contorno superior',[[639,751],[650,755],[645,766],[634,762]]],
    ['Morgadal Grande · Edificio 37 · Contorno superior',[[639,698],[645,698],[646,718],[640,717]]],
    ['Morgadal Grande · Edificio 38 · Contorno superior',[[664,706],[678,706],[680,719],[665,720]]],
    ['Morgadal Grande · Edificio 39 · Contorno superior',[[706,734],[717,725],[725,735],[713,745]]],
    ['Morgadal Grande · Edificio 40 · Contorno superior',[[734,748],[741,746],[753,790],[746,793]]],
    ['Morgadal Grande · Edificio 44 · Contorno superior',[[1003,716],[1111,734],[1108,744],[1000,728]]],
    ['Morgadal Grande · Edificio 45 · Contorno superior',[[1104,764],[1114,768],[1101,841],[1091,839]]],
    ['Morgadal Grande · Edificio 48 · Contorno superior',[[741,820],[751,820],[750,855],[738,855]]],
    ['Morgadal Grande · Edificio 42 · Contorno superior',[[444,237],[525,307],[517,313],[437,246]]],
    ['Morgadal Grande · Edificio 46 · Contorno superior',[[1045,865],[1092,876],[1089,890],[1042,880]]],
    ['Morgadal Grande · Edificio 47 · Contorno superior',[[1036,764],[1046,765],[1042,791],[1032,789]]],
    ['Morgadal Grande · Edificio 50 · Contorno superior',[[711,886],[746,888],[743,944],[707,944]]],
    ['Morgadal Grande · UH04/1',[[194,1001],[216,1002],[218,1022],[194,1023]],false,71]
  ];
  for(const [name,ring,underlay,reportPage] of morgadal){
    const center=ring.reduce(([x,y],[u,v])=>[x+u/ring.length,y+v/ring.length],[0,0]);
    add(name,{kind:'closed',center:fromMorgadal(center),polys:[ring.map(fromMorgadal)],underlay,
      region:true,approx:true,sector:'Morgadal Grande',source:reportPage?morgadalReport+'#page='+reportPage:morgadalPlan,
      note:'Contorno aproximado transferido de la figura 4. El plano conserva la distribución local; su encaje absoluto parte de la referencia geográfica publicada por Hernández Libreros y queda por confirmar.'});
  }
  for(const [code,position,areaOf,note] of [
    ['EP2',[533,1032],undefined,'Punto de excavación rotulado al sur de la Plaza Sur, al oriente de los basamentos escalonados.'],
    ['EP5',[714,907],'Morgadal Grande · Edificio 50','Punto de excavación rotulado en el lado poniente del Edificio 50.'],
    ['EP6',[202,1008],'Plataforma C-Sur','Sondeo señalado en el sector poniente de la plataforma. Sittón Moreno registra EP6 y EP6B como operaciones distintas. El emplazamiento relativo de los dos sondeos requiere una planta de excavación común.'],
    ['EP9A',[440,834],'Morgadal Grande · Edificio 10','Sondeo junto al Edificio 10 de la Plaza Sur. La memoria documenta EP9A y EP9B como operaciones distintas. La posición se leyó del símbolo junto al rótulo 9A.']
  ]){
    add('Morgadal Grande · '+code,{center:fromMorgadal(position),areaOf,region:true,kind:'closed',
      approx:true,sector:'Morgadal Grande',source:morgadalPlan,
      note:note+' El punto sigue el símbolo de la figura 4 en la misma escala que los basamentos. Falta verificar el perímetro excavado.'});
  }
  add('Morgadal Grande · EP10',{areaOf:'Plaza Sur',catalogOnly:true,kind:'closed',
    sector:'Morgadal Grande',source:morgadalReport+'#page=163',
    note:'Sondeo de la cuarta etapa en la Plaza Sur, registrado por separado de EP9B y de la excavación extensiva EE10. La memoria permite vincularlo con la plaza. Falta identificar el punto y su perímetro.'});
  add('Morgadal Grande · EP8',{catalogOnly:true,kind:'closed',sector:'Morgadal Grande',
    source:'https://www.iifilologicas.unam.mx/estmesoam/uploads/Vol%C3%BAmenes/Volumen%208/sitton-rituales-sistemas-enterramiento.pdf#page=13',
    note:'Sondeo incluido en el inventario de muestras analizadas. Falta asociar la clave con un punto legible de la planta.'});
  for(const number of [1,3,5,16,17,18,19,20,24,27,37,38,39,40,42,44,45,46,47,48,50]){
    const name='Morgadal Grande · Edificio '+number;
    add(name+' · Contorno superior',{areaOf:name,
      note:'Contorno interior visible en la figura 4 de Pascual Soto. Su encaje sobre el basamento es aproximado y su altura queda por comprobar.'});
  }
  const morgadalResidence='Morgadal Grande · UH04/1';
  const residenceAnchor=records.get(morgadalResidence).center;
  add(morgadalResidence,{kind:'house',polys:undefined,
    note:'Unidad habitacional vinculada a EP6B en la Plataforma C-Sur Poniente. El punto sitúa el sector aproximado de la excavación. La planta publicada documenta las unidades excavadas y el perímetro de la vivienda sigue pendiente.'});
  const ep6bUnits=[
    ['C2',-2,1],['G2',2,1],['D3',-1,0],['E3',0,0],
    ['F3',1,0],['E4',0,-1],['G4',2,-1],['D5',-1,-2]
  ];
  const ep6bPolys=ep6bUnits.map(([,east,north])=>rect(residenceAnchor[0]+east,residenceAnchor[1]+north,1,1));
  const ep6b='Morgadal Grande · EP6B';
  add(ep6b,{center:residenceAnchor,polys:ep6bPolys,underlay:true,kind:'closed',
    areaOf:morgadalResidence,region:true,approx:true,sector:'Morgadal Grande',source:morgadalReport+'#page=71',
    note:'Ocho unidades de un metro por lado en la planta de EP6B. Se situaron provisionalmente alrededor de la unidad E3. Su posición absoluta queda por cotejar.'});
  for(const [label,note] of [
    ['D5','Corte con seis estratos que documenta la secuencia de ocupación.'],
    ['E4','Corte con estratos y niveles de piedra y estuco documentados bajo la superficie.']
  ]){
    const index=ep6bUnits.findIndex(([key])=>key===label);
    const [,east,north]=ep6bUnits[index];
    add(ep6b+' · '+label,{center:[residenceAnchor[0]+east,residenceAnchor[1]+north],
      polys:[ep6bPolys[index]],areaOf:ep6b,kind:'closed',approx:true,region:true,
      sector:'Morgadal Grande',source:morgadalReport+'#page=76',
      note:note+' El trazo muestra la unidad donde se levantó el corte. Su encaje en la maqueta es aproximado.'});
  }
  // Excavation diagrams at 1.3×. Align north arrows and measured
  // scales to their parent structures using provisional center anchors.
  for(const [label,parent,page,origin,scale,rings] of [
    ['Edificio 20 · Retícula excavada','Edificio 20',48,[445,247],37,[
      [[333,92],[407,92],[407,169],[445,169],[445,92],[520,92],[520,169],[556,169],[556,208],[520,208],[520,287],[556,287],[556,325],[482,325],[482,364],[407,364],[407,402],[333,402]],
      [[258,92],[296,92],[296,131],[258,131]],[[146,169],[221,169],[221,209],[146,209]],
      [[258,169],[296,169],[296,209],[258,209]],[[258,325],[296,325],[296,364],[258,364]],
      [[556,247],[594,247],[594,364],[556,364]]
    ]],
    ['EP11 · Retícula del altar central','Altar de la Plaza Central',106,[521,273],89,[
      [[476,94],[565,94],[565,273],[655,273],[655,451],[387,451],[387,183],[476,183]]
    ]],
    ['EP11B · Retícula del altar norte','Altar de la Plaza Norte',121,[400,376],94,[
      [[119,182],[305,182],[305,136],[493,136],[493,276],[586,276],[586,369],[680,369],[680,650],[400,650],[400,556],[212,556],[212,463],[119,463]]
    ]]
  ]){
    const areaOf='Morgadal Grande · '+parent;
    const center=page===48?fromMorgadal([150,207]):records.get(areaOf).center;
    const polys=rings.map(ring=>ring.map(([x,y])=>[
      center[0]+(x-origin[0])/scale,center[1]-(y-origin[1])/scale
    ]));
    add('Morgadal Grande · '+label,{center,polys,areaOf,underlay:true,region:true,approx:true,
      kind:'closed',sector:'Morgadal Grande',source:morgadalReport+'#page='+page,
      note:'Área excavada según la retícula métrica de la memoria. '+(page===48?
        'La posición aproximada se ajustó al rótulo EP4 de la figura 4, frente al Edificio 20.':
        'La posición respecto al basamento es aproximada y se ajustó al centro de la estructura.')});
  }
  const morgadalEP4='Morgadal Grande · Edificio 20 · Retícula excavada';
  add('Morgadal Grande · EP4',{...records.get(morgadalEP4),aliasOf:morgadalEP4});
  add('Morgadal Grande · Subestructura 20',{areaOf:morgadalEP4,kind:'closed',
    sector:'Morgadal Grande · Plataforma Norte',source:morgadalReport+'#page=49',
    note:'Subestructura de arenisca registrada en el estrato VI de EP4, bajo los rellenos de nivelación. El dibujo documenta las secciones expuestas. La ficha centra la vista en la retícula aproximada donde se excavó; su perímetro sigue pendiente.'});
  const morgadalNumberedPlan='https://tesiunamdocumentos.dgb.unam.mx/ptb2010/noviembre/0664544/0664544_A1.pdf#page=34';
  // Image 3 (1.4× rendering) and Figure 4 use different schematic outlines.
  // Tie each group to neighboring buildings common to both drawings.
  const morgadalNumberedGroups=[
    [[242,337],[158,328],1.73,[
      [26,[[211,202],[257,218],[249,237],[204,221]]]
    ]],
    [[380,641],[404,857],1.73,[
      [11,[[336,628],[351,628],[351,648],[336,648]]],
      [12,[[336,650],[352,650],[353,677],[336,677]]],
      [13,[[384,676],[415,661],[423,677],[391,693]]],
      [14,[[432,624],[448,630],[457,625],[458,650],[450,666],[421,654]]],
      [22,[[262,617],[280,619],[275,651],[257,648]]],
      [23,[[330,593],[346,593],[347,622],[330,622]]],
      [49,[[355,680],[373,680],[373,693],[355,693]]],
      [36,[[333,729],[347,730],[346,747],[332,746]]],
      [35,[[348,749],[367,750],[366,758],[348,757]]],
      [34,[[369,752],[393,753],[391,763],[368,760]]],
      [33,[[434,690],[447,685],[462,717],[448,726]]],
      [30,[[421,692],[433,689],[449,724],[435,730]]],
      [31,[[456,677],[480,684],[474,700],[451,691]]]
    ]],
    [[582,600],[722,911],1.73,[
      [29,[[497,612],[556,625],[547,651],[489,632]]],
      [41,[[562,628],[582,628],[583,650],[560,646]]]
    ]]
  ];
  for(const [[sx,sy],[tx,ty],scale,features] of morgadalNumberedGroups){
    for(const [number,ring] of features){
      const polys=ring.map(([x,y])=>fromMorgadal([tx+(x-sx)*scale,ty+(y-sy)*scale]));
      const center=polys.reduce(([x,y],[u,v])=>[x+u/polys.length,y+v/polys.length],[0,0]);
      add('Morgadal Grande · Edificio '+number,{center,polys:[polys],region:true,kind:'closed',approx:true,
        sector:'Morgadal Grande',source:morgadalNumberedPlan,
        note:'Clave y contorno tomados de la imagen 3, basada en el plano del Proyecto El Tajín. El ajuste por edificios vecinos y la huella son aproximados.'});
    }
  }
  for(const number of [24,37,38,39]){
    add('Morgadal Grande · Edificio '+number,{source:morgadalNumberedPlan,
      note:'Clave interpretada al cotejar la imagen 3 con la huella ya trazada en la figura 4. Correspondencia y emplazamiento aproximados.'});
  }
  const morgadalTerraces=[
    [[380,641],[404,857],[
      ['Plataforma A Poniente · tramo visible en el plano',[[258,648],[286,648],[293,783],[290,803],[259,803]]],
      ['Plataforma A-Sur',[[314,708],[393,710],[412,723],[397,756],[313,755]]],
      ['Plataforma B-Sur',[[309,755],[397,756],[400,774],[310,768]]],
      ['Plataforma D-Sur',[[292,784],[412,794],[420,773],[429,775],[424,819],[288,802]]]
    ]],
    [[582,600],[722,911],[
      ['Plataforma A Oriente',[[480,510],[604,519],[592,700],[543,684],[554,649],[558,617],[500,607]]],
      ['Plataforma B Oriente',[[552,686],[591,702],[608,728],[570,741]]],
      ['Plataforma C Oriente',[[568,744],[607,728],[630,771],[585,795]]]
    ]],
    [[769,660],[1066,877],[
      ['Plataforma F Oriente',[[691,662],[790,674],[789,718],[703,706],[706,689],[691,687]]],
      ['Plataforma G Oriente',[[704,707],[789,721],[783,752],[698,739]]]
    ]]
  ];
  for(const [[sx,sy],[tx,ty],features] of morgadalTerraces){
    for(const [label,ring] of features){
      const poly=ring.map(([x,y])=>fromMorgadal([tx+(x-sx)*1.73,ty+(y-sy)*1.73]));
      const center=poly.reduce(([x,y],[u,v])=>[x+u/poly.length,y+v/poly.length],[0,0]);
      add('Morgadal Grande · '+label,{center,polys:[poly],underlay:true,region:true,kind:'closed',approx:true,
        sector:'Morgadal Grande',source:morgadalNumberedPlan,
        note:'Terraza rotulada en la imagen 3. Extensión interpretada en planta y encaje aproximado tomando como referencia los edificios vecinos. Desnivel sin verificar.'});
    }
  }
  // Additional traces from the 115 dpi reading of image 3, converted
  // to the coordinates of the southern control used above.
  for(const [label,ring,[sx,sy],[tx,ty],underlay,note] of [
    ['Plaza Sur · Tramo escalonado del poniente exterior',[[328,713],[352,711],[356,770],[329,772]],
      [380,641],[404,857],false,'Franja de peldaños exterior dibujada entre la Plataforma A Poniente y la Plaza Sur. Falta comprobar su arranque y el número de peldaños.'],
    ['Plaza Sur · Tramo escalonado del poniente interior',[[359,713],[379,712],[383,769],[360,771]],
      [380,641],[404,857],false,'Segunda franja de peldaños, contigua a los edificios pequeños que delimitan el lado occidental de la Plaza Sur. Queda por verificar cómo se conectaba con el tramo exterior.'],
    ['Edificio 32 (candidato)',[[454,798],[466,793],[481,829],[469,836],[459,816]],
      [380,641],[404,857],false,'Vestigio junto al rótulo 32 al poniente del Edificio 33. La clave es provisional porque el número aparece al margen del contorno.'],
    ['Plataforma E-Sur · Borde visible',[[475,933],[487,935],[490,908],[506,898],[505,908],[497,915],[491,960],[480,957]],
      [380,641],[404,857],true,'Segmento del escalón exterior de D-Sur que la lámina rotula E Sur. El borde se interrumpe hacia el sur.'],
    ['Plataforma C-Sur · Borde de contención',[[332,780],[338,780],[337,895],[468,905],[475,868],[481,869],[473,913],[331,901]],
      [380,641],[404,857],true,'Borde en ángulo que la imagen 3 dibuja alrededor del nivel C-Sur, entre B-Sur y D-Sur. El límite en planta se distingue del perímetro general de la plataforma. Falta verificar si conserva un muro y medir su altura.'],
    ['Plataforma D Oriente · Borde inferior',[[683,922],[710,912],[726,901],[724,919],[687,936]],
      [582,600],[722,911],true,'Segmento del escalón al sur de la Plataforma C Oriente, junto al rótulo D Oriente.'],
    ['Plataforma E Oriente · Borde poniente',[[739,630],[806,639],[816,643],[797,737],[790,748],[786,742],[793,730],[807,650],[738,639]],
      [769,660],[1066,877],true,'Borde en ángulo que separa el sector del Edificio 47 del nivel rotulado D Oriente en la imagen 3. Falta comprobar la continuidad del borde y si conserva mampostería.'],
    ['Escalón entre E y F Oriente',[[788,751],[903,769],[900,785],[787,771]],
      [769,660],[1066,877],true,'Franja del cambio de nivel al pie del Edificio 46. La imagen 3 permite distinguirla del segundo escalón, entre F y G.'],
    ['Escalón entre F y G Oriente',[[800,802],[906,819],[904,828],[802,813],[798,851],[793,850]],
      [769,660],[1066,877],true,'Borde inferior del nivel F, con un quiebre en el extremo poniente. La imagen 3 deja abierto el extremo sur del trazo.']
  ]){
    const polygon=ring.map(([x,y])=>fromMorgadal([tx+(x*.875-sx)*1.73,ty+(y*.875-sy)*1.73]));
    const center=polygon.reduce(([e,n],[x,y])=>[e+x/polygon.length,n+y/polygon.length],[0,0]);
    add('Morgadal Grande · '+label,{center,polys:[polygon],underlay,region:true,kind:'closed',approx:true,
      sector:'Morgadal Grande',source:morgadalNumberedPlan,
      note:note+' El encaje es aproximado y el alzado sigue por verificar.'});
  }
  // Register each stair to its own basement center. The two drawings
  // depict the same buildings with slightly different outlines.
  for(const [number,anchor,ring] of [
    [1,[452,530],[[436,534],[470,538],[469,551],[435,547]]],
    [3,[540,465],[[511,446],[524,446],[524,472],[511,472]]],
    [9,[455,685],[[426,665],[486,663],[486,677],[426,679]]],
    [13,[463,774],[[440,773],[469,759],[476,767],[445,783]]],
    [16,[351,312],[[351,293],[361,297],[343,347],[333,344]]],
    [18,[375,331],[[392,299],[405,304],[382,368],[370,362]]],
    [19,[318,273],[[307,266],[337,277],[333,286],[303,275]]],
    [20,[245,289],[[243,274],[260,279],[250,307],[233,302]]],
    [42,[489,348],[[463,314],[521,367],[511,378],[452,325]]]
  ]){
    const parent='Morgadal Grande · Edificio '+number;
    const [e,n]=records.get(parent).center;
    const polygon=ring.map(([x,y])=>[e+(x-anchor[0])*.327,n-(y-anchor[1])*.327]);
    const center=polygon.reduce(([east,north],[x,y])=>[
      east+x/polygon.length,north+y/polygon.length
    ],[0,0]);
    add(parent+' · Escalinata',{center,polys:[polygon],areaOf:parent,approx:true,
      region:true,kind:'closed',sector:'Morgadal Grande',source:morgadalNumberedPlan,
      note:'Tramo con peldaños dibujado en la imagen 3. La proyección es aproximada y se ajustó a la huella del basamento. Altura, ancho real y número de peldaños por verificar.'});
  }
  const eastPlatform=records.get('Plataforma Oriente');
  const morgadalBuilding9='Morgadal Grande · Edificio 9';
  const [building9East,building9North]=records.get(morgadalBuilding9).center;
  for(const [side,ring] of [
    ['poniente',[[425,680],[452,679],[454,692],[426,694]]],
    ['oriente',[[458,678],[485,677],[489,690],[459,692]]]
  ]){
    const poly=ring.map(([x,y])=>[building9East+(x-455)*.327,building9North-(y-685)*.327]);
    const center=poly.reduce(([e,n],[x,y])=>[e+x/4,n+y/4],[0,0]);
    add(morgadalBuilding9+' · Recinto '+side,{center,polys:[poly],areaOf:morgadalBuilding9,
      region:true,kind:'closed',approx:true,sector:'Morgadal Grande',source:morgadalNumberedPlan,
      note:'Uno de los dos rectángulos contiguos que la imagen 3 dibuja junto al tramo escalonado. Su posición relativa es legible en la planta. El encaje, la altura y la función quedan por verificar.'});
  }
  add('Morgadal Grande · Plataforma E Oriente',{...eastPlatform,aliasOf:'Plataforma Oriente',source:morgadalNumberedPlan,
    note:'Rótulo del nivel donde el plano sitúa los edificios 44 a 47. La huella general de Plataforma Oriente ya representaba este sector; el límite entre niveles sigue por confirmar.'});
  for(const [label,point,note] of [
    ['Barrio de los Alfareros',[275,491],'Sector señalado al poniente de la Plaza Central. El rótulo orienta la búsqueda; falta delimitar el barrio y distinguir sus construcciones individuales.'],
    ['Plataforma E-Sur',[429,832],'Nivel al exterior de D-Sur. El dibujo deja abiertos sus límites.'],
    ['Plataforma D Oriente',[630,814],'Referencia al escalón inferior junto a la Plataforma C Oriente. La lámina repite D Oriente al oeste de E Oriente; la correspondencia entre ambos rótulos queda pendiente.']
  ]){
    const [x,y]=point;
    const south=label!=='Plataforma D Oriente';
    const [sx,sy]=south?[380,641]:[582,600];
    const [tx,ty]=south?[404,857]:[722,911];
    add('Morgadal Grande · '+label,{center:fromMorgadal([tx+(x-sx)*1.73,ty+(y-sy)*1.73]),
      region:true,kind:'closed',approx:true,sector:'Morgadal Grande',source:morgadalNumberedPlan,note});
  }
  add('Morgadal Grande · Edificio 25 (candidato poniente)',{source:morgadalNumberedPlan,
    note:'Huella junto a la Plaza Poniente rotulada 25 en la imagen 3. El mismo número aparece en el escalón oriental; falta resolver la clave.'});
  add('Morgadal Grande · Edificio 25 (candidato oriente)',{
    center:fromMorgadal([838,1248]),polys:[[[834,1239],[847,1245],[842,1257],[829,1251]].map(fromMorgadal)],
    region:true,kind:'closed',approx:true,sector:'Morgadal Grande',source:morgadalNumberedPlan,
    note:'Basamento pequeño contiguo al Edificio 21. La imagen 3 repite la clave 25 en el poniente. Correspondencia y huella aproximadas.'});
  const building21=[[839,1199],[866,1212],[856,1234],[827,1220]];
  add('Morgadal Grande · Edificio 21',{center:fromMorgadal([847,1217]),polys:[building21.map(fromMorgadal)],
    region:true,kind:'closed',approx:true,sector:'Morgadal Grande',source:morgadalNumberedPlan,
    note:'Basamento al este de los escalones de la Plataforma C Oriente. Clave de la imagen 3 y huella cotejada con la figura 4. Encaje aproximado.'});
  for(const [label,anchor,ring] of [
    ['Edificio 2',[391,516],[[390,502],[396,503],[393,529],[387,528]]],
    ['Edificio 4',[527,552],[[524,523],[531,523],[529,582],[521,582]]],
    ['Edificio 6',[525,634],[[522,622],[530,623],[527,644],[519,643]]],
    ['Edificio 7',[555,596],[[549,591],[559,592],[558,600],[548,599]]],
    ['Edificio 8',[567,652],[[569,622],[576,623],[569,678],[562,680]]],
    ['Edificio 21',[740,896],[[737,890],[747,895],[743,902],[733,897]]],
    ['Edificio 22',[306,724],[[305,714],[312,715],[309,733],[302,732]]],
    ['Edificio 25 (candidato oriente)',[732,911],[[731,907],[736,910],[733,914],[728,911]]],
    ['Edificio 11',[388,725],[[386,718],[391,718],[391,732],[387,733]]],
    ['Edificio 12',[393,756],[[389,747],[395,746],[397,765],[391,765]]],
    ['Edificio 23',[386,697],[[383,690],[389,689],[390,701],[384,702]]],
    ['Edificio 25 (candidato poniente)',[180,184],[[167,175],[195,185],[191,194],[164,184]]],
    ['Edificio 26',[264,251],[[246,240],[286,254],[283,262],[242,249]]],
    ['Edificio 29',[601,727],[[587,715],[621,728],[617,736],[584,723]]],
    ['Edificio 30',[474,809],[[471,792],[477,790],[490,819],[483,821]]],
    ['Edificio 31',[532,787],[[525,779],[541,785],[538,792],[521,786]]],
    ['Edificio 33',[490,803],[[484,791],[490,789],[501,811],[495,814]]],
    ['Edificio 34',[432,861],[[419,857],[444,860],[442,865],[418,863]]],
    ['Edificio 35',[406,859],[[400,857],[413,857],[412,862],[399,862]]],
    ['Edificio 36',[387,841],[[384,835],[392,837],[391,847],[382,845]]],
    ['Edificio 41',[652,726],[[649,721],[657,722],[655,731],[647,730]]],
    ['Edificio 49',[414,784],[[409,781],[421,781],[421,787],[409,787]]]
  ]){
    const parent='Morgadal Grande · '+label;
    const [east,north]=records.get(parent).center;
    const [sx,sy]=anchor;
    const poly=ring.map(([x,y])=>[east+(x-sx)*.327,north-(y-sy)*.327]);
    add(parent+' · Contorno superior',{center:[east,north],polys:[poly],areaOf:parent,
      region:true,kind:'closed',approx:true,sector:'Morgadal Grande',source:morgadalNumberedPlan,
      note:'Línea interior leída en la imagen 3 y centrada sobre el basamento correspondiente. El encaje y la altura quedan por verificar.'+
        (label.startsWith('Edificio 25')?' La clave 25 aparece en dos lugares de la lámina.':'')});
  }
  // The excavation grid on p. 84 is at roughly 37 px/m. Register the
  // drawn areas locally to 10 and 14, whose outlines come from other plates.
  for(const [name,[sx,sy],target,ring,note] of [
    ['Morgadal Grande · Pavimento excavado del Edificio 10',[385,277],[428,852],
      [[370,106],[442,106],[442,289],[407,290],[407,429],[371,429],[371,289],[334,289],[334,215],[371,215]],
      'Sector de EP9B con mampostería dibujada en el levantamiento, junto al firme de piedra de la Plaza Sur.'],
    ['Morgadal Grande · Sector excavado del Edificio 14',[544,546],[511,868],
      [[443,365],[727,365],[727,616],[696,616],[696,728],[440,728],[405,678],[405,439],[443,439]],
      'Sector de EE10 con los restos superficiales levantados en la parte alta del Edificio 14.']
  ]){
    const poly=ring.map(([x,y])=>fromMorgadal([target[0]+(x-sx)/(37*.216),target[1]+(y-sy)/(37*.216)]));
    add(name,{center:fromMorgadal(target),polys:[poly],kind:'closed',region:true,approx:true,
      sector:'Morgadal Grande',source:morgadalReport+'#page=84',
      note:note+' Se representa el área dibujada, con encaje aproximado respecto al edificio y sin asignar alzado.'});
  }
  // Trace discrete concentrations within the two locally registered
  // excavation areas on the p. 84 plan.
  for(const [label,parent,origin,target,ring] of [
    ['EP9B · Alineación norte de mampostería','Pavimento excavado del Edificio 10',[385,277],[428,852],
      [[372,106],[439,106],[441,141],[408,146],[405,255],[383,271],[343,259],[346,223],[370,181]]],
    ['EP9B · Alineación central de mampostería','Pavimento excavado del Edificio 10',[385,277],[428,852],
      [[371,292],[404,273],[441,269],[442,328],[425,358],[411,373],[406,417],[371,424]]],
    ['EE10 · Alineación poniente de piedra','Sector excavado del Edificio 14',[544,546],[511,868],
      [[414,439],[455,437],[478,471],[463,519],[449,566],[454,605],[429,627],[406,598],[408,518]]]
  ]){
    const parentName='Morgadal Grande · '+parent;
    const polygon=ring.map(([x,y])=>fromMorgadal([
      target[0]+(x-origin[0])/(37*.216),target[1]+(y-origin[1])/(37*.216)
    ]));
    const center=polygon.reduce(([e,n],[x,y])=>[e+x/polygon.length,n+y/polygon.length],[0,0]);
    add('Morgadal Grande · '+label,{center,polys:[polygon],areaOf:parentName,approx:true,
      region:true,kind:'closed',sector:'Morgadal Grande',source:morgadalReport+'#page=84',
      note:'Agrupación de piedras delimitada de forma esquemática a partir de la planta de excavación. Su encaje es aproximado. La continuidad, la fase y la altura del vestigio siguen por verificar.'});
  }
  for(const [code,label] of [
    ['EP9B','Pavimento excavado del Edificio 10'],['EE10','Sector excavado del Edificio 14']
  ]){
    const name='Morgadal Grande · '+label;
    add('Morgadal Grande · '+code,{...records.get(name),aliasOf:name});
  }
  const morgadalCourts=[
    ['Juego de Pelota 1',[[350,493],[359,494],[351,566],[341,566]],'Corredor aproximado entre los edificios 1 y 2.'],
    ['Juego de Pelota 2',[[564,678],[585,682],[567,748],[552,743]],'Corredor aproximado entre los edificios 6 y 8, al sur del 7.'],
    ['Posible Juego de Pelota 3',[[310,176],[323,181],[289,308],[275,304]],'Corredor propuesto entre los edificios 16 y 18 de la Plataforma Norte. La identificación como cancha es una hipótesis publicada.']
  ];
  for(const [name,ring,note] of morgadalCourts){
    const center=ring.reduce(([x,y],[u,v])=>[x+u/ring.length,y+v/ring.length],[0,0]);
    add('Morgadal Grande · '+name,{center:fromMorgadal(center),polys:[ring.map(fromMorgadal)],region:true,
      kind:'closed',approx:true,sector:'Morgadal Grande',source:librerosStudy,
      note:note+' Ajuste a la figura 4 de Pascual Soto; sus límites completos requieren verificación.'});
  }
  // EP6B records phases in section. Each entry links to the excavated
  // area while the boundaries of the successive buildings remain open.
  for(const [name,page,kind,note] of [
    ['Templo Azul',66,'closed','Fase asociada al estrato II. La memoria relaciona la última reforma de UH04/1 con una ocupación doméstica posterior.'],
    ['Templo Rojo',67,'closed','Fase asociada al estrato III. Se documentaron restos de un cuarto con muros de bajareque, enlucido rojo y un firme de piedra.'],
    ['Templo Negro',68,'closed','Fase asociada al estrato V. Se reconoció por fragmentos de estuco negro y mortero de cal en el derrumbe.'],
    ['Casa Roja',68,'house','Vivienda documentada por el derrumbe del estrato VI y la superficie de ocupación junto al estrato VII.'],
    ['Morgadal Grande · Aposento temprano de EP6B',65,'house','Aposento excavado parcialmente a más de dos metros de profundidad, con acceso oriental, piso de tierra compactada y una hilada de arenisca. Su asignación a la fase Arroyo Grande es provisional.']
  ]){
    add(name,{areaOf:ep6b,kind,sector:'Morgadal Grande · Plataforma C-Sur Poniente',
      source:morgadalReport+'#page='+page,
      note:note+' La ficha enlaza al sector excavado. El emplazamiento individual y el perímetro de esta fase siguen pendientes.'});
  }
  const lidarStudy='https://www.academia.edu/7830900/Conferencia_Identificaci%C3%B3n_y_An%C3%A1lisis_de_las_Unidades_Habitacionales_de_%C3%89lite_de_El_Taj%C3%ADn_Ver_a_trav%C3%A9s_de_LiDAR_y_el_SIG';
  // Direction and distance in the 2014 summaries give references for
  // the hills as a whole. They do not locate their components.
  const [columnsX,columnsY]=sites.find(site=>site.name==='Conjunto de las Columnas').center;
  const [arroyoX,arroyoY]=sites.find(site=>site.name==='Plaza del Arroyo').center;
  const southeastOffset=355/Math.sqrt(2);
  const habitationHills=[
    [1,[columnsX-224,columnsY],'224 m al poniente del Conjunto de las Columnas.',[
      ['Conjunto de la cota 183','Tres estructuras, dos sobre basamentos.'],
      ['Conjunto de la cota 172','Tres estructuras. Dos comparten un basamento rectangular.'],
      ['Conjunto del patio hundido','Dos estructuras sobre un basamento conforman el patio. El estudio relaciona con el conjunto una tercera estructura a la cota 170.'],
      ['Estructura aislada de la cota 163','Construcción menor aislada.']]],
    [2,[arroyoX+128,arroyoY],'128 m al este de la Plaza del Arroyo. El resumen reporta 55 estructuras y cuatro espacios de cultivo.',[
      ['Conjunto de la cota 165','Cinco estructuras, entre ellas una asociada a un basamento en L.'],
      ['Conjunto de las cotas 142 a 160','Grupo de 45 estructuras que incluye dos plazas y un juego de pelota.'],
      ['Terrazas y vestigios de las cotas 126 a 130','Terrazas y construcciones menores aisladas según el resumen.']]],
    [3,[arroyoX+128+423,arroyoY],'423 m al este del Cerro Habitacional 2. El resumen reporta 19 estructuras.',[
      ['Conjunto de la cota 151','Dos estructuras sobre un basamento.'],
      ['Conjunto de las cotas 165,5 y 166','Cuatro estructuras en dos niveles, con terrazas al noreste.'],
      ['Conjunto de la cota 161','Dos estructuras, una sobre un basamento en L.'],
      ['Vestigios aislados','Construcciones descritas en las cotas 142, 143, 152 y 158.']]],
    [4,[arroyoX+southeastOffset,arroyoY+southeastOffset],'355 m al sureste de la Plaza del Arroyo. El resumen reporta 25 estructuras.',[
      ['Conjunto de la cota 152','Dos estructuras sobre un basamento.'],
      ['Conjunto de la cota 152,5','Grupo de 14 estructuras que incluye una cancha.'],
      ['Conjunto de la cota 150','Tres estructuras menores.'],
      ['Basamento y terrazas de la cota 135','Estructura sobre basamento asociada a terrazas.'],
      ['Estructura aislada de la cota 132','Construcción aislada sobre un basamento.']]]
  ];
  for(const [number,center,description,components] of habitationHills){
    const name='Cerro Habitacional '+number;
    add(name,{center:territoryFromCore(center),kind:'closed',approx:true,source:lidarStudy,
      note:'Marcador orientativo del conjunto. '+description+' Los límites y las huellas individuales requieren la cartografía del levantamiento.'});
    for(const [label,note] of components){
      add(name+' · '+label,{areaOf:name,sector:name,source:lidarStudy,note});
    }
  }
  for(const [hill,label,parent,note] of [
    [1,'Patio hundido de la cota 171','Conjunto del patio hundido','Patio formado entre dos estructuras sobre un basamento común.'],
    [1,'Estructura de la cota 170','Conjunto del patio hundido','Tercera estructura relacionada con el conjunto del patio hundido.'],
    [2,'Cancha de las cotas 142 a 160','Conjunto de las cotas 142 a 160','Cancha registrada dentro del grupo que también contiene dos plazas ceremoniales.'],
    [2,'Dos terrazas de las cotas 142 a 160','Conjunto de las cotas 142 a 160','Par de terrazas registrado junto al grupo de 45 estructuras.'],
    [2,'Dos terrazas de las cotas 126 a 130','Terrazas y vestigios de las cotas 126 a 130','Par de terrazas en el nivel bajo, junto a estructuras menores aisladas.'],
    [3,'Terrazas del noreste','Conjunto de las cotas 165,5 y 166','Área de terrazas al noreste de las cuatro estructuras de los dos niveles.'],
    [4,'Cancha de la cota 152,5','Conjunto de la cota 152,5','Juego de pelota registrado dentro del grupo de 14 estructuras.']
  ]){
    const sector='Cerro Habitacional '+hill;
    add(sector+' · '+label,{areaOf:sector+' · '+parent,catalogOnly:true,kind:'closed',
      sector,source:lidarStudy,note:note+' La cota y la relación espacial proceden de la prospección remota de 2014. Falta cotejar su huella.'});
  }

  const krotserExcavation='https://revistas.inah.gob.mx/index.php/anales/article/download/7416/8259#page=21';
  const nichesCenter=territoryFromCore(sites.find(site=>site.name==='Pirámide de los Nichos').center);
  // Historic local grid: register station 164 provisionally to the summit.
  // The transformed E3 lies close to the published target at the corner of 15.
  const fromKrotserGrid=([east,north])=>[nichesCenter[0]+east-136665.02,nichesCenter[1]+north-84037.07];
  const aljibeCenter=fromKrotserGrid([136456,83701]);
  const aljibe='Aljibe del Cerro del Oeste · EP20';
  const aljibeReport=krotserExcavation.replace('#page=21','#page=15');
  add(aljibe,{center:aljibeCenter,
    polys:[rect(...aljibeCenter,8,10)],kind:'closed',approx:true,sector:'Cerro del Oeste',source:krotserExcavation,
    note:'Depósito excavado por medio de la cala EP20. El informe describe una depresión de unos 10 m de norte a sur por 8 m de este a oeste. Se representa su extensión aproximada alrededor del centro de la cala.'});
  add('EP20 · Fondo de estuco del aljibe',{center:aljibeCenter,polys:[rect(...aljibeCenter,1,1.5)],
    areaOf:aljibe,kind:'closed',approx:true,sector:'Cerro del Oeste',source:aljibeReport,
    note:'Cala de 1 × 1.50 m abierta en el centro del aljibe. A 2.08 m de profundidad se registró el fondo de estuco y mezcla. El rectángulo muestra el área excavada. La orientación de la cala y su encaje sobre la cuadrícula histórica son aproximados.'});
  add('Vestigios de viviendas alrededor del aljibe',{areaOf:aljibe,catalogOnly:true,
    kind:'house',sector:'Cerro del Oeste',source:aljibeReport,
    note:'El informe registra restos de construcciones de piedra labrada y bloques de estuco alrededor de la depresión. Falta determinar cuántas viviendas había y delimitar cada huella.'});
  for(const [label,coordinates,note] of [
    ['Terraza habitacional · EP5',[136898,83400],'Terraza con vestigios domésticos al sureste de la entrada histórica.'],
    ['Terraza habitacional · EP7',[136460,83675],'Terraza alta en la ladera oriental del Cerro del Oeste.'],
    ['Terraza habitacional · E2',[136538,83788],'Sector residencial del Cerro del Oeste con tres pisos de estuco superpuestos, relacionados con los hallazgos de EP2B y EP3B.'],
    ['Piso de estuco · EP2B',[136528,83781],'Piso excavado a unos 85 cm bajo la superficie en la misma terraza que E2 y EP3B.'],
    ['Piso y fogón · EP3B',[136539,83784],'Piso de estuco a unos 55 cm y evidencia de un fogón en un nivel inferior. Comparte terraza con E2 y EP2B.'],
    ['Montículo habitacional · EP18',[136284,83718],'Montículo alargado junto a un patio en el Cerro del Oeste. La cala documentó dos pisos de estuco y residuos quemados.'],
    ['Patio del Cerro del Oeste · EP22',[136303,83724],'Cala en el patio vecino al montículo de EP18. El informe documenta un piso a unos 80 cm bajo la superficie.']
  ]){
    add(label,{center:fromKrotserGrid(coordinates),kind:'closed',approx:true,sector:'Exploraciones de Krotser de 1969–1970',
      source:krotserExcavation,note:note+' El marcador señala la excavación en la cuadrícula histórica. La extensión de los restos y su relación con las huellas vecinas quedan pendientes.'});
  }
  const ep7Terrace='Terraza habitacional · EP7';
  add('EP7 · Piso de piedra',{center:records.get(ep7Terrace).center,areaOf:ep7Terrace,
    kind:'closed',approx:true,sector:'Cerro del Oeste',source:krotserExcavation.replace('#page=21','#page=12'),
    note:'La excavación de Berta I. Aguayo registró un piso de piedra a 65 cm bajo el datum, sobre una capa estéril. El punto indica la posición aproximada de la cala. Falta delimitar el piso.'});

  // Remaining excavation references from the 1969–1970 table, east/north.
  for(const [code,east,north,areaOf] of [
    ['E1',136392,83924],['EP1',136430,83904],
    ['EP2',136535,83776,'Terraza habitacional · E2'],['EP3',136544,83789,'Terraza habitacional · E2'],
    ['EP4',136535,83703],['EP6',136467,83667],['EP8',136664,83919],['EP9',136780,83922],
    ['EP10',136697,83917],['EP11',136713,83906],['EP12',136728,83892],['EP13',136709,83859],
    ['EP14',136590,82614],['EP14B',136600,82613],
    ['EP16',136757,81952,'Tajín Congregación'],['EP17',136763,81952,'Tajín Congregación'],
    ['EP19',136727,81947,'Tajín Congregación']
  ]){
    add('Krotser · '+code,{center:fromKrotserGrid([east,north]),approx:true,kind:'closed',areaOf,
      sector:'Exploraciones de Krotser de 1969–1970',source:krotserExcavation,
      note:'Punto de excavación publicado en la tabla de la página 197. Ubicación aproximada al transferir la cuadrícula histórica. El perímetro y su relación con estructuras específicas siguen por comprobar.'});
  }

  const ep15='EP15 · Fogón junto al arroyo';
  const ep15Center=fromKrotserGrid([136346,83639]);
  const ep15Report=krotserExcavation.replace('#page=21','#page=16');
  add(ep15,{center:ep15Center,polys:[rect(...ep15Center,1,1.4)],kind:'closed',approx:true,
    sector:'Cerro del Oeste',source:ep15Report,
    note:'Cala de 1 × 1.40 m en la pared suroeste de un pozo moderno junto al arroyo. Al nivel del agua se registraron ceniza, carbón y cerámica quemada, interpretados como un fogón. El rectángulo representa el área excavada. Su posición y orientación son aproximadas y falta delimitar el fogón.'});
  add('Krotser · EP15',{...records.get(ep15),aliasOf:ep15});

  const building15Corner=fromKrotserGrid([136767,84003]);
  const [cornerE,cornerN]=building15Corner;
  add('Edificio 15 · Pavimento de lajas en E3',{center:building15Corner,
    polys:[[[0,0],[7,0],[7,1],[-1,1],[-1,-5],[0,-5]].map(([x,y])=>[cornerE+x,cornerN+y])],
    kind:'closed',approx:true,sector:'Exploraciones de Krotser de 1969–1970',source:krotserExcavation,
    note:'Tramo pavimentado hallado en la zanja en L de la esquina noroeste del Edificio 15. El contorno representa la extensión aproximada excavada. Queda por comprobar la continuidad del pavimento.'});
  add('Montículo bajo · EP21',{center:fromKrotserGrid([136810,83702]),kind:'closed',approx:true,
    sector:'Exploraciones de Krotser de 1969–1970',source:krotserExcavation,
    note:'Cala en un montículo al este del antiguo camino a los Nichos. El informe describe un pavimento de lajas bajo la superficie. Ubicación aproximada de la cala. Falta delimitar el montículo.'});
  const e4Center=fromKrotserGrid([136918,84271]);
  add('Vestigio de nicho · E4',{center:e4Center,polys:[rect(...e4Center,2,1.8)],kind:'closed',approx:true,
    sector:'Cuadrángulo de los Nichos',source:krotserExcavation.replace('#page=21','#page=19'),
    note:'Detrás del muro en greca, cerca de la esquina sureste de un montículo, se documentó un nicho con cornisa. Los excavadores fotografiaron el vestigio y rellenaron la cala. El rectángulo muestra los 2 × 1.80 m de la excavación. Su posición, orientación y atribución a E4 son aproximadas. Falta delimitar el montículo.'});
  const krotserArticle='https://www.revistas.inah.gob.mx/index.php/anales/article/view/7416';
  const terraceE2='Terraza habitacional · E2';
  const [e2East,e2North]=records.get(terraceE2).center;
  for(const [section,offset,note] of [
    ['A',1.25,'Mitad oriental de la cala E2. Entre los hallazgos se registraron tres pisos de estuco superpuestos.'],
    ['B',-1.25,'Mitad occidental de la cala E2. El perfil registra tres pisos y una alineación de piedras sobre el piso más reciente.']
  ]){
    const center=[e2East+offset,e2North];
    add('E2 · Sección '+section,{center,polys:[rect(...center,2.5,2)],areaOf:terraceE2,
      approx:true,kind:'closed',sector:'Cerro del Oeste',source:krotserExcavation.replace('#page=21','#page=8'),
      note:note+' La cala completa mide 5 m de este a oeste por 2 m de ancho. El encaje sobre la retícula histórica es aproximado y queda por delimitar la extensión de los pisos.'});
  }
  for(const label of ['Piso de estuco · EP2B','Piso y fogón · EP3B']){
    add(label,{areaOf:terraceE2,source:krotserExcavation.replace('#page=21','#page=7')});
  }
  const ep18Patio='Patio del Cerro del Oeste · EP22';
  const ep18Group='Conjunto de patio de EP18 y EP22';
  add(ep18Group,{center:records.get(ep18Patio).center,approx:true,kind:'closed',
    sector:'Cerro del Oeste',source:krotserExcavation.replace('#page=21','#page=10'),
    note:'Krotser describe un patio con montículos y terrazas sobre un espolón occidental. El punto corresponde a la cala EP22 como referencia del conjunto. Su perímetro queda por cotejar.'});
  add(ep18Patio,{areaOf:ep18Group,source:krotserExcavation.replace('#page=21','#page=11'),
    note:'Cala abierta en el patio, al pie del lado poniente del montículo alto y a unos 21 m de EP18. Registró el piso del patio a unos 80 cm de profundidad. Falta delimitar su extensión.'});
  for(const [label,note] of [
    ['Montículo alto al oriente','Montículo revestido con piedra en el lado oriental del patio.'],
    ['Montículo alargado al norte','Montículo bajo y alargado que cierra el lado norte del patio.'],
    ['Juego de pelota al oriente','Cancha citada entre las construcciones al este del montículo alto. Su correspondencia con las canchas dibujadas queda pendiente.']
  ]){
    add(ep18Group+' · '+label,{areaOf:ep18Group,catalogOnly:true,kind:'closed',sector:'Cerro del Oeste',
      source:krotserExcavation.replace('#page=21','#page=10'),note:note+' Falta identificar su huella individual.'});
  }
  add('Montículo habitacional · EP18',{kind:'house',source:krotserArticle,
    note:'El reconocimiento sitúa aquí una vivienda alargada del grupo de patio del Cerro del Oeste. La excavación documentó dos pisos de estuco. El marcador aproxima el centro del montículo; su perímetro sigue pendiente.'});
  for(const [name,parent,width,length,note] of [
    ['EP18 · Huella excavada','Montículo habitacional · EP18',1,1.5,
      'Cala de 1 m este–oeste por 1.50 m norte–sur, abierta en el centro del montículo residencial.'],
    ['EP21 · Pavimento de lajas','Montículo bajo · EP21',2,2,
      'El informe documenta lajas a unos 60 cm bajo la superficie de un basamento alargado. La huella indica el área de la cala de 2 × 2 m.']
  ]){
    const {center}=records.get(parent);
    add(name,{center,polys:[rect(...center,width,length)],areaOf:parent,
      kind:'closed',approx:true,sector:'Exploraciones de Krotser de 1969–1970',source:krotserArticle,
      note:note+' Emplazamiento aproximado de la cala. La extensión completa del vestigio sigue por comprobar.'});
  }
  const congregationReport=krotserExcavation.replace('#page=21','#page=15');
  for(const code of ['EP16','EP17']){
    add('Krotser · '+code,{sector:'Tajín Congregación',source:congregationReport,
      note:'Una de las dos calas de prueba abiertas en terreno llano. Se recuperó poca cerámica en los primeros 50 cm y pronto se alcanzó la roca estéril. El punto señala la ubicación aproximada transferida de la cuadrícula histórica.'});
  }
  const ep19Mound='Tajín Congregación · Montículo excavado en EP19';
  add(ep19Mound,{...records.get('Krotser · EP19'),sector:'Tajín Congregación',source:congregationReport,
    note:'Montículo del grupo señalado por José García Payón. La excavación distinguió cinco capas y llegó a 3.20 m bajo el datum. El punto ubica aproximadamente la cala a partir de la cuadrícula histórica. El perímetro y la correspondencia con los edificios numerados en la figura 9 de Jiménez Lara quedan pendientes.'});
  add('Krotser · EP19',{...records.get(ep19Mound),aliasOf:ep19Mound});

  const krotserFigure='https://ciesas.repositorioinstitucional.mx/jspui/bitstream/1015/1489/1/TE%20H.G.%202022%20Metztli%20Sarai%20Hernandez%20Garcia.pdf#page=143';
  // Fit figure 3.4 to eight known footprints in the core. The simplified
  // historical drawing has local distortion and the fit extrapolates outside it.
  const fromKrotserFigure=([x,y])=>[2.02483*x+.04333*y-867.565,.08936*x+2.20264*y-541.042];
  const krotserOutskirts=[
    ['Poniente, frente al núcleo norte',[
      [[456,395],[464,394],[465,402],[457,403]],[[454,404],[461,403],[462,410],[455,411]],
      [[472,399],[480,398],[481,405],[473,406]],[[475,411],[480,410],[481,419],[475,419]],
      [[480,391],[488,391],[488,397],[480,397]],[[483,407],[489,406],[490,413],[483,414]],
      [[488,396],[494,394],[495,401],[489,403]],[[495,391],[502,391],[502,397],[495,398]],
      [[486,418],[492,418],[492,425],[486,425]],[[487,427],[492,427],[492,433],[487,433]],
      [[486,433],[491,433],[491,439],[486,439]],[[470,412],[474,412],[475,418],[471,419]]
    ]],
    ['Poniente, frente al núcleo central',[
      [[449,469],[469,472],[468,482],[448,479]],[[447,483],[454,484],[453,498],[446,497]],
      [[455,494],[465,495],[465,501],[455,500]],[[466,481],[475,482],[474,496],[466,496]],
      [[475,499],[484,497],[488,519],[478,522]],[[493,462],[502,462],[499,479],[491,478]]
    ]],
    ['Borde oriental del arroyo, al sur de la Gran Greca',[
      [[731,434],[738,436],[727,460],[720,457]],
      [[706,463],[722,464],[722,470],[706,469]]
    ]],
    ['Suroeste del arroyo occidental',[
      [[470,547],[477,547],[477,555],[470,555]],
      [[478,547],[487,547],[487,553],[478,553]],
      [[483,555],[489,555],[489,566],[483,566]],
      [[495,553],[502,553],[501,566],[495,566]],
      [[453,565],[457,560],[466,567],[462,574]],
      [[443,572],[449,567],[455,572],[449,579]],
      [[453,578],[464,579],[464,584],[453,583]],
      [[493,570],[501,570],[499,585],[492,584]],
      [[476,581],[488,581],[488,593],[477,593]],
      [[505,585],[511,585],[511,599],[505,599]],
      [[492,592],[499,592],[499,608],[493,608]],
      [[492,611],[499,611],[500,627],[494,627]],
      [[493,634],[503,634],[503,640],[493,640]],
      [[492,648],[497,642],[504,648],[499,654]],
      [[518,639],[525,640],[525,647],[517,646]],
      [[517,650],[524,650],[524,656],[517,656]],
      [[512,660],[520,660],[520,666],[512,666]],
      [[486,665],[490,660],[496,664],[492,670]],
      [[498,686],[506,686],[506,694],[498,694]],
      [[469,559],[480,559],[480,564],[469,564]]
    ]],
    ['Loma al oriente de la Gran Greca',[
      [[826,259],[837,240],[854,250],[841,272]],[[828,290],[843,268],[859,278],[844,301]],
      [[803,279],[816,263],[832,274],[819,290]],[[803,308],[816,293],[831,302],[817,320]],
      [[792,331],[806,314],[821,324],[807,341]],[[772,263],[784,250],[804,262],[792,279]]
    ]],
    ['Oriente, más allá del arroyo',[
      [[909,299],[917,302],[913,312],[905,308]],[[894,317],[905,322],[901,335],[889,330]],
      [[909,347],[918,351],[913,364],[904,359]],[[876,362],[886,364],[883,377],[874,375]],
      [[891,370],[902,376],[899,387],[888,383]],[[904,388],[913,392],[909,404],[901,400]],
      [[880,403],[888,398],[895,408],[886,415]],[[890,478],[904,485],[900,497],[886,490]]
    ]],
    ['Sureste, más allá del Arroyo',[
      [[709,699],[716,699],[716,708],[710,709]],[[714,711],[721,711],[722,719],[714,718]],
      [[730,708],[737,708],[737,715],[730,716]],[[763,694],[779,694],[778,718],[764,718]],
      [[764,722],[775,722],[776,728],[764,729]],[[754,717],[763,717],[763,745],[753,744]],
      [[737,743],[747,734],[754,742],[744,753]],[[758,746],[773,747],[771,764],[757,763]],
      [[764,766],[776,767],[775,776],[763,775]],[[787,766],[797,774],[791,780],[783,773]],
      [[756,777],[763,779],[762,788],[755,786]],[[788,778],[795,779],[794,789],[787,789]]
    ]]
  ];
  for(const [sector,rings] of krotserOutskirts){
    rings.forEach((ring,i)=>{
      const name=sector+' · Huella '+(i+1);
      coreShape(name,ring.map(fromKrotserFigure),true);
      add(name,{sector,source:krotserFigure,note:'Rasgo dibujado en la figura 3.4, con rótulo provisional. Su identidad, función y posición precisa siguen por comprobar.'});
    });
  }
  // Inner contours read at 4× from fig. 3.4, crop origin (762, 230).
  for(const [sector,features] of [
    ['Loma al oriente de la Gran Greca',[
      [1,[[305,72],[333,90],[305,131],[280,113]]],
      [2,[[339,180],[352,190],[310,250],[295,241]]],
      [3,[[230,162],[249,174],[226,203],[208,193]]],
      [4,[[225,274],[248,286],[222,322],[205,309]]],
      [5,[[176,358],[204,374],[177,414],[149,399]]],
      [6,[[90,110],[128,134],[113,157],[77,135]]]
    ]],
    ['Oriente, más allá del arroyo',[
      [1,[[589,288],[600,292],[594,305],[584,300]]],
      [2,[[537,362],[552,369],[545,398],[529,394]]],
      [3,[[593,478],[607,485],[588,519],[577,513]]],
      [4,[[460,543],[477,544],[472,574],[457,573]]],
      [5,[[526,575],[546,582],[535,608],[519,601]]],
      [6,[[574,648],[583,651],[578,675],[568,673]]],
      [7,[[487,688],[499,684],[513,712],[499,720]]],
      [8,[[523,1017],[544,1026],[533,1045],[513,1036]]]
    ]]
  ]){
    for(const [number,ring] of features){
      const parent=sector+' · Huella '+number;
      const name=parent+' · Contorno interior';
      coreShape(name,ring.map(([x,y])=>fromKrotserFigure([762+x/4,230+y/4])),true);
      add(name,{areaOf:parent,sector,source:krotserFigure,
        note:'Línea interior visible en la figura 3.4. El trazo aproxima el encaje sobre la huella. La clave, la altura y la función del cuerpo interior siguen pendientes.'});
    }
  }

  // Western crop of fig. 3.4 at 4×, origin (440, 380).
  for(const [sector,features] of [
    ['Poniente, frente al núcleo norte',[
      [1,[[74,65],[87,63],[89,76],[76,79]]],
      [2,[[62,105],[75,102],[77,113],[64,116]]],
      [3,[[139,85],[151,83],[154,95],[142,98]]],
      [4,[[132,135],[143,133],[146,146],[134,148]]],
      [5,[[169,49],[180,49],[183,60],[170,61]]],
      [6,[[180,114],[190,112],[192,123],[181,126]]],
      [7,[[200,71],[208,68],[210,78],[202,81]]],
      [8,[[230,51],[240,51],[241,62],[231,63]]]
    ]],
    ['Poniente, frente al núcleo central',[
      [1,[[49,372],[99,379],[98,390],[49,383]]],
      [2,[[33,427],[46,428],[43,457],[31,457]]],
      [3,[[67,463],[91,464],[91,470],[67,469]]],
      [4,[[112,422],[124,422],[124,454],[113,454]]],
      [5,[[152,488],[169,484],[177,540],[161,545]]],
      [6,[[221,343],[232,345],[228,378],[217,378]]]
    ]],
    ['Suroeste del arroyo occidental',[
      [1,[[128,677],[139,675],[142,693],[130,696]]],
      [2,[[159,677],[182,675],[181,686],[159,687]]],
      [3,[[180,710],[188,710],[188,736],[180,736]]],
      [4,[[235,704],[244,706],[240,731],[231,730]]],
      [5,[[64,740],[92,753],[87,759],[61,746]]],
      [6,[[23,767],[40,754],[47,762],[30,779]]],
      [7,[[55,799],[85,803],[84,809],[55,805]]],
      [8,[[225,773],[235,774],[228,805],[219,805]]],
      [9,[[153,807],[187,808],[187,817],[153,816]]],
      [10,[[268,838],[276,837],[276,865],[268,865]]],
      [11,[[217,855],[228,854],[229,895],[217,895]]],
      [12,[[220,939],[231,938],[234,974],[223,974]]],
      [13,[[224,1024],[248,1024],[249,1033],[224,1033]]],
      [14,[[224,1066],[236,1071],[239,1082],[224,1078]]],
      [18,[[198,1129],[210,1136],[204,1146],[194,1139]]],
      [20,[[123,721],[150,721],[150,729],[123,729]]]
    ]]
  ]){
    for(const [number,ring] of features){
      const parent=sector+' · Huella '+number;
      const name=parent+' · Contorno interior';
      coreShape(name,ring.map(([x,y])=>fromKrotserFigure([440+x/4,380+y/4])),true);
      add(name,{areaOf:parent,sector,source:krotserFigure,
        note:'Contorno interior interpretado a partir de la figura 3.4. La ubicación es aproximada; la altura y la función del rasgo siguen pendientes.'});
    }
  }
  const southwestPair='Suroeste del arroyo occidental · Huella 9';
  const southwestPairPoint=([x,y])=>fromKrotserFigure([440+x/4,380+y/4]);
  coreShape(southwestPair,[[145,803],[191,800],[197,820],[195,851],[148,854],[144,836]]
    .map(southwestPairPoint),true);
  add(southwestPair,{sector:'Suroeste del arroyo occidental',source:krotserFigure,
    note:'El plano distingue dos contornos adyacentes dentro del rasgo provisional 9. Queda por verificar si corresponden a cuerpos del mismo basamento o a estructuras independientes.'});
  const southwestLower='Suroeste del arroyo occidental · Huella 9 · Contorno interior sur';
  coreShape(southwestLower,[[152,835],[188,832],[188,842],[152,845]].map(southwestPairPoint),true);
  add(southwestLower,{areaOf:southwestPair,sector:'Suroeste del arroyo occidental',source:krotserFigure,
    note:'Contorno meridional visible en la figura 3.4. Su emplazamiento es aproximado. La relación con el contorno norte y el alzado quedan por verificar.'});

  add('Suroeste del arroyo occidental · Huella 20',{
    note:'Rasgo rectangular dibujado al poniente de la Huella 3 y al sur de las huellas 1 y 2. Rótulo y emplazamiento provisionales.'
  });

  const southeastOutskirts='Sureste, más allá del Arroyo';
  const southeastNeighbor=southeastOutskirts+' · Huella 13';
  coreShape(southeastNeighbor,[[709,710],[714,710],[714,714],[709,714]].map(fromKrotserFigure),true);
  add(southeastNeighbor,{sector:southeastOutskirts,source:krotserFigure,
    note:'Rasgo cuadrangular pequeño inmediatamente al noroeste de la Huella 2. El plano dibuja dos contornos contiguos; falta comprobar si pertenecían a un mismo edificio.'});
  for(const [number,label,ring] of [
    [1,'Contorno interior',[[711,701],[714,701],[714,706],[712,707]]],
    [4,'Contorno interior',[[769,699],[774,699],[774,713],[769,713]]],
    [5,'Contorno interior',[[767,724],[773,724],[773,726],[767,727]]],
    [6,'Contorno interior',[[757,723],[760,723],[760,740],[757,740]]],
    [7,'Contorno interior',[[741,743],[747,738],[749,741],[744,749]]],
    [8,'Franja interior poniente',[[760,750],[763,750],[763,760],[760,760]]],
    [8,'Franja interior oriente',[[766,750],[769,750],[768,760],[765,760]]],
    [9,'Contorno interior',[[767,769],[774,769],[773,773],[767,773]]],
    [10,'Contorno interior',[[788,769],[793,774],[791,777],[786,772]]],
    [11,'Contorno interior',[[758,780],[761,781],[760,785],[757,785]]],
    [12,'Contorno interior',[[790,781],[793,782],[792,787],[789,786]]]
  ]){
    const parent=southeastOutskirts+' · Huella '+number;
    const name=parent+' · '+label;
    coreShape(name,ring.map(fromKrotserFigure),true);
    add(name,{areaOf:parent,sector:southeastOutskirts,source:krotserFigure,
      note:'Línea interior legible en la figura 3.4. Su trazo y encaje son aproximados. Quedan pendientes la clave arqueológica, la función y el alzado.'});
  }
  // Trace the open spaces independently of the unpublished concordance
  // between the plan symbols and the TU identifiers.
  for(const [label,ring,note] of [
    ['Espacio abierto del grupo norte',[[721,720],[731,716],[752,717],[753,738],[746,735],[736,743],[724,735]],
      'Claro entre las huellas pequeñas occidentales y los basamentos alargados del grupo norte.'],
    ['Espacio abierto del grupo sur',[[761,764],[774,757],[788,764],[783,774],[788,783],[769,785],[764,776]],
      'Claro entre las huellas del extremo sur de la agrupación.']
  ]){
    const name='Sureste, más allá del Arroyo · '+label;
    coreShape(name,ring.map(fromKrotserFigure),true);
    add(name,{underlay:true,sector:'Sureste, más allá del Arroyo',source:krotserFigure,
      note:note+' Contorno interpretado a partir de la figura 3.4. No se conoce su correspondencia con las plazas nombradas por Hernández Libreros.'});
  }
  for(const [label,note,areaOf] of [
    ['Plaza Sur','Plaza de aproximadamente 73 × 36 m conformada por TU6, TU8 y TU10. El inventario registra TU9 en su interior.'],
    ['Plaza Sur Este','Plaza de aproximadamente 58 × 29 m. TU4 y TU5 limitan su lado norte; el lado sur queda abierto.'],
    ['Plaza Centro Este','Plaza de aproximadamente 80 × 38 m entre TU15, TU16 y TU17, con una corriente al oeste.'],
    ['TU9 · Adoratorio de la Plaza Sur','Adoratorio interior de la Plaza Sur, de aproximadamente 22 × 14 m en la tabla 4.','Plaza Sur · El Tajín']
  ]){
    add(label+' · El Tajín',{catalogOnly:true,areaOf,kind:'closed',sector:'Núcleo de El Tajín',source:librerosStudy,
      note:note+' El emplazamiento individual sigue pendiente de cotejo con una planta rotulada.'});
  }

  // Keep the survey identifiers searchable while the key to the traces in figure 80 is unresolved.
  for(const [key,plaza,note] of [
    ['TU6','Plaza Sur','Delimita la Plaza Sur por el sur según la descripción. También figura como cabezal norte de JP10.'],
    ['TU8','Plaza Sur','Basamento lateral de la Plaza Sur. El texto lo sitúa al este y también describe abierto ese lado.'],
    ['TU10','Plaza Sur','Delimita la Plaza Sur por el norte según la descripción.'],
    ['TU15','Plaza Centro Este','Delimita por el sur la plaza situada al este de una pequeña corriente.'],
    ['TU16','Plaza Centro Este','Montículo que delimita la plaza por el este, frente al borde de la corriente.'],
    ['TU17','Plaza Centro Este','Delimita la plaza por el norte y figura como uno de los flancos de JP11.']
  ]){
    add(key+' · El Tajín',{catalogOnly:true,areaOf:plaza+' · El Tajín',kind:'closed',
      sector:'Núcleo de El Tajín',source:librerosStudy,
      note:note+' Falta cotejar la clave con un contorno rotulado de la figura 80.'});
  }

  // Identify the existing ground traces using the 30 and 31 labels and
  // nearby walls in Lira López. 32 and 50 are provisional correspondences.
  for(const [number,index,note] of [
    [30,2,'Basamento occidental del par rotulado 30 y 31 al norte de la Gran Greca.'],
    [31,3,'Basamento oriental del par rotulado 30 y 31 al norte de la Gran Greca.'],
    [32,4,'Huella candidata del basamento que limita al norte la Plaza de la Barrera Arquitectónica.'],
    [50,1,'Huella candidata del pequeño basamento aislado al suroeste del recinto de la Gran Greca.']
  ]){
    const name='Edificio '+number;
    coreShape(name,grecaOuterRemains[index].poly,true);
    add(name,{sector:'Entorno de la Gran Greca',source:number===32?librerosStudy:liraPlan,
      note:note+' La correspondencia y el perímetro requieren comprobación; alzado pendiente.'});
  }
  const bisPolys=[grecaOuterRemains[5].poly,grecaOuterRemains[6].poly];
  add('Edificios 30 bis y 31 bis',{center:territoryFromCore([664,125]),
    polys:bisPolys.map(ring=>ring.map(territoryFromCore)),kind:'closed',approx:true,
    sector:'Entorno de la Gran Greca',source:liraPlan,
    note:'Par de huellas candidatas. El croquis rotula ambos basamentos juntos; la correspondencia individual de cada clave sigue por confirmar.'});
  for(const [number,index] of [[37,1],[36,2],[38,3],[35,4],[34,5],[39,6]]){
    const oldName='Loma al oriente de la Gran Greca · Huella '+index;
    const name='Edificio '+number+' · Sector noreste';
    add(name,{...records.get(oldName),source:liraPlan,
      note:'Clave candidata por la posición relativa en la figura 1. Corresponde a la numeración de ese sector en el croquis de Lira López. El encaje y la equivalencia requieren confirmación.'});
    add(oldName,{aliasOf:name,note:'Rótulo provisional anterior. Clave candidata en el croquis de Lira López: '+name+'.'});
  }
  coreShape('Edificio 40 · Sector noreste',[[747,252],[760,229],[780,242],[768,265]].map(fromKrotserFigure),true);
  add('Edificio 40 · Sector noreste',{sector:'Entorno de la Gran Greca',source:liraPlan,
    note:'Huella candidata al norte de la Gran Greca, junto al Edificio 39 de la numeración del croquis. Ubicación y perímetro aproximados.'});

  for(const [name,ring,note] of [
    ['Plaza Norte de la Gran Greca',
      [[653,133],[684,127],[705,111],[742,145],[771,153],[774,175],[742,222],[710,235],[647,207],[657,177]],
      'Espacio entre los edificios 31, 39 y 40, el par 30 bis–31 bis y el lado norte de la Gran Xicalcoliuhqui.'],
    ['Plaza Noreste de la Gran Greca',
      [[801,170],[824,140],[845,136],[835,154],[822,178],[808,199],[788,181]],
      'Corredor abierto entre los edificios 35, 36, 37 y 38 de la numeración del sector noreste.']
  ]){
    coreShape(name,ring,true);
    add(name,{underlay:true,sector:'Entorno de la Gran Greca',source:librerosStudy,
      note:note+' Plaza identificada en la tabla 4. Contorno interpretado entre las huellas vecinas cotejadas con el croquis de Lira López.'});
  }
  const centralPlaza='Plaza Central de El Tajín';
  coreShape(centralPlaza,[[426,409],[467,390],[509,404],[555,441],[529,491],
    [518,486],[479,476],[444,469],[446,440],[423,428]],true);
  add(centralPlaza,{underlay:true,sector:'Núcleo monumental',source:librerosStudy,
    note:'Plaza junto a los edificios 3, 4, 22 y 23, con el Juego de Pelota Norte en su interior. El contorno sigue de manera aproximada las huellas de la figura 1 y los límites descritos en la tabla 4.'});
  for(const [name,ring,sector,note] of [
    ['Plaza de la Barrera Arquitectónica',[[512,305],[540,276],[572,273],[611,297],[627,332],[608,368],[583,400],[543,373],[516,346]],
      'Entorno de la Gran Greca','Espacio junto al muro de contención y al Edificio 33, al sur de la huella candidata de la 32. La identificación del borde sur (TU36 en la descripción) sigue pendiente.'],
    ['Plaza Oeste de El Tajín',[[375,600],[418,604],[416,632],[406,663],[363,674],[344,652],[341,621]],
      'Entorno de la Plaza del Arroyo','Espacio entre los edificios 6, 8, 13, 16, 20 y 21, al noroeste de la Plaza del Arroyo.'],
    ['Plaza del Edificio 3',[[437,512],[473,517],[460,550],[453,574],[438,578],[422,575],[430,557]],
      'Núcleo monumental','Espacio entre los edificios 3, 5, 6, 13, 14 y 15. El inventario describe TU37 como adoratorio interior.'],
    ['Plaza Centro Oeste de El Tajín',[[285,461],[312,452],[346,453],[352,470],[349,488],[326,484],[319,480],[291,479]],
      'Poniente de la plaza de los Nichos','Espacio entre la Pirámide de los Nichos, el Edificio 12, el flanco TU40 y el muro de contención.'],
    ['Plaza Centro Noroeste de El Tajín',[[499,512],[522,516],[531,551],[536,571],[522,604],[504,601],[489,579],[487,561]],
      'Núcleo monumental','Espacio entre los edificios 15, 17, 22 y 23 según la clasificación de Hernández Libreros.']
  ]){
    coreShape(name,ring,true);
    add(name,{underlay:true,sector,source:librerosStudy,
      note:note+' El trazo interpreta el espacio libre entre las huellas de la maqueta a partir de las descripciones de la tabla 4.'});
  }
  add('TU37 · Adoratorio de la Plaza del Edificio 3',{areaOf:'Vestigio junto al Edificio 5',kind:'closed',
    sector:'Núcleo monumental',source:librerosStudy,
    note:'Adoratorio A1 en la figura 77, frente al Edificio 3. El vestigio junto al Edificio 5 queda dentro de la plaza y es una huella candidata. Su contorno visible es menor que los 15 × 11 m publicados y la equivalencia queda pendiente de verificar.'});
  add('TU44 · Adoratorio de la Plaza Centro Oeste',{center:territoryFromCore([319,468]),
    areaOf:'Plaza Centro Oeste de El Tajín',kind:'closed',approx:true,
    sector:'Poniente de la plaza de los Nichos',source:librerosStudy,
    note:'Adoratorio central de 11 × 9 m citado en la tabla 4. El marcador indica el sector central de la plaza delimitada por Nichos, el Edificio 12, TU40 y el muro de contención. La huella, la orientación y la altura siguen pendientes de confirmar.'});

  const westArroyoBasement='Basamento aislado al poniente de la Plaza del Arroyo';
  coreShape(westArroyoBasement,[[409,1090],[424,1093],[418,1116],[405,1112]].map(fitLira),true);
  add(westArroyoBasement,{sector:'Poniente de la Plaza del Arroyo',source:liraPlan,
    note:'Rasgo rectangular aislado junto a la barranca occidental en el croquis de Lira López. Rótulo, contorno y emplazamiento aproximados; función y alzado por comprobar.'});
  const grecaSource='https://lugares.inah.gob.mx/es/pagina-de-elemento/2264';
  const grecaMonograph='https://riunet.upv.es/server/api/core/bitstreams/fe4edafc-13f7-4326-905d-eca74a90bb98/content#page=134';
  const grecaInterior=[
    [1,'Patio junto al retorno norte de la Gran Greca','Patio orientativo; sus límites quedan por comprobar.'],
    [13,'Flanco occidental de la cancha interior poniente','Huella orientativa del flanco.'],
    [14,'Flanco oriental de la cancha interior poniente','Huella orientativa del flanco.'],
    [15,'TU29 · Gran Greca','Huella candidata del basamento al poniente de la plaza interior.'],
    [16,'TU30 · Gran Greca','Huella candidata del basamento al norte de la plaza interior.'],
    [17,'TU31 · Gran Greca','Huella candidata del basamento al sur de la plaza interior.'],
    [18,'Flanco occidental de la cancha interior oriente','Huella candidata de uno de los flancos asociados a TU32 y TU33. Falta comprobar su clave individual.'],
    [19,'Flanco oriental de la cancha interior oriente','Huella candidata de uno de los flancos asociados a TU32 y TU33. Falta comprobar su clave individual.'],
    [20,'Cancha interior poniente de la Gran Greca','Corredor orientativo entre los dos flancos de la maqueta.'],
    [21,'Cancha interior oriente de la Gran Greca','Corredor candidato entre dos huellas discontinuas. El INAH documenta dos canchas dentro del recinto.'],
    [22,'Plaza interior de la Gran Greca','Contorno aproximado de la plaza entre los basamentos.']
  ];
  const grecaParts=new Set(grecaInterior.map(([index])=>index));
  add('Gran Xicalcoliuhqui',{underlay:true,
    polys:greca.filter((_,i)=>!grecaParts.has(i)).map(part=>part.poly.map(territoryFromCore))});
  // The alias shares the compound frame while its component polygons
  // have their own records and click targets.
  add('Xicalcoliuhqui',{polys:records.get('Gran Xicalcoliuhqui').polys});
  for(const [index,name,note] of grecaInterior){
    const part=greca[index];
    coreShape(name,part.poly,true);
    add(name,{sector:'Gran Xicalcoliuhqui',source:/^TU|TU32/.test(note+' '+name)?librerosStudy:grecaSource,
      note:note+' Posición, perímetro y alzado por verificar.'});
  }
  for(const label of ['TU32','TU33']){
    add(label+' · Gran Greca',{areaOf:'Cancha interior oriente de la Gran Greca',sector:'Gran Xicalcoliuhqui',
      source:librerosStudy,note:'Clave publicada de uno de los dos flancos de la cancha al este de la plaza interior. Falta comprobar cuál de las dos huellas le corresponde.'});
  }
  for(const [name,left,right] of [
    ['Juego de Pelota 30–31',grecaOuterRemains[2].poly,grecaOuterRemains[3].poly],
    ['Juego de Pelota 30–31 bis',...bisPolys],
    ['Juego de Pelota 82–83',arroyoEastRemains[0].poly,arroyoEastRemains[1].poly]
  ]){
    coreShape(name,grecaPassage(left,right),true);
    add(name,{sector:'Entorno de la Gran Greca y Plaza del Arroyo',source:grecaMonograph,
      note:'Trazo orientativo del espacio entre los basamentos del par publicado. La extensión de los cabezales y los límites del corredor siguen por verificar.'});
  }
  for(const [west,east,key,description] of [
    [13,14,'JP3','Cancha de unos 36 × 10 m según la tabla 4, con el Edificio 16 en el extremo sur.'],
    [17,27,'JP2','Cancha de unos 67 × 6 m según la tabla 4, entre los basamentos paralelos al noreste del Grupo del Arroyo. El estudio cerámico también denomina el conjunto 17–27–26.']
  ]){
    const footprints=[west,east].map(number=>{
      const building=sites.find(site=>site.name==='Edificio '+number);
      return building.measured??points(building.shapes[0]);
    });
    const name='Juego de Pelota '+west+'–'+east;
    coreShape(name,grecaPassage(...footprints),true);
    add(name,{underlay:true,sector:'Entorno de la Plaza del Arroyo',source:librerosStudy,
      note:'Clave '+key+' en Hernández Libreros. '+description+
        ' La huella sigue el tramo común de los flancos de la maqueta; los extremos y las dimensiones completas quedan pendientes de cotejo.'});
  }
  const ballcourtSector='Juegos de pelota del núcleo de El Tajín';
  for(const [key,target,note] of [
    ['JP Norte','Juego de Pelota Norte','Identificado por los flancos 24 y 25.'],
    ['JP Sur','Juego de Pelota Sur','Identificado por los flancos 5 y 6.'],
    ['JP1','Juego de Pelota 34–35','La tabla usa las claves 34a y 35a para los dos flancos.'],
    ['JP2','Juego de Pelota 17–27','La tabla identifica los edificios 17 y 27.'],
    ['JP3','Juego de Pelota 13–14','La tabla identifica los edificios 13 y 14.'],
    ['JP4','Juego de Pelota 7–8','La tabla identifica los edificios 7 y 8. Las medidas publicadas difieren de las del estudio usado para la maqueta.'],
    ['JP8','Juego de Pelota 30–31 bis','Identificado por los dos flancos bis, distintos del par 30–31.'],
    ['JP9','Juego de Pelota 82–83','La tabla publica unos 80 × 7 m. La huella actual se limita al tramo común de los flancos dibujados.'],
    ['Gran Juego de Pelota','Juego de Pelota 30–31','Nombre aplicado al par 30–31 en la tabla 4.']
  ]){
    const entry=records.get(target);
    add(key+' · El Tajín',{...entry,aliasOf:target,sector:ballcourtSector,source:librerosStudy,
      note:'Corresponde a '+target+' en la maqueta. '+note});
  }
  for(const [key,flanks,length,orientation,detail,areaOf] of [
    ['JP5','TU39 y TU40','29 × 3.7 m','noroeste–sureste',
      'El inventario sitúa el corredor entre los edificios 12 y 5. Esa relación hace del Juego 11–11 bis una correspondencia candidata.',
      'Juego 11–11 bis'],
    ['JP6','TU34 y TU35','25 × 3 m','suroeste–noreste',
      'El inventario sitúa sus extremos junto a la Gran Xicalcoliuhqui y el Edificio 32. La ficha enfoca el entorno descrito; la huella candidata del cabezal y el corredor requieren una planta rotulada.',
      'Plaza de la Barrera Arquitectónica'],
    ['JP7','TU32 y TU33','27 × 2–3 m','noroeste–sureste',
      'El inventario indica que el borde oriental del recinto cierra la cancha. La huella oriental de la maqueta es una correspondencia candidata.',
      'Cancha interior oriente de la Gran Greca'],
    ['JP10','TU4 y TU5','24 × 6.4 m','noreste–suroeste',
      'TU6 cierra el extremo norte según el inventario. Falta identificar los tres elementos en una planta rotulada.'],
    ['JP11','TU17 y TU45','35 × 6 m en la tabla 4','suroeste–noreste',
      'TU18 figura como cabezal norte. La descripción da 67 × 5 m, por lo que también queda pendiente reconciliar las medidas.']
  ]){
    add(key+' · El Tajín',{kind:'closed',areaOf,sector:ballcourtSector,source:librerosStudy,
      note:'Cancha documentada entre '+flanks+', con eje '+orientation+' y medidas de unos '+length+'. '+detail});
  }
  for(const [key,areaOf,note] of [
    ['TU39','Juego 11–11 bis','Flanco publicado de JP5. Falta resolver cuál de los dos basamentos candidatos corresponde a esta clave.'],
    ['TU40','Juego 11–11 bis','Flanco publicado de JP5. Esta clave también figura en la Plaza Centro Oeste de la clasificación de Hernández Libreros.'],
    ['TU43','Edificio 26','Cabezal sur de JP2 según Hernández Libreros. El estudio cerámico registra el conjunto 17–27–26. La ficha permite enfocar el Edificio 26 como candidato a TU43; la equivalencia sigue por confirmar.']
  ]){
    add(key+' · El Tajín',{areaOf,sector:ballcourtSector,kind:'closed',source:librerosStudy,note});
  }

  const ceramicCourtSource='https://es.scribd.com/document/491179046/Tipologia-ceramica-de-El-Tajin-pdf';
  const arroyoCourt=records.get('Juego de Pelota 17–27');
  add('Juego de Pelota 17–27–26',{...arroyoCourt,aliasOf:arroyoCourt.name,
    source:ceramicCourtSource,note:'Nombre del conjunto intervenido en el estudio de tipología cerámica. La maqueta enfoca la cancha entre 17 y 27. El Edificio 26 figura en el conjunto; su equivalencia con TU43 se considera provisional.'});

  const surfaceSurvey='https://doi.org/10.20891/clio.V34N2p57-76';
  for(const [name,coordinates,note] of [
    ['Grupo de muestreo I',[137400,83400],'Sector sureste del recorrido, según la tabla de localización.'],
    ['Grupos de muestreo II–III',[136400,83900],'Referencia publicada en común para estos dos grupos del poniente.'],
    ['Grupo de muestreo VI · Cerro Xculik',[137200,84000],'Sector oriental del muestreo en el área habitacional E del Cerro Xculik. El reconocimiento documentó terrazas y elevaciones asociadas a viviendas.']
  ]){
    add(name,{center:fromKrotserGrid(coordinates),kind:'closed',approx:true,
      sector:'Reconocimiento de superficie de Jiménez Lara',source:surfaceSurvey,
      note:note+' Referencia aproximada transferida de la cuadrícula histórica. Los límites del grupo y la ubicación de cada vivienda siguen pendientes.'});
  }

  // Fig. 3, crop registered at grid lines E136400–137200 and N83400–84000.
  const surfacePlan='https://periodicos.ufpe.br/revistas/clioarqueologica/article/download/246258/35418#page=15';
  for(const [group,ring] of [
    ['I',[[628,767],[649,750],[674,744],[691,768],[701,804],[687,826],[654,839],[627,835],[618,818]]],
    ['II',[[104,403],[130,384],[174,384],[211,399],[213,422],[247,430],[278,461],[285,495],[314,522],[311,552],[260,553],[221,542],[172,547],[116,565],[97,550],[99,498]]],
    ['III',[[230,165],[280,151],[314,165],[335,208],[365,230],[356,267],[334,292],[356,321],[309,338],[248,336],[231,312],[234,264],[220,224],[208,192]]],
    ['IV',[[74,275],[92,263],[126,258],[156,264],[169,280],[180,322],[88,322],[74,304]]],
    ['V',[[363,153],[389,130],[419,130],[442,147],[449,171],[482,169],[503,178],[498,201],[482,222],[405,224],[376,212],[365,185]]],
    ['VI · Cerro Xculik',[[712,204],[756,193],[842,188],[859,198],[859,218],[825,225],[795,237],[778,273],[767,318],[787,364],[794,415],[784,451],[803,492],[798,523],[772,545],[733,548],[691,533],[680,504],[689,450],[696,392],[700,329],[730,277],[726,244]]]
  ]){
    const polygon=ring.map(([x,y])=>fromKrotserGrid([136400+(x-157)*800/561,84000-(y-454)*600/370]));
    const center=polygon.reduce(([e,n],[x,y])=>[e+x/polygon.length,n+y/polygon.length],[0,0]);
    const detail=group==='I'?' El sombreado queda al oeste de la coordenada de la tabla publicada; la diferencia sigue pendiente.':'';
    add('Grupo de muestreo '+group,{center,polys:[polygon],underlay:true,approx:true,kind:'closed',
      sector:'Reconocimiento de superficie de Jiménez Lara',source:surfacePlan,
      note:'Área sombreada de muestreo en la figura 3, transferida de la cuadrícula histórica. El contorno es aproximado. La lámina no individualiza viviendas.'+detail});
  }

  // Castillo Peña, fig. 1, crop from the 4× PDF rendering. Affine
  // registration against all seven vertices of the outer ring (RMS ~10 m).
  const estatePlan='https://todopatrimonio.com/pdf/MemoriaCongreso-Vol1.pdf#page=56';
  const fromEstatePlan=([x,y])=>[667438.804+3.010864*x+.0135*y,2263700.56-.000103*x-4.224918*y];
  for(const [label,point] of [
    ['Extremo noroccidental',[106,189]],
    ['Norte central',[543,120]],
    ['Noreste',[1051,235]],
    ['Norponiente, predios del borde occidental',[259,238]],
    ['Norponiente, junto al límite interior',[416,383]],
    ['Poniente central',[279,488]],
    ['Oriente central',[973,489]],
    ['Oriente, junto al límite interior',[776,570]],
    ['Sureste',[954,667]],
    ['Sur central',[644,944]],
    ['Extremo sureste',[1081,1004]]
  ]){
    add('Plano de predios · '+label,{center:fromEstatePlan(point),kind:'closed',
      approx:true,region:true,sector:'Referencias del plano de predios',source:estatePlan,
      note:'Sector señalado en rojo en la figura 1 de Castillo Peña. La ubicación es aproximada tras ajustar los siete vértices exteriores. La reproducción carece del detalle necesario para confirmar la identificación, extensión o número de estructuras.'});
  }

  const uvPlans='https://www.uv.mx/iihs/files/2012/11/Cuaderno15.pdf';
  const serafinSource='https://www.revistas.inah.gob.mx/index.php/arqueologia/article/download/12538/13663#page=1';
  add('Serafín',{center:[673787.4,2255027.7],region:true,approx:true,kind:'closed',sector:'Serafín',
    source:serafinSource,note:'También conocido como El Arenal. Punto de referencia del sitio publicado por Jiménez Lara; su posición en la figura 13 es aproximada.'});
  // The north arrows in figures 9–11 and 13 point to the left.
  // Scale from published bars, except Tlahuanapa, estimated from the
  // approximately 100 m between the settlement and the arroyo (p. 30).
  function traceUV(site,page,anchor,scale,features){
    const [e,n]=records.get(site).center;
    const convert=([x,y])=>[e-(y-anchor[1])*scale,n-(x-anchor[0])*scale];
    for(const [label,ring,underlay,kind='closed'] of features){
      const center=ring.reduce(([x,y],[u,v])=>[x+u/ring.length,y+v/ring.length],[0,0]);
      const name=site+' · '+(typeof label==='number'?'Edificio '+label:label);
      add(name,{center:convert(center),polys:[ring.map(convert)],sector:site,region:true,kind,approx:true,underlay,
        source:uvPlans+'#page='+page,note:'Trazo orientativo del plano publicado. El encaje absoluto y los bordes en campo quedan por comprobar.'});
    }
  }
  // Hernández Libreros, p. 137: 97°22′37″ W, 20°25′50″ N in UTM 14N.
  add('Tajín Congregación',{center:[669331,2259965.1],source:librerosStudy,
    note:'También citado como Tajín Comunidad. Se emplea la referencia publicada en la p. 137. La transferencia de la figura 9 queda pendiente de controles de campo.'});
  add('Tajín Comunidad',{...records.get('Tajín Congregación'),aliasOf:'Tajín Congregación'});
  add('Vestigios históricos en el sector de Takilhsukut',{
    center:[669688.4,2259961.4],region:true,approx:true,kind:'closed',areaOf:'Tajín Congregación',
    sector:'Tajín Congregación',source:surfacePlan.replace('#page=15','#page=14'),
    note:'Jiménez Lara describe 13 estructuras en el reconocimiento histórico y atribuye la pérdida de vestigios a la construcción del parque Takilhsukut. El punto corresponde al parque como referencia. La correspondencia con los edificios numerados en el plano de Tajín Congregación sigue pendiente de cotejar.'
  });
  traceUV('Tajín Congregación',28,[837,1027],50/106,[
    [1,[[766,1095],[976,1093],[979,1136],[766,1138]]],
    [2,[[981,1047],[1017,1053],[1011,1088],[974,1083]]],
    [4,[[958,940],[1022,945],[1017,1004],[953,997]]],
    [7,[[980,849],[1023,860],[1006,929],[963,919]]],
    [8,[[877,722],[1006,746],[998,788],[868,765]]],
    [9,[[799,848],[829,852],[823,899],[792,896]]],
    [10,[[680,937],[748,937],[747,978],[679,978]]],
    [11,[[678,1096],[722,1096],[723,1178],[679,1180]]],
    [12,[[619,1101],[654,1104],[649,1188],[613,1184]]],
    [13,[[655,1194],[688,1186],[698,1216],[662,1226]]],
    [14,[[578,1069],[604,1068],[600,1250],[575,1250]]],
    [6,[[895,904],[960,918],[953,945],[889,930]]],
    [5,[[888,946],[960,968],[944,996],[880,979]]],
    [3,[[1044,1020],[1064,1031],[1044,1065],[1024,1054]]],
    ['Juego de Pelota 5–6',[[894,931],[955,945],[952,965],[890,946]],true],
    ['Juego de Pelota 11–12',[[655,1106],[677,1105],[678,1181],[650,1186]],true],
    ['Plaza Central',[[753,992],[869,971],[976,1007],[972,1092],[767,1092]],true],
    ['Plaza Este',[[830,799],[872,768],[1001,791],[1003,845],[979,848],[958,915],[895,904],[829,885]],true]
  ]);
  for(const [name,note] of [
    ['Edificio 3','Huella candidata junto al Edificio 2 en el extremo de la Plaza Central.'],
    ['Edificio 5','Basamento junto al 4 que limita un lado de la cancha señalada como JP en la lámina.'],
    ['Edificio 6','Basamento entre la cancha 5–6 y la Plaza Este.'],
    ['Edificio 8','Basamento largo junto al borde de la terraza de la Plaza Este.'],
    ['Juego de Pelota 5–6','Cancha entre los edificios 5 y 6, con el Edificio 4 en un extremo. La figura 9 la rotula JP.'],
    ['Juego de Pelota 11–12','Cancha descrita por Hernández Libreros entre los edificios 11 y 12, con el 13 en un extremo.']
  ]){
    add('Tajín Congregación · '+name,{source:librerosStudy,note:note+' Cotejo de la tabla 4 con la figura 9 de Jiménez Lara. Trazo y emplazamiento aproximados.'});
  }
  // Fig. 9 draws nested contours for these basements. The coordinates
  // are read in the crop and translated to the full-page registration.
  const congregationSummits=[
    [1,[[303,457],[488,456],[488,476],[303,477]]],
    [2,[[513,406],[533,410],[530,429],[509,426]]],
    [3,[[566,383],[576,388],[567,402],[558,398]]],
    [4,[[501,310],[526,312],[524,334],[500,332]]],
    [5,[[418,306],[452,314],[449,327],[415,320]]],
    [6,[[432,263],[473,274],[469,286],[429,275]]],
    [7,[[514,218],[530,222],[518,260],[503,256]]],
    [8,[[409,86],[520,108],[516,126],[406,105]]],
    [9,[[330,213],[345,216],[340,239],[326,237]]],
    [10,[[217,299],[260,299],[260,314],[217,314]]],
    [11,[[216,465],[225,465],[225,512],[216,512]]],
    [12,[[153,468],[165,469],[162,524],[150,523]]],
    [13,[[189,550],[205,546],[209,559],[193,563]]],
    [14,[[111,435],[119,435],[116,585],[108,585]]]
  ];
  traceUV('Tajín Congregación',28,[837,1027],50/106,congregationSummits.map(([number,ring])=>[
    'Edificio '+number+' · Contorno superior',ring.map(([x,y])=>[x+475,y+650])
  ]));
  for(const [number] of congregationSummits){
    const name='Tajín Congregación · Edificio '+number;
    add(name+' · Contorno superior',{areaOf:name,
      note:'Contorno interior del basamento leído en la figura 9 de Jiménez Lara. El trazo sigue los segmentos legibles. El encaje en campo y la altura siguen por verificar.'});
  }
  const congregationCentral='Tajín Congregación · Plaza Central';
  add('Tajín Congregación · Edificio 15',{
    center:records.get(congregationCentral).center,areaOf:congregationCentral,
    sector:'Tajín Congregación',kind:'closed',source:librerosStudy,approx:true,
    note:'Hernández Libreros (p. 161) identifica un adoratorio de planta cuadrada en la parte central de la plaza. El punto señala ese sector de forma orientativa. Quedan pendientes la huella y la posición precisa.'});
  for(const [key,court] of [['JP1','5–6'],['JP2','11–12']]){
    const target='Tajín Congregación · Juego de Pelota '+court;
    add('Tajín Congregación · '+key,{...records.get(target),aliasOf:target});
  }
  // Published reference (Hernández Libreros, p. 197), converted to UTM 14N.
  add('San Lorenzo',{center:[670699.4,2259363.6],source:librerosStudy,
    note:'Referencia de Hernández Libreros, p. 197, en las inmediaciones del rancho Tlahuanapa. El ajuste de la figura 10 a ese punto es aproximado.'});
  traceUV('San Lorenzo',29,[568,1360],25/66,[
    [1,[[547,1177],[587,1168],[598,1237],[557,1244]]],
    [2,[[477,1274],[556,1256],[563,1289],[483,1306]]],
    [3,[[443,1303],[475,1297],[500,1458],[466,1461]]],
    [4,[[525,1465],[653,1440],[659,1483],[531,1509]]],
    [5,[[659,1240],[692,1235],[706,1410],[657,1417],[651,1327],[665,1325]]],
    [6,[[595,1245],[658,1239],[662,1278],[598,1283]]],
    [7,[[688,1252],[721,1248],[730,1332],[693,1338]]],
    [8,[[765,1246],[791,1243],[798,1331],[771,1334]]],
    ['Juego de Pelota 7–8',[[722,1253],[766,1248],[771,1331],[729,1334]],true],
    ['Plaza Central',[[484,1300],[597,1281],[661,1280],[652,1328],[658,1414],[531,1463],[499,1455]],true],
    ['Terraza habitacional norte · tramo superior',[[354,1115],[382,1132],[392,1177],[385,1227],[345,1244],[330,1208],[332,1161]],true],
    ['Terraza habitacional norte · tramo intermedio',[[335,1296],[362,1311],[371,1361],[348,1405],[328,1380],[323,1344]],true],
    ['Terraza habitacional norte · tramo inferior',[[351,1517],[380,1524],[406,1567],[395,1599],[373,1626],[345,1612],[334,1582],[340,1549]],true],
    ['Terraza habitacional sur',[[872,1082],[896,1110],[895,1180],[907,1230],[914,1292],[899,1333],[871,1359],[859,1338],[864,1290],[853,1227],[845,1164],[851,1117]],true]
  ]);
  const sanLorenzoWest6='Edificio 6 · Rasgo adosado al poniente';
  traceUV('San Lorenzo',29,[568,1360],25/66,[
    [sanLorenzoWest6,[[595,1250],[609,1249],[609,1271],[595,1272]]]
  ]);
  add('San Lorenzo · '+sanLorenzoWest6,{areaOf:'San Lorenzo · Edificio 6',
    note:'El extremo poniente del Edificio 6 muestra una franja rayada en la figura 10. Su posición y perímetro son aproximados. Falta verificar si el grafismo representa una modificación constructiva o una intervención posterior.'});
  add('San Lorenzo · Juego de Pelota 7–8',{source:librerosStudy,
    note:'Corredor entre los edificios 7 y 8. Hernández Libreros lo clasifica como cancha y publica unos 29 × 16–17 m. Jiménez Lara describió el corredor, pero cuestionó esa función. La identificación como cancha y su huella siguen siendo aproximadas.'});
  for(const label of ['norte · tramo superior','norte · tramo intermedio','norte · tramo inferior','sur']){
    add('San Lorenzo · Terraza habitacional '+label,{
      note:'Jiménez Lara documenta sectores residenciales sobre terrazas parcialmente artificiales en ambos extremos del sitio. El trazo aproxima el borde dibujado junto a los montículos; falta comprobar el límite en campo.'
    });
  }
  add('San Lorenzo · Plaza Central',{source:librerosStudy,
    note:'Plaza definida por los edificios 1 a 6 según la tabla 7. Su perímetro en la maqueta sigue el espacio libre visible en la figura 10 y es aproximado.'});
  for(let number=1;number<=8;number++){
    const detail=number===1?'El reconocimiento publica 8 m de altura para el montículo principal.':'El reconocimiento describe alturas de unos 4 m para los demás montículos.';
    add('San Lorenzo · Edificio '+number,{rise:number===1?8:4,source:librerosStudy,
      note:detail+' Altura representada con un volumen esquemático. Huella de la figura 10 y encaje geográfico aproximados.'});
  }
  // Solid inner lines on the figure 10 crop; leave the dotted end of
  // Building 3 outside the upper contour.
  const sanLorenzoSummits=[
    [1,[[240,98],[261,93],[269,133],[246,139]]],
    [2,[[170,189],[230,176],[234,190],[174,203]]],
    [3,[[137,225],[148,223],[161,282],[150,284]]],
    [4,[[219,383],[322,361],[326,382],[223,404]]],
    [5,[[345,161],[361,159],[371,304],[348,308],[341,253],[349,250]]],
    [6,[[293,163],[329,161],[330,179],[294,181]]],
    [7,[[374,174],[393,172],[398,225],[379,228]]],
    [8,[[454,169],[463,168],[467,224],[458,226]]]
  ];
  traceUV('San Lorenzo',29,[568,1360],25/66,sanLorenzoSummits.map(([number,ring])=>[
    'Edificio '+number+' · Contorno superior',ring.map(([x,y])=>[x+319,y+1090])
  ]));
  for(const [number] of sanLorenzoSummits){
    const name='San Lorenzo · Edificio '+number;
    add(name+' · Contorno superior',{areaOf:name,surfaceRise:records.get(name).rise,
      note:'Contorno interior de línea continua en la figura 10. Encaje aproximado sobre el volumen del basamento. La cota propia de este contorno queda por comprobar.'});
  }
  for(const [label,parent,ring,note] of [
    ['Edificio 1 · Cuerpo de la cima','Edificio 1',[[247,104],[258,101],[263,128],[251,132]],
      'El plano muestra una huella menor dentro del contorno superior del montículo principal. Encaje aproximado y altura propia por confirmar.'],
    ['Edificio 3 · Prolongación discontinua','Edificio 3',[[137,282],[163,278],[178,365],[150,369]],
      'Prolongación dibujada con línea discontinua más allá del cuerpo de trazo continuo. La huella aproxima el área indicada. Falta comprobar hasta dónde se conserva el basamento.']
  ]){
    traceUV('San Lorenzo',29,[568,1360],25/66,[[label,ring.map(([x,y])=>[x+319,y+1090])]]);
    add('San Lorenzo · '+label,{areaOf:'San Lorenzo · '+parent,note});
  }
  // Published site reference, Hernández Libreros p. 229.
  add('Tlahuanapa',{center:[671165.1,2259183.8],source:librerosStudy,
    note:'También denominado Tlahuanapa B. El punto se basa en la referencia publicada; el encaje de la figura 11 es aproximado.'});
  traceUV('Tlahuanapa',31,[500,590],.33,[
    [1,[[396,503],[514,462],[543,511],[424,554]]],
    [2,[[382,770],[462,735],[497,774],[414,809]]],
    [3,[[420,672],[501,661],[514,722],[434,734]]],
    [4,[[572,663],[683,642],[712,727],[602,748]]],
    [5,[[354,544],[404,546],[398,622],[348,620]]],
    ['Edificio 1 · Plataforma superior',[[414,510],[505,480],[524,504],[431,535]]],
    ['Edificio 2 · Plataforma superior',[[407,774],[458,752],[474,767],[422,790]]],
    ['Edificio 1 · Contorno intermedio',[[404,507],[511,468],[535,509],[425,549]]],
    ['Edificio 2 · Contorno intermedio',[[392,770],[460,740],[489,773],[418,801]]],
    ['Edificio 3 · Contorno intermedio',[[433,676],[491,668],[505,717],[440,725]]],
    ['Edificio 4 · Contorno intermedio',[[581,666],[678,649],[702,722],[607,741]]],
    ['Edificio 3 · Núcleo superior',[[443,682],[486,675],[498,711],[451,720]]],
    ['Edificio 4 · Núcleo superior',[[596,673],[667,659],[690,718],[620,731]]],
    ['Edificio 3 · Contorno de cima',[[457,688],[480,684],[486,703],[462,707]]],
    ['Edificio 4 · Contorno de cima',[[614,688],[655,679],[664,699],[622,709]]],
    ['Rasgo oriental norte',[[815,522],[823,521],[828,527],[826,538],[820,543],[813,535]]],
    ['Rasgo oriental sur',[[801,566],[808,565],[811,572],[808,581],[802,583],[797,577]]],
    ['Plaza',[[404,547],[419,554],[540,515],[645,552],[676,643],[572,663],[512,679],[501,661],[429,670],[402,621]],true]
  ]);
  for(const [number,label,rise] of [[1,'Plataforma',4],[2,'Plataforma',4],[3,'Núcleo',6],[4,'Núcleo',6]]){
    add('Tlahuanapa · Edificio '+number+' · '+label+' superior',{
      surfaceRise:rise,note:'Contorno interior del basamento dibujado en la figura 11. Su posición relativa deriva del croquis; el perímetro y la cota sobre el basamento son aproximados.'
    });
  }
  for(const number of [1,2,3,4]){
    const parent='Tlahuanapa · Edificio '+number;
    add(parent+' · Contorno intermedio',{areaOf:parent,
      note:'Línea entre el perímetro basal y el contorno superior en la figura 11. Se marca como aproximada. Falta un corte para comprobar a qué altura se encontraba.'});
  }
  for(const number of [3,4]){
    const parent='Tlahuanapa · Edificio '+number;
    add(parent+' · Contorno de cima',{areaOf:parent,surfaceRise:6,
      note:'Línea más interior del basamento en la figura 11. El encaje sobre la cima es aproximado y queda por comprobar si el contorno delimita una construcción independiente.'});
  }
  for(const direction of ['norte','sur']){
    add('Tlahuanapa · Rasgo oriental '+direction,{
      note:'Rasgo sin clave dibujado entre la plaza y el camino oriental en la figura 11. El trazo y la ubicación son aproximados. Queda pendiente comprobar si es una construcción.'});
  }
  const [tlahuanapaEast,tlahuanapaNorth]=records.get('Tlahuanapa').center;
  for(const [letter,x,y] of [['A',939,635],['B',939,674]]){
    add('Tlahuanapa · Trazo parcial al otro lado del camino '+letter,{
      center:[tlahuanapaEast-(y-590)*.33,tlahuanapaNorth-(x-500)*.33],
      areaOf:'Tlahuanapa',sector:'Tlahuanapa',region:true,kind:'closed',approx:true,source:uvPlans+'#page=31',
      note:'Trazo abierto en el extremo de la figura 11, del lado del camino opuesto a la plaza. El punto marca aproximadamente el fragmento visible. Falta verificar si es un vestigio constructivo y delimitar su huella.'});
  }
  add('Tlahuanapa · Área habitacional al norte',{areaOf:'Tlahuanapa',kind:'closed',sector:'Tlahuanapa',
    source:uvPlans+'#page=30',note:'Área al norte de los edificios mayores según el reconocimiento. Jiménez Lara registra siete construcciones menores en el sitio. El croquis público sólo permite ubicar algunas de las huellas y aún falta delimitar el área habitacional.'});
  add('Tlahuanapa · Edificio 5',{source:librerosStudy,
    note:'Candidato al montículo 5 de la tabla 10. Se interpreta como el rectángulo discontinuo al norte de la plaza en la figura 11. Clave, perímetro y encaje geográfico aproximados.'});
  add('Tlahuanapa · Plaza',{source:librerosStudy,
    note:'Plaza Central según la tabla 10, delimitada por 1, 3, 4 y el candidato a Edificio 5. Trazo aproximado. El pozo de Pemex documentado dentro de la plaza es moderno.'});
  for(const [number,rise] of [[1,4],[2,4],[3,6],[4,6]]){
    add('Tlahuanapa · Edificio '+number,{rise,source:librerosStudy,
      note:'Montículo con altura publicada de '+rise+' m. Volumen esquemático sobre una huella aproximada de la figura 11.'});
  }
  // Central plate detail on p. 35, doubled from the crop beginning at (675,800).
  const serafinFeatures=[
    [1,[[319,868],[382,852],[396,903],[318,922]]],
    [2,[[206,630],[278,625],[290,761],[219,771]]],
    [3,[[202,563],[270,554],[276,607],[207,614]]],
    [4,[[172,483],[234,463],[248,494],[185,514]]],
    [5,[[154,432],[213,409],[230,447],[166,469]]],
    [6,[[341,713],[388,710],[391,758],[344,763]]],
    [7,[[405,746],[463,748],[461,775],[402,772]]],
    [8,[[410,703],[431,706],[424,741],[406,737]]],
    [9,[[470,705],[499,709],[493,755],[467,750]]],
    [10,[[420,558],[460,559],[453,671],[415,666]]],
    [11,[[471,558],[536,562],[532,676],[466,671]]],
    [12,[[307,557],[368,555],[371,610],[309,614]]],
    [13,[[329,464],[404,497],[385,539],[311,506]]],
    [14,[[446,488],[475,499],[465,533],[437,522]]],
    [15,[[493,497],[512,503],[502,542],[483,536]]],
    [16,[[368,401],[597,477],[585,516],[361,441]]],
    [17,[[345,361],[374,359],[378,388],[347,392]]],
    [18,[[287,308],[348,347],[335,367],[274,326]]],
    [19,[[504,757],[625,830],[610,866],[487,786]]],
    [20,[[533,709],[658,783],[629,824],[508,750]]],
    [21,[[726,633],[786,646],[752,782],[693,772]]],
    [22,[[635,499],[752,537],[734,580],[620,540]]],
    [23,[[1216,157],[1246,144],[1265,178],[1232,192]]],
    [24,[[1164,59],[1197,59],[1195,120],[1164,119]]],
    [25,[[1220,58],[1253,71],[1244,89],[1210,75]]],
    [26,[[1279,75],[1304,71],[1312,129],[1286,134]]],
    [27,[[1281,174],[1344,175],[1344,201],[1280,201]]],
    [28,[[1217,201],[1242,225],[1231,237],[1207,213]]],
    [29,[[1169,145],[1197,141],[1204,190],[1177,196]]],
    [30,[[1222,143],[1232,138],[1239,147],[1228,153]]],
    ['Juego de Pelota 19–20',[[505,751],[512,746],[632,821],[625,830]],true],
    ['Juego de Pelota 10–11',[[460,563],[471,563],[466,667],[453,667]],true],
    ['Juego de Pelota 4–5',[[168,469],[229,447],[235,462],[173,482]],true],
    ['Juego de Pelota 2–3',[[207,615],[274,608],[276,625],[207,632]],true],
    ['Plaza A',[[281,637],[307,613],[370,611],[413,631],[416,696],[402,705],[386,710],[341,713],[304,747],[285,743]],true],
    ['Plaza B',[[431,709],[468,708],[466,749],[426,745]],true],
    ['Plaza C',[[214,404],[275,328],[337,367],[361,391],[371,401],[357,458],[327,463],[310,505],[250,495],[235,462]],true],
    ['Terraza de la Plaza B',[[335,708],[352,698],[395,692],[469,695],[505,709],[502,746],[482,770],[457,784],[388,779],[350,770],[338,749]],true],
    ['Plaza D',[[334,860],[399,776],[461,779],[484,793],[518,828],[441,880],[396,895],[383,851]],true],
    ['Plaza E',[[1198,89],[1246,94],[1278,87],[1285,136],[1250,143],[1199,143]],true],
    ['Plaza F',[[1242,192],[1266,180],[1279,178],[1280,201],[1295,203],[1261,224],[1244,223],[1229,205]],true],
    ['Plaza Central',[[543,558],[624,554],[724,590],[692,721],[657,780],[538,706]],true]
  ];
  traceUV('Serafín',35,[900,1120],100/105,serafinFeatures.map(([label,ring,underlay])=>[
    label,ring.map(([x,y])=>[675+x/2,800+y/2]),underlay
  ]));
  const serafinPlazaTraces=[
    ['Rasgo cuadrangular de la Plaza Central',[[635,693],[651,702],[644,717],[626,708]],
      'Rasgo sin clave al poniente del Edificio 21, dentro de la Plaza Central.'],
    ['Rasgo cuadrangular al norte del Edificio 22',[[634,475],[652,476],[653,494],[634,493]],
      'Símbolo cuadrangular sin clave al norte del Edificio 22, junto al camino dibujado en el plano.']
  ];
  traceUV('Serafín',35,[900,1120],100/105,serafinPlazaTraces.map(([name,ring])=>[
    name,ring.map(([x,y])=>[675+x/2,800+y/2])
  ]));
  for(const [name,,note] of serafinPlazaTraces){
    add('Serafín · '+name,{note:note+' Contorno provisional leído en la figura 13. Falta confirmar en campo la naturaleza del rasgo y su ubicación precisa.'});
  }
  // Inner contours visible in the same crop used for the basements.
  const serafinSummits=[
    [2,[[231,664],[259,662],[265,732],[237,736]]],
    [3,[[223,578],[251,575],[253,589],[225,591]]],
    [10,[[435,574],[446,574],[441,652],[430,650]]],
    [18,[[288,319],[334,349],[330,354],[284,324]]],
    [19,[[506,771],[609,835],[603,848],[499,783]]],
    [22,[[644,514],[727,544],[720,558],[637,528]]],
    [24,[[1176,70],[1186,70],[1185,109],[1175,109]]],
    [27,[[1294,182],[1330,182],[1330,193],[1294,193]]],
    [28,[[1217,209],[1234,226],[1230,230],[1213,213]]]
  ];
  traceUV('Serafín',35,[900,1120],100/105,serafinSummits.map(([number,ring])=>[
    'Edificio '+number+' · Contorno superior',ring.map(([x,y])=>[675+x/2,800+y/2])
  ]));
  for(const [number] of serafinSummits){
    const name='Serafín · Edificio '+number;
    add(name+' · Contorno superior',{areaOf:name,
      note:'Contorno interior visible en la figura 13 de Jiménez Lara. Trazado y emplazamiento aproximados. La altura del cuerpo superior sigue por verificar.'});
  }
  // Retain the interruption in Building 16 where the map shows the road.
  const serafinAdditional=[
    [5,'Contorno superior',[[169,438],[204,425],[211,443],[177,454]]],
    [6,'Contorno superior',[[358,731],[374,730],[375,744],[359,745]]],
    [9,'Contorno superior',[[478,715],[489,716],[486,742],[476,741]]],
    [12,'Contorno superior',[[322,575],[348,573],[349,595],[322,596]]],
    [13,'Contorno interior del tramo visible',[[346,495],[367,503],[363,514],[342,505]]],
    [16,'Contorno superior · tramo noroeste',[[380,415],[433,434],[429,444],[376,426]]],
    [16,'Contorno superior · tramo sureste',[[484,455],[584,488],[580,500],[480,467]]],
    [17,'Contorno superior',[[352,369],[369,368],[370,382],[354,384]]],
    [20,'Contorno superior',[[552,743],[611,779],[607,787],[548,751]]],
    [21,'Contorno superior',[[741,674],[753,678],[734,736],[726,732]]],
    [23,'Contorno superior',[[1230,163],[1244,157],[1251,174],[1237,180]]],
    [25,'Contorno superior',[[1220,65],[1246,75],[1243,81],[1217,72]]],
    [26,'Contorno superior',[[1287,83],[1298,81],[1305,123],[1294,126]]],
    [29,'Contorno superior',[[1178,153],[1189,152],[1194,183],[1184,185]]]
  ];
  traceUV('Serafín',35,[900,1120],100/105,serafinAdditional.map(([number,label,ring])=>[
    'Edificio '+number+' · '+label,ring.map(([x,y])=>[675+x/2,800+y/2])
  ]));
  for(const [number,label] of serafinAdditional){
    const name='Serafín · Edificio '+number;
    add(name+' · '+label,{areaOf:name,
      note:'Tramo interior legible en la figura 13 de Jiménez Lara. El trazado y el emplazamiento son aproximados. La cota y la continuidad bajo los tramos interrumpidos siguen por verificar.'});
  }
  traceUV('Serafín',35,[900,1120],100/105,[
    ['Área habitacional norte',[[524,1029],[574,1025],[623,1042],[612,1113],[637,1170],[673,1224],[635,1279],[603,1303],[571,1248],[541,1173],[525,1106]],true],
    ['Área habitacional principal',[[665,1016],[695,976],[742,961],[788,995],[805,1058],[786,1111],[803,1195],[815,1259],[780,1286],[733,1254],[674,1228],[628,1166],[610,1095],[621,1043]],true],
    ['Área habitacional oeste',[[526,1519],[570,1472],[651,1452],[716,1507],[811,1553],[924,1549],[1046,1606],[1126,1674],[1130,1752],[1065,1793],[972,1792],[911,1730],[794,1748],[665,1738],[643,1677],[588,1615]],true]
  ]);
  for(const label of ['norte','principal','oeste']){
    add('Serafín · Área habitacional '+label,{
      note:'Sector rotulado en la figura 13 de Jiménez Lara. La superficie aproxima la extensión indicada por sus límites interrumpidos y los vestigios vecinos. La función residencial se refiere al sector; los edificios individuales conservan su identificación propia.'
    });
  }
  const [serafinE,serafinN]=records.get('Serafín').center;
  for(const [label,x,y] of [
    ['Sondeo junto al arroyo',707,987],
    ['Sondeo junto al par de edificios 4 y 5',688,1025],
    ['Sondeo junto a los edificios 11 y 15',936,1074],
    ['Sondeo del montículo al oeste del Edificio 2',683,1170],
    ['Sondeo al noroeste del Edificio 2',754,1217],
    ['Pozo 1–88',881,1293],
    ['Sondeo del grupo occidental norte',629,1559],
    ['Sondeo del grupo occidental intermedio',670,1660],
    ['Sondeo del extremo occidental',1024,1774]
  ]){
    add('Serafín · '+label,{
      center:[serafinE-(y-1120)*100/105,serafinN-(x-900)*100/105],approx:true,region:true,
      kind:'closed',sector:'Serafín',source:uvPlans+'#page=35',
      note:'Punto de excavación identificado por el símbolo de pozo de la figura 13. El emplazamiento se transfirió del plano histórico y es aproximado.'
    });
  }

  for(const [label,detail] of [
    ['Juego de Pelota 19–20','JP1, entre los edificios 19 y 20. La tabla 9 publica 70 × 7 m.'],
    ['Juego de Pelota 10–11','JP2, entre los edificios 10 y 11. La tabla 9 publica 53 × 5 m.'],
    ['Juego de Pelota 4–5','JP3, entre los edificios 4 y 5. La tabla 9 indica unos 31 × 7 m.'],
    ['Juego de Pelota 2–3','JP4, entre los edificios 2 y 3. Es la cuarta cancha descrita por Hernández Libreros; el recuento histórico consigna tres.'],
    ['Plaza A','Espacio entre los edificios 2, 6, 8, 10 y 12, junto a la terraza de la Plaza B según la tabla 9.'],
    ['Plaza B','Plaza entre los edificios 7, 8 y 9 sobre una terraza baja, según la tabla 9 y la descripción de la p. 223.'],
    ['Plaza C','Espacio definido por los edificios 4, 5, 13, 16, 17 y 18 según la tabla 9.'],
    ['Terraza de la Plaza B','La descripción publicada indica un desnivel de cerca de 1 m. La huella sigue el borde esquemático del plano y la maqueta señala su extensión en planta.'],
    ['Plaza D','Espacio definido por los edificios 1, 7 y 19 en la tabla 9.'],
    ['Plaza E','Espacio definido por los edificios 23, 24, 25, 26 y 29, con el adoratorio 30 al centro según la tabla 9.'],
    ['Plaza F','Espacio entre los edificios 23, 27 y 28 según la tabla 9.']
  ]){
    add('Serafín · '+label,{source:librerosStudy,note:detail+' Trazo interpretado sobre la figura 13 de Jiménez Lara. Contorno y posición geográfica aproximados.'});
  }


  add('Morgadal Comunidad',{center:[671730.3,2257744],source:librerosStudy,
    note:'También citado como Morgadal Congregación. Punto de referencia de Hernández Libreros, p. 171. El encaje exacto de la figura 12 sigue pendiente.'});
  // Fig. 12 does not show a scale bar. Use the reported 69.60 m length of
  // building 3 (Hernández Libreros, p. 175), and locate 14 north of 1.
  traceUV('Morgadal Comunidad',33,[823,602],69.6/315,[
    [1,[[1117,661],[1231,705],[1177,836],[1059,792]]],
    [2,[[843,783],[1038,836],[1021,889],[828,837]],false,'house'],
    [3,[[834,450],[1138,537],[1122,586],[818,502]],false,'house'],
    [4,[[1043,367],[1114,394],[1085,457],[1017,428]]],
    [5,[[961,351],[1035,380],[999,449],[931,421]]],
    [6,[[910,428],[992,455],[980,485],[899,456]]],
    [7,[[856,327],[937,363],[909,414],[831,378]]],
    [8,[[817,387],[846,397],[824,454],[794,442]]],
    [9,[[757,760],[819,775],[807,827],[742,813]]],
    [10,[[655,679],[733,724],[695,788],[617,742]]],
    [11,[[528,565],[600,605],[540,708],[466,671]]],
    [12,[[616,477],[664,500],[617,585],[569,562]]],
    [13,[[675,381],[732,408],[689,490],[632,461]]],
    [14,[[417,486],[497,539],[449,610],[369,560]]],
    [15,[[709,304],[771,331],[745,381],[685,354]]],
    ['Plaza Central',[[655,568],[802,492],[1114,585],[1060,759],[825,811],[730,724]],true],
    ['Plaza A',[[985,452],[1041,433],[1104,450],[1128,530],[984,490]],true],
    ['Plaza B',[[838,397],[902,412],[899,449],[872,461],[825,448]],true],
    ['Plaza C',[[500,508],[562,397],[626,383],[669,401],[631,468],[615,477],[567,561],[530,563]],true],
    ['Terraza principal',[[350,467],[430,360],[501,335],[553,338],[636,363],[712,308],[800,351],[853,330],[945,324],[1109,388],[1139,525],[1234,613],[1305,685],[1307,789],[1288,867],[1249,925],[1192,964],[1093,969],[948,982],[819,844],[638,827],[583,767],[503,766],[451,709],[423,634],[365,577]],true],
    ['Borde de la terraza baja',[[335,808],[405,886],[470,909],[536,913],[620,902],[711,916],[781,945],[846,988],[932,1000],[1017,993],[1098,974],[1168,976],[1240,948],[1260,931],[1248,958],[1174,989],[1101,988],[1024,1007],[931,1013],[838,1001],[765,962],[706,932],[620,918],[534,929],[462,921],[397,900],[335,825]],true],
    ['Edificio 1 · Plataforma de la cima',[[1134,717],[1172,732],[1156,777],[1117,762]]],
    ['Edificio 14 · Plataforma de la cima',[[420,530],[453,549],[437,575],[405,555]]]
  ]);
  for(const [letter,flanks] of [['A','3, 4, 5 y 6'],['B','3, 6, 7 y 8'],['C','11, 12, 13 y 14']]){
    add('Morgadal Comunidad · Plaza '+letter,{source:librerosStudy,
      note:'Plaza definida por los edificios '+flanks+' según la tabla 5. El espacio se dibujó sobre la figura 12 de Jiménez Lara. Contorno y emplazamiento aproximados.'});
  }
  add('Morgadal Comunidad · Edificio 15',{source:librerosStudy,
    note:'Identificación provisional del basamento discontinuo junto al Edificio 13. Hernández Libreros (p. 174) sitúa el 15 junto a los edificios 12 y 13 en el borde de la Plaza C. Clave, huella y emplazamiento aproximados.'});
  add('Morgadal Comunidad · Terraza principal',{
    note:'Terraza semiantrópica descrita por Jiménez Lara junto a la plaza principal. El perímetro interpreta los quiebres visibles y cierra los tramos sin línea en la figura 12. Emplazamiento y desnivel aproximados.'
  });
  add('Morgadal Comunidad · Borde de la terraza baja',{
    note:'Trazo discontinuo junto al arroyo en la figura 12. Es un candidato a representar el límite de la segunda terraza que menciona Jiménez Lara. Su delimitación y alzado requieren cotejo de campo.'
  });
  for(const number of [1,14]){
    add('Morgadal Comunidad · Edificio '+number+' · Plataforma de la cima',{
      note:'Contorno interior del basamento identificado por Jiménez Lara como templo. El trazo sigue la figura 12; el encaje es aproximado y el alzado de la cima queda pendiente.'
    });
  }
  for(const name of ['Edificio 2','Edificio 3']){
    add('Morgadal Comunidad · '+name,{note:'Posible uso habitacional según Jiménez Lara. Huella tomada de la figura 12. Escala y emplazamiento aproximados.'});
  }

  // Inner lines in Fig. 12. Keep the uninterrupted segments of the
  // published contours and use the same registration as their basements.
  const morgadalAnnex='Rasgo adosado al Edificio 5';
  traceUV('Morgadal Comunidad',33,[823,602],69.6/315,[
    [morgadalAnnex,[[608,44],[647,58],[636,83],[598,68]].map(([x,y])=>[329+x,279+y])]
  ]);
  add('Morgadal Comunidad · '+morgadalAnnex,{areaOf:'Morgadal Comunidad · Edificio 5',
    note:'Contorno cuadrangular sin clave que toca un extremo del Edificio 5 en la figura 12. Ubicación aproximada. Su función y su relación constructiva con el edificio quedan por comprobar.'});
  const [morgadalCommunityE,morgadalCommunityN]=records.get('Morgadal Comunidad').center;
  // Solid squares have no legend. Map their centres without using their
  // drawn size as archaeological dimensions.
  for(const [label,[x,y],parent] of [
    ['Plaza Central',[374,325],'Plaza Central'],
    ['junto al extremo del Edificio 3',[849,320],'Edificio 3'],
    ['entre los edificios 1 y 3',[864,365],'Plaza Central'],
    ['al costado del Edificio 1',[734,467],'Edificio 1'],
    ['al pie del Edificio 1',[768,553],'Edificio 1'],
    ['junto al Edificio 9',[440,577],'Edificio 9']
  ]){
    const scale=69.6/315;
    add('Morgadal Comunidad · Símbolo sin clave '+label,{
      center:[morgadalCommunityE-(279+y-602)*scale,morgadalCommunityN-(329+x-823)*scale],
      areaOf:'Morgadal Comunidad · '+parent,approx:true,kind:'closed',sector:'Morgadal Comunidad',
      source:uvPlans+'#page=33',
      note:'Cuadro sólido sin leyenda en la figura 12. El punto sitúa aproximadamente el símbolo en el plano. Su identificación como vestigio arqueológico y sus dimensiones quedan pendientes.'});
  }
  const morgadalCommunitySummits=[
    [2,[[553,535],[655,561],[649,580],[546,552]]],
    [3,[[543,198],[758,261],[752,278],[537,219]]],
    [4,[[728,117],[752,128],[744,147],[719,137]]],
    [5,[[639,99],[678,112],[664,143],[624,129]]],
    [6,[[586,159],[648,181],[644,191],[581,170]]],
    [7,[[537,73],[578,89],[570,107],[529,91]]],
    [8,[[487,122],[501,129],[490,154],[477,148]]],
    [9,[[439,499],[468,506],[463,530],[432,523]]],
    [10,[[333,426],[373,450],[357,477],[318,455]]],
    [11,[[199,316],[246,340],[210,389],[167,367]]],
    [12,[[289,221],[306,230],[279,274],[265,269]]],
    [13,[[349,135],[371,145],[352,184],[330,174]]],
    [15,[[389,38],[425,55],[411,81],[376,66]]]
  ];
  traceUV('Morgadal Comunidad',33,[823,602],69.6/315,morgadalCommunitySummits.map(([number,ring])=>[
    'Edificio '+number+' · Contorno interior',ring.map(([x,y])=>[329+x,279+y]),
    false,records.get('Morgadal Comunidad · Edificio '+number).kind
  ]));
  for(const [number] of morgadalCommunitySummits){
    const name='Morgadal Comunidad · Edificio '+number;
    add(name+' · Contorno interior',{areaOf:name,
      note:'Línea interior visible en la figura 12 de Jiménez Lara. Trazo y encaje aproximados. El desnivel respecto a la base y la continuidad de los tramos perdidos siguen pendientes.'});
  }

  const minorVestiges=[
    ['San Lorenzo',29,[568,1360],25/66,[
      [352,1165,6,10],[369,1155,7,5],[369,1178,5,10],[353,1192,5,12],
      [337,1315,4,8],[340,1348,4,9],[340,1552,4,8],[356,1569,9,6],[377,1551,9,6],
      [865,1123,4,8],[854,1142,4,9],[872,1144,4,7],[868,1165,4,8],[883,1200,4,9],[894,1254,4,9],[896,1278,5,9],
      [384,1580,10,5]]],
    ['Tajín Congregación',28,[837,1027],50/106,[
      [772,701,8,3],[801,722,7,4],[585,877,12,8],[571,910,18,14],[544,954,6,11],[522,1162,31,24],[544,1210,26,22]]],
    ['Serafín',35,[900,1120],100/105,[
      [546,1066,10,14],[553,1120,10,12],[577,1218,12,10],[613,1230,13,11],[595,1261,10,13],
      [685,1174,12,20],[723,1104,8,8],[738,1204,10,10],[724,1216,9,10],[790,1222,9,7],
      [629,1478,15,8],[594,1513,8,14],[658,1514,19,10],[611,1553,15,12],[656,1568,14,14],
      [696,1544,15,9],[670,1660,17,11],[665,1714,25,18],[735,1712,20,13],[778,1733,14,8],
      [987,1671,10,10],[973,1704,12,10],[1032,1682,16,12],[1018,1721,11,16],[1039,1768,11,13],
      [635,894,7,9],[651,908,5,7],[905,850,13,8],[928,810,12,8],[987,831,13,9],
      [1064,1029,10,8],[1098,1035,13,8],[1077,1059,9,11],[1124,1045,10,9],
      [1150,1148,10,8],[1087,1240,10,7],[954,1369,15,8],
      [1312,1039,9,6],[1330,1051,10,6],[1345,1043,8,6],
      [1275,1187,10,9],[1305,1184,9,8],[1304,1210,8,8],
      [1251,1475,9,10],[1241,1513,11,8],[1305,1493,10,7]]]
  ];
  for(const [site,page,anchor,scale,vestiges] of minorVestiges){
    traceUV(site,page,anchor,scale,vestiges.map(([x,y,rx,ry],i)=>[
      'Vestigio menor '+(i+1),Array.from({length:8},(_,k)=>{
        const theta=k*Math.PI/4;
        return [x+rx*Math.cos(theta),y+ry*Math.sin(theta)];
      })
    ]));
    for(let i=1;i<=vestiges.length;i++){
      add(site+' · Vestigio menor '+i,{note:'Rasgo menor dibujado en el plano histórico. Rótulo de inventario provisional; función habitacional y perímetro sin confirmar.'});
    }
  }

  for(const [number,direction] of [[1,'norte'],[2,'sur']]){
    const target='Tlahuanapa · Rasgo oriental '+direction;
    add('Tlahuanapa · Vestigio menor '+number,{...records.get(target),aliasOf:target});
  }

  const coatzintlaReport='https://proyectos2020.inah.gob.mx/Proyectos/data/avancesAdjuntos/23084_Realizado.pdf';
  const corralillosStudy='https://www.academia.edu/51634142/Tesis_Lic_UV_Luis_%C3%81ngel_H_Libreros_2017_Un_estudio_de_distribuci%C3%B3n_espacial_de_los_conjuntos_de_estructuras_arquitect%C3%B3nicas_en_la_regi%C3%B3n_centro_norte_de_Veracruz_y_parte_de_la_Sierra_Norte_de_Puebla_durante_el_periodo_Cl%C3%A1sico';
  // UTM 14N. The report interchanges the latitude/longitude labels;
  // the magnitudes and locality establish which axis and hemisphere to use.
  add('Corralillos',{center:[654754.2,2265915.8],region:true,approx:true,kind:'closed',source:corralillosStudy,
    sector:'Proyecto Arqueológico Coatzintla',note:'Referencia regional de Hernández Libreros, p. 106. Señala el área del sitio; faltan controles para encajar la planta de los conjuntos A, B y C.'});
  for(const [letter,center,page] of [
    ['E',[652394.8,2264049.5],21],['F',[651518.1,2264872],22],['G',[652171,2269644.2],23]
  ]){
    add('Conjunto '+letter,{center,region:true,approx:true,kind:'closed',source:coatzintlaReport+'#page='+page,
      note:(letter==='G'?'También denominado La Estrella. ':'')+'Referencia del sector a partir de las coordenadas históricas del informe. Datum original y huellas individuales por verificar.'});
  }
  add('Conjunto D',{areaOf:'Corralillos',catalogOnly:true,kind:'house',
    sector:'Proyecto Arqueológico Coatzintla',source:coatzintlaReport+'#page=20',
    note:'Unidad habitacional documentada con nueve edificios alrededor de una plaza, sobre dos terrazas. La lámina topográfica de la p. 14 señala el conjunto. Su encaje geográfico y las huellas individuales quedan por cotejar.'});
  for(const [name,areaOf,page,note] of [
    ['Corralillos · Edificio cortado por la carretera','Conjunto A',15,
      'Basamento del Conjunto A que el informe registra como mutilado por la carretera hacia Corralillo y La Palma. El cruce es una referencia histórica para el registro del plano. Falta identificar la clave del edificio y la huella conservada.'],
    ['Corralillos · Plataforma del edificio mayor del Conjunto A','Edificio mayor del Conjunto A',16,
      'Plataforma baja sobre la que se levanta el edificio dominante. El informe ubica las dos canchas propuestas al este del edificio. Falta delimitar la plataforma.'],
    ['Corralillos · Muro sur de la plaza entre A y B','Corralillos',17,
      'Muro estucado de piedra en talud, orientado de este a oeste, de unos 3 m de altura media. Marca el cambio de nivel hacia las plazas de acceso.'],
    ['Corralillos · Tres plazas de acceso al Conjunto B','Conjunto B',17,
      'Tres plazas junto al muro en talud. El informe describe cinco edificios pequeños alrededor de cada plaza. Queda por cotejar si algún edificio delimita más de una plaza y cómo corresponden a las claves del inventario.'],
    ['Corralillos · Edificio con nichos del Conjunto B','Conjunto B',26,
      'Edificio que remata la sucesión de plazas en la pendiente del Conjunto B. Falta establecer su correspondencia con los edificios numerados.'],
    ['Corralillos · Plaza de la cima del Conjunto C','Conjunto C',19,
      'Plaza en la cima del cerro, delimitada por montículos pequeños. Falta cotejar su perímetro con las plazas numeradas del catálogo.']
  ]){
    add(name,{areaOf,catalogOnly:true,kind:'closed',sector:'Proyecto Arqueológico Coatzintla',
      source:coatzintlaReport+'#page='+page,note});
  }
  for(const [name,areaOf,note] of [
    ['Conjunto de La Laja','Corralillos','Conjunto menor aislado. El reconocimiento registró montículos pequeños hacia La Laja. Falta individualizar sus huellas.'],
    ['Conjunto de la comunidad Corralillo','Corralillos','Conjunto menor con una cancha documentada. El informe registra daños extensos por la expansión habitacional.'],
    ['Juego de pelota de la comunidad Corralillo','Conjunto de la comunidad Corralillo','Cancha del conjunto menor de la comunidad, citada en el reconocimiento. Falta comprobar su huella y qué partes se conservan.'],
    ['Conjunto de La Limonera','Corralillos','Conjunto menor aislado con un juego de pelota documentado.'],
    ['Juego de pelota de La Limonera','Conjunto de La Limonera','Cancha citada en el reconocimiento. Faltan la planta y los puntos de control para situarla.']
  ]){
    add(name,{areaOf,catalogOnly:true,kind:'closed',sector:'Proyecto Arqueológico Coatzintla',
      source:coatzintlaReport+'#page=19',note});
  }
  for(const name of ['La Estrella','Zacate Colorado']){
    add(name,{...records.get('Conjunto G'),aliasOf:'Conjunto G',
      note:'Denominación documentada del sitio que el proyecto registra como Conjunto G. Marcador regional aproximado basado en las coordenadas históricas.'});
  }
  for(const [name,areaOf,page,note] of [
    ['Terrazas de los edificios del Conjunto D','Conjunto D',20,'Dos terrazas soportan los edificios que rodean la plaza. El informe registra refuerzos de piedra en partes del talud.'],
    ['Terrazas meridionales del Conjunto D','Conjunto D',20,'Serie de terrazas escalonadas de tierra al sur del conjunto. Falta delimitar cada tramo.'],
    ['Montículo perdido del Conjunto G','Plataforma del Conjunto G',23,'Segundo montículo descrito sobre la plataforma de La Estrella. El informe registra su pérdida y queda por ubicar su huella histórica.'],
    ['Plaza rectangular del Conjunto E','Conjunto E',21,'Plaza con eje este–oeste y dos montículos en su sector oriental.'],
    ['Posible plataforma de los montículos orientales del Conjunto E','Plaza rectangular del Conjunto E',21,'El informe propone que los dos montículos orientales comparten plataforma. Su existencia y sus límites requieren verificación.'],
    ['Terrazas meridionales del Conjunto E','Conjunto E',21,'Terrazas y montículos pequeños observados al sur de la plataforma principal. Falta una planta que individualice las huellas.'],
    ['Edificios occidentales del Conjunto E','Conjunto E',22,'Edificios reconocidos al oeste del conjunto. El informe indica que el croquis de ese sector quedó incompleto.'],
    ['Terrazas enlajadas del Conjunto F','Conjunto F',22,'Terrazas alargadas de este a oeste, con alineamientos de lajas y sectores de origen natural.'],
    ['Corredor enlajado del Conjunto F','Conjunto F',22,'Corredor junto al montículo. El informe lo describe primero al noroeste y luego al noreste. Su lado exacto queda pendiente.']
  ]){
    add(name,{areaOf,catalogOnly:true,kind:'closed',sector:'Proyecto Arqueológico Coatzintla',
      source:coatzintlaReport+'#page='+page,note});
  }
  for(const [parent,page,children] of [
    ['Corralillos',24,[
      ['Conjunto A','Conjunto al noreste del sitio. Incluye el edificio mayor y una cancha.'],
      ['Edificio mayor del Conjunto A','Edificio principal identificado en el plano general. El reconocimiento registra unos 40 m de base y 9 m de altura. Se levanta sobre una plataforma baja, al oeste de las dos canchas descritas. Falta confirmar su clave y su huella.'],
      ['Juego de Pelota del Conjunto A','Cancha citada en el plano general del sitio.'],
      ['Conjunto B','Conjunto en una posición elevada sobre la explanada.'],
      ['Conjunto C','Conjunto menor con función habitacional propuesta.']]],
    ['Conjunto D',20,[
      ['Montículo 1 del Conjunto D','Base de unos 88 m² y altura conservada de unos 2 m según el reconocimiento.'],
      ['Plaza del Conjunto D','Plaza de unos 480 m² rodeada por nueve edificios dispuestos sobre dos terrazas.']]],
    ['Conjunto E',21,[
      ['Juego de Pelota del Conjunto E','Cancha identificada en el reconocimiento.'],
      ['Plataforma principal del Conjunto E','Plataforma acondicionada que sostiene tres edificios.'],
      ['Edificio longitudinal del Conjunto E','Ocupa gran parte del ancho de la plataforma y está orientado de sur a norte.'],
      ['Edificios transversales del Conjunto E','Dos edificios paralelos entre sí, perpendiculares al edificio longitudinal.'],
      ['Montículo cuadrado de la plaza del Conjunto E','Uno de los dos montículos hacia el oriente de la plaza.'],
      ['Montículo rectangular de la plaza del Conjunto E','Uno de los dos montículos hacia el oriente de la plaza.'],
      ['Posible altar del Conjunto E','Montículo cuadrangular al noreste de la plataforma principal. Su función es una hipótesis.']]],
    ['Conjunto F',22,[
      ['Montículo principal del Conjunto F','Montículo reconocido sobre una plataforma acondicionada.'],
      ['Plataforma del Conjunto F','Soporte del montículo principal.']]],
    ['Conjunto G',23,[
      ['Plataforma del Conjunto G','Plataforma rectangular orientada de este a oeste.'],
      ['Montículo conservado del Conjunto G','Uno de dos montículos que existieron sobre la plataforma según el informe.'],
      ['Plaza norte del Conjunto G','Plaza menor formada por elevaciones hacia el norte.']]]
  ]){
    for(const [name,note] of children){
      add(name,{areaOf:parent,sector:'Proyecto Arqueológico Coatzintla',source:coatzintlaReport+'#page='+page,note});
    }
  }
  const corralillosAltars=new Set([21,26,27,34,46,47,53,77]);
  for(const [letter,first,last,figure] of [
    ['A',1,10,26],['B',11,47,26],['C',48,66,26],['D',67,74,27],['E',75,81,28]
  ]){
    for(let number=first;number<=last;number++){
      const name='Corralillos · Edificio '+number;
      add(name,{areaOf:'Conjunto '+letter,kind:letter==='D'?'house':'closed',sector:'Corralillos · Conjunto '+letter,
        source:corralillosStudy,note:'Clave del Conjunto '+letter+' en Hernández Libreros (figura '+figure+'). '+
          (corralillosAltars.has(number)?'Identificado como altar en el estudio. ':'')+
          'Pendiente de transferir la huella individual a la maqueta.'});
    }
  }
  for(const [label,note,areaOf] of [
    ['Juego de Pelota 3–4','Conjunto A. Eje este–oeste y cierre junto al edificio 10.','Corralillos'],
    ['Juego de Pelota 6–7','Conjunto A. Eje norte–sur y cierre junto al edificio 5.','Corralillos'],
    ['Juego de Pelota 14–18','Conjunto B. Entre los edificios 14 y 18, con 13 y 17 en los extremos.','Corralillos'],
    ['Posible Juego de Pelota 63–64','Conjunto C. Identificación propuesta por el estudio.','Corralillos'],
    ['Juego de Pelota 76–78','Conjunto E. Cancha entre las dos estructuras de la Plaza I.','Conjunto E']
  ]){
    add('Corralillos · '+label,{areaOf,kind:'closed',sector:'Proyecto Arqueológico Coatzintla',source:corralillosStudy,
      note:note+' La ficha enfoca el sector de referencia hasta georreferenciar el plano.'});
  }
  // Table 2 and figs. 25–28 document the relative arrangement. Keep
  // these entries searchable until the individual plans can be registered.
  for(const [label,group,note] of [
    ['Plaza A','B','La delimitan los edificios 11, 12, 18 y 19. El altar 21 está frente al 11.'],
    ['Plaza B','B','Sobre la Plataforma 2, con los edificios 14–17 y 23–25. Contiene los altares 26 y 27.'],
    ['Plaza C','B','Sobre la Plataforma 3, entre 25 y 30–33. El adoratorio 34 ocupa el espacio central.'],
    ['Plaza D','B','Sobre la Plataforma 4, delimitada por los edificios 41–45.'],
    ['Plaza E','C','Sobre la Plataforma 5, entre 52 y 54–57. Un muro de terraza la limita al oeste.'],
    ['Plaza F','C','Sobre la Plataforma 5, entre 49, 50, 52, 57 y 58. La Plataforma 6 la limita al sur.'],
    ['Plaza G','D','Plaza de unos 480 m². Los edificios 71 y 73 quedan al norte, el 70 al este, el 74 al oeste y el 67, 68 y 69 al sur. El 67 también participa en el borde poniente.'],
    ['Plaza H','E','Sobre la Plataforma 8, entre los edificios 79, 80 y 81.'],
    ['Plaza I','E','Sobre la Plataforma 7, entre 75, 76 y 78. Contiene el adoratorio 77.'],
    ['Plataforma 1','A','El Edificio 2 ocupa la parte central de la cima.'],
    ['Plataforma 2','B','Sostiene la Plaza B.'],
    ['Plataforma 3','B','Sostiene la Plaza C.'],
    ['Plataforma 4','B','Sostiene la Plaza D.'],
    ['Plataforma 5','C','Sostiene las plazas E y F.'],
    ['Plataforma 6','C','Delimita al sur la Plaza F.'],
    ['Plataforma 7','E','Sostiene la Plaza I y la cancha entre 76 y 78.'],
    ['Plataforma 8','E','Sostiene la Plaza H.']
  ]){
    add('Corralillos · '+label,{areaOf:'Conjunto '+group,
      sector:'Corralillos · Conjunto '+group,kind:'closed',source:corralillosStudy,
      note:note+' Distribución documentada en la tabla 2 y las figuras 25–28. Su huella individual queda por georreferenciar.'});
  }
  add('Plaza del Conjunto D',{...records.get('Corralillos · Plaza G'),aliasOf:'Corralillos · Plaza G',
    catalogOnly:true,note:'La plaza residencial descrita en el informe del INAH corresponde a la Plaza G del inventario de Hernández Libreros. El perímetro y las huellas de sus edificios siguen por georreferenciar.'});
  add('Conjunto D',{
    note:'El informe del INAH registra nueve edificios. Hernández Libreros distingue ocho en la figura 27, con claves 67 a 74. El conjunto aparece también en la lámina topográfica de la p. 14 del informe. Falta encajar ambas láminas y cotejar la estructura restante.'});
  add('Santa Luisa',{center:[700353.2,2264790.7],region:true,approx:true,kind:'closed',sector:'Cuenca del río Tecolutla',source:librerosStudy,
    note:'Sitio en la planicie aluvial de Gutiérrez Zamora. La referencia publicada es 97° 04′ 45″ O, 20° 28′ 16″ N, representada con un marcador regional aproximado. La figura 127 reproduce el plano de Wilkerson; falta georreferenciar sus huellas individuales.'});
  const santaLuisaPlazas=[
    ['A','ABCDEF'],['B','ABCHG'],['C','HINGU'],['D','LNMK'],['E','RQP']
  ];
  for(const [letter,buildings] of santaLuisaPlazas){
    add('Santa Luisa · Plaza '+letter,{areaOf:'Santa Luisa',catalogOnly:true,kind:'closed',
      sector:'Santa Luisa',source:librerosStudy,
      note:'Espacio delimitado por los edificios '+[...buildings].join(', ')+', según la descripción de las pp. 212–213. Su huella sigue pendiente de transferir.'});
  }
  for(const letter of 'ABCDEFGHIKLMNOPQRU'){
    const plazas=santaLuisaPlazas.filter(([,buildings])=>buildings.includes(letter)).map(([plaza])=>plaza);
    const areaOf=plazas.length?'Santa Luisa · Plaza '+plazas[0]:'Santa Luisa';
    add('Santa Luisa · Edificio '+letter,{areaOf,catalogOnly:true,kind:'closed',sector:'Santa Luisa',source:librerosStudy,
      note:'Clave documentada en la figura 127. '+(plazas.length?'Delimita '+(plazas.length===1?'la plaza ':'las plazas ')+plazas.join(' y ')+'. ':'')+' Falta georreferenciar su huella.'});
  }
  for(const [phase,note] of [
    [4,'Wilkerson registra una altura de 1.39 m, dos pisos y muros en talud con estuco pintado.'],
    [3,'Cuerpo de 2 m de altura que engloba la fase anterior, con dos paredes en talud de 79° y restos de cornisa.'],
    [2,'La ampliación rodeó los frentes norte, oriente y poniente. En el poniente se añadió una escalinata de piedra.'],
    [1,'Última fase. La excavación documentó muros bajos en talud, pisos de piedra y fragmentos de estuco rojo oscuro.']
  ]){
    add('Santa Luisa · A-Sub '+phase,{areaOf:'Santa Luisa · Edificio A',catalogOnly:true,kind:'closed',
      sector:'Santa Luisa',source:librerosStudy,note:note+' Es una etapa del Edificio A, descrita en las pp. 213–214.'});
  }

  for(const [label,areaOf,note] of [
    ['Plataforma con escalón de A-Sub 4','A-Sub 4','La excavación documentó una pequeña plataforma añadida, con escalón revestido de estuco y arcilla quemada.'],
    ['Posible altar frente a A-Sub 3','A-Sub 3','Wilkerson interpretó la estructura frontal como posible altar. Su función sigue por comprobar.'],
    ['Escalinata poniente de A-Sub 2','A-Sub 2','Escalera de piedra documentada en la ampliación poniente y reproducida en la figura 126.']
  ]){
    add('Santa Luisa · '+label,{areaOf:'Santa Luisa · '+areaOf,catalogOnly:true,kind:'closed',
      sector:'Santa Luisa',source:librerosStudy,note:note+' Su emplazamiento individual sigue pendiente.'});
  }
  add('Santa Luisa · Grupo de tres montículos de la margen sur',{areaOf:'Santa Luisa',
    catalogOnly:true,kind:'closed',sector:'Santa Luisa',source:librerosStudy,
    note:'Wilkerson (1989, p. 271) reporta tres montículos pequeños al sur del río Tecolutla, interpretados como templos. Queda por comprobar su relación con los edificios de la figura 127 y localizar sus huellas.'});

  const naranjalStudy='https://www.academia.edu/119559230/Manzanilla_ed_2020_Las_sedes_del_poder_en_Mesoam%C3%A9rica';
  for(const [name,note] of [
    ['El Naranjal','Pascual Soto sitúa el asentamiento arqueológico en la periferia inmediata de Morgadal Grande.'],
    ['Plaza occidental de El Naranjal','La plaza mayor se abre al poniente. El Edificio 4 y la plataforma larga componen el lado sur.'],
    ['Edificio 4 de El Naranjal','Basamento citado en el lado sur de la plaza occidental, junto a la plataforma larga.'],
    ['Plataforma larga de El Naranjal','Basamento alargado con vestigios de varios cuartos. Pascual Soto interpreta que pudieron servir como almacenes.'],
    ['Cuartos orientales de la plataforma larga de El Naranjal','Los dos primeros cuartos del extremo oriente conservaban evidencias de techumbres de madera con recubrimiento de barro.']
  ]){
    add(name,{areaOf:'Morgadal Grande',kind:'closed',sector:'El Naranjal',source:naranjalStudy,
      note:note+' El mapa remite a Morgadal Grande como referencia regional. La planta y el emplazamiento de este elemento siguen por verificar.'});
  }
  return [...records.values()];
}
