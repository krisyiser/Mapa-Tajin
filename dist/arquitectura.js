'use strict';
const facadeDetails = {
  '2': {levels:2,breaks:[0,.66,1],access:[['north',2,7,{divider:.26,railWidth:.45,finial:true}]], niches:'lower',corniceProjection:.13, detail:'Dos cuerpos bajos, escalinata dividida y tablero de nichos.'},
  '3': {levels:7,access:[['south',1,9,{finial:true,stairPanels:3}]],niches:'south-panel',corniceProjection:.10,summit:'platform', detail:'Plataforma superior y acceso en la cara que mira hacia la Plaza de los Nichos. El perfil se ajustó a la superficie visible.'},
  '4': {levels:2,access:[['south',2,11,{end:.5,divider:.22}],['south',1,6,{start:.5}],['north',1,8,{finial:true}]],niches:'north',corniceProjection:.12,detail:'Doble acceso inferior hacia la plaza; cuerpo superior con escalinata central. La fachada norte conserva tablero y nichos.'},
  '5': {
    levels:3,
    // Broad lower terrace, then the smaller, offset main mass from the plan.
    profileRings(poly,rise){
      const terrace=poly.map(([x,y])=>[400+(x-400)*.965,528+(y-528)*.965]);
      const main=[[390,512],[411,515],[416,537],[411,543],[386,538]];
      const first=(2.55+2.70)/rise, second=(rise-5.50)/rise, base=2.55/rise;
      // Widths follow the upper volume, whose cloud sample has its own floor reference.
      const stories=[[1,1],[.90,.70],[.78,.59],[.48,.33]]
        .map(([xScale,yScale])=>main.map(([x,y])=>[402+(x-402)*xScale,527+(y-527)*yScale]));
      return [[0,base,base+.002,first,second,1],[poly,terrace,...stories]];
    },
    access(fractions){
      const [,terrace,upper,first]=fractions;
      const platformStairs=[['east',[-.39,-.20,0,.20,.39],4.2],
        ['north',[-.34,.34],4.4],['west',[-.27,.27],4.6]]
        .flatMap(([face,positions,width])=>positions.map(shift=>[face,1,width,{end:terrace,shift,railWidth:.46}]));
      return [...platformStairs,
        ['east',2,12,{start:upper,end:first,divider:.27,finial:true}],
        ['east',1,6,{start:first}]];
    },
    annex:measuredRectangle(417,545,8,6,9),
    niches:'lower-upper',corniceProjection:.13,nicheWidth:.32
  },
  '6': {levels:5,wallInset:.36,access:[['south',1,9],['east',1,4,{end:.56,plain:true}],['west',1,4,{end:.56,plain:true}]],bank:'north',detail:'Graderío en el flanco de la cancha y acceso lateral por ambos extremos.'},
  '7': {levels:2, bank:'south',detail:'Dos cuerpos bajos y paramento hacia la cancha 7–8.'},
  '10': {levels:2,breaks:[0,.31,1],access:[['west',1,6,{finial:true}]],niches:'basal-six',corniceProjection:.13},
  '11': {bank:'south',summit:'rooms',niches:'south',detail:'Talud, andador y vestigios de cuartos abiertos. La vista indica la fábrica sin recrear la pintura mural.'},
  '12': {levels:2,breaks:[0,.45,1],access:[...['north','south','east','west'].map(face=>[face,2,5,{end:.45,divider:.23,finial:true}]),['west',1,4.5,{start:.45,finial:true}]],corniceProjection:.16,summit:'platform',detail:'Basamento casi cuadrado con corona ajustada a fotogrametría; los detalles no verificados se omiten.'},
  '13': {levels:2,access:[['west',2,7,{divider:.20}]],corniceProjection:.08,summit:'rooms',detail:'Doble escalera en la fachada exterior y serie de cuartos en el remate.'},
  '14': {levels:2,access:[['east',2,7,{divider:.26}]],summit:'rooms',niches:'east',detail:'Escalinatas dobles separadas por el talud central y cuartos superiores.'},
  '15': {levels:2,breaks:[0,.33,1],access:[['west',1,6,{finial:true}]],niches:'all',corniceProjection:.11,summit:'platform',detail:'Planta alargada con retrocesos de la corona ajustados al relieve visible.'},
  '16': {detail:'Cinco cuerpos con talud, hileras de nichos y cornisas. Al norte y al sur se dibuja una escalera dividida por una alfarda central con remate de cuatro nichos. Los peldaños y los dos recintos abiertos tienen dimensiones aproximadas.'},
  '17': {levels:3,bankToward:[501,629],detail:'Basamento bajo y alargado. El ancho del remate se obtuvo de la superficie conservada.'},
  '18': {detail:'Siete cuerpos y tres escalinatas independientes hacia el poniente, con macizos de tres nichos. Se indican dos templos y un altar como huellas superiores aproximadas.'},
  '19': {detail:'Dieciocho cuerpos bajos según el estudio morfológico. Tiene cuatro escalinatas. Las de norte y sur llevan macizos de siete nichos; las de oriente y poniente son lisas. El remate superior es aproximado.'},
  '20': {detail:'Siete cuerpos de talud bajo y tres escalinatas hacia el oriente. Los macizos de las escaleras tienen tres nichos y los basales seis según el estudio. Se indican dos templos y un altar como huellas aproximadas.'},
  '22': {measuredPlan:true,levels:1,inset:.28,wallInset:.48,corniceProjection:.025,summit:'platform',detail:'Cuerpo estrecho con plataforma longitudinal; la geometría recoge su diferencia de anchura y altura frente al Edificio 15.'},
  '23': {access:[['south',1,7,{railWidth:.68}]],summit:'platform',detail:'Basamento contiguo al Edificio 3. Su planta y corona se ajustaron por separado a la ortofoto y al perfil.'},
  '24': {bankToward:[461,425],detail:'Flanco bajo del Juego de Pelota Norte. La banqueta se orienta hacia el pasillo. Su perfil y alzado se representan de forma aproximada.'},
  '25': {bankToward:[461,425],detail:'Flanco opuesto del Juego de Pelota Norte. La banqueta mira al pasillo desde este lado. Su perfil y alzado se representan de forma aproximada.'},
  '26': {detail:'Basamento menor con planta asimétrica y corona recortada según la superficie visible.'},
  '27': {levels:3,bankToward:[501,629],detail:'Basamento estrecho, con talud y corona ajustados a su propia sección fotogramétrica.'},
  'I': {levels:2,access:[['north',1,5]], summit:'rooms',detail:'Basamento de dos cuerpos bajos, con la planta publicada por el INAH. Los muros se muestran abiertos.'}
};
Object.assign(facadeDetails,{
  'chico-3':{measuredPlan:true,levels:1,wallInset:.68,trim:true, relief:['south','recess'],
    access:[['south',1,3.1,{end:.67,greca:true,railWidth:1.25,railLift:.52,finial:true}]],corniceAt:.71,corniceProjection:.14,crown:'openA'},
  'chico-4':{measuredPlan:true,levels:1,wallInset:.75,trim:true,relief:['west','recess'],crown:'openB'},
  'chico-5':{measuredPlan:true,levels:2,breaks:[0,.56,1],wallInset:.65,trim:true,relief:['west','fret'],access:[['west',1,5.5,{railWidth:1.05,railLift:.43}]],corniceProjection:.14},
  'chico-6':{approximate:true}, 'chico-7':{approximate:true}, 'chico-8':{approximate:true},
  'columnas-2':{trim:true,access:[['east',1,10,{railWidth:1.06}]], crown:'columns',approximate:true},
  'columnas-3':{measuredPlan:true,levels:1,trim:true,approximate:true},
  'columnas-4':{trim:true,crown:'twins',approximate:true}
});
Object.assign(facadeDetails.I,{trim:true,relief:['south','recess'],summit:null,crown:'paintings',approximate:true,
  detail:'Planta publicada de 20 × 12,5 m. Cornisa biselada y nichos esquemáticos. Los muros bajos indican la distribución de los espacios; su altura es aproximada.'});

const facadeEvidence={
  'Pirámide de los Nichos':'Registro CNCPC–INAH con 329 nichos expuestos. El recuento tradicional es de 365. La maqueta diferencia las hileras laterales y las hileras interrumpidas al oriente. Sigue los cinco macizos visibles en planta. Medidas individuales y remate del séptimo cuerpo aproximados.',
  'Edificio 2':'Escalinata norte de 7 m con división central y alfardas estrechas rematadas en nichos. El primer cuerpo conserva la sucesión de talud, tablero y cornisa. El ritmo de nichos y las dimensiones de los remates son aproximados.',
  'Edificio 3':'Escalinata sur central con alfardas y tres paneles en relieve en el eje. Se representan como paneles aparentes. Los largos de peldaño y el vuelo de cornisa son aproximados.',
  'Edificio 4':'Al sur quedan dos tramos en el primer cuerpo y uno central en el segundo. Al norte se documentan una escalera central, remates y nichos. El ancho de cada tramo y la distribución de la hilera son aproximados.',
  'Edificio 5':'Nueve accesos a la plataforma descritos en la monografía. Cinco al oriente, dos al norte y dos al poniente. Su posición individual es aproximada. La escalera dividida de 12 m corresponde al primer cuerpo del basamento alto.',
  'Edificio 6':'Escalinata meridional con alfardas y accesos laterales al graderío norte sin alfardas. El número de peldaños, los anchos y los remates siguen siendo aproximados.',
  'Edificio 10':'Seis nichos alargados en la hilera baja y alfardas en el eje occidental. La maqueta usa dimensiones aproximadas para el vano, la cornisa y las escaleras conservadas.',
  'Edificio 11':'Se conserva la lectura del costado de cancha con talud y andador. El dibujo de la hilera y del recinto superior es esquemático.',
  'Edificio 12':'Cuatro accesos inferiores con división central y un acceso alto al poniente. Se conserva el relieve del talud. Anchos, elevación del remate y posición fina de los nichos son aproximados.',
  'Edificio 13':'El acceso occidental y los recintos abiertos siguen una lectura esquemática del plano. El número exacto de peldaños y la decoración de cada alfarda quedan por confirmar.',
  'Edificio 14':'Dos escalinatas orientales separadas por un cuerpo central. La posición del nicho divisorio fino, el relieve y el vuelo de cornisa son aproximados.',
  'Edificio 15':'Escalinata oeste, dos cuerpos con hileras de nichos y un andador alto. Las hileras se dibujan como aproximaciones y los remates se representan de forma esquemática.',
  'Edificio 16':'Escalinatas al norte y al sur, con alfarda central ancha rematada en cuatro nichos y remates laterales. Las proporciones siguen la figura 2 de Valle Chavarría y colaboradores. Los anchos físicos y los recuentos de las hileras continuas son aproximados.',
  'Edificio 18':'Tres escalinatas al poniente, cuatro grupos de tres nichos por escalinata y tres grupos basales de ocho. Proporciones guiadas por la figura 3. Posición individual, peldaños y vuelo de cornisa aproximados.',
  'Edificio 19':'Cuatro escalinatas. En las de norte y sur se dibujan cuatro grupos de siete nichos. Las orientales y occidentales carecen de macizos documentados. Anchos modelados a partir de las proporciones de la figura 1.',
  'Edificio 20':'Tres escalinatas hacia la plaza, cuatro grupos de tres nichos por escalinata y tres grupos basales de seis. Proporciones guiadas por la figura 4. Afinación de los detalles pendiente en los tramos erosionados.',
  'Edificio 23':'La posición al sur del acceso sigue la descripción conjunta de los edificios gemelos. Se dibuja esquemáticamente. El inventario individual de nichos y alfardas queda por confirmar.',
  'Tajín Chico':'En A se distingue el paso estrecho entre alfardas de la falsa escalinata. En B se conserva el tablero sin extenderlo a fachadas no verificadas. En C se indican dos cuerpos con grecas y cornisas inclinadas. Cotas y patrones repetidos aproximados.',
  'Conjunto de las Columnas':'Escalinata central oriental del 42 y seis posiciones de columnas, tres por lado. El diámetro de referencia de los tambores es 1,10 m. La separación y las alturas reconstruidas son aproximadas. Los detalles de los edificios 40 y 41 quedan por confirmar.',
  'Gran Xicalcoliuhqui':'El panorama del INAH enseña el paso con dintel, escalera corta y nichos junto al muro. Su posición dibujada, ancho y número de peldaños son orientativos. Se mantienen huellas interiores sin escalinatas reconstruidas.'
};
