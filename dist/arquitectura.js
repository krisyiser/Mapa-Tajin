'use strict';
const facadeDetails = {
  '2': {levels:2, access:[['west',2,7]], niches:'all', detail:'Dos cuerpos bajos, escalinata dividida y tablero de nichos.'},
  '3': {access:[['west',1,9]], summit:'platform', detail:'Plataforma superior y acceso en la cara que mira hacia la Plaza de los Nichos. El perfil se ajustó a la superficie visible.'},
  '4': {levels:2,access:[['south',2,11,{end:.5}],['south',1,6,{start:.5}],['north',1,8]],niches:'north',detail:'Doble acceso inferior hacia la plaza; cuerpo superior con escalinata central. La fachada norte conserva tablero y nichos.'},
  '5': {
    levels:3,
    // Broad lower terrace, then the smaller, offset main mass from the plan.
    profileRings(poly,rise){
      const terrace=poly.map(([x,y])=>[400+(x-400)*.965,528+(y-528)*.965]);
      const main=[[390,512],[411,515],[416,537],[411,543],[386,538]];
      const stories=[1,.81,.64,.51].map(scale=>main.map(([x,y])=>[402+(x-402)*scale,527+(y-527)*scale]));
      const base=2.55/rise;
      return [[0,base,base+.002,...[.37,.7,1].map(t=>base+(1-base)*t)],[poly,terrace,...stories]];
    },
    access(fractions){
      const [,terrace,upper]=fractions;
      return [['east',2,12,{end:terrace}],['east',1,6,{start:upper}],
        ['west',1,8,{end:terrace}],['west',1,7,{start:upper}],
        ['south',1,5,{end:terrace,shift:-.30}],['south',1,5,{end:terrace,shift:.30}]];
    },
    annex:measuredRectangle(417,545,8,6,9),
    niches:'lower-upper'
  },
  '6': {access:[['east',1,4,{end:.56}],['west',1,4,{end:.56}]],bank:'north',detail:'Graderío en el flanco de la cancha y acceso lateral por ambos extremos.'},
  '7': {levels:2, bank:'south',detail:'Dos cuerpos bajos y paramento hacia la cancha 7–8.'},
  '10': {measuredPlan:true,levels:2,access:[['west',1,6]],niches:'basal-six'},
  '11': {bank:'south',summit:'rooms',niches:'south',detail:'Talud, andador y vestigios de cuartos abiertos. La vista indica la fábrica sin recrear la pintura mural.'},
  '12': {summit:'platform',detail:'Basamento casi cuadrado con corona ajustada a fotogrametría; los detalles no verificados se omiten.'},
  '13': {levels:2,access:[['west',2,7]],summit:'rooms',detail:'Doble escalera en la fachada exterior y serie de cuartos en el remate.'},
  '14': {levels:2,access:[['east',2,7]],summit:'rooms',niches:'east',detail:'Escalinatas dobles separadas por el talud central y cuartos superiores.'},
  '15': {summit:'platform',detail:'Planta alargada con retrocesos de la corona ajustados al relieve visible.'},
  '16': {detail:'Cinco cuerpos con talud, hileras de nichos y cornisas. Al norte y al sur se dibuja una escalera dividida por una alfarda central con remate de cuatro nichos. Los peldaños y los dos recintos abiertos tienen dimensiones aproximadas.'},
  '17': {detail:'Basamento bajo y alargado. El ancho del remate se obtuvo de la superficie conservada.'},
  '18': {detail:'Siete cuerpos y tres escalinatas independientes hacia el poniente, con macizos de tres nichos. Se indican dos templos y un altar como huellas superiores aproximadas.'},
  '19': {detail:'Dieciocho cuerpos bajos según el estudio morfológico. Tiene cuatro escalinatas. Las de norte y sur llevan macizos de siete nichos; las de oriente y poniente son lisas. El remate superior es aproximado.'},
  '20': {detail:'Siete cuerpos de talud bajo y tres escalinatas hacia el oriente. Los macizos de las escaleras tienen tres nichos y los basales seis según el estudio. Se indican dos templos y un altar como huellas aproximadas.'},
  '22': {summit:'platform',detail:'Cuerpo estrecho con plataforma longitudinal; la geometría recoge su diferencia de anchura y altura frente al Edificio 15.'},
  '23': {summit:'platform',detail:'Basamento contiguo al Edificio 3. Su planta y corona se ajustaron por separado a la ortofoto y al perfil.'},
  '24': {bankToward:[461,425],detail:'Flanco bajo del Juego de Pelota Norte. La banqueta se orienta hacia el pasillo. Su perfil y alzado se representan de forma aproximada.'},
  '25': {bankToward:[461,425],detail:'Flanco opuesto del Juego de Pelota Norte. La banqueta mira al pasillo desde este lado. Su perfil y alzado se representan de forma aproximada.'},
  '26': {detail:'Basamento menor con planta asimétrica y corona recortada según la superficie visible.'},
  '27': {detail:'Basamento estrecho, con talud y corona ajustados a su propia sección fotogramétrica.'},
  'I': {levels:2,access:[['north',1,5]], summit:'rooms',detail:'Basamento de dos cuerpos bajos, con la planta publicada por el INAH. Los muros se muestran abiertos.'}
};
Object.assign(facadeDetails,{
  'chico-3':{measuredPlan:true,levels:1, trim:true, relief:['south','recess'],
    access:[['south',1,7,true]], crown:'openA'},
  'chico-4':{measuredPlan:true,levels:1,trim:true,relief:['west','recess'],crown:'openB'},
  'chico-5':{measuredPlan:true,levels:2,trim:true,relief:['west','fret'],access:[['west',1,5.5]]},
  'chico-6':{approximate:true}, 'chico-7':{approximate:true}, 'chico-8':{approximate:true},
  'columnas-2':{trim:true,access:[['east',1,10],['west',1,7]], crown:'columns',approximate:true},
  'columnas-3':{measuredPlan:true,levels:1,trim:true,approximate:true},
  'columnas-4':{trim:true,crown:'twins',approximate:true}
});
Object.assign(facadeDetails.I,{trim:true,relief:['south','recess'],summit:null,crown:'paintings',approximate:true,
  detail:'Planta publicada de 20 × 12,5 m. Cornisa biselada y nichos esquemáticos. Los muros bajos indican la distribución de los espacios; su altura es aproximada.'});
