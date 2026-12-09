'use strict';
const get = selector => document.querySelector(selector);
const canvas = get('#scene'), labels = get('#labels'), places = get('#places');
const scene = makeScene(canvas);
const home = {cx:458,cy:493,zoom:1,angle:-.48,framing:'overview'};
const minZoom=home.zoom,maxZoom=5;
let overviewUntouched=true, initialLayout=null;
let camera={...home}, active=null, filter='', frame=null;
let firstPaint=true, framePending=false, hitSite=()=>null, latestScene=null;
const pins=new Map(), pointers=new Map();
const featuredNames=['Pirámide de los Nichos','Plaza del Arroyo','Juego de Pelota Sur','Tajín Chico','Conjunto de las Columnas','Gran Xicalcoliuhqui'];
const featured=new Set(featuredNames);
const overviewNames=new Set(['Estacionamiento','Taquilla','Puente de acceso','Plaza del Arroyo','Pirámide de los Nichos','Tajín Chico']);
const arrival=new Set(accessSites);
let returnFocus=null;
const compactScreen=matchMedia('(max-width:740px)');
const mobility=createMobility(point=>{
  if(mobility.visible){
    collapse(true);
    active=null;
    get('#details').hidden=true;
  }
  if(point){
    overviewUntouched=false;
    [camera.cx,camera.cy]=point;
    camera.framing='overview';
    camera.zoom=Math.max(camera.zoom,2.45);
  }
  redraw();
});
function matches() {
  const term=normalize(get('#query').value.trim());
  return sites.filter(site=>(!filter ||
    (filter==='spaces'?['Plaza','Conjunto'].includes(site.type):(filter==='architecture'?['Edificio','Pirámide'].includes(site.type):categories[site.type][2]===filter))) &&
    term.split(/\s+/).every(word=>normalize(site.name+' '+site.type+(site.access==='restrooms'?' sanitarios aseos wc':'')).includes(word)));
}
function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}
// Fit the modeled places and the approach together, independent of the forest background.
const overviewGeometry=[
  ...Object.values(complexes).flat().map(({poly,rise})=>({poly,rise:rise??0})),
  ...sites.flatMap(site=>
    (site.measured?[site.measured]:(site.shapes??[]).map(points))
      .map(poly=>({poly,rise:modelRise(site)}))),
  ...pathGeometry.map(({path})=>({poly:path,rise:0}))
];
function fitOverview(width,height,mobile){
  const angle=mobile?-.06:-.42;
  const c=Math.cos(angle),s=Math.sin(angle),tilt=.67;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const {poly,rise} of overviewGeometry){
    for(const [x,y] of poly){
      const u=c*x-s*y,v=tilt*(s*x+c*y);
      left=Math.min(left,u);right=Math.max(right,u);
      top=Math.min(top,v-rise*Math.sqrt(1-tilt*tilt));bottom=Math.max(bottom,v);
    }
  }
  const margins=mobile?{left:18,right:41,top:122,bottom:62}:{left:46,right:74,top:110,bottom:71};
  const scale=Math.max(.1,Math.min(
    (width-margins.left-margins.right)/(right-left),
    (height-margins.top-margins.bottom)/(bottom-top)
  ));
  const u=(left+right)/2,v=(top+bottom)/(2*tilt);
  return {
    width,height,mobile,scale,angle,cx:c*u+s*v,cy:-s*u+c*v,
    anchorX:(width+margins.left-margins.right)/2,
    anchorY:(height+margins.top-margins.bottom)/2
  };
}
function paint() {
  framePending=false;
  const width=canvas.clientWidth, height=canvas.clientHeight, mobile=compactScreen.matches;
  if(!initialLayout || initialLayout.width!==width || initialLayout.height!==height || initialLayout.mobile!==mobile){
    initialLayout=fitOverview(width,height,mobile);
    if(overviewUntouched){
      const {cx,cy,angle}=initialLayout;
      Object.assign(camera,{cx,cy,angle});
    }
  }
  frame={...camera,width,height,scale:initialLayout.scale*camera.zoom,
    anchorX:initialLayout.anchorX,
    anchorY:mobile && camera.framing==='place'?height/2-Math.min(110,height*.16):initialLayout.anchorY};
  const found=mobility.visible?sites:matches();
  const rendered=scene.draw(frame,sites,active);
  latestScene=rendered;
  hitSite=mobility.visible?()=>null:rendered.hit;
  const occupied=[];
  const arrivalAndNorth=found.filter(site=>site.access==='parking' || site.name==='Tajín Chico');
  const browsingResults=Boolean(filter || get('#query').value.trim());
  const eligible=found.filter(site=>browsingResults || overviewNames.has(site.name) ||
    camera.zoom>=2.45 || (camera.zoom>=1.45 && !site.detailOnly));
  const order=[...new Set([active,...arrivalAndNorth,...eligible.filter(site=>overviewNames.has(site.name)),
    ...eligible.filter(site=>featured.has(site.name)),...eligible].filter(Boolean))];
  pins.forEach(pin=>{pin.hidden=true;});
  mobility.plot(rendered.project,width,height);
  for(const site of mobility.visible?[]:order){
    if(site===active && ['Tajín Chico','Conjunto de las Columnas','Gran Xicalcoliuhqui'].includes(site.name))continue;
    const pin=pins.get(site);
    const [x,y]=rendered.locate(site);
    const left=12;
    if(x<14 || y<76 || x>(width-24) || y>(height-30)) continue;
    pin.hidden=false;
    pin.classList.toggle('active',site===active);
    pin.classList.remove('compact');
    pin.style.left=x+'px';
    let lift=0;
    pin.style.setProperty('--pin-stem','5px');
    pin.style.top=(y-4)+'px';
    function bounds(){
      const half=pin.offsetWidth/2;
      return [x-half,y-pin.offsetHeight-4-lift,x+half,y-4-lift];
    }
    function overlaps([l,t,r,b]){
      return occupied.some(([left,top,right,bottom])=>l<right+4 && r>left-4 && t<bottom+3 && b>top-3);
    }
    let box=bounds();
    if(site.access && site!==active && overlaps(box) && box[0]>=left && box[2]<=width-45){
      for(const offset of [23,46]){
        lift=offset;
        const candidate=bounds();
        if(candidate[1]>61 && !overlaps(candidate)){
          box=candidate;
          pin.style.top=(y-4-lift)+'px';
          pin.style.setProperty('--pin-stem',(lift+5)+'px');
          break;
        }
        lift=0;
      }
    }
    if(site!==active && (overlaps(box) || box[0]<left || box[2]>width-45)){
      pin.classList.add('compact');
      box=bounds();
      if(overlaps(box)){pin.hidden=true;continue;}
    }
    occupied.push(box);
  }
  const [centerX,centerY]=rendered.project(camera.cx,camera.cy);
  const [northX,northY]=rendered.project(camera.cx,camera.cy-1);
  const dx=northX-centerX,dy=northY-centerY;
  const heading=Math.atan2(dx,-dy),length=Math.hypot(dx,dy)||1;
  get('#compassNeedle').setAttribute('transform','rotate('+heading*180/Math.PI+' 24 24)');
  const northLabel=get('#compassLetter');
  northLabel.setAttribute('x',24+17*dx/length);
  northLabel.setAttribute('y',24+17*dy/length);
  get('#minus').disabled=camera.zoom<=minZoom;
  get('#plus').disabled=camera.zoom>=maxZoom;
  const meters=[10,20,50,100,200,500].reduce((best,n)=>Math.abs(n*frame.scale-83)<Math.abs(best*frame.scale-83)?n:best,10);
  get('#scale').style.width=(meters*frame.scale)+'px';
  get('#scaleText').textContent=meters+' m';
  if(firstPaint){
    firstPaint=false;
    window.dispatchEvent(new Event('tajin:map-ready'));
  }

}
function redraw() {
  if(!framePending) { framePending=true;requestAnimationFrame(paint); }
}
function renderList() {
  const scroll=places.scrollTop;
  places.replaceChildren();
  const found=matches();
  const searching=Boolean(get('#query').value.trim());
  get('#clearSearch').hidden=!searching;
  get('#searchStatus').textContent=searching || filter
    ? found.length===1?'1 lugar encontrado':found.length+' lugares encontrados' : '';
  function appendGroup(group,title,summary){
    if(!group.length)return;
    if(title){
      const heading=document.createElement('h3');
      heading.textContent=title;places.append(heading);
    }
    for(const site of group){
      const button=document.createElement('button');
      button.className='place'+(active===site?' active':'');
      if(active===site)button.setAttribute('aria-current','true');
      button.style.setProperty('--point',categories[site.type][0]);
      const dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');
      dot.textContent=categories[site.type][1];
      const name=document.createElement('span');name.className='place-name';name.textContent=site.name;
      const label=document.createElement('span');label.className='place-label';label.append(name);
      if(summary || site.locationOnly || site.visitStatus){
        const type=document.createElement('small');type.textContent=site.locationOnly?'Sin costo':site.visitStatus??site.type;label.append(type);
      }
      const arrow=document.createElement('span');arrow.className='place-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';
      button.append(dot,label,arrow);
      button.addEventListener('click',()=>{
        returnFocus=()=>get('#collapse');
        select(site,true);
        (get('#detailBody h2')??canvas).focus({preventScroll:true});
      });
      places.append(button);
    }
  }
  if(searching || filter)appendGroup(found);
  else{
    appendGroup(found.filter(site=>arrival.has(site)),'Llegada',true);
    appendGroup(featuredNames.map(name=>found.find(site=>site.name===name)),'Para empezar',true);
    appendGroup(found.filter(site=>!featured.has(site.name) && !arrival.has(site)),'Más lugares');
  }
  if(!found.length){
    const empty=document.createElement('p');empty.className='empty';
    empty.textContent='No encontramos lugares. Prueba con otro nombre o elige «Todos».';
    places.append(empty);
  }
  places.scrollTop=scroll;
  redraw();
}
function select(site, focus=false) {
  active=site;
  const detail=get('#details'), body=get('#detailBody');
  const hasCard=Boolean(site && !site.locationOnly);
  detail.hidden=!hasCard;
  detail.dataset.expanded='false';
  detail.classList.toggle('ticket-card',site?.access==='ticket');
  body.replaceChildren();
  detail.scrollTop=0;
  if(hasCard){
    detail.style.setProperty('--point',categories[site.type][0]);
    const [description,highlight,approximation]=visitorCards[site.name];
    const title=document.createElement('h2');title.textContent=site.name;title.tabIndex=-1;
    const intro=document.createElement('p');intro.className='visit-intro';intro.textContent=description;
    body.append(title);
    if(site.visitStatus){
      const status=document.createElement('p');
      status.className='visit-status';
      status.textContent=site.visitStatus+' por remodelación';
      body.append(status);
    }
    body.append(intro);
    const extras=document.createElement('div');extras.id='visitExtras';
    if(site.access==='ticket')extras.append(get('#ticketInfo').content.cloneNode(true));
    if(highlight){
      const point=document.createElement('div');point.className='visit-highlight';
      const label=document.createElement('strong');label.textContent='En qué fijarte';
      const copy=document.createElement('p');copy.textContent=highlight;
      point.append(label,copy);
      extras.append(point);
    }
    const note=approximation??(site.surface || site.components || site.name==='Pirámide de los Nichos' ||
      site.name==='Edificio de las Pinturas' || site.footprintBasis ? 'El contorno o algunos detalles de la maqueta son aproximados.' : '');
    if(note){
      const precision=document.createElement('p');
      precision.className='visit-note';precision.textContent=note;
      extras.append(precision);
    }
    const related = visitorConnections[site.name];
    if(related){
      const next=document.createElement('button');
      next.type='button';next.className='visit-related';
      next.textContent='Ver '+related;
      next.onclick=()=>{
        const destination=sites.find(place=>place.name===related);
        if(!matches().includes(destination)){
          get('#query').value='';
          get('[data-filter=""]').click();
        }
        select(destination,true);
        detail.scrollTop=0;
        body.querySelector('h2').focus({preventScroll:true});
      };
      extras.append(next);
    }
    if(focus && isOutsideView(site)){
      const reveal=document.createElement('button');
      reveal.type='button';reveal.className='visit-related';
      reveal.textContent='Ver en el mapa';
      reveal.onclick=()=>{
        centerSelection(site,detail);
        reveal.hidden=true;
        title.focus({preventScroll:true});
        redraw();
      };
      body.append(reveal);
    }
    if(extras.childElementCount || description.length>105){
      const expand=document.createElement('button');
      expand.type='button';expand.className='visit-expand';
      expand.textContent='Ver más';
      expand.setAttribute('aria-controls',extras.id);
      expand.setAttribute('aria-expanded','false');
      expand.onclick=()=>{
        const expanded=detail.dataset.expanded!=='true';
        detail.dataset.expanded=String(expanded);
        expand.setAttribute('aria-expanded',String(expanded));
        expand.textContent=expanded?'Ver menos':'Ver más';
        if(expanded)showSelection(site,detail);
        else detail.scrollTop=0;
      };
      body.append(expand,extras);
    }
  }
  if(site && focus){
    overviewUntouched=false;
    collapse(true);
    if(!hasCard && isOutsideView(site))centerSelection(site,detail);
    else showSelection(site,detail);
  }
  renderList();
}
function selectionBounds(site){
  if(!frame || !latestScene?.bounds)return null;
  const [x,y]=latestScene.locate(site);
  return latestScene.bounds(site)??{left:x-5,right:x+5,top:y-5,bottom:y+5};
}
function isOutsideView(site,bounds=selectionBounds(site)){
  return Boolean(bounds && (bounds.right<10 || bounds.left>frame.width-10 ||
    bounds.bottom<60 || bounds.top>frame.height-28));
}
function centerSelection(site,detail){
  [camera.cx,camera.cy]=site.center;
  camera.framing=compactScreen.matches && !detail.hidden?'place':'overview';
}
function showSelection(site,detail){
  if(detail.hidden)return;
  const bounds=selectionBounds(site);
  if(!bounds || isOutsideView(site,bounds))return;
  const viewport=canvas.getBoundingClientRect();
  const [,y]=latestScene.locate(site);
  const top=60;
  const card=detail.getBoundingClientRect();
  const cardTop=card.top-viewport.top;
  if(bounds.bottom<=cardTop || bounds.top>=card.bottom-viewport.top ||
    bounds.right<=card.left-viewport.left || bounds.left>=card.right-viewport.left)return;

  const ceiling=cardTop-10;
  const desiredBottom=bounds.bottom-bounds.top<=ceiling-top?bounds.bottom:y+20;
  const dy=Math.min(0,ceiling-desiredBottom);
  if(dy<0)pan(0,dy);
}
function collapse(value) {
  get('#exploreBody').inert=value;
  get('#collapse').setAttribute('aria-expanded',String(!value));
}
for(const site of sites){
  const pin=document.createElement('button');pin.className='pin';pin.hidden=true;
  pin.style.setProperty('--point',categories[site.type][0]);pin.setAttribute('aria-label',site.name+(site.locationOnly?' · Sin costo':''));
  const icon=document.createElement('i');icon.textContent=categories[site.type][1];icon.setAttribute('aria-hidden','true');
  const name=document.createElement('span');name.textContent=site.name+(site.locationOnly?' · Sin costo':'');
  pin.append(icon,name);pin.addEventListener('click',()=>{
    returnFocus=()=>pin.hidden?canvas:pin;
    select(site,true);
    (get('#detailBody h2')??canvas).focus({preventScroll:true});
  });labels.append(pin);pins.set(site,pin);
}
function worldDelta(dx,dy) {
  const {angle,scale}=frame;
  const v=dx/scale,w=dy/scale/.67,c=Math.cos(angle),s=Math.sin(angle);
  return [c*v+s*w,-s*v+c*w];
}
// Camera bounds follow the visitor area, widening around the northern complexes.
const explorationLimits=[
  [100,255,550], [220,245,715], [330,255,765], [430,235,675],
  [560,240,595], [700,275,570], [855,280,550], [1000,335,500],
  [1120,320,510], [1220,350,515]
];
function constrainCenter(){
  camera.cy=Math.max(explorationLimits[0][0],Math.min(explorationLimits.at(-1)[0],camera.cy));
  const next=explorationLimits.findIndex(([y],index)=>index>0 && y>=camera.cy);
  const [fromY,fromLeft,fromRight]=explorationLimits[next-1];
  const [toY,toLeft,toRight]=explorationLimits[next];
  const progress=(camera.cy-fromY)/(toY-fromY);
  const left=fromLeft+(toLeft-fromLeft)*progress;
  const right=fromRight+(toRight-fromRight)*progress;
  camera.cx=Math.max(left,Math.min(right,camera.cx));
}
function pan(dx,dy) {
  overviewUntouched=false;
  const [x,y]=worldDelta(dx,dy);
  camera.cx-=x;camera.cy-=y;
  constrainCenter();
  redraw();
}
function zoom(ratio,point) {
  const previous=camera.zoom;
  const next=previous*ratio;
  camera.zoom=next<=minZoom+1e-9?minZoom:Math.min(maxZoom,next);
  if(camera.zoom!==previous)overviewUntouched=false;
  if(point && camera.zoom!==previous){
    const scaleChange=1-previous/camera.zoom;
    const [x,y]=worldDelta((point.x-frame.anchorX)*scaleChange,(point.y-frame.anchorY)*scaleChange);
    camera.cx+=x;camera.cy+=y;
    constrainCenter();
  }
  redraw();
}
function rotate(delta){
  overviewUntouched=false;
  camera.angle=(camera.angle+delta)%(2*Math.PI);
  redraw();
}
function local(clientX,clientY){
  const rect=canvas.getBoundingClientRect();
  return {x:clientX-rect.left,y:clientY-rect.top};
}
get('#query').addEventListener('input',()=>{places.scrollTop=0;renderList();});
get('#query').addEventListener('keydown',event=>{
  if(event.key==='Enter')places.querySelector('.place')?.click();
});
get('#clearSearch').onclick=()=>{
  get('#query').value='';places.scrollTop=0;renderList();get('#query').focus();
};
get('#collapse').onclick=()=>{
  const opening=get('#exploreBody').inert;
  if(opening && active)select(null);
  collapse(!opening);
};
function closePlace(restoreFocus=true){
  select(null);
  if(restoreFocus)(returnFocus?.()??canvas).focus({preventScroll:true});
  returnFocus=null;
}
get('#dismiss').onclick=()=>closePlace();
document.addEventListener('click',event=>{
  if(get('#details').hidden)return;
  const path=event.composedPath();
  // Canvas taps are resolved after hit testing, so dragging never dismisses the card.
  if([canvas,get('#details'),get('#labels'),get('#exploreBody'),get('.controls')].some(element=>path.includes(element)))return;
  closePlace(false);
});
get('#helpOpen').onclick=()=>get('#help').showModal();
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape' || document.querySelector('dialog[open]'))return;
  if(!get('#exploreBody').inert){
    collapse(true);
    get('#collapse').focus();
  }else if(active)closePlace();
});
canvas.addEventListener('keydown',event=>{
  if(!frame)return;
  const actions={ArrowUp:()=>pan(0,50),ArrowDown:()=>pan(0,-50),ArrowLeft:()=>pan(50,0),ArrowRight:()=>pan(-50,0),
    '+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8),q:()=>rotate(-Math.PI/9),e:()=>rotate(Math.PI/9)};
  const action=actions[event.key];
  if(action){event.preventDefault();action();}
});
const formatHeight=value=>new Intl.NumberFormat('es-MX',{maximumFractionDigits:2}).format(value).replace('.',',');
const formatArea=new Intl.NumberFormat('es-MX',{maximumFractionDigits:0});
function groundArea(poly){
  const twice=poly.reduce((sum,[x,y],i)=>{
    const [nextX,nextY]=poly[(i+1)%poly.length];
    return sum+x*nextY-nextX*y;
  },0);
  return Math.abs(twice)/2;
}
function printArea(poly){
  return formatArea.format(groundArea(poly))+' m²';
}
get('#sourceOpen').onclick=()=>{
  const dialog=get('#sources');
  const catalog=get('#sourceCatalog');
  if(!catalog.hasChildNodes()){
    for(const site of sites){
      const record=document.createElement('details');
      const title=document.createElement('summary');title.textContent=site.name;
      record.append(title);
      const metrics=buildingSurfaces[site.surface];
      const facade=facadeEvidence[site.name];
      const notes=[site.dimensions,site.evidence,site.trace?.note,site.footprintBasis,facade];
      const interior=interiorEvidence[site.name];
      if(interior){
        const [recorded,approximate]=interior;
        notes.push('Evidencia de planta y fábrica. '+recorded,'Representación aproximada. '+approximate);
      }
      const parts=complexes[site.name];
      const footprints=site.measured?[site.measured]:(site.shapes??[]).map(points);
      if(footprints.length && !site.access){
        notes.push('Superficie aproximada del contorno dibujado: '+footprints.map(printArea).join(' + ')+'.');
      }
      if(parts){
        const terrace=parts.find(part=>part.kind==='terrace');
        if(terrace)notes.push('Superficie aproximada de la terraza o recinto dibujado: '+printArea(terrace.poly)+'.');
        if(site.name==='Tajín Chico'){
          for(const [index,name] of [[3,'A'],[4,'B'],[5,'C']]){
            notes.push('Edificio '+name+' · base dibujada: '+printArea(chicoMeasured['chico-'+index].poly)+'.');
          }
        }
        if(site.name==='Conjunto de las Columnas'){
          for(const [index,number] of [[2,42],[3,40],[4,41]]){
            notes.push('Edificio '+number+' · huella aproximada dibujada: '+printArea(parts[index].poly)+'.');
          }
        }
      }
      const elevation=elevationProfiles[site.surface];
      if(elevation){
        notes.push('Altura modelada del basamento: '+formatHeight(elevation.rise)+' m'+(elevation.documentedRise?' (medida publicada).':' aprox.'));
        if(elevation.sample && !elevation.limited)notes.push((site.surface==='5'?'Desnivel de la terraza a la parte alta, según la muestra':'Desnivel observado en la muestra fotogramétrica')+
          ': '+formatHeight(elevation.sample)+' m aprox.');
        if(elevation.limited)notes.push('La cobertura parcial o el desnivel del terreno limita la lectura del corte. El talud y la altura conservada son aproximados.');
        if(elevation.published && !elevation.documentedRise)notes.push('Altura aproximada publicada en el estudio de fachadas: '+formatHeight(elevation.published)+' m.');
        if(['3','23'].includes(site.surface))notes.push('La bibliografía describe el Edificio 3 como más alto. La muestra no resuelve esa diferencia entre las dos bases.');
        if(['17','27'].includes(site.surface))notes.push('El corte y la descripción documentan una banqueta, un talud y tres gradas en el flanco de la cancha. Su alzado individual es aproximado.');
        else if(elevation.bodies)notes.push(elevation.bodies+' cuerpos descritos en la bibliografía'+(site.surface==='5'?' sobre la plataforma de 2,55 m.':'.'));
        else notes.push('El número y la altura individual de los cuerpos representados son interpretativos.');
      }
      if(site.bank)notes.push('Altura orientativa del perfil de la cancha: '+formatHeight(site.bank.rise)+' m. El corte documenta el orden de los planos y las gradas.');
      if(site.trace)notes.push('Relieve del plano conservado como huella orientativa. La altura de la construcción sigue sin verificar.');
      if(site.model?.kind==='remains')notes.push('Alzado ilustrativo: '+formatHeight(site.model.rise)+' m. La muestra no separa el muro del terreno en este punto.');
      if(site.name==='Edificio de las Pinturas')notes.push('Basamento de uno o dos cuerpos según la etapa, de acuerdo con el INAH. La maqueta dibuja dos y usa una altura esquemática de 2,5 m para el basamento.');
      if(site.name==='Pirámide de los Nichos')notes.push('Desnivel observado en la muestra: alrededor de 17,4 m. Se mantienen 18 m y siete niveles de referencia en la maqueta.');
      if(site.components){
        for(const [label,description] of site.components) notes.push(label+' · '+description);
      }
      for(const description of notes.filter(Boolean)){
        const note=document.createElement('p');note.textContent=description;record.append(note);
      }
      const links=document.createElement('ul');
      const refs=new Map(site.refs.map(([label,url])=>[url,label]));
      if(metrics && !refs.has(mecateReference[1])) refs.set(mecateReference[1],mecateReference[0]);
      for(const [url,label] of refs){
        const item=document.createElement('li');
        const link=document.createElement('a');link.href=url;link.textContent=label;
        link.target='_blank';link.rel='noopener';item.append(link);links.append(item);
      }
      record.append(links);catalog.append(record);
    }
  }
  dialog.showModal();
};
get('#plus').onclick=()=>zoom(1.25);get('#minus').onclick=()=>zoom(.8);
get('#north').onclick=()=>{overviewUntouched=false;camera.angle=0;redraw();};
document.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{
  filter=button.dataset.filter;places.scrollTop=0;
  document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  if(active && !matches().includes(active)) select(null); else renderList();
});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.14:.877,local(e.clientX,e.clientY));},{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.button!==2) return;
  if(!get('#exploreBody').inert)collapse(true);
  const point=local(e.clientX,e.clientY);
  pointers.set(e.pointerId,{...point,start:point,moved:pointers.size>0,rotate:e.ctrlKey||e.shiftKey||e.button===2});
  if(pointers.size>1) pointers.forEach(pointer=>{pointer.moved=true;});
  canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove',e=>{
  const before=pointers.get(e.pointerId);
  if(!before){
    const point=local(e.clientX,e.clientY);
    canvas.classList.toggle('over-site',Boolean(hitSite(point.x,point.y)));
    return;
  }
  const after=local(e.clientX,e.clientY);
  const other=[...pointers].find(([key])=>key!==e.pointerId)?.[1];
  if(other){
    const oldDistance=Math.hypot(before.x-other.x,before.y-other.y);
    const newDistance=Math.hypot(after.x-other.x,after.y-other.y);
    if(oldDistance>7 && newDistance>7){
      const midpoint={x:(after.x+other.x)/2,y:(after.y+other.y)/2};
      const previousBearing=Math.atan2(before.y-other.y,before.x-other.x);
      const bearing=Math.atan2(after.y-other.y,after.x-other.x);
      zoom(newDistance/oldDistance,midpoint);
      const [offsetX,offsetY]=worldDelta(midpoint.x-frame.anchorX,midpoint.y-frame.anchorY);
      const delta=bearing-previousBearing;
      const cos=Math.cos(delta),sin=Math.sin(delta);
      camera.cx+=offsetX-(cos*offsetX+sin*offsetY);
      camera.cy+=offsetY-(-sin*offsetX+cos*offsetY);
      camera.angle=(camera.angle+delta)%(2*Math.PI);
      pan((after.x-before.x)/2,(after.y-before.y)/2);
    }
  }else if(before.rotate){
    rotate((after.x-before.x)*.009);
  }else pan(after.x-before.x,after.y-before.y);
  pointers.set(e.pointerId,{...before,...after,moved:before.moved||Math.hypot(after.x-before.start.x,after.y-before.start.y)>5});
});
for(const eventName of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(eventName,e=>{
  const pointer=pointers.get(e.pointerId);
  if(eventName==='pointerup' && pointer && !pointer.moved && !pointer.rotate){
    const point=local(e.clientX,e.clientY);
    const site=hitSite(point.x,point.y);
    if(site){returnFocus=()=>canvas;select(site,true);}
    else if(!get('#details').hidden)closePlace(false);
  }
  pointers.delete(e.pointerId);
  if(!pointers.size)canvas.classList.remove('dragging');
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
new ResizeObserver(redraw).observe(canvas);
renderList();

