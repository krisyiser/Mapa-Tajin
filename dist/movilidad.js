'use strict';

function createMobility(focusPoint) {
  const panel=document.querySelector('#mobilityPanel');
  const explorer=document.querySelector('.explore');
  const toggle=document.querySelector('#mobilityToggle');
  const markers=document.querySelector('#mobilityMarkers');
  const details=document.querySelector('#mobilityDetails');
  const types={
    stairs:{label:'Escalinata monumental',path:'M2 18h5v-5h5V8h5V3h5'},
    stone:{label:'Superficie irregular',path:'M3 5h18v14H3z M3 10h18 M3 15h18 M9 5v5 M15 10v5 M9 15v4'},
    grade:{label:'Desnivel del terreno',path:'M2 19h20 M3 16l16-9 M13 6l6 1-2 6'},
    caution:{label:'Tramo por verificar',path:'M12 6v8 M12 18v.2'}
  };
  const inah='https://lugares.inah.gob.mx/es/node/4343';
  const arroyo='https://www.scielo.org.mx/pdf/ns/v8n16/2007-0705-ns-8-16-00313.pdf#page=11';
  const landmarks=[
    ['caution','Acceso sur',[443,853.5],'Puente y firme por verificar','El acceso pasa por un puente hacia la Plaza del Arroyo. El dibujo orienta sobre el recorrido. La anchura útil, las pendientes y el estado del firme requieren comprobación en sitio.',null],
    ['stone','Plaza del Arroyo',[433,726],'Lajas documentadas · ubicación puntual orientativa','El INAH documenta lajas parcialmente expuestas en la plaza. El marcador sitúa el sector. La extensión y el estado del firme del recorrido requieren comprobación.',inah],
    ['stairs','Edificio 16 · Plaza del Arroyo',[433,679],'Escalinata del monumento','La fachada sur tiene una escalinata hacia la plaza. Su ubicación en la maqueta es aproximada.',arroyo],
    ['stairs','Edificio 18 · Plaza del Arroyo',[472,731],'Escalinatas del monumento','El edificio tiene tres escalinatas hacia la plaza. El símbolo agrupa los accesos de la fachada.',arroyo],
    ['stairs','Edificio 19 · Plaza del Arroyo',[414,766],'Escalinatas del monumento','Hay escalinatas en los cuatro lados. El símbolo se sitúa en la fachada que da a la plaza.',arroyo],
    ['stairs','Edificio 20 · Plaza del Arroyo',[392,711],'Escalinatas del monumento','El edificio tiene tres escalinatas hacia la plaza. Su ubicación en la maqueta es aproximada.',arroyo],
    ['stairs','Pirámide de los Nichos',[385,485],'Escalinata del monumento','El símbolo marca la escalinata de la fachada oriental. Su presencia no indica que esté abierta al público.', 'https://revistas.inah.gob.mx/index.php/cr/article/view/12175'],
    ['grade','Subida hacia Tajín Chico',[438,376],'Desnivel del terreno · pendiente del sendero sin medir','La parte norte del sitio se eleva hacia Tajín Chico. Falta comprobar la pendiente, el firme y la existencia de descansos en el trayecto de visita.', 'https://lugares.inah.gob.mx/es/node/6134'],
    ['stairs','Edificio de las Pinturas',[470,329],'Escalinata próxima al monumento','El INAH sitúa el edificio frente a una escalinata desde el área pública. La posición del marcador es orientativa y la apertura actual requiere confirmación.', 'https://tajinedificioi.inah.gob.mx/index.php?a=edificio&c=publico&id=NA%3D%3D'],
    ['stairs','Edificio 42 · Conjunto de las Columnas',[394,150],'Escalinatas del monumento','El modelo señala las escalinatas del conjunto elevado. Queda por confirmar el acceso actual para visitantes.', 'https://www.scielo.org.mx/pdf/aa/v57n1/2448-6221-aa-57-01-9.pdf#page=2']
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
