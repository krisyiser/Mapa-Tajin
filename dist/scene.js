'use strict';
const art = {
  'Pirámide de los Nichos': { kind:'pyramid', rise:29, tiers:6 },
  'Edificio 5': { kind:'pyramid', rise:20, tiers:4 },
  'Plaza del Arroyo': { kind:'plaza' },
  'Juego de Pelota Sur': { kind:'court', rise:7 },
  'Juego de Pelota Norte': { kind:'point' },
  'Tajín Chico': { kind:'complex' },
  'Edificio de las Pinturas': { kind:'temple', rise:10 },
  'Conjunto de las Columnas': { kind:'point' },
  'Gran Xicalcoliuhqui': { kind:'wall', rise:5 }
};
const categories = {
  'Pirámide':['#9d5236','▴','architecture'], 'Edificio':['#92553b','▰','architecture'],
  'Conjunto':['#4c6648','◆','architecture'], 'Plaza':['#526a43','□','plaza'],
  'Juego de pelota':['#675680','◉','court']
};
const secondary = [
  ['285,483 320,481 320,517 287,519',9,2], ['306,537 340,533 348,558 321,567',9,2],
  ['328,509 357,512 353,527 324,523',4,2], ['436,477 475,480 469,514 433,509',13,3],
  ['478,480 515,486 511,519 474,515',12,3], ['459,522 480,520 480,560 456,562',7,2],
  ['374,566 421,564 423,582 376,596 366,588',7,2], ['422,579 436,581 434,618 420,617',5,1],
  ['446,581 458,580 460,620 445,619',5,1], ['478,600 499,604 495,656 473,651',7,2],
  ['408,636 464,641 465,673 404,679',17,4], ['356,675 394,679 396,738 361,743',12,3],
  ['481,691 513,701 509,769 468,767',14,3], ['391,763 444,775 439,820 382,810',11,3],
  ['420,424 453,432 444,468 400,453',7,2], ['387,379 419,356 429,371 398,398',7,2],
  ['429,217 451,214 478,229 469,246 439,235',8,2], ['475,239 499,248 488,272 464,260',9,2],
  ['456,274 481,278 472,298 446,291',6,2], ['445,310 475,308 480,334 453,342',6,2],
  ['545,447 560,455 531,535 517,530',5,2]
];
const clearing = '269,471 318,454 381,449 395,409 373,387 392,363 431,344 452,325 436,306 445,279 424,253 416,224 428,201 467,205 507,223 521,256 494,306 502,333 538,348 573,376 609,391 632,347 655,306 712,244 739,259 719,296 685,330 649,376 640,401 584,418 570,443 555,490 539,523 531,580 545,615 528,653 522,696 529,749 522,792 489,838 466,862 442,849 382,835 367,805 385,764 355,752 340,708 359,665 375,621 353,592 328,579 299,554 273,535';
const paths = [
  '399,1100 428,1036 402,992 381,963 387,924 407,894 431,859 446,826 454,791 456,756 459,719 469,682 473,642 478,611 471,583 440,560 438,530 428,509 404,496 388,483 391,460 410,441 431,422 445,400 439,370 442,350 460,330 460,302 472,276',
  '473,611 500,587 521,560 518,538 529,510 545,477 563,435 594,417 625,403 652,369 669,339 693,308 719,269',
  '427,509 416,518 407,545 381,548 359,532 345,506 318,482',
  '459,719 420,689 397,709 394,741 409,770 448,790'
];
function points(value) {
  return value.split(' ').map(pair => pair.split(',').map(Number));
}
function sample(x,y) {
  const row = Math.round(Math.max(0,Math.min(1100,y))*(elevation.length-1)/1100);
  const col = Math.round(Math.max(0,Math.min(900,x))*(elevation[0].length-1)/900);
  return elevation[row][col];
}
function centroid(poly) {
  return poly.reduce(([x,y],[px,py]) => [x+px/poly.length,y+py/poly.length],[0,0]);
}
const clearPolygon = points(clearing);
function inside(x,y,poly) {
  return poly.reduce((odd,[px,py],i) => {
    const [nx,ny]=poly[(i+1)%poly.length];
    return ((py>y)!==(ny>y) && x<(nx-px)*(y-py)/(ny-py)+px) ? !odd : odd;
  },false);
}
const trees = [];
for(let row=0;row<22;row++) for(let col=0;col<19;col++) {
  const seed=Math.sin((row*29+col)*48.3);
  const x=32+col*45+seed*15, y=30+row*48+Math.sin(col*71+row)*18;
  if(seed>-.54 && !inside(x,y,clearPolygon) && (x<345 || x>520 || y<160)) trees.push([x,y,4+Math.abs(seed)*6]);
}
function makeContours() {
  const rows=elevation.length, cols=elevation[0].length;
  const dx=900/(cols-1), dy=1100/(rows-1);
  const contours=new Map();
  function crossings(corners, level) {
    return corners.flatMap(([x,y,z],i)=>{
      const [nx,ny,nz]=corners[(i+1)%4];
      if((z>=level)===(nz>=level)) return [];
      const fraction=(level-z)/(nz-z);
      return [[x+(nx-x)*fraction,y+(ny-y)*fraction]];
    });
  }
  for(let row=0;row<rows-1;row++) for(let col=0;col<cols-1;col++){
    const x=col*dx,y=row*dy;
    const corners=[[x,y,elevation[row][col]],[x+dx,y,elevation[row][col+1]],
      [x+dx,y+dy,elevation[row+1][col+1]],[x,y+dy,elevation[row+1][col]]];
    const heights=corners.map(point=>point[2]);
    for(let level=Math.ceil((Math.min(...heights)+.001)/5)*5;level<=Math.max(...heights);level+=5){
      const edges=crossings(corners,level-.001);
      if(!edges.length) continue;
      const paths=contours.get(level)??[];
      const midpoint=heights.reduce((sum,z)=>sum+z,0)/4;
      if(edges.length===4 && (heights[0]>=level)===(midpoint>=level)) edges.push(edges.shift());
      for(let i=0;i<edges.length;i+=2) paths.push([edges[i],edges[i+1]]);
      contours.set(level,paths);
    }
  }
  return contours;
}
function makeScene(canvas) {
  const ctx=canvas.getContext('2d');
  const image=new Image(), relief=new Image();
  image.src='inegi.webp'; relief.src='relieve.webp';
  let contourLines;
  function draw(camera, mode, matches, active, showContours) {
    const {width,height,cx,cy,anchorX,anchorY,scale,angle}=camera;
    if(!width || !height) return {locate:()=>[0,0],hit:()=>null};
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    if(canvas.width!==Math.round(width*dpr) || canvas.height!==Math.round(height*dpr)) {
      canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,width,height);
    const model=mode==='model', tilt=model?.67:1, c=Math.cos(angle), s=Math.sin(angle);
    const zScale=model?1.13:0;
    function project(x,y,z=0) {
      return [anchorX+scale*(c*(x-cx)-s*(y-cy)),anchorY+scale*(tilt*(s*(x-cx)+c*(y-cy))-z*zScale)];
    }
    function shape(poly, color, z=0, stroke=null, line=1) {
      ctx.beginPath();
      poly.forEach(([x,y,h],i) => {
        const p=project(x,y,h??z);
        if(i) ctx.lineTo(...p); else ctx.moveTo(...p);
      });
      ctx.closePath();
      if(color){ctx.fillStyle=color;ctx.fill();}
      if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke();}
    }
    function linePath(poly,color,line) {
      ctx.beginPath(); poly.forEach(([x,y],i)=>{const p=project(x,y);if(i)ctx.lineTo(...p);else ctx.moveTo(...p);});
      ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=line*scale;ctx.stroke();
    }
    const [ox,oy]=project(0,0);
    ctx.save();
    ctx.transform(c*scale,s*scale*tilt,-s*scale,c*scale*tilt,ox,oy);
    ctx.fillStyle=model?'#c7d2b5':'#cbd2c1';
    ctx.shadowColor='#4a5a3c3b';ctx.shadowBlur=model?26:0;ctx.shadowOffsetY=model?12:0;
    ctx.fillRect(0,0,900,1100);ctx.shadowColor='transparent';
    const base=mode==='photo'?image:relief;
    if(base.complete && base.naturalWidth){
      ctx.globalAlpha=model?.54:1;ctx.drawImage(base,0,0,900,1100);ctx.globalAlpha=1;
    }
    ctx.restore();
    if(model){
      shape(clearPolygon,'#d7dbb2');
      shape(points('393,682 464,682 481,699 469,780 402,790 385,746'),'#b9c598');
      shape(points('363,462 447,456 463,486 456,545 387,559 359,524'),'#dddcbf');
      paths.forEach(path=>{linePath(points(path),'#c3b99b',12);linePath(points(path),'#ede4c9',8);});
      trees.sort((a,b)=>project(...a.slice(0,2))[1]-project(...b.slice(0,2))[1]).forEach(([x,y,r])=>{
        const [px,py]=project(x,y);
        ctx.fillStyle='#566c4550';ctx.beginPath();ctx.ellipse(px+r*scale*.35,py,r*scale*1.15,r*scale*.63,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#857856';ctx.fillRect(px-scale,py-r*scale*.8,2*scale,r*scale*.8);
        ctx.fillStyle=r>8?'#81996d':'#90a477';ctx.beginPath();ctx.ellipse(px,py-r*scale*.92,r*scale*.83,r*scale*1.02,-.19,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#a5b983aa';ctx.beginPath();ctx.ellipse(px-r*scale*.19,py-r*scale*1.27,r*scale*.54,r*scale*.55,-.25,0,Math.PI*2);ctx.fill();
      });
    }
    if(showContours){
      contourLines ??= makeContours();
      for(const [level,segments] of contourLines){
        ctx.beginPath();
        segments.forEach(([a,b])=>{ctx.moveTo(...project(...a));ctx.lineTo(...project(...b));});
        const major=level%20===0;
        ctx.strokeStyle=mode==='photo'?(major?'#fff8dca9':'#fff8dc62'):(major?'#6c6949a3':'#756c4b63');
        ctx.lineWidth=major?1.15:.65;
        ctx.stroke();
      }
    }
    const hitAreas=[];
    const register=(site,poly,z=0)=>hitAreas.push([site,poly.map(([x,y,h])=>project(x,y,h??z))]);
    const masses = model ? secondary.map(([str,rise,tiers])=>({poly:points(str),rise,tiers})) : [];
    matches.forEach(site=>{
      const spec=art[site.name];
      site.shapes.forEach(str=>{
        const poly=points(str);
        if(!model) {register(site,poly);shape(poly,site===active?'#e7ab6f66':'#f9ebba26',0,site===active?'#fbe3a7':'#fff6d8',site===active?2.5:1.2);return;}
        if(spec.kind==='plaza' || spec.kind==='complex') {
          register(site,poly);
          shape(poly,spec.kind==='plaza'?'#9cab76':'#c2c99f',0,site===active?'#a45336':'#8c9a6f',site===active?2:1);
          return;
        }
        masses.push({poly,rise:spec.rise,tiers:spec.tiers??1,site,spec});
      });
    });
    masses.sort((a,b)=>project(...centroid(a.poly))[1]-project(...centroid(b.poly))[1]);
    function solid(bottom,top,lo,hi,highlight,site) {
      const faces=bottom.map((p,i)=>{
        const j=(i+1)%bottom.length;
        return {quad:[[...p,lo],[...bottom[j],lo],[...top[j],hi],[...top[i],hi]],depth:(project(...p)[1]+project(...bottom[j])[1])/2,color:i%2?'#a78e6a':'#8c7458'};
      });
      faces.sort((a,b)=>a.depth-b.depth).forEach(({quad,color})=>{
        shape(quad,highlight?'#996046':color,0,'#67533c38',.7);
        if(site) register(site,quad);
      });
      if(site) register(site,top,hi);
      shape(top,highlight?'#e0a475':'#d4c19a',hi,'#f4e5c3a0',.8);
    }
    function staircase(poly, rise, tiers, edge, highlight, site) {
      const [a,b]=[poly[edge],poly[(edge+1)%4]], [mx,my]=centroid(poly);
      const [x,y]=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const span=[(b[0]-a[0])*.20,(b[1]-a[1])*.20];
      const vector=[x-mx,y-my];
      const stairs=tiers*3;
      for(let step=0;step<stairs;step++){
        const low=step/stairs, high=(step+1)/stairs;
        function section(fraction,spread){
          const position=1.23-.77*fraction;
          return [mx+vector[0]*position+span[0]*spread,my+vector[1]*position+span[1]*spread];
        }
        const tread=[section(low,-1),section(low,1),section(high,1),section(high,-1)];
        const z=rise*high;
        const riser=[[...tread[0],rise*low],[...tread[1],rise*low],[...tread[1],z],[...tread[0],z]];
        shape(riser,highlight?'#a26a4a':'#a18a67');
        shape(tread,highlight?'#e1ae81':'#e0cda6',z,'#f5e5c9aa',.5);
        register(site,tread,z);
      }
    }
    function structure({poly,rise,tiers,site,spec}) {
      const highlight=site===active;
      const [midX,midY]=centroid(poly);
      const inset=k=>poly.map(([x,y])=>[midX+(x-midX)*k,midY+(y-midY)*k]);
      shape(poly.map(([x,y])=>[x+rise*.38,y+rise*.4]),'#4c46363b');
      if(spec?.kind==='court'){
        const [a,b,c,d]=poly;
        const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
        register(site,poly);
        shape(poly,'#d4c29b',0,'#a18a67',1);
        linePath([lerp(a,d,.5),lerp(b,c,.5)],'#a6896270',.7);
        for(const bank of [[a,b,lerp(b,c,.3),lerp(a,d,.3)],[lerp(a,d,.7),lerp(b,c,.7),c,d]]) solid(bank,bank,0,rise,highlight,site);
        return;
      }
      if(tiers===1) {solid(poly,inset(.93),0,rise,highlight,site);return;}
      const step=rise/tiers;
      const hasStairs=site?.name==='Pirámide de los Nichos';
      const eastEdge=[poly[1],poly[2]];
      const stairsInFront=project(...centroid(eastEdge))[1]>project(midX,midY)[1];
      if(hasStairs && !stairsInFront) staircase(poly,rise,tiers,1,highlight,site);
      for(let tier=0;tier<tiers;tier++){
        const footprint=1-tier*(.62/tiers);
        solid(inset(footprint),inset(footprint-.03),tier*step,(tier+1)*step,highlight,site);
        if(spec?.kind==='pyramid'){
          const face=inset(footprint);
          const front=face.map((p,i)=>[p,face[(i+1)%4]]).sort((a,b)=>(project(...b[0])[1]+project(...b[1])[1])-(project(...a[0])[1]+project(...a[1])[1]))[0];
          for(let n=1;n<7;n++){
            const t=n/7, x=front[0][0]*(1-t)+front[1][0]*t, y=front[0][1]*(1-t)+front[1][1]*t;
            const [px,py]=project(x,y,tier*step+step*.54);
            ctx.fillStyle='#5b453a9f';ctx.fillRect(px-scale*.55,py-scale*.55,scale*1.1,scale*1.1);
          }
        }
      }
      if(hasStairs && stairsInFront) staircase(poly,rise,tiers,1,highlight,site);
    }
    masses.forEach(structure);
    return {
      locate:site=>project(...site.center,model?(art[site.name].rise??0)+2:0),
      hit:(x,y)=>hitAreas.findLast(([,poly])=>inside(x,y,poly))?.[0]??null
    };
  }
  return {draw,images:[image,relief]};
}

