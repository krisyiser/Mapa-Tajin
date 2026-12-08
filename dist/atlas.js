'use strict';
const get = selector => document.querySelector(selector);
const canvas = get('#scene'), labels = get('#labels'), places = get('#places');
const scene = makeScene(canvas);
const home = {cx:458,cy:493,zoom:1,angle:-.48};
let camera={...home}, active=null, filter='', frame=null;
let framePending=false, showPaths=true, hitSite=()=>null;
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
  const base=Math.min((width-(mobile?18:270))/550,(height-(mobile?125:100))/630);
  const grecaFocus=active?.name==='Gran Xicalcoliuhqui';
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
  const rendered=scene.draw(frame,[...visible],active,showPaths);
  hitSite=mobility.visible?()=>null:rendered.hit;
  const occupied=[];
  const order=found.includes(active)?[active,...found.filter(site=>site!==active)]:found;
  pins.forEach(pin=>{pin.hidden=true;});
  mobility.plot(rendered.project,width,height);
  for(const site of mobility.visible?[]:order){
    if(site===active && ['Tajín Chico','Conjunto de las Columnas','Gran Xicalcoliuhqui'].includes(site.name))continue;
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
function select(site, focus=false) {
  active=site;
  const detail=get('#details'), body=get('#detailBody');
  detail.hidden=!site;
  body.replaceChildren();
  if(site){
    const [description,highlight,approximation]=visitorCards[site.name];
    const title=document.createElement('h2');title.textContent=site.name;title.tabIndex=-1;
    const intro=document.createElement('p');intro.textContent=description;
    const point=document.createElement('div');point.className='visit-highlight';
    const label=document.createElement('strong');label.textContent='En qué fijarte';
    const copy=document.createElement('p');copy.textContent=highlight;
    point.append(label,copy);
    body.append(title,intro,point);
    const note=approximation??(site.surface || site.components || site.name==='Pirámide de los Nichos' ||
      site.name==='Edificio de las Pinturas' ? 'Algunos detalles de la maqueta son aproximados.' : '');
    if(note){
      const precision=document.createElement('p');
      precision.className='visit-note';precision.textContent=note;
      body.append(precision);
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
      body.append(next);
    }
    if(focus){
      [camera.cx,camera.cy]=site.center;
      camera.zoom=Math.max(camera.zoom,site.detailOnly || site.surface ? 2.8 : complexes[site.name]?2.45:1.45);
      if(['Tajín Chico','Conjunto de las Columnas','Edificio de las Pinturas','Gran Xicalcoliuhqui'].includes(site.name)){
        camera.angle=site.name==='Conjunto de las Columnas'?.46:site.name==='Gran Xicalcoliuhqui'?-.30:-.94;
        camera.zoom=site.type==='Conjunto'?(compactScreen.matches?2.6:3.75):4.6;
      }
      if((arroyoProfiles[site.surface] || site.name==='Plaza del Arroyo')){
        camera.angle=arroyoProfiles[site.surface]?.view??-.35;
        camera.zoom=site.surface?(compactScreen.matches?3.9:4.9):(compactScreen.matches?2.35:3.45);
      }
      if(site.type==='Pirámide'){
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
  const v=dx/scale,w=dy/scale/.67,c=Math.cos(angle),s=Math.sin(angle);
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
get('#query').addEventListener('input',renderList);
get('#collapse').onclick=()=>collapse(!get('#exploreBody').hidden);
get('#dismiss').onclick=()=>select(null);
get('#sourceOpen').onclick=()=>{
  const dialog=get('#sources');
  const catalog=get('#sourceCatalog');
  if(!catalog.hasChildNodes()){
    for(const site of sites){
      const record=document.createElement('details');
      const title=document.createElement('summary');title.textContent=site.name;
      record.append(title);
      const metrics=buildingSurfaces[site.surface];
      const notes=[site.dimensions,site.evidence,site.trace?.note];
      if(metrics){
        const [, , , , , length,width,rise]=metrics;
        notes.push('Huella aprox. '+length+' × '+width+' m · desnivel visible aprox. '+rise+' m');
      }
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
get('#left').onclick=()=>{camera.angle-=Math.PI/9;redraw();};
get('#right').onclick=()=>{camera.angle+=Math.PI/9;redraw();};
get('#north').onclick=()=>{camera.angle=0;redraw();};
get('#paths').onclick=()=>{
  showPaths=!showPaths;
  get('#pathKey').hidden=!showPaths;
  get('#paths').setAttribute('aria-pressed',String(showPaths));
  redraw();
};
get('#home').onclick=()=>{camera={...home};select(null);};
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
collapse(compactScreen.matches);renderList();

