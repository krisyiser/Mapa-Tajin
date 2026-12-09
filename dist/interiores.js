'use strict';

// Layouts are in local plan coordinates. Widths and low wall heights are illustrative.
// Solid walls describe recognizable masonry. Dashed paths trace incomplete or uncertain plans.
const interiorLayouts={
  I:{
    floor:[[-.45,-.40],[.45,-.39],[.43,.38],[-.45,.39]],
    walls:[
      {path:[[-.42,.27],[-.43,-.38],[-.21,-.39],[.15,-.37],[.43,-.37],[.44,.36]],width:.52,height:.76},
      {path:[[-.40,.16],[-.26,.17]],width:.55,height:.30},
      {path:[[-.23,.32],[-.23,.02],[-.08,.015]],width:.68,height:.64},
      {path:[[-.04,.025],[.14,.024]],width:.55,height:.36},
      {path:[[.19,.02],[.19,.35]],width:.62,height:.70},
      {path:[[.27,.34],[.27,.08]],width:.47,height:.32},
      {path:[[-.24,-.04],[-.08,-.04],[.14,-.037],[.31,-.05]],width:.42,height:.38}
    ],
    traces:[[[-.11,.39],[.09,.39]],[[.32,-.36],[.32,-.16]],[[-.07,-.31],[-.07,-.20]]]
  },
  'chico-3':{
    rooms:[[0,-.07,19.5,8.2]],
    walls:[
      {path:[[-.30,-.23],[-.15,-.23],[.13,-.20]],width:.62,height:.55},
      {path:[[.22,-.20],[.31,-.19],[.30,.19],[.12,.19]],width:.57,height:.48},
      {path:[[-.29,-.20],[-.29,.13]],width:.65,height:.46}
    ],
    traces:[[[-.27,.15],[-.11,.17]],[[.10,.18],[.18,.18],[.18,.32],[.30,.32]]]
  },
  'chico-4':{
    rooms:[[.02,-.04,9,4.4]],
    walls:[{path:[[-.21,.17],[-.23,-.16],[-.08,-.17],[.09,-.16]],width:.53,height:.45}],
    traces:[[[.12,-.16],[.24,-.15],[.24,.17]]]
  },
  'chico-5':{
    walls:[{path:[[-.19,.14],[-.27,.13],[-.26,-.14],[-.08,-.17],[.19,-.15]],width:.54,height:.42}],
    traces:[[[.20,-.15],[.28,-.14],[.26,.15],[.05,.16]]]
  },
  '5':{
    walls:[{path:[[-.32,.21],[-.32,-.22],[-.08,-.24],[.26,-.22],[.29,-.05]],width:.48,height:.48},
      {path:[[.29,.12],[.28,.22],[.10,.23]],width:.47,height:.34}],
    traces:[[[-.30,.23],[-.03,.23]]]
  },
  '11':{traces:[[[-.36,-.21],[.29,-.20],[.29,.15]]]},
  '13':{traces:[[[-.38,.17],[-.38,-.19],[.33,-.18],[.33,.16]],[[-.14,-.19],[-.14,.03]],[[.10,-.18],[.10,.04]]]},
  '14':{traces:[[[-.34,-.16],[.36,-.14],[.36,.19]],[[-.33,.18],[-.18,.20],[.16,.19]],[[.12,-.14],[.12,.09]]]},
  16:{
    rooms:[[-.25,.035,.34,.57],[.20,.01,.35,.58]],
    walls:[
      {path:[[-.42,.18],[-.42,-.21],[-.18,-.25]],width:.53,height:.33},
      {path:[[.04,-.22],[.36,-.25],[.39,.17],[.22,.22]],width:.58,height:.47}
    ],
    traces:[[[-.13,-.22],[-.13,.19],[-.22,.24]],[[.09,.17],[.20,.22]]]
  },
  18:{
    rooms:[[.02,-.30,.55,.30],[-.04,.27,.55,.31]],
    altar:[[-.13,-.08],[.15,-.08],[.15,.09],[-.12,.09]],
    walls:[
      {path:[[-.24,-.19],[-.23,-.43],[.25,-.43],[.29,-.24]],width:.62,height:.46},
      {path:[[.22,.14],[.23,.40],[-.26,.44],[-.30,.22]],width:.57,height:.42}
    ],
    traces:[[[-.24,-.19],[-.08,-.19]],[[.15,.13],[.23,.14]],[[-.29,.22],[-.27,.12]]]
  },
  19:{
    rooms:[[.025,.03,.74,.46]],
    walls:[{path:[[-.33,.15],[-.30,.24],[.36,.23],[.39,-.18],[.07,-.20]],width:.68,height:.47}],
    traces:[[[-.33,.11],[-.33,-.18],[-.09,-.20]]]
  },
  20:{
    rooms:[[-.045,-.29,.51,.28],[-.05,.29,.57,.29]],
    altar:[[-.15,-.065],[.095,-.08],[.105,.08],[-.16,.085]],
    walls:[
      {path:[[.18,-.24],[.20,-.42],[-.26,-.42],[-.30,-.23]],width:.59,height:.37},
      {path:[[-.33,.17],[-.32,.40],[.20,.43],[.22,.24]],width:.55,height:.41}
    ],
    traces:[[[-.30,-.23],[-.18,-.15]],[[.04,.17],[.22,.20],[.22,.24]]]
  },
  'columnas-2':{
    traces:[[[-.33,-.27],[.16,-.28],[.17,.27],[-.32,.27],[-.33,-.27]]]
  },
  'columnas-3':{
    traces:[[[-.40,-.27],[.40,-.27],[.40,.23],[-.40,.23],[-.40,-.27]],
      [[-.15,-.26],[-.15,.07]],[[.12,-.26],[.12,.07]]]
  },
  'columnas-4':{
    traces:[[[-.40,-.30],[-.09,-.30],[-.09,.14],[-.40,.14],[-.40,-.30]],
      [[.06,-.20],[.39,-.20],[.39,.25],[.06,.25],[.06,-.20]]]
  }
};

function interiorFaces(layout,place,rise,roomUnits){
  const faces=[];
  const outline='#604a39';
  const add=(points,color,lineColor,width=.70)=>faces.push({points,color,lineColor,width});
  const top=(path,z=rise+.045)=>path.map(([u,v])=>[...place(u,v),z]);
  const area=(outline,color)=>add(top(outline),color);
  const trace=path=>faces.push({points:top(path,rise+.07),lineColor:'#8c6750',width:1.15,dash:[4,3],closed:false});
  const rectangle=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
  if(layout.floor)area(layout.floor,'#cfbf9a');
  for(const [u,v,w,d] of layout.rooms??[]){
    area(rectangle(u,v,w/roomUnits[0],d/roomUnits[1]),'#c9b997');
  }
  if(layout.altar){
    const base=top(layout.altar),cap=top(layout.altar,rise+.29);
    for(let i=0;i<base.length;i++){
      const j=(i+1)%base.length;
      add([base[i],base[j],cap[j],cap[i]],'#957c5d',outline);
    }
    add(cap,'#b59b74',outline);
  }
  for(const {path,width,height} of layout.walls??[]){
    const mapped=path.map(p=>place(...p));
    for(let i=1;i<mapped.length;i++){
      const a=mapped[i-1],b=mapped[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const length=Math.hypot(dx,dy);
      if(length<.05)continue;
      const ox=-dy/length*width/2,oy=dx/length*width/2;
      const base=[[a[0]+ox,a[1]+oy,rise],[b[0]+ox,b[1]+oy,rise],
        [b[0]-ox,b[1]-oy,rise],[a[0]-ox,a[1]-oy,rise]];
      const variation=i%2?.08:0;
      const cap=base.map(([x,y,z],j)=>[x,y,z+height-(j===1||j===2?variation:0)]);
      for(let edge=0;edge<4;edge++){
        const next=(edge+1)%4;
        add([base[edge],base[next],cap[next],cap[edge]],edge%2?'#846d54':'#9d8568',outline,.55);
      }
      add(cap,'#b49b78',outline,.66);
    }
  }
  for(const path of layout.traces??[])trace(path);
  return faces;
}

const interiorEvidence={
  'Edificio de las Pinturas':[
    'La planta del INAH identifica un muro longitudinal, banquetas y tramos transversales junto al ingreso.',
    'La altura de los muros y la continuidad entre tramos de distintas etapas se representan de forma aproximada.'
  ],
  'Tajín Chico':[
    'Se distinguen el espacio abierto entre A, B y C, los vestigios de sus recintos superiores y el patio menor relacionado con el Edificio I.',
    'Las ampliaciones del A, partes del recinto del B y del C y el perímetro del patio menor se indican de forma aproximada.'
  ],
  'Edificio 5':[
    'En la vista aérea se reconoce una huella superior alargada dentro del volumen principal.',
    'Los arranques, el cierre y el espesor del recinto superior se representan de forma aproximada.'
  ],
  'Edificio 11':[
    'El andador del basamento junto a la cancha se reconoce en la descripción arqueológica.',
    'Se marca un trazo parcial arriba. Las fotos y el plano disponibles dejan pendiente la distribución completa.'
  ],
  'Edificio 13':[
    'La monografía describe cuartos superiores sobre el basamento que flanquea la cancha.',
    'Los límites y divisiones interiores se muestran con trazos discontinuos, sin un recuento verificado de cuartos.'
  ],
  'Edificio 14':[
    'La monografía describe una serie de cuartos sobre el flanco de la cancha.',
    'El número de divisiones y la continuidad de los muros son aproximados. Los tramos se indican en planta.'
  ],
  'Edificio 16':[
    'El estudio registra dos recintos superiores incompletos separados por un paso.',
    'La planta de sus arranques se ajustó a la vista aérea. Anchos, alturas y cierres incompletos son aproximados.'
  ],
  'Edificio 18':[
    'Arriba se distinguen dos recintos alargados y una huella central descrita como altar.',
    'Se dibujan arranques bajos. Las cotas, los cierres y la altura del altar son esquemáticos.'
  ],
  'Edificio 19':[
    'En la cima se reconoce el arranque alargado de un templo incompleto.',
    'El vano y las alturas de los muros se representan de forma aproximada.'
  ],
  'Edificio 20':[
    'La cima conserva restos de dos recintos a los lados de un altar.',
    'Los cierres discontinuos y las dimensiones del altar se representan de forma aproximada.'
  ],
  'Conjunto de las Columnas':[
    'La plaza y el paso entre el 40 y el 42 se distinguen en el levantamiento. La galería del 40 y dos templos del 41 están documentados.',
    'La galería, los dos templos y el cierre superior del 42 se indican en planta. Las divisiones, separaciones y alturas quedan por confirmar.'
  ],
  'Gran Xicalcoliuhqui':[
    'Se reconoce parte del muro perimetral. El INAH documenta dos canchas y varios edificios dentro del recinto.',
    'Patios y basamentos cubiertos por vegetación se dibujan en planta. El segundo par de flancos sigue siendo una identificación provisional.'
  ]
};
