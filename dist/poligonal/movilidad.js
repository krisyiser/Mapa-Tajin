'use strict';

function createMobility(focusPoint) {
  const panel=document.querySelector('#mobilityPanel');
  const explorer=document.querySelector('.explore');
  const toggle=document.querySelector('#mobilityToggle');
  const markers=document.querySelector('#mobilityMarkers');
  const details=document.querySelector('#mobilityDetails');
  const types={
    stairs:{label:'Escalones en el recorrido',path:'M2 18h5v-5h5V8h5V3h5'},
    stone:{label:'Pavimento o piedra',path:'M3 5h18v14H3z M3 10h18 M3 15h18 M9 5v5 M15 10v5 M9 15v4'},
    grade:{label:'Desnivel del terreno',path:'M2 19h20 M3 16l16-9 M13 6l6 1-2 6'},
    caution:{label:'Tramo por verificar',path:'M12 6v8 M12 18v.2'}
  };
  const panorama=scene=>inahPanorama(scene,'')[1];
  const landmarks=[
    ['stone','Explanada de acceso',[383,1099],'Explanada pavimentada','El recorrido muestra un espacio amplio junto al museo, con pavimento y jardineras. Los anchos y cambios de nivel requieren medición.',panorama('001')],
    ['caution','Puente de acceso',[443,853.5],'Puente · medidas por verificar','El acceso cruza el arroyo antes de llegar a la Plaza del Arroyo. La posición dibujada es orientativa. Confirma el firme y el ancho útil si usas silla de ruedas.',null],
    ['stone','Plaza del Arroyo',[458,697],'Piedra irregular junto al césped','El centro es una explanada de césped. Alrededor se ven franjas de piedra y tierra, con límites aproximados en la maqueta.',panorama('013')],
    ['stone','Plaza de los Nichos',[396,467],'Lajas irregulares','Hay piedra expuesta con juntas y cambios de nivel. El alcance exacto del empedrado y las holguras de paso son aproximados.',panorama('025')],
    ['grade','Subida hacia Tajín Chico',[438,376],'Cambio de nivel · pendiente sin medir','Se pasa de las plazas bajas a una terraza elevada. Las condiciones cambian entre los tramos de tierra, piedra y escalones.',panorama('039')],
    ['stairs','Paso hacia la terraza de Tajín Chico',[451,346],'Escalones visibles · posición orientativa','El recorrido muestra escalones que salvan el desnivel de la terraza, junto a un camino de tierra. Queda por confirmar el tramo abierto al público y si existe una alternativa sin escalones.',panorama('039')],
    ['caution','Sendero detrás del Edificio 18',[528,707],'Trazo orientativo','El recorrido muestra el tramo exterior y la llegada a la Gran Greca. La conexión dibujada bajo el arbolado se apoya en cartografía y su habilitación actual queda por confirmar.',panorama('012')],
    ['stone','Llegada a la Gran Greca',[623,346],'Empedrado irregular','La entrada al recinto tiene una explanada de lajas con bordes de césped. Su extensión en la maqueta es aproximada.',panorama('038')],
    ['stairs','Umbral de la Gran Greca',[634,342],'Escalones cortos · posición orientativa','Hay escalones de piedra en el paso del muro. El panorama confirma el desnivel. Los anchos, el número de peldaños y el acceso actual requieren comprobación.',panorama('036')]
  ];

  let selected=null;
  const namespace='http://www.w3.org/2000/svg';
  function icon(type){
    const svg=document.createElementNS(namespace,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(namespace,'path');
    path.setAttribute('d',types[type].path);
    svg.append(path);
    return svg;
  }
  for(const type of Object.keys(types)){
    const item=document.createElement('span');
    item.className='mobility-legend-item';
    item.dataset.kind=type;
    item.append(icon(type),types[type].label);
    panel.querySelector('.mobility-legend').append(item);
  }
  const entries=landmarks.map(([kind,title,point,status,description,source])=>{
    const marker=document.createElement('button');
    marker.type='button';marker.className='mobility-marker';
    marker.dataset.kind=kind;marker.hidden=true;
    marker.setAttribute('aria-label',types[kind].label+' · '+title);
    marker.title=title;marker.append(icon(kind));
    markers.append(marker);
    const row=document.createElement('button');
    row.type='button';row.className='mobility-row';row.dataset.kind=kind;
    row.append(icon(kind),title);panel.querySelector('#mobilityList').append(row);
    const entry={kind,title,point,status,description,source,marker,row};
    marker.onclick=()=>select(entry,false);
    row.onclick=()=>select(entry,true);
    return entry;
  });
  function select(entry,focus){
    selected=entry;
    for(const item of entries){
      for(const button of [item.marker,item.row])button.setAttribute('aria-pressed',String(item===entry));
    }
    const title=document.createElement('h3');title.textContent=entry.title;
    const status=document.createElement('strong');status.textContent=entry.status;
    const p=document.createElement('p');p.textContent=entry.description;
    details.replaceChildren(title,status,p);
    if(entry.source){
      const a=document.createElement('a');a.href=entry.source;a.textContent='Fuente';
      a.target='_blank';a.rel='noopener';details.append(a);
    }
    details.hidden=false;
    if(focus)focusPoint(entry.point);
    else details.scrollIntoView({block:'nearest'});
  }
  toggle.onclick=()=>{
    const on=panel.hidden;
    panel.hidden=!on;explorer.hidden=on;
    markers.hidden=!on;
    toggle.setAttribute('aria-pressed',String(on));
    focusPoint();
  };
  return {
    get visible(){return !panel.hidden;},
    plot(project,width,height){
      for(const entry of entries){
        const [x,y]=project(...entry.point);
        entry.marker.hidden=panel.hidden || x<18 || y<75 || x>width-20 || y>height-18;
        entry.marker.style.left=x+'px';
        entry.marker.style.top=y+'px';
      }
      if(selected)markers.append(selected.marker);
    }
  };
}
