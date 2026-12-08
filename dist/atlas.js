'use strict';
const get = selector => document.querySelector(selector);
const canvas = get('#scene'), labels = get('#labels'), places = get('#places');
const scene = makeScene(canvas);
const home = {cx:458,cy:493,zoom:1,angle:-.48};
let camera={...home}, mode='model', active=null, filter='', frame=null;
let illustrated=true;
let framePending=false, showContours=false, showPaths=true, hitSite=()=>null;
const pins=new Map(), pointers=new Map();
const compactScreen=matchMedia('(max-width:680px)');
const mobility=createMobility(point=>{
  if(mobility.visible){
    active=null;
    get('#details').hidden=true;
  }
  if(point){
    [camera.cx,camera.cy]=point;
    camera.zoom=Math.max(camera.zoom,2.45);
  }
  redraw();
});
function matches() {
  const term=normalize(get('#query').value.trim());
  return sites.filter(site=>(!filter || categories[site.type][2]===filter) && normalize(site.name+' '+site.type).includes(term));
}
function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}
function paint() {
  framePending=false;
  const width=canvas.clientWidth, height=canvas.clientHeight, mobile=compactScreen.matches;
  const base = ['model','survey'].includes(mode)
    ? Math.min((width-(mobile?18:270))/550,(height-(mobile?125:100))/630)
    : Math.min((width-(mobile?18:270))/650,(height-(mobile?105:80))/840);
  const grecaFocus=mode==='model' && active?.name==='Gran Xicalcoliuhqui';
  frame={...camera,width,height,scale:Math.max(.3,base)*camera.zoom,
    anchorX:width/2+(mobile?0:grecaFocus?162:102),
    anchorY:height/2+(mobile?grecaFocus?-18:30:grecaFocus?-38:0)};
  const found=mobility.visible?sites:matches();
  const visible=new Set(found);
  for(const court of studiedCourts){
    const banks=court.bankNumbers.map(number=>buildingSites.find(site=>site.name==='Edificio '+number));
    if(visible.has(court) || banks.includes(active)){
      visible.add(court);
      banks.forEach(site=>visible.add(site));
    }
  }
  const rendered=scene.draw(frame,mode,[...visible],active,showContours,showPaths,illustrated);
  hitSite=mobility.visible?()=>null:rendered.hit;
  const occupied=[];
  const order=found.includes(active)?[active,...found.filter(site=>site!==active)]:found;
  pins.forEach(pin=>{pin.hidden=true;});
  mobility.plot(rendered.project,width,height);
  for(const site of mobility.visible?[]:order){
    if(site===active && mode==='model' && ['Tajín Chico','Conjunto de las Columnas','Gran Xicalcoliuhqui'].includes(site.name))continue;
    if(site.detailOnly && camera.zoom<2.45 && site!==active) continue;
    const pin=pins.get(site);
    const [x,y]=rendered.locate(site);
    const left=mobile?12:270;
    if(x<14 || y<40 || x>(width-22) || y>(height-28)) continue;
    pin.hidden=false;
    pin.classList.toggle('active',site===active);
    pin.classList.remove('compact');
    pin.style.left=x+'px';
    pin.style.top=(y-4)+'px';
    const half=pin.offsetWidth/2;
    const box=[x-half,y-pin.offsetHeight-4,x+half,y-4];
    const collision=occupied.some(([l,t,r,b])=>box[0]<r+5&&box[2]>l-5&&box[1]<b+4&&box[3]>t-4);
    if((collision || box[0]<left || box[2]>width-45) && site!==active) pin.classList.add('compact');
    else occupied.push(box);
  }
  get('#north span').style.transform='rotate('+camera.angle+'rad)';
  const meters=[10,20,50,100,200,500].reduce((best,n)=>Math.abs(n*frame.scale-83)<Math.abs(best*frame.scale-83)?n:best,10);
  get('#scale').style.width=(meters*frame.scale)+'px';
  get('#scaleText').textContent=meters+' m';
}
function redraw() {
  if(!framePending) { framePending=true;requestAnimationFrame(paint); }
}
function renderList() {
  places.replaceChildren();
  const found=matches();
  for(const site of found){
    const button=document.createElement('button');
    button.className='place'+(active===site?' active':'');
    button.style.setProperty('--point',categories[site.type][0]);
    const dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');
    button.append(dot,site.name);
    button.addEventListener('click',()=>select(site,true));
    places.append(button);
  }
  if(!found.length){
    const empty=document.createElement('p');empty.className='empty';empty.textContent='No se encontraron monumentos.';places.append(empty);
  }
  redraw();
}
function crossSection(site,data) {
  const [x0,y0,step,columns,values,,width,rise]=data;
  const poly=points(site.shapes[0]);
  const edge=poly.map(([x,y],i)=>{
    const [nx,ny]=poly[(i+1)%poly.length];
    return [nx-x,ny-y];
  }).sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0];
  const magnitude=Math.hypot(...edge);
  const direction=[-edge[1]/magnitude,edge[0]/magnitude];
  const [cx,cy]=site.center;
  const samples=[];
  for(let d=-width*.65;d<=width*.65;d+=step/2){
    const col=Math.round((cx+d*direction[0]-x0)/step);
    const row=Math.round((cy+d*direction[1]-y0)/step);
    const value=col>=0 && col<columns && row>=0?values[row*columns+col]:-1;
    samples.push([d,value>=0?value/4:null]);
  }
  const first=samples.findIndex(([,height])=>height!==null);
  const last=samples.findLastIndex(([,height])=>height!==null);
  if(last-first<3)return null;
  const slice=samples.slice(first,last+1);
  const box=document.createElement('figure');box.className='section';
  const graph=document.createElementNS('http://www.w3.org/2000/svg','svg');
  graph.setAttribute('viewBox','0 0 300 64');
  graph.setAttribute('aria-hidden','true');
  const guide=document.createElementNS(graph.namespaceURI,'path');
  guide.setAttribute('d','M8 48H292');
  guide.setAttribute('class','section-baseline');
  const profile=document.createElementNS(graph.namespaceURI,'path');
  let joined=false;
  const path=slice.map(([,height],index)=>{
    if(height===null){joined=false;return '';}
    const command=joined?'L':'M';joined=true;
    return command+(8+284*index/(slice.length-1)).toFixed(1)+' '+(47-height*37/Math.max(4,rise+1)).toFixed(1);
  }).join(' ');
  profile.setAttribute('d',path);
  profile.setAttribute('class','section-profile');
  graph.append(guide,profile);
  const caption=document.createElement('figcaption');
  caption.textContent='Perfil transversal de la superficie visible · altura ampliada en la gráfica';
  box.append(graph,caption);
  return box;
}
function select(site, focus=false) {
  active=site;
  const detail=get('#details'), body=get('#detailBody');
  detail.hidden=!site;
  body.replaceChildren();
  if(site){
    const title=document.createElement('h2');title.textContent=site.name;
    const desc=document.createElement('p');desc.textContent=site.info;
    const meta=document.createElement('small');meta.textContent=site.type+' · Terreno ≈ '+sample(...site.center)+' m';
    body.append(meta,title,desc);
    if(site.dimensions){
      const dimensions=document.createElement('p');
      dimensions.className='dimensions';dimensions.textContent=site.dimensions;body.append(dimensions);
    }
    const metrics=buildingSurfaces[site.surface];
    if(metrics){
      const [, , , , , length,width,rise]=metrics;
      const measurements=document.createElement('p');measurements.className='dimensions';
      measurements.textContent='Huella aprox. '+length+' × '+width+' m · desnivel visible aprox. '+rise+' m';
      body.append(measurements);
      const section=crossSection(site,metrics);
      if(section)body.append(section);
    }
    if(site.evidence){
      const evidence=document.createElement('p');evidence.className='architectural-note';
      evidence.textContent=site.evidence;body.append(evidence);
      if(site.trace){
        const note=document.createElement('p');
        note.textContent=site.trace.note;
        body.append(note);
      }
    } else if(!metrics && (site.limited || site.surface)){
      const evidence=document.createElement('p');evidence.className='dimensions';
      evidence.textContent='Huella aproximada · alzado sin verificación suficiente';
      body.append(evidence);
    }
    const detailsKey=site.surface??(site.name==='Edificio de las Pinturas'?'I':null);
    const architecturalNote=facadeDetails[detailsKey]?.detail;
    if(architecturalNote){
      const note=document.createElement('p');note.className='architectural-note';
      const title=document.createElement('strong');title.textContent='En la maqueta. ';
      note.append(title,architecturalNote);
      if(arroyoProfiles[site.surface]){
        note.append(' El ancho y el número de peldaños, la inclinación de los taludes y el volumen de las cornisas se dibujan de forma aproximada.');
      }
      if(detailsKey && !arroyoProfiles[site.surface]){
        note.append(' La planta y el desnivel siguen la envolvente visible donde hay fotogrametría. El trazado de los tramos, el número de peldaños y el remate son aproximados.');
      }
      body.append(note);
    }
    if(site.components){
      const comparison=document.createElement('details');comparison.className='components';
      const summary=document.createElement('summary');summary.textContent=site.componentLabel??'Medidas por edificio';
      const list=document.createElement('dl');
      for(const [label,description] of site.components){
        const title=document.createElement('dt');title.textContent=label;
        const text=document.createElement('dd');text.textContent=description;
        list.append(title,text);
      }
      comparison.append(summary,list);body.append(comparison);
    }
    if(site.refs){
      const references=document.createElement('div');references.className='references';
      const evidence=metrics?[...site.refs,mecateReference]:site.refs;
      evidence.forEach(([label,url])=>{
        const link=document.createElement('a');link.textContent=label;link.href=url;
        link.target='_blank';link.rel='noopener';references.append(link);
      });
      body.append(references);
    }
    if(focus){
      [camera.cx,camera.cy]=site.center;
      camera.zoom=Math.max(camera.zoom,site.detailOnly || site.surface ? 2.8 : complexes[site.name]?2.45:1.45);
      if(['Tajín Chico','Conjunto de las Columnas','Edificio de las Pinturas','Gran Xicalcoliuhqui'].includes(site.name) && (mode==='model' || mode==='survey')){
        camera.angle=site.name==='Conjunto de las Columnas'?.46:site.name==='Gran Xicalcoliuhqui'?-.30:-.94;
        camera.zoom=site.type==='Conjunto'?(compactScreen.matches?2.6:3.75):4.6;
      }
      if((arroyoProfiles[site.surface] || site.name==='Plaza del Arroyo') && (mode==='model' || mode==='survey')){
        camera.angle=arroyoProfiles[site.surface]?.view??-.35;
        camera.zoom=site.surface?(compactScreen.matches?3.9:4.9):(compactScreen.matches?2.35:3.45);
      }
      if(site.type==='Pirámide' && (mode==='model' || mode==='survey')){
        camera.angle=.47;
        camera.zoom=Math.max(camera.zoom,compactScreen.matches?4.5:5.2);
      }
      if(compactScreen.matches) collapse(true);
    }
  }
  renderList();
}
function collapse(value) {
  get('#exploreBody').hidden=value;
  get('#collapse').textContent=value?'+':'−';
  get('#collapse').setAttribute('aria-expanded',String(!value));
  get('#collapse').setAttribute('aria-label',value?'Expandir explorador':'Contraer explorador');
}
for(const site of sites){
  const pin=document.createElement('button');pin.className='pin';pin.hidden=true;
  pin.style.setProperty('--point',categories[site.type][0]);pin.setAttribute('aria-label',site.name);
  const icon=document.createElement('i');icon.textContent=categories[site.type][1];icon.setAttribute('aria-hidden','true');
  const name=document.createElement('span');name.textContent=site.name;
  pin.append(icon,name);pin.addEventListener('click',()=>select(site));labels.append(pin);pins.set(site,pin);
}
function worldDelta(dx,dy) {
  const {angle,scale}=frame;
  const v=dx/scale,w=dy/scale/(['model','survey'].includes(mode)?.67:1),c=Math.cos(angle),s=Math.sin(angle);
  return [c*v+s*w,-s*v+c*w];
}
function pan(dx,dy) {
  const [x,y]=worldDelta(dx,dy);
  camera.cx=Math.min(900,Math.max(0,camera.cx-x));
  camera.cy=Math.min(1050,Math.max(50,camera.cy-y));
  redraw();
}
function zoom(ratio,point) {
  const previous=camera.zoom;
  camera.zoom=Math.max(.57,Math.min(5,camera.zoom*ratio));
  if(point && camera.zoom!==previous){
    const scaleChange=1-previous/camera.zoom;
    const [x,y]=worldDelta((point.x-frame.anchorX)*scaleChange,(point.y-frame.anchorY)*scaleChange);
    camera.cx+=x;camera.cy+=y;
  }
  redraw();
}
function local(clientX,clientY){
  const rect=canvas.getBoundingClientRect();
  return {x:clientX-rect.left,y:clientY-rect.top};
}
function setMode(next){
  const previousWasOblique=['model','survey'].includes(mode);
  mode=next;
  const oblique=['model','survey'].includes(next);
  if(oblique!==previousWasOblique) camera.angle=oblique?home.angle:0;
  get('#survey').setAttribute('aria-pressed',String(mode==='survey'));
  document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  get('#finish').hidden=mode!=='model';
  get('#credit').textContent={model:illustrated?'Acabado ilustrado · color interpretativo':'Maqueta interpretativa · INEGI / INAH', survey:'Superficie visible · UNAM · 2023', photo:sources.photoLabel, relief:'INEGI · Modelo de terreno de 5 m'}[mode];
  redraw();
}
get('#query').addEventListener('input',renderList);
get('#collapse').onclick=()=>collapse(!get('#exploreBody').hidden);
get('#dismiss').onclick=()=>select(null);
get('#sourceOpen').onclick=()=>get('#sources').showModal();
get('#plus').onclick=()=>zoom(1.25);get('#minus').onclick=()=>zoom(.8);
get('#left').onclick=()=>{camera.angle-=Math.PI/9;redraw();};
get('#right').onclick=()=>{camera.angle+=Math.PI/9;redraw();};
get('#north').onclick=()=>{camera.angle=0;redraw();};
get('#contours').onclick=()=>{
  showContours=!showContours;
  get('#contours').setAttribute('aria-pressed',String(showContours));
  get('#contourKey').hidden=!showContours;
  redraw();
};
get('#finish').onclick=()=>{
  illustrated=!illustrated;
  get('#finish').textContent=illustrated?'Ilustrado':'Piedra';
  get('#finish').setAttribute('aria-pressed',String(illustrated));
  setMode('model');
};
get('#survey').onclick=()=>setMode(mode==='survey'?'model':'survey');
get('#paths').onclick=()=>{
  showPaths=!showPaths;
  get('#pathKey').hidden=!showPaths;
  get('#paths').setAttribute('aria-pressed',String(showPaths));
  redraw();
};
get('#home').onclick=()=>{camera={...home,angle:['model','survey'].includes(mode)?home.angle:0};select(null);};
document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>setMode(button.dataset.mode));
document.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{
  filter=button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  if(active && !matches().includes(active)) select(null); else renderList();
});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.14:.877,local(e.clientX,e.clientY));},{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.button!==2) return;
  const point=local(e.clientX,e.clientY);
  pointers.set(e.pointerId,{...point,start:point,moved:pointers.size>0,rotate:e.shiftKey||e.button===2});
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
    if(oldDistance>7 && newDistance>7) zoom(newDistance/oldDistance,{x:(after.x+other.x)/2,y:(after.y+other.y)/2});
  }else if(before.rotate){
    camera.angle+=(after.x-before.x)*.009;redraw();
  }else pan(after.x-before.x,after.y-before.y);
  pointers.set(e.pointerId,{...before,...after,moved:before.moved||Math.hypot(after.x-before.start.x,after.y-before.start.y)>5});
});
for(const eventName of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(eventName,e=>{
  const pointer=pointers.get(e.pointerId);
  if(eventName==='pointerup' && pointer && !pointer.moved && !pointer.rotate){
    const point=local(e.clientX,e.clientY);
    const site=hitSite(point.x,point.y);
    if(site) select(site);
  }
  pointers.delete(e.pointerId);
  if(!pointers.size)canvas.classList.remove('dragging');
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
new ResizeObserver(redraw).observe(canvas);
compactScreen.addEventListener('change',e=>collapse(e.matches));
scene.images.forEach(image=>image.addEventListener('load',redraw));
collapse(compactScreen.matches);renderList();

