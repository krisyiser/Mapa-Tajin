'use strict';

{
  // Coordenadas originales del artículo 2. El decreto no explicita el datum.
  const vertices=[
    [668840.34,2259348.28],[670812.52,2259278.87],[670946.56,2262994.79],
    [669218.40,2263591.28],[667588.99,2263022.64],[667593.01,2261491.12],
    [668177.23,2259733.19]
  ];
  // Contorno interior de la fig. 1 de Castillo Peña, p. 35, digitalizado sobre
  // la lámina y ajustado de forma afín a las siete esquinas de su envolvente.
  const innerApproximation=[
    [668965,2262683],[669780,2262620],[669800,2262479],[670112,2262434],
    [670011,2262295],[670102,2262182],[670021,2262154],[670021,2261860],
    [669759,2261820],[669716,2260543],[668799,2260594],[668851,2261183],
    [668680,2261254],[668731,2261549],[668851,2261435],[668923,2261814],
    [668822,2261857]
  ];

  let mesh=territoryTerrain,regional=false,zoom=1,focus=null;
  let west,north,step,heights,rows,cols,eastCenter,northCenter;
  let width=660,height=600;
  const tilt=.62,exaggeration=2.4,floor=52;
  const $=id=>document.getElementById(id);
  const canvas=$('territoryRelief'),ctx=canvas.getContext('2d');
  const terrainMap=$('territoryMap');
  const inventory=buildTerritoryInventory();
  const archaeologicalFootprints=inventory.filter(item=>item.core&&!item.aliasOf).flatMap(item=>item.polys??[]);
  function containsPoint(ring,[x,y]){
    let contained=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)contained=!contained;
    }
    return contained;
  }
  // OSM also draws footprints for standing ruins. Use the archaeological
  // model where the same footprint is already in the monumental inventory.
  const modernFootprints=entornoTerritorial.urban.filter(ring=>{
    const center=ring.reduce(([x,y],[a,b])=>[x+a/ring.length,y+b/ring.length],[0,0]);
    return !archaeologicalFootprints.some(poly=>containsPoint(poly,center));
  });
  const context=$('territoryContext'), structures=$('territoryStructures');
  let angle=-.2, pending=false, viewScale=1;
  const pointers=new Map();
  let localSurface, tones;
  const bounds=({west,north,step,heights})=>({
    west,north,east:west+step*(heights[0].length-1),south:north-step*(heights.length-1)
  });
  const localExtent=bounds(territoryTerrain);

  function sampleTerrain(mesh,e,n){
    const {west,north,step,heights}=mesh;
    const x=Math.max(0,Math.min(heights[0].length-1,(e-west)/step));
    const y=Math.max(0,Math.min(heights.length-1,(north-n)/step));
    const i=Math.min(Math.floor(x),heights[0].length-2),j=Math.min(Math.floor(y),heights.length-2);
    const u=x-i,v=y-j;
    return (1-v)*((1-u)*heights[j][i]+u*heights[j][i+1])+v*((1-u)*heights[j+1][i]+u*heights[j+1][i+1]);
  }

  function extendLocalTerrain(){
    const margin=2200,{step}=territoryTerrain;
    const {west,east,north,south}=localExtent;
    const e0=west-margin,n0=north+margin;
    const heights=Array.from({length:1+(north-south+2*margin)/step},(_,j)=>
      Array.from({length:1+(east-west+2*margin)/step},(_,i)=>{
        const e=e0+i*step,n=n0-j*step;
        const distance=Math.min(e-west,east-e,north-n,n-south);
        const broad=sampleTerrain(relieveRegional,e,n);
        if(distance<=0)return broad;
        const t=Math.min(1,distance/350);
        return broad+(sampleTerrain(territoryTerrain,e,n)-broad)*t*t*(3-2*t);
      }));
    return {west:e0,north:n0,step,heights};
  }
  function terrainTones({heights,step}){
    const rows=heights.length,cols=heights[0].length;
    return heights.map((row,j)=>row.map((_,i)=>{
      const dx=row[Math.min(i+1,cols-1)]-row[Math.max(i-1,0)];
      const dy=heights[Math.min(j+1,rows-1)][i]-heights[Math.max(j-1,0)][i];
      return Math.max(.70,Math.min(1.22,1+(dx+dy)*1.15/step));
    }));
  }
  const regionalTones=terrainTones(relieveRegional);

  function useMesh(){
    mesh=regional?relieveRegional:(localSurface??=extendLocalTerrain());
    ({west,north,step,heights}=mesh);
    rows=heights.length;cols=heights[0].length;
    eastCenter=west+(cols-1)*step/2;northCenter=north-(rows-1)*step/2;
    tones=regional?regionalTones:terrainTones(mesh);
    $('territoryRegion').setAttribute('aria-pressed',String(regional));
    $('territoryRegion').textContent=regional?'Ver poligonal':'Ver región';
  }
  const inside=([x,y])=>x>=west&&x<=west+(cols-1)*step&&y<=north&&y>=north-(rows-1)*step;
  useMesh();

  function elevation(east,northing){
    const x=(east-west)/step,y=(north-northing)/step;
    const i=Math.min(Math.floor(x),cols-2),j=Math.min(Math.floor(y),rows-2);
    const u=x-i,v=y-j;
    const a=heights[j][i],b=heights[j][i+1],c=heights[j+1][i],d=heights[j+1][i+1];
    return u>=v ? a+(b-a)*u+(d-b)*v : a+(c-a)*v+(d-c)*u;
  }

  function svg(tag,attributes,parent){
    const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attributes))element.setAttribute(key,value);
    parent.append(element);
    return element;
  }
  const format=new Intl.NumberFormat('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
  const pins=vertices.map((vertex,i)=>{
    const group=svg('g',{},$('decreeVertices'));
    svg('title',{},group).textContent='Vértice '+(i+1)+', '+vertex.map(value=>format.format(value)).join(' · ');
    svg('circle',{r:5},group);
    svg('text',{x:0,y:-12},group).textContent=i+1;
    const row=$('vertexCoordinates').insertRow();
    [i+1,...vertex.map(value=>format.format(value))].forEach(value=>{row.insertCell().textContent=value;});
    return group;
  });
  const core=$('coreLocation');
  svg('circle',{r:5},core);
  svg('text',{x:10,y:4},core).textContent='Núcleo monumental';

  function paint(){
    pending=false;
    const w=terrainMap.clientWidth,h=terrainMap.clientHeight;
    if(!w||!h)return;
    const density=Math.min(2,window.devicePixelRatio||1);
    if(w!==width||h!==height||canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){
      width=w;height=h;
      terrainMap.setAttribute('viewBox','0 0 '+width+' '+height);
      canvas.parentElement.setAttribute('width',width);
      canvas.parentElement.setAttribute('height',height);
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
    }
    const c=Math.cos(angle),s=Math.sin(angle);
    const raw=(east,northing,z)=>{
      const x=east-eastCenter,y=northCenter-northing;
      return [c*x-s*y,tilt*(s*x+c*y)-(z-floor)*exaggeration];
    };
    const terrain=heights.map((row,j)=>row.map((z,i)=>raw(west+i*step,north-j*step,z)));
    const bottom=raw(eastCenter,northCenter,floor)[1];
    let left=0,right=0,top=bottom,end=bottom;
    const include=([x,y])=>{
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);end=Math.max(end,y);
    };
    if(regional)terrain.forEach(row=>row.forEach(include));
    else vertices.forEach(point=>include(raw(...point,elevation(...point))));
    const baseScale=Math.min(Math.max(1,width-54)/(right-left),Math.max(1,height-150)/(end-top));
    const scale=baseScale*zoom;
    viewScale=scale;
    const [anchorX,anchorY]=focus?raw(...focus,elevation(...focus)): [(left+right)/2,(top+end)/2];
    const screen=([x,y])=>[width/2+(x-anchorX)*scale,height/2+(y-anchorY)*scale];
    const project=([east,northing],lift=1.5)=>screen(raw(east,northing,elevation(east,northing)+lift));
    const visible=([x,y])=>x>=-35&&x<=width+35&&y>=-35&&y<=height+35;
    function polygon(points,fill,edge){
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
      if(edge){
        ctx.lineWidth=.65;
        ctx.strokeStyle=fill;
        ctx.stroke();
      }
    }
    ctx.setTransform(density,0,0,density,0,0);
    ctx.clearRect(0,0,width,height);
    const boundary=[];
    for(let i=0;i<cols;i++)boundary.push([i,0]);
    for(let j=1;j<rows;j++)boundary.push([cols-1,j]);
    for(let i=cols-2;i>=0;i--)boundary.push([i,rows-1]);
    for(let j=rows-2;j>0;j--)boundary.push([0,j]);
    const localOutline=boundary.map(([i,j])=>screen(terrain[j][i]));
    function terrainColor(tone,z){
      const mix=Math.max(0,Math.min(1,(z-70)/260));
      return 'rgb('+[105+66*mix,135+34*mix,103+18*mix].map(value=>Math.round(value*tone)).join(',')+')';
    }
    function shadedTriangle(points,values,z){
      const [a,b,c]=points,[ta,tb,tc]=values;
      const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
      const det=ux*vy-uy*vx;
      if(Math.abs(det)<18||Math.max(...values)-Math.min(...values)<.015){
        polygon(points,terrainColor((ta+tb+tc)/3,z),true);
        return;
      }
      const gx=((tb-ta)*vy-(tc-ta)*uy)/det,gy=(ux*(tc-ta)-vx*(tb-ta))/det;
      const lowest=Math.min(...values),highest=Math.max(...values),norm=gx*gx+gy*gy;
      const gradient=ctx.createLinearGradient(a[0]+gx*(lowest-ta)/norm,a[1]+gy*(lowest-ta)/norm,
        a[0]+gx*(highest-ta)/norm,a[1]+gy*(highest-ta)/norm);
      gradient.addColorStop(0,terrainColor(lowest,z));
      gradient.addColorStop(1,terrainColor(highest,z));
      polygon(points,gradient,true);
    }
    function drawTerrain(grid,terrain,tones){
      const {heights}=grid,rows=heights.length,cols=heights[0].length;
      const cells=[];
      for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
        const corners=[terrain[j][i],terrain[j][i+1],terrain[j+1][i+1],terrain[j+1][i]];
        if(corners.every(p=>p[0]<0)||corners.every(p=>p[0]>width)||
          corners.every(p=>p[1]<0)||corners.every(p=>p[1]>height))continue;
        cells.push([i,j,s*i+c*j,corners]);
      }
      cells.sort((a,b)=>a[2]-b[2]);
      for(const [i,j,,[A,B,D,E]] of cells){
      const a=heights[j][i],b=heights[j][i+1],d=heights[j+1][i+1],e=heights[j+1][i];
      const t=tones[j][i],u=tones[j][i+1],v=tones[j+1][i+1],w=tones[j+1][i];
      const z=(a+b+d+e)/4;
      shadedTriangle([A,B,D],[t,u,v],z);
      shadedTriangle([A,D,E],[t,v,w],z);
      }
    }
    if(!regional&&zoom<2.4){
      const broad=relieveRegional;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,width,height);
      localOutline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();
      ctx.clip('evenodd');
      drawTerrain(broad,broad.heights.map((row,j)=>row.map((z,i)=>screen(raw(broad.west+i*broad.step,broad.north-j*broad.step,z)))),regionalTones);
      ctx.restore();
    }
    polygon(localOutline,'#9eaf8b');
    drawTerrain(mesh,terrain.map(row=>row.map(screen)),tones);

    function drape(points){
      const samples=points.flatMap(([x,y],i)=>{
        const [a,b]=points[(i+1)%points.length];
        const steps=Math.ceil(Math.hypot(a-x,b-y)/24);
        return Array.from({length:steps},(_,j)=>project([x+(a-x)*j/steps,y+(b-y)*j/steps])
          .map(value=>value.toFixed(2)));
      });
      return 'M'+samples.join(' L')+' Z';
    }
    const federal=drape(vertices),inner=drape(innerApproximation);
    $('federalTint').setAttribute('d',federal);
    $('federalBoundary').setAttribute('d',federal);
    $('bufferArea').setAttribute('d',federal+' '+inner);
    $('bufferTrace').setAttribute('d',inner);
    vertices.forEach((vertex,i)=>pins[i].setAttribute('transform','translate('+project(vertex)+')'));
    core.setAttribute('transform','translate('+project([669200,2261740])+')');
    context.replaceChildren();
    structures.replaceChildren();

    function linePath(coords){
      let path='',previous=false;
      for(const point of coords){
        if(!inside(point)){previous=false;continue;}
        const q=project(point);
        path+=(previous?' L':' M')+q.map(n=>n.toFixed(1)).join(',');
        previous=true;
      }
      return path;
    }
    for(const [className,paths] of [['municipal-line',entornoTerritorial.municipality],
      ['locality-line',entornoTerritorial.localities]]){
      const d=paths.map(linePath).join('');
      svg('path',{d,class:className},context);
    }
    const majorRoads=[],minorRoads=[],roadLabels=new Map();
    for(const [major,name,coords] of entornoTerritorial.roads){
      if(!major&&viewScale<.27)continue;
      const path=linePath(coords);
      (major?majorRoads:minorRoads).push(path);
      if(name&&viewScale>=(major?.22:.65)&&!roadLabels.has(name)){
        // Put the label on the longest visible stretch of this way.
        const span=coords.slice(1).reduce((best,point,i)=>{
          const start=coords[i];
          if(!inside(start)||!inside(point))return best;
          const midpoint=[(start[0]+point[0])/2,(start[1]+point[1])/2];
          const length=Math.hypot(point[0]-start[0],point[1]-start[1]);
          return length>best.length&&visible(project(midpoint))?{midpoint,length}:best;
        },{length:0});
        if(span.midpoint)roadLabels.set(name,span.midpoint);
      }
    }
    svg('path',{d:minorRoads.join(''),class:'minor-road'},context);
    svg('path',{d:majorRoads.join(''),class:'major-road road-edge'},context);
    svg('path',{d:majorRoads.join(''),class:'major-road'},context);
    const buildings=[];
    if(viewScale>=.55){
      for(const footprint of modernFootprints){
        if(!footprint.every(inside))continue;
        const [firstE,firstN]=footprint[0];
        const [lastE,lastN]=footprint.at(-1);
        const ring=firstE===lastE&&firstN===lastN?footprint.slice(0,-1):footprint;
        if(ring.length<3)continue;
        const base=ring.map(point=>project(point));
        if(!base.some(visible))continue;
        const roof=ring.map(point=>project(point,3.1));
        const depth=Math.max(...base.map(point=>point[1]));
        buildings.push({base,roof,depth});
      }
    }
    const labelSpots=[];
    function reserveLabel(name,[x,y]){
      const right=x+name.length*6.8;
      if(labelSpots.length>=Math.max(5,Math.floor(width/86))||x<12||right>width-12||y<110||y>height-18)return false;
      if(labelSpots.some(([left,end,baseline])=>x<end+8&&right>left-8&&Math.abs(y-baseline)<18))return false;
      labelSpots.push([x,right,y]);
      return true;
    }
    const labels=svg('g',{},context);
    for(const [name,point] of [...entornoTerritorial.places,...(viewScale>=.65?entornoTerritorial.urbanLabels:[]),...roadLabels]){
      if(!inside(point))continue;
      const p=project(point);
      if(!reserveLabel(name,p))continue;
      svg('text',{x:p[0],y:p[1],class:'urban-label'},labels).textContent=name;
    }
    const visibleStructures=inventory.filter(item=>!item.aliasOf&&!item.catalogOnly&&item.center&&inside(item.center)&&visible(project(item.center))&&
      (zoom>=2.1 || item.region&&!item.polys || !regional&&item.kind==='visit'));
    const drawables=[
      ...buildings,
      ...visibleStructures.map(entry=>({entry,depth:entry.underlay?-Infinity:project(entry.center)[1]+(entry.surfaceRise??0)}))
    ].sort((a,b)=>a.depth-b.depth);
    for(const {entry,base,roof} of drawables){
      if(!entry){
        const building=svg('g',{class:'urban-building','aria-hidden':'true'},structures);
        const edges=base.map((point,i)=>{
          const j=(i+1)%base.length;
          return {i,j,depth:(point[1]+base[j][1])/2};
        }).sort((a,b)=>a.depth-b.depth);
        for(const {i,j} of edges){
          svg('polygon',{points:[base[i],base[j],roof[j],roof[i]].join(' '),
            class:base[j][0]>base[i][0]?'urban-wall light':'urban-wall'},building);
        }
        svg('polygon',{points:roof.join(' '),class:'urban-roof'},building);
        continue;
      }
      const layer=svg('g',{class:'territory-structure '+(entry.kind??'closed')+(entry.approx?' approximate':'')},structures);
      svg('title',{},layer).textContent=entry.name;
      const summit=(entry.surfaceRise??0)*.42;
      const [x,y]=project(entry.center,summit);
      const rise=(entry.rise??0)*.42;
      for(const ring of entry.polys??[]){
        if(!ring.every(inside))continue;
        const foot=ring.map(p=>project(p)),top=ring.map(p=>project(p,1.5+rise+summit));
        if(rise>0)top.forEach((point,i)=>{
          const j=(i+1)%top.length;
          if(top[j][0]>point[0])return;
          svg('polygon',{points:[point,top[j],foot[j],foot[i]].join(' '),class:'structure-wall'},layer);
        });
        svg('polygon',{points:top.join(' ')},layer);
      }
      if(!entry.polys?.length || focus===entry.center){
        svg('circle',{cx:x,cy:y,r:entry.polys?.length?2.1:4},layer);
      }
      if(focus===entry.center || zoom>=4&&reserveLabel(entry.name,[x+6,y-5])){
        svg('text',{x:x+6,y:y-5},layer).textContent=entry.name;
      }
      layer.addEventListener('click',()=>selectEntry(entry,false));
    }
    core.style.display=zoom>=2.1?'none':'';
    $('territoryNorth').setAttribute('transform','rotate('+(Math.atan2(s,c*tilt)*180/Math.PI)+' 16 19)');
  }

  function schedulePaint(){
    if(!pending){pending=true;requestAnimationFrame(paint);}
  }
  function rotate(delta){angle+=delta;schedulePaint();}
  function zoomBy(factor,anchor,rotation=0){
    const previousZoom=zoom;
    const oldOffset=anchor&&worldOffset(anchor.x-width/2,anchor.y-height/2,angle,viewScale);
    zoom=Math.max(1,Math.min(regional?100:45,zoom*factor));
    angle+=rotation;
    if(zoom===1)focus=null;
    else if(!focus)focus=regional?[669200,2261740]:[eastCenter,northCenter];
    if(focus&&oldOffset){
      const nextOffset=worldOffset(anchor.x-width/2,anchor.y-height/2,angle,viewScale*zoom/previousZoom);
      shiftFocus(oldOffset[0]-nextOffset[0],oldOffset[1]-nextOffset[1]);
    }
    schedulePaint();
  }
  function reset(){
    zoom=1;focus=null;angle=-.2;schedulePaint();
  }
  $('territoryPlus').onclick=()=>zoomBy(1.55);
  $('territoryMinus').onclick=()=>zoomBy(1/1.55);
  $('territoryHome').onclick=reset;
  $('territoryCompass').onclick=()=>{angle=0;schedulePaint();};
  $('territoryRegion').onclick=()=>{
    regional=!regional;useMesh();reset();
  };
  function selectEntry(entry,recenter=true){
    const panel=$('territorySelection');
    panel.replaceChildren();
    panel.hidden=false;
    const close=document.createElement('button');
    close.type='button';
    close.className='territory-close';
    close.setAttribute('aria-label','Cerrar ficha');
    close.textContent='×';
    close.onclick=()=>{panel.hidden=true;};
    const title=document.createElement('strong');
    title.textContent=entry.name;
    panel.append(close,title,document.createElement('br'));
    if(entry.center){
      if(recenter){
        const [e,n]=entry.center;
        const local=territoryTerrain;
        regional=!(e>=local.west&&e<=local.west+(local.heights[0].length-1)*local.step&&
          n<=local.north&&n>=local.north-(local.heights.length-1)*local.step);
        useMesh();
        focus=entry.center;
        zoom=entry.polys?.length?(regional?50:13):(regional?4:3);
        schedulePaint();
      }
      panel.append(entry.approx?'Ubicación aproximada. ':'');
    }else panel.append('Sin emplazamiento individual verificable. ');
    panel.append(entry.note??'');
    const area=entry.areaOf&&inventory.find(item=>item.name===entry.areaOf&&item.center);
    if(area){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent='Ver sector: '+area.name;
      btn.onclick=()=>selectEntry(area);
      panel.append(document.createElement('br'),btn);
    }
    if(entry.core){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent='Abrir en la maqueta del núcleo';
      btn.onclick=()=>{
        $('openMaqueta').click();
        const site=sites.find(item=>item.name===(entry.aliasOf??entry.name));
        if(site)select(site,true);
      };
      panel.append(document.createElement('br'),btn);
    }
    if(entry.source){
      const link=document.createElement('a');
      link.href=entry.source;link.target='_blank';link.rel='noopener';
      link.textContent='Fuente';
      panel.append(document.createElement('br'),link);
    }
  }
  const search=$('territoryQuery'),results=$('territoryResults'),notes=$('territoryNotes'),explore=$('territoryExplore');
  function toggleInventory(open){
    notes.hidden=!open;
    explore.setAttribute('aria-expanded',String(open));
  }
  explore.onclick=()=>toggleInventory(notes.hidden);
  search.addEventListener('input',()=>{
    const term=normalize(search.value.trim());
    results.hidden=!term;
    results.replaceChildren();
    const matches=term?inventory.filter(item=>normalize(item.name+' '+(item.sector??'')).includes(term)):[];
    for(const entry of matches){
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=entry.name+(entry.center?'':' · Por ubicar');
      btn.onclick=()=>{results.hidden=true;toggleInventory(false);selectEntry(entry);};
      results.append(btn);
    }
    if(term&&!matches.length)results.textContent='Sin coincidencias.';
  });

  function localPoint(event){
    return new DOMPoint(event.clientX,event.clientY).matrixTransform(terrainMap.getScreenCTM().inverse());
  }
  function worldOffset(dx,dy,bearing,scale){
    const x=dx/scale,y=dy/(tilt*scale),c=Math.cos(bearing),s=Math.sin(bearing);
    return [c*x+s*y,s*x-c*y];
  }
  function shiftFocus(east,northing){
    const limit=regional?bounds(mesh):localExtent;
    focus=[
      Math.max(limit.west,Math.min(limit.east,focus[0]+east)),
      Math.max(limit.south,Math.min(limit.north,focus[1]+northing))
    ];
  }
  terrainMap.addEventListener('wheel',event=>{
    event.preventDefault();
    zoomBy(event.deltaY<0?1.14:1/1.14,localPoint(event));
  },{passive:false});
  terrainMap.addEventListener('contextmenu',event=>event.preventDefault());
  terrainMap.addEventListener('pointerdown',event=>{
    if((event.button!==0&&event.button!==2)||pointers.size>=2)return;
    const point=localPoint(event);
    const layer=event.target.closest('.territory-structure');
    const rotateDrag=event.button===2||event.ctrlKey||event.shiftKey;
    pointers.set(event.pointerId,{point,start:point,layer,rotateDrag,moved:false});
    if(pointers.size===2)pointers.forEach(pointer=>{pointer.moved=true;});
    terrainMap.setPointerCapture(event.pointerId);
  });
  terrainMap.addEventListener('pointermove',event=>{
    const pointer=pointers.get(event.pointerId);
    if(!pointer)return;
    const after=localPoint(event);
    const before=pointer.point;
    if(!pointer.moved&&Math.hypot(after.x-pointer.start.x,after.y-pointer.start.y)<5)return;
    pointer.moved=true;
    pointer.point=after;
    const dx=after.x-before.x,dy=after.y-before.y;
    const other=[...pointers.values()].find(item=>item!==pointer)?.point;
    if(other){
      const oldDistance=Math.hypot(before.x-other.x,before.y-other.y);
      const distance=Math.hypot(after.x-other.x,after.y-other.y);
      if(oldDistance<7||distance<7)return;
      const midpoint={x:(before.x+other.x)/2,y:(before.y+other.y)/2};
      const delta=Math.atan2(after.y-other.y,after.x-other.x)-Math.atan2(before.y-other.y,before.x-other.x);
      zoomBy(distance/oldDistance,midpoint,delta);
      if(focus)shiftFocus(...worldOffset(-dx/2,-dy/2,angle,viewScale));
    }else if(pointer.rotateDrag||zoom===1){
      rotate(dx*.009);
    }else if(focus){
      shiftFocus(...worldOffset(-dx,-dy,angle,viewScale));
      schedulePaint();
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    terrainMap.addEventListener(type,event=>{
      const pointer=pointers.get(event.pointerId);
      if(!pointer)return;
      pointers.delete(event.pointerId);
      if(type==='pointerup'&&!pointer.moved&&!pointer.rotateDrag){
        if(pointer.layer)pointer.layer.dispatchEvent(new MouseEvent('click'));
        else $('territorySelection').hidden=true;
      }
    });
  }
  terrainMap.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home')reset();
    else if(event.key==='ArrowUp'||event.key==='ArrowDown')zoomBy(event.key==='ArrowUp'?1.55:1/1.55);
    else rotate(event.key==='ArrowLeft'?-.16:.16);
  });
  paint();
  new ResizeObserver(schedulePaint).observe(terrainMap);

  const territory=$('territoryView'), monument=$('monumentView');
  $('openMaqueta').addEventListener('click',()=>{
    territory.hidden=true;
    monument.inert=false;
    $('scene').focus();
  });
  $('openTerritory').addEventListener('click',()=>{
    monument.inert=true;
    territory.hidden=false;
    $('territoryTitle').focus();
  });
}
