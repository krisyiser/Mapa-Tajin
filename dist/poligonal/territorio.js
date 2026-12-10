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

  const {west,north,step,heights}=territoryTerrain;
  const rows=heights.length,cols=heights[0].length;
  const width=660,height=600,tilt=.62,exaggeration=2.4,floor=52;
  const eastCenter=west+(cols-1)*step/2,northCenter=north-(rows-1)*step/2;
  const $=id=>document.getElementById(id);
  const ctx=$('territoryRelief').getContext('2d');
  const terrainMap=$('territoryMap');
  let angle=-.2, drag=null, pending=false;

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
    terrain.forEach(row=>row.forEach(include));
    [[0,0],[cols-1,0],[cols-1,rows-1],[0,rows-1]].forEach(([i,j])=>include(raw(west+i*step,north-j*step,floor)));
    const scale=Math.min((width-54)/(right-left),(height-72)/(end-top));
    const screen=([x,y])=>[width/2+(x-(left+right)/2)*scale,height/2+(y-(top+end)/2)*scale];
    const project=([east,northing])=>screen(raw(east,northing,elevation(east,northing)+1.5));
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
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,width,height);
    const boundary=[];
    for(let i=0;i<cols;i++)boundary.push([i,0]);
    for(let j=1;j<rows;j++)boundary.push([cols-1,j]);
    for(let i=cols-2;i>=0;i--)boundary.push([i,rows-1]);
    for(let j=rows-2;j>0;j--)boundary.push([0,j]);
    const base=boundary.map(([i,j])=>screen(raw(west+i*step,north-j*step,floor)));
    ctx.save();
    ctx.shadowColor='#243a2860';
    ctx.shadowBlur=24;
    ctx.shadowOffsetY=14;
    polygon(base,'#5b6650');
    ctx.restore();
    boundary.forEach(([i,j],k)=>{
      const next=(k+1)%boundary.length,[ii,jj]=boundary[next];
      if(base[next][0]>=base[k][0])return;
      polygon([base[k],base[next],screen(terrain[jj][ii]),screen(terrain[j][i])],i===ii?'#6e654b':'#877454',true);
    });
    const cells=[];
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++)cells.push([i,j,s*i+c*j]);
    cells.sort((a,b)=>a[2]-b[2]);
    for(const [i,j] of cells){
      const a=heights[j][i],b=heights[j][i+1],d=heights[j+1][i+1],e=heights[j+1][i];
      const A=screen(terrain[j][i]),B=screen(terrain[j][i+1]),D=screen(terrain[j+1][i+1]),E=screen(terrain[j+1][i]);
      const shade=(dx,dy,z)=>{
        const light=Math.max(-.46,Math.min(.42,(dx+dy)/61));
        const green=Math.max(0,Math.min(1,(z-85)/220));
        const tone=.94+light+(Math.sin(i*129.3+j*67.8)*.013);
        return 'rgb('+[108+68*green,139+37*green,103+24*green].map(v=>Math.round(v*tone)).join(',')+')';
      };
      polygon([A,B,D],shade(b-a,d-b,(a+b+d)/3),true);
      polygon([A,D,E],shade(d-e,e-a,(a+d+e)/3),true);
    }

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
    $('territoryNorth').setAttribute('transform','rotate('+(Math.atan2(s,c*tilt)*180/Math.PI)+')');
  }

  function rotate(delta){
    angle+=delta;
    if(!pending){pending=true;requestAnimationFrame(paint);}
  }
  terrainMap.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX};
    terrainMap.setPointerCapture(event.pointerId);
  });
  terrainMap.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    rotate((event.clientX-drag.x)*.009);
    drag.x=event.clientX;
  });
  terrainMap.addEventListener('lostpointercapture',()=>{drag=null;});
  terrainMap.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
    event.preventDefault();
    rotate(event.key==='Home'?-.2-angle:event.key==='ArrowLeft'?-.16:.16);
  });
  paint();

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
