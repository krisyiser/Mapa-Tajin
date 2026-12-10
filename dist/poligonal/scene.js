'use strict';
const art = {
  'Pirámide de los Nichos': { kind:'pyramid', rise:18, tiers:7 },
  'Plaza del Arroyo': { kind:'plaza' },
  'Tajín Chico': { kind:'complex' },
  'Edificio de las Pinturas': { kind:'temple', rise:2.5, tiers:2 },
  'Conjunto de las Columnas': { kind:'point' },
  'Gran Xicalcoliuhqui': { kind:'wall', rise:5 }
};
const categories = {
  'Pirámide':['#9d5236','▴','architecture'], 'Edificio':['#92553b','▰','architecture'],
  'Conjunto':['#4c6648','◆','architecture'], 'Plaza':['#526a43','□','plaza'],
  'Juego de pelota':['#675680','◉','court'],
  'Servicios':['#346464','▣','arrival'], 'Acceso':['#416d76','≋','arrival']
};
const clearing = '269,471 318,454 381,449 395,409 373,387 392,363 431,344 452,325 436,306 445,279 424,253 416,224 428,201 467,205 507,223 521,256 494,306 502,333 538,348 573,376 609,391 632,347 655,306 712,244 739,259 719,296 685,330 649,376 640,401 584,418 570,443 555,490 539,523 531,580 545,615 528,653 522,696 529,749 522,792 489,838 466,862 442,849 382,835 367,805 385,764 355,752 340,708 359,665 375,621 353,592 328,579 299,554 273,535';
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
const pathGeometry=mappedPaths.map(({line,...style})=>({path:points(line),...style}));
function tracePath(ctx,path){
  ctx.moveTo(...path[0]);
  for(let i=1;i<path.length-1;i++){
    const [x,y]=path[i],[nx,ny]=path[i+1];
    ctx.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
  }
  ctx.lineTo(...path.at(-1));
}
function inside(x,y,poly) {
  return poly.reduce((odd,[px,py],i) => {
    const [nx,ny]=poly[(i+1)%poly.length];
    return ((py>y)!==(ny>y) && x<(nx-px)*(y-py)/(ny-py)+px) ? !odd : odd;
  },false);
}
function segmentDistance(x,y,[sx,sy],[ex,ey]) {
  const dx=ex-sx,dy=ey-sy;
  const along=Math.max(0,Math.min(1,((x-sx)*dx+(y-sy)*dy)/(dx*dx+dy*dy || 1)));
  return Math.hypot(x-sx-along*dx,y-sy-along*dy);
}

function makeForest() {
  let seed=19487;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const plots=[
    {poly:clearPolygon,keepCanopy:false},
    ...flagstoneAreas.map(poly=>({poly,keepCanopy:false})),
    ...[visitorCampus.apron,parkingArea,arrivalCourtGround].map(poly=>({poly,keepCanopy:true,height:0})),
    ...visitorCampus.roofs.map(({poly,height})=>({poly,keepCanopy:true,height})),
    ...Object.values(complexes).flat().filter(({kind})=>kind!=='north-trace').map(({poly,rise,kind})=>({
      poly,keepCanopy:kind!=='greca-trace',height:rise??1
    })),
    ...sites.flatMap(site=>{
      const height=site.access==='ticket'?visitorCampus.booth.height
        : (modelRise(site)||(site.trace?2:4));
      return [...(site.measured?[site.measured]:[]),...(site.shapes??[]).map(points)]
        .map(poly=>({poly,keepCanopy:true,height}));
    })
  ];
  const protectedAreas=plots.map(({poly,keepCanopy,height=0})=>{
    const xs=poly.map(([x])=>x),ys=poly.map(([,y])=>y);
    return {poly,keepCanopy,height,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
  });
  const paths=pathGeometry.flatMap(({path,width})=>path.slice(1).map((end,i)=>({start:path[i],end,width})));
  const cells=new Map(), forest=[];
  const cellSize=20, columns=46;
  for(let i=0;i<18400;i++){
    const x=7+886*random(),y=i<17000?7+1121*random():1128+104*random();
    const cover=.74+.14*Math.sin(x*.024+y*.009)*Math.cos(y*.028-x*.015)
      +.12*Math.sin(x*.038-y*.048)+.10*Math.sin(y*.084+x*.044);
    if(random()>cover)continue;

    const radius=5+11*random()**1.17;
    const col=Math.floor(x/cellSize),row=Math.floor(y/cellSize);
    let crowded=false;
    for(let dy=-1;dy<=1&&!crowded;dy++)for(let dx=-1;dx<=1&&!crowded;dx++){
      const nearby=cells.get((row+dy)*columns+col+dx);
      crowded=nearby?.some(tree=>Math.hypot(tree.x-x,tree.y-y)<(radius+tree.radius)*.56)??false;
    }
    if(crowded)continue;

    const pathMargin=radius*.88+2;
    const protectedGround=protectedAreas.some(({poly,keepCanopy,height,left,right,top,bottom})=>{
      // The sprite extends above and beyond the trunk, and the building rises above its footprint.
      const margin=keepCanopy?radius*2.52+height*1.12+1.5:pathMargin;
      return x>left-margin && x<right+margin && y>top-margin && y<bottom+margin &&
        (inside(x,y,poly) || poly.some((point,i)=>segmentDistance(x,y,point,poly[(i+1)%poly.length])<margin));
    });
    if(protectedGround || paths.some(({start,end,width})=>segmentDistance(x,y,start,end)<width/2+pathMargin+3))continue;

    const tree={x,y,radius,style:Math.floor(random()*12),aspect:.83+random()*.30};
    const key=row*columns+col;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(tree);forest.push(tree);
  }
  return forest;
}

// The outer forest supplies visual context beyond the modeled archaeological crop.
function surroundingForest(left,top,right,bottom,visit){
  const cell=22;
  for(let row=Math.floor(top/cell);row<=Math.floor(bottom/cell);row++){
    for(let col=Math.floor(left/cell);col<=Math.floor(right/cell);col++){
      let seed=(Math.imul(col,1597334677)^Math.imul(row,3812015801)^0x24b78561)>>>0;
      const random=()=>{
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
      };
      const count=random()<.43?2:1;
      for(let i=0;i<count;i++){
        const x=(col+random())*cell,y=(row+random())*cell;
        if(x>=7 && x<=893 && y>=7 && y<=1232)continue;
        visit({x,y,radius:6+random()*10,style:Math.floor(random()*12),aspect:.85+random()*.28});
      }
    }
  }
}

function makeTreeSprites() {
  const greens=[
    ['#345748','#599166'],['#365e53','#6d9a77'],['#476443','#849d60'],
    ['#356254','#72a18a'],['#4c7051','#a0ac72'],['#3d5d4d','#648a63']
  ];
  return Array.from({length:12},(_,style)=>{
    const sprite=document.createElement('canvas');
    sprite.width=160;sprite.height=140;
    const brush=sprite.getContext('2d');
    brush.translate(73,106);brush.scale(43,43);
    brush.fillStyle='#203c3340';
    brush.beginPath();brush.ellipse(.27,.07,1.04,.39,.04,0,2*Math.PI);brush.fill();
    brush.strokeStyle='#614a35';brush.lineWidth=.075;brush.lineCap='round';
    brush.beginPath();brush.moveTo(0,.13);brush.lineTo(.05,-.84);brush.lineTo(-.17,-1.13);brush.stroke();

    const [dark,light]=greens[style%greens.length];
    const broad=style<6;
    const clusters=broad
      ? [[.07,-.88,.82,.61],[-.55,-1.17,.44,.37],[.52,-1.23,.47,.43],[-.30,-1.55,.49,.43],[.19,-1.52,.58,.46]]
      : [[-.01,-.84,.66,.63],[.48,-1.13,.38,.42],[-.58,-1.07,.38,.33],[-.31,-1.44,.46,.51],[.10,-1.68,.43,.40]];
    brush.lineWidth=.025;brush.strokeStyle='#293f36';
    for(const [i,[x,y,rx,ry]] of clusters.entries()){
      const tint=brush.createLinearGradient(x,y-ry,x+.22,y+ry);
      tint.addColorStop(0,light);tint.addColorStop(1,dark);
      brush.fillStyle=tint;
      brush.beginPath();
      const lobes=11;
      const contour=Array.from({length:lobes},(_,j)=>{
        const t=j/lobes*Math.PI*2;
        const r=.88+.15*Math.sin(j*3.57+i*3.1+style*1.71);
        return [x+rx*r*Math.cos(t),y+ry*r*Math.sin(t)];
      });
      const [firstX,firstY]=contour[0],[lastX,lastY]=contour.at(-1);
      brush.moveTo((lastX+firstX)/2,(lastY+firstY)/2);
      contour.forEach(([a,b],j)=>{
        const [c,d]=contour[(j+1)%lobes];
        brush.quadraticCurveTo(a,b,(a+c)/2,(b+d)/2);
      });
      brush.closePath();brush.fill();brush.stroke();
    }
    return sprite;
  });
}
function makeTerrainTexture(){
  const tile=document.createElement('canvas');
  const w=450,h=550;
  tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d');
  const data=ctx.createImageData(w,h);
  const rows=elevation.length,cols=elevation[0].length;
  const dx=900/(cols-1),dy=1100/(rows-1);
  const grid=elevation.map((row,y)=>row.map((z,x)=>{
    const west=row[Math.max(0,x-1)],east=row[Math.min(cols-1,x+1)];
    const north=elevation[Math.max(0,y-1)][x],south=elevation[Math.min(rows-1,y+1)][x];
    const a=(east-west)/(2*dx),b=(south-north)/(2*dy);
    const light=(.74+.51*a+.43*b)/Math.hypot(1,a,b);
    return [light-.74,Math.hypot(a,b),z];
  }));
  const interpolate=(x,y,k)=>{
    const a=x|0,b=y|0,c=Math.min(cols-1,a+1),d=Math.min(rows-1,b+1);
    const u=x-a,v=y-b;
    return (grid[b][a][k]*(1-u)+grid[b][c][k]*u)*(1-v)+
      (grid[d][a][k]*(1-u)+grid[d][c][k]*u)*v;
  };
  let seed=5673;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*(cols-1)/(w-1),v=y*(rows-1)/(h-1);
    const light=interpolate(u,v,0),slope=interpolate(u,v,1),z=interpolate(u,v,2);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grit=((seed>>>24)/255-.5)*Math.min(.08,.125*slope);
    const contrast=light*1.27-.115*slope+grit;
    const tone=contrast<0?[44,61,52]:[255,231,175];
    const offset=(y*w+x)*4;
    data.data.set(tone,offset);
    const edge=Math.min(x,w-1-x,y,h-1-y);
    const t=Math.min(1,edge/33);
    data.data[offset+3]=Math.round(255*t*t*(3-2*t)*Math.min(.53,Math.abs(contrast)+Math.min(.10,Math.abs(z-131)/600)));
  }
  ctx.putImageData(data,0,0);
  return tile;
}

const illustratedFills={
  '#d7dbb2':'#f1d49b','#b9c598':'#e9be83','#dddcbf':'#f6dfac',
  '#c1c499':'#dcc18b','#dad6b0':'#f0d8a8','#9cab76':'#e6c795','#c2c99f':'#e4c696',
  '#d7aa79':'#e8bd88','#cab996':'#e8c99a',
  '#a26a4a':'#b44e3c','#a18a67':'#a44b37','#e1ae81':'#f1bc87','#e0cda6':'#efcc9c',
  '#aa8d66':'#8e4338','#ebba91':'#f7c398','#e0c899':'#f3c892','#d99f71':'#8ea6a2',
  '#c7ab7d':'#738f8e','#8b6b4c':'#4b6665','#774c36':'#542f2b','#6f5941':'#492e2a',
  '#bdac87':'#dbac7b','#b3a180':'#e6be88','#bc875e':'#d9a57d'
};
function makeScene(canvas) {
  const ctx=canvas.getContext('2d');
  const terrainTexture=makeTerrainTexture();
  const forest=makeForest(), treeSprites=makeTreeSprites();
  const accessByKind=new Map(accessSites.map(site=>[site.access,site]));
  const grainTile=document.createElement('canvas');
  grainTile.width=grainTile.height=128;
  const grainContext=grainTile.getContext('2d');
  let seed=3327;
  for(let i=0;i<2600;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grainContext.fillStyle=i%2?'#6d4a3022':'#fff7cf5a';
    grainContext.fillRect(seed%128,(seed>>>12)%128,1+(i%7===0),1);
  }
  const grain=ctx.createPattern(grainTile,'repeat');
  const paverTile=document.createElement('canvas');
  paverTile.width=36;paverTile.height=24;
  const pavers=paverTile.getContext('2d');
  pavers.fillStyle='#a6987f';pavers.fillRect(0,0,36,24);
  const stoneTones=['#d2c7ad','#e1d3b8','#c6baa1','#dbccb0','#d7cdb7'];
  for(let row=0;row<3;row++){
    for(let col=-1;col<3;col++){
      pavers.fillStyle=stoneTones[(row*3+col+5)%stoneTones.length];
      pavers.fillRect(col*12+(row%2)*6+1,row*8+1,11,7);
    }
  }
  const paving=ctx.createPattern(paverTile,'repeat');
  paving.setTransform(new DOMMatrix().scale(.15));
  const lajaTile=document.createElement('canvas');
  lajaTile.width=lajaTile.height=240;
  const lajaContext=lajaTile.getContext('2d');
  lajaContext.fillStyle='#aa9978';
  lajaContext.fillRect(0,0,240,240);
  const lajaTones=['#bcac89','#c6b693','#b4a484','#cabb9b','#b6a787','#c1b191'];
  // Shared irregular joints make the lajas read differently from modern pavers.
  const vertex=(column,row)=>[
    column*30+(row%2)*12+Math.sin((column%8)*Math.PI/4+row%8*2)*7,
    row*30+Math.cos((row%8)*Math.PI/4+column%8*2)*7
  ];
  for(let row=-1;row<9;row++)for(let column=-2;column<9;column++){
    const ring=[vertex(column,row),vertex(column+1,row),vertex(column+1,row+1),vertex(column,row+1)];
    const [x,y]=centroid(ring);
    lajaContext.beginPath();
    ring.forEach(([a,b],i)=>{
      const point=[a+(x-a)*.14,b+(y-b)*.14];
      if(i)lajaContext.lineTo(...point);else lajaContext.moveTo(...point);
    });
    lajaContext.closePath();
    lajaContext.fillStyle=lajaTones[((column*5+row*7)%6+6)%6];
    lajaContext.fill();
  }
  const flagstone=ctx.createPattern(lajaTile,'repeat');
  flagstone.setTransform(new DOMMatrix().scale(.10));
  const renderDepth=makeDepthRenderer();
  const arroyoModels=new Map();
  function draw(camera,matches,active) {
    const illustrated=true;
    const {width,height,cx,cy,anchorX,anchorY,scale,angle}=camera;
    if(!width || !height) return {project:()=>[0,0],locate:()=>[0,0],hit:()=>null};
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    if(canvas.width!==Math.round(width*dpr) || canvas.height!==Math.round(height*dpr)) {
      canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,width,height);
    const tilt=.67,c=Math.cos(angle),s=Math.sin(angle);
    const zScale=Math.sqrt(1-tilt*tilt);
    function project(x,y,z=0) {
      return [anchorX+scale*(c*(x-cx)-s*(y-cy)),anchorY+scale*(tilt*(s*(x-cx)+c*(y-cy))-z*zScale)];
    }
    function muted(color){
      if(!color || color.length!==7 || color[0]!=='#')return color;
      const [r,g,b]=meshColor(color);
      const l=Math.round((r*.25+g*.55+b*.2)*.55+62);
      return '#'+[l,l+3,l+1].map(value=>value.toString(16).padStart(2,'0')).join('');
    }
    const faces=[];
    let collect=false,faceSite=null;
    function lineInSpace(points,lineColor,width){
      faces.push({points,lineColor,width,closed:false});
    }
    function shape(poly, color, z=0, stroke=null, line=1) {
      const fill=illustrated?(illustratedFills[color]??color):color;
      if(collect){
        const restricted=faceSite && !faceSite.access && !territoryVisit.has(faceSite.name);
        faces.push({points:poly.map(([x,y,h])=>[x,y,h??z]),color:restricted?muted(fill):fill,
          lineColor:restricted?muted(stroke):stroke,width:line,dash:stroke?ctx.getLineDash():[],site:faceSite});
        return;
      }
      ctx.beginPath();
      poly.forEach(([x,y,h],i) => {
        const p=project(x,y,h??z);
        if(i) ctx.lineTo(...p); else ctx.moveTo(...p);
      });
      ctx.closePath();
      if(color){ctx.fillStyle=fill;ctx.fill();}
      if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke();}
    }
    const [ox,oy]=project(0,0);
    ctx.fillStyle='#93aa98';ctx.fillRect(0,0,width,height);
    {
      shape(clearPolygon,'#d7dbb2',0,illustrated?'#8b8a61':null,.85);
      ctx.save();
      ctx.transform(c*scale,s*scale*tilt,-s*scale,c*scale*tilt,ox,oy);
      function groundPatch(x,y,rx,ry,tint){
        ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
        const color=ctx.createRadialGradient(0,0,.12,0,0,1);
        color.addColorStop(0,tint);
        color.addColorStop(.56,tint.slice(0,7)+'63');
        color.addColorStop(1,tint.slice(0,7)+'00');
        ctx.fillStyle=color;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      groundPatch(433,718,59,54,illustrated?'#d3b37aa1':'#9aa775a1');
      groundPatch(433,724,44,44,illustrated?'#819657f2':'#819658f2');
      groundPatch(464,684,20,14,illustrated?'#d4b486a1':'#b9b493a1');
      groundPatch(458,771,19,16,illustrated?'#d4b486a1':'#b9b493a1');
      if(scale>2){
        // Sparse, uneven fragments evoke the documented partial flagstone
        // exposure without implying a continuous paving or a surveyed extent.
        const patches=[[415,688,8,4],[454,714,4,5],[437,752,7,3]];
        for(const [x,y,rx,ry] of patches){
          for(let row=-ry;row<=ry;row+=1.9)for(let col=-rx;col<=rx;col+=2.7){
            if((col/rx)**2+(row/ry)**2>.76 || Math.sin(col*3.1+row*5.3)>.43)continue;
            const a=x+col+Math.cos(row*4)*.45,b=y+row;
            ctx.fillStyle=illustrated?'#ac8e6244':'#77785c3f';
            ctx.strokeStyle=illustrated?'#96765142':'#797b6544';ctx.lineWidth=.15;
            ctx.beginPath();ctx.moveTo(a,b+.16);ctx.lineTo(a+1.85,b);
            ctx.lineTo(a+2.11,b+1.02);ctx.lineTo(a+.22,b+1.29);
            ctx.closePath();ctx.fill();ctx.stroke();
          }
        }
      }
      ctx.restore();
      shape(points('363,462 447,456 463,486 456,545 387,559 359,524'),'#c9cba0');
      for(const poly of flagstoneAreas){
        ctx.save();
        shape(poly,'#c2b28f');
        ctx.clip();
        ctx.transform(c*scale,s*scale*tilt,-s*scale,c*scale*tilt,ox,oy);
        ctx.globalAlpha=scale>1.5?.86:.4;
        ctx.fillStyle=flagstone;
        ctx.fillRect(330,320,330,200);
        ctx.restore();
      }
      ctx.save();
      ctx.transform(c*scale,s*scale*tilt,-s*scale,c*scale*tilt,ox,oy);
      ctx.drawImage(terrainTexture,0,0,900,1100);
      ctx.restore();
      const canopy=[];
      function addTree(tree){
        const [x,y]=project(tree.x,tree.y);
        const size=tree.radius*scale;
        if(x+size*1.7<0 || x-size*1.7>width || y+size*.8<0 || y-size*2.6>height)return;
        canopy.push({x,y,size,style:tree.style,aspect:tree.aspect});
      }
      forest.forEach(addTree);
      const corners=[[0,0],[width,0],[width,height],[0,height]].map(([x,y])=>{
        const u=(x-anchorX)/scale,v=(y-anchorY)/(scale*tilt);
        return [cx+c*u+s*v,cy-s*u+c*v];
      });
      const xs=corners.map(([x])=>x),ys=corners.map(([,y])=>y);
      surroundingForest(Math.min(...xs)-64,Math.min(...ys)-64,Math.max(...xs)+64,Math.max(...ys)+64,addTree);
      canopy.sort((a,b)=>a.y-b.y);
      for(const {x,y,size,style,aspect} of canopy){
        const unit=size/43, horizontal=unit*aspect;
        ctx.drawImage(treeSprites[style],x-73*horizontal,y-106*unit,160*horizontal,140*unit);
      }
    }
    const hitAreas=[];
    const register=(site,poly,z=0)=>{
      if(!collect)hitAreas.push([site,poly.map(([x,y,h])=>project(x,y,h??z))]);
    };
    const masses=[];
    const arroyoHits=[];
    const depth=([x,y,z])=>zScale*(s*(x-camera.cx)+c*(y-camera.cy))+tilt*z;
    function uncertainty(site,poly,shade=true) {
      ctx.setLineDash([4,3]);
      shape(poly,shade?(site===active?'#b47b435c':site.trace?'#b47b432d':null):null,0,site===active?'#935d39':'#8b7857',1.1);
      ctx.setLineDash([]);
      register(site,poly);
    }
    matches.forEach(site=>{
      if(site.access){register(site,site.measured);return;}
      const spec=site.model??art[site.name];
      const metrics=buildingSurfaces[site.surface];
      const parts=complexes[site.name];
      if(parts){
        for(const [index,part] of parts.entries()){
          const {poly,kind,rise,tiers}=part;
          const id=site.name==='Tajín Chico'?'chico-'+index:site.name==='Gran Xicalcoliuhqui'?'greca-'+index:null;
          const measuredPart=buildingSurfaces[id];
          if(kind==='north-trace'){
            if(camera.zoom>=1.45 || site===active){
              // Keep the plan trace legible on the canopy at exploration zoom.
              ctx.setLineDash([4,3]);
              shape(poly,null,0,'#f8ecc9b0',2.8);
              ctx.setLineDash([]);
              uncertainty(site,poly,false);
            }
            continue;
          }
          if(kind.startsWith('north-')){
            masses.push({poly,site,northPart:part});
            continue;
          }
          if(kind==='joined-wall'){
            masses.push({poly,site,grecaPart:part});
            continue;
          }
          if(kind.startsWith('greca-')){
            if(kind==='greca-court' || kind==='greca-trace'){
              shape(poly,kind==='greca-trace'?'#ad98714f':'#b9b58a',0);
              uncertainty(site,poly,false);
            }else{
              masses.push({poly,site,grecaPart:part});
            }
            continue;
          }
          if(kind==='stone' || kind==='mound'){
            const isChico=site.name==='Tajín Chico',isColumns=site.name==='Conjunto de las Columnas';
            if(isChico && index>=9){
              uncertainty(site,poly);
            }else{
              const measured=chicoMeasured[id];
              const architectural=(isChico && measuredPart) || (isColumns && index>=2 && index<=4);
              masses.push({poly:measured?.poly??poly,rise:measured?.rise??rise,tiers,site,
                kind:architectural?'architectural':kind,profileKey:isColumns?'columnas-'+index:id});
            }
          } else {
            register(site,poly);
            const ground=kind==='terrace'?'#c1c499':kind==='open-court'?'#aeb484':'#dad6b0';
            if(kind==='plan-court')ctx.setLineDash([4,3]);
            shape(poly,ground,0,site===active?'#9e5e40':'#978f6b',site===active?1.5:.7);
            if(kind==='plan-court')ctx.setLineDash([]);
            if(illustrated && kind==='patio' && scale>2){
              ctx.save();
              ctx.clip();
              ctx.strokeStyle='#9c6a4338';ctx.lineWidth=.6;
              const x=poly.map(point=>point[0]),y=poly.map(point=>point[1]);
              for(let row=Math.floor(Math.min(...y)/4);row*4<Math.max(...y);row++){
                for(let col=Math.floor(Math.min(...x)/6);col*6<Math.max(...x);col++){
                  const a=col*6+(row%2)*3,b=row*4;
                  ctx.beginPath();
                  ctx.moveTo(...project(a,b));ctx.lineTo(...project(a+5.6,b+.14));
                  ctx.lineTo(...project(a+5.5,b+2.5));ctx.stroke();
                }
              }
              ctx.restore();
            }
          }
        }
        return;
      }
      const polygons=site.measured?[site.measured]:site.shapes.map(points);
      polygons.forEach(poly=>{
        if(site.bank) {
          uncertainty(site,poly);
          masses.push({poly,site,bank:site.bank});
          return;
        }
        if(site.trace){
          masses.push({poly,site,trace:site.trace});
          return;
        }
        if(site.limited || (!spec && !metrics && !site.court)) {uncertainty(site,poly);return;}
        if(site.court) {
          register(site,poly);
          shape(poly,site===active?'#a8ad76':'#a3ad79',0,'#85895f',.75);
          return;
        }
        if(metrics) {
          if(arroyoProfiles[site.surface]){
            const key=site.surface;
            if(!arroyoModels.has(key)){
              arroyoModels.set(key,buildArroyo(poly,modelRise(site),{...arroyoProfiles[site.surface],bands:elevationProfiles[key].bands,interior:interiorLayouts[key]},illustrated));
            }
            const {faces,footprint}=arroyoModels.get(key);
            const apron=footprint.map(([x,y])=>[x+(x-site.center[0])*.025,y+(y-site.center[1])*.025]);
            uncertainty(site,apron,false);
            for(const face of faces)arroyoHits.push({...face,site});
          }else masses.push({poly,site,rise:modelRise(site),kind:'architectural',profileKey:site.surface});
          return;
        }
        if(spec.kind==='plaza' || spec.kind==='complex') {
          register(site,poly);
          if(spec.kind==='complex')shape(poly,'#c2c99f',0,site===active?'#a45336':'#8c9a6f',site===active?2:1);
          return;
        }
        const painting=site.name==='Edificio de las Pinturas';
        masses.push({poly,rise:spec.rise,tiers:spec.tiers??1,site,spec,
          kind:painting?'architectural':null,profileKey:painting?'I':null});
      });
    });

    {
      ctx.save();
      ctx.transform(c*scale,s*scale*tilt,-s*scale,c*scale*tilt,ox,oy);
      ctx.lineCap='round';ctx.lineJoin='round';
      ctx.fillStyle=scale>1.65?paving:'#d4c8ad';ctx.strokeStyle='#948771';ctx.lineWidth=.8;
      ctx.beginPath();
      visitorCampus.apron.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();ctx.fill();ctx.stroke();

      function surface(poly,fill,edge,width=.7){
        ctx.beginPath();
        poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        ctx.closePath();ctx.fillStyle=fill;ctx.fill();
        if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke();}
      }
      surface([[374,1066],[394,1065],[395,1088],[374,1086]],'#cbb696','#a79577');
      const [courtX,courtY]=arrivalCourt.center;
      function disk(x,y,r,fill,edge){
        ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fillStyle=fill;ctx.fill();
        if(edge){ctx.lineWidth=.55;ctx.strokeStyle=edge;ctx.stroke();}
      }
      disk(courtX,courtY,18.1,'#c1b392','#857c61');
      disk(courtX,courtY,15.9,'#7e8f6e','#ae9f7f');
      disk(courtX,courtY,9.5,'#a9a588','#e4d4ae');
      disk(courtX,courtY,1.6,'#d5c5a3');

      surface(parkingArea,'#b5ab94','#7e7767',1);
      const parkingTones=['#a69b85','#afa38c','#a19881'];
      parkingRows.forEach((row,i)=>surface(row,parkingTones[i],'#8c816c',.55));
      if(scale>1.2){
        ctx.strokeStyle='#ede0c2';ctx.lineWidth=.40;
        for(const [left,right,row] of [[407,465,1157],[411,473,1177],[419,469,1191]]){
          ctx.beginPath();
          for(let x=left;x<right;x+=3.1){
            ctx.moveTo(x,row-.015*(x-left));ctx.lineTo(x+1.2,row+3.2-.015*(x-left));
          }
          ctx.stroke();
        }
      }
      for(const poly of parkingIslands)surface(poly,'#879471','#cfbda0',.65);
      for(const [x,y,r] of [[424,1167,2.5],[450,1166,2.8],[429,1187,3.0],[443,1186,2.5],[460,1186,3.1]]){
        disk(x+.7,y+.9,r+.4,'#625b424e');
        disk(x,y,r,'#567954','#48634b');
        disk(x-.85,y-.6,r*.55,'#81956c');
      }
      ctx.beginPath();ctx.setLineDash([1.3,1.55]);ctx.lineWidth=.58;ctx.strokeStyle='#e9dabc';
      tracePath(ctx,[[411,1173],[427,1173],[453,1172],[468,1171]]);
      ctx.stroke();ctx.setLineDash([]);

      const pavedPaths=pathGeometry.filter(path=>path.paved);
      for(const outline of [true,false]){
        for(const {path,width,main} of pavedPaths){
          ctx.lineCap=main?'butt':'round';
          ctx.beginPath();tracePath(ctx,path);
          ctx.lineWidth=width+(outline?1.55:0);
          ctx.strokeStyle=outline?'#827565':scale>1.65?paving:'#d5cbb1';
          ctx.stroke();
        }
      }
      const landing=[[401.8,1172.6],[409,1172.2],[410.1,1177.6],[402.4,1178.5]];
      surface(landing,scale>1.65?paving:'#d5cbb1','#9b8d73',.38);
      ctx.lineCap='round';
      if(scale>1.35){
        const main=pavedPaths.find(path=>path.main).path;
        for(const index of [1,2,3,9,11,14,16,18]){
          const [x,y]=main[index];
          const [nextX,nextY]=main[index+1];
          const [prevX,prevY]=main[index-1];
          ctx.save();
          ctx.translate(x,y);ctx.rotate(Math.atan2(nextY-prevY,nextX-prevX));
          ctx.beginPath();ctx.moveTo(-.55,-.96);ctx.lineTo(.62,0);ctx.lineTo(-.55,.96);
          ctx.lineWidth=.48;ctx.strokeStyle='#5b594a';ctx.stroke();
          ctx.restore();
        }
      }

      const paths=pathGeometry.filter(p=>!p.paved);
      // First join all banks, then fill the network. This removes the cap and
      // double outline where a branch meets the main path.
      for(const [color,extra] of [
        ['#956947aa',1.08],
        ['#e3bd87',0]
      ]){
        for(const {path,width,fadeEnd,fadeStart} of paths){
          ctx.beginPath();tracePath(ctx,path);ctx.lineWidth=width+extra;
          if(fadeEnd || fadeStart){
            const [x,y]=fadeStart?path[1]:path.at(-2),[endX,endY]=fadeStart?path[0]:path.at(-1);
            const fade=ctx.createLinearGradient(x,y,endX,endY);
            fade.addColorStop(0,color);fade.addColorStop(1,color.slice(0,7)+'00');
            ctx.strokeStyle=fade;
          }else ctx.strokeStyle=color;
          ctx.stroke();
        }
      }
      ctx.save();
      ctx.strokeStyle='#8b623c';
      ctx.lineWidth=.7;
      ctx.setLineDash([2.2,2.8]);
      for(const {path,orientative,fadeEnd} of paths){
        if(!orientative)continue;
        ctx.beginPath();tracePath(ctx,fadeEnd?path.slice(0,-1):path);ctx.stroke();
      }
      ctx.restore();
      if(illustrated && scale>2.15){
        ctx.lineWidth=.36;ctx.strokeStyle='#a5784b90';
        for(const {path,width,fadeEnd,fadeStart} of paths){
          ctx.beginPath();
          const segments=path.slice(fadeStart?2:0,fadeEnd?-2:undefined);
          for(let i=1;i<segments.length;i++){
            const [x,y]=segments[i-1],[a,b]=segments[i],length=Math.hypot(a-x,b-y);
            for(let d=2.4;d<length-1;d+=3.5){
              const t=d/length;
              const u=x+(a-x)*t,v=y+(b-y)*t;
              const jitter=Math.sin(d*6.1+i*11)*width*.24;
              const ox=(y-b)/length*jitter,oy=(a-x)/length*jitter;
              ctx.moveTo(u+ox,v+oy);ctx.lineTo(u+ox+.50,v+oy-.22);
            }
          }
          ctx.stroke();
        }
      }
      // A short, shaded channel makes the crossing readable in the illustration.
      const stream=[[426,854],[433,851],[441,853],[450,854],[456,856],[465,854]];
      ctx.beginPath();tracePath(ctx,stream);ctx.lineWidth=5.1;ctx.strokeStyle='#667f71';ctx.stroke();
      ctx.lineWidth=2.2;ctx.strokeStyle='#668886';ctx.stroke();
      ctx.restore();
    }
    function solid(bottom,top,lo,hi,highlight,site,cornice=false) {
      const faces=bottom.map((p,i)=>{
        const j=(i+1)%bottom.length;
        return {quad:[[...p,lo],[...bottom[j],lo],[...top[j],hi],[...top[i],hi]],side:i%2,color:i%2?'#a78e6a':'#8c7458'};
      });
      faces.forEach(({quad,color,side})=>{
        const painted=illustrated
          ? cornice?(side?'#c64b35':'#a9392d'):(side?'#df8056':'#b85b43')
          : color;
        shape(quad,highlight && !(illustrated && cornice)?(illustrated?'#db9160':'#996046'):painted,0,illustrated?'#64382e': '#67533c38',illustrated?.82:.7);
        if(illustrated && !cornice && scale>1.55 && hi-lo>1.2){
          const [a,b,c,d]=quad;
          const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
          const count=Math.min(11,Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/2.8));
          for(let i=1;i<count;i++){
            const t=i/count,h=.15+(i%3)*.24;
            const hatch=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v);
            lineInSpace([hatch(t,h),hatch(Math.min(.99,t+.035),h+.10)],'#67362742',.64);
          }
        }
        if(site) register(site,quad);
      });
      if(site) register(site,top,hi);
      shape(top,illustrated?(cornice?'#e49166':highlight?'#ffdc98':'#f2d3a5'):highlight?'#e0a475':'#d4c19a',hi,illustrated?'#794837':'#f4e5c3a0',.8);
    }
    function drawNichos(poly,rise,site,highlight) {
      const [cx,cy]=centroid(poly);
      const angle=Math.atan2(poly[1][1]-poly[0][1],poly[1][0]-poly[0][0]);
      const c=Math.cos(angle),s=Math.sin(angle);
      const local=(x,y,z)=>[cx+x*c-y*s,cy+x*s+y*c,z];
      const colors=illustrated
        ? {talud:['#d77c57','#ed9c70'],panel:['#aa4939','#cf674b'],red:['#9f2f26','#cf3829'],
          lip:'#ef8258',floor:'#f8d6a4',ink:'#632f29',well:'#352023',jamb:'#8b4835',
          sill:'#e89868',step:'#e7a479',riser:'#a35a46',rail:'#92b1bf',railSide:'#4b7085',greca:'#2f5265'}
        : {talud:['#9d8565','#b8a280'],panel:['#957b5c','#b19a76'],red:['#9f8967','#bba583'],
          lip:'#d7c1a0',floor:'#decbab',ink:'#6b5945',well:'#513d32',jamb:'#806b51',
          sill:'#bca17d',step:'#d2b999',riser:'#a48968',rail:'#b2a18a',railSide:'#88765d',greca:'#665640'};
      const outline=highlight?(illustrated?'#552722':'#5c4630'):colors.ink;
      const facePoint=(edge,along,radius,z)=>{
        const corners=[[-radius,-radius],[radius,-radius],[radius,radius],[-radius,radius]];
        const a=corners[edge],b=corners[(edge+1)%4];
        return local(a[0]+(b[0]-a[0])*along,a[1]+(b[1]-a[1])*along,z);
      };
      function nicheRow(edge,r,base,top,count,eastCount){
        if(!count){facade(0,1,base,top);return;}
        const opening=Math.min(.64,(top-base)*.77);
        const z0=base+(top-base-opening)/2,z1=z0+opening;
        const centers=[];
        if(edge===1){
          const corridor=5/(2*r),margin=.035;
          const flank=.5-corridor-margin;
          if(flank>0)for(let n=0;n<eastCount;n++){
            const t=margin+(n+.5)*flank/eastCount;
            centers.push([t,Math.min(.66/(4*r),.32*flank/eastCount)]);
          }
          centers.push(...centers.slice().reverse().map(([t,span])=>[1-t,span]));
        }else{
          for(let n=0;n<count;n++)centers.push([(n+.5)/count,Math.min(.66/(4*r),.33/count)]);
        }
        function facade(start,end,lo,hi){
          if(end<=start)return;
          shape([facePoint(edge,start,r,lo),facePoint(edge,end,r,lo),
            facePoint(edge,end,r,hi),facePoint(edge,start,r,hi)],colors.panel[(edge===1||edge===2)?1:0]);
        }
        facade(0,1,base,z0);facade(0,1,z1,top);
        let cursor=0;
        for(const [t,span] of centers){
          facade(cursor,t-span,z0,z1);
          const a=facePoint(edge,t-span,r,z0),b=facePoint(edge,t+span,r,z0);
          const c=facePoint(edge,t+span,r,z1),d=facePoint(edge,t-span,r,z1);
          const inner=.60;
          const p=facePoint(edge,t-span*.75,r-inner,z0+.10),q=facePoint(edge,t+span*.75,r-inner,z0+.10);
          const v=facePoint(edge,t+span*.75,r-inner,z1-.10),u=facePoint(edge,t-span*.75,r-inner,z1-.10);
          shape([p,q,v,u],colors.well);
          shape([a,b,q,p],colors.sill);
          shape([a,p,u,d],colors.jamb);
          shape([b,c,v,q],colors.jamb);
          shape([d,u,v,c],colors.well);
          lineInSpace([a,b,c,d,a],outline,.47);
          cursor=t+span;
        }
        facade(cursor,1,z0,z1);
      }
      const band=(edge,inset,outset,low,high,color,width=.68)=>{
        const quad=[facePoint(edge,0,inset,low),facePoint(edge,1,inset,low),
          facePoint(edge,1,outset,high),facePoint(edge,0,outset,high)];
        shape(quad,color,0,outline,width);
        register(site,quad);
      };
      const radii=[18,15.88,13.68,11.47,9.26,7.05,5.35,4.1];
      // Body rows read from figures 6 and 9 of the CNCPC–INAH survey.
      const nicheRows=[[22,8],[19,7],[16,5],[13,4],[10,2],[7,1],[0,0]];
      const levels=[0,.15,.30,.45,.60,.75,.90,1].map(fraction=>fraction*rise);
      const edgeOrder=[0,1,2,3];
      function stair(){
        const steps=57, height=rise;
        const stairRadius=t=>{
          const z=t*height;
          const upper=levels.findIndex(v=>v>=z);
          if(upper<1)return radii[0]+2.25;
          const lo=upper-1,part=(z-levels[lo])/(levels[upper]-levels[lo]);
          return radii[lo]+(radii[upper]-radii[lo])*part+2.25*(1-t)+.32*t;
        };
        const stairPoint=(t,y,lift=0)=>local(stairRadius(t),y,height*t+lift);
        for(let i=0;i<steps;i++){
          const lo=i/steps, hi=(i+1)/steps;
          const a=stairPoint(lo,-5),b=stairPoint(lo,5);
          const c=stairPoint(lo,5,height/steps),d=stairPoint(lo,-5,height/steps);
          const tread=[d,c,stairPoint(hi,5),stairPoint(hi,-5)];
          shape([a,b,c,d],colors.riser,0,outline,.34);
          shape(tread,colors.step,0,outline,.42);
          for(const side of [-5,5]){
            const bottom=t=>local(stairRadius(t),side,0);
            shape([bottom(lo),stairPoint(lo,side,height/steps),stairPoint(hi,side),bottom(hi)],colors.riser);
          }
          register(site,tread);
        }
        for(const side of [-1,1]){
          const inside=side*4.02,outside=side*5;
          const cuts=[0,...levels.slice(1,-1).map(h=>h/height),1];
          for(let i=1;i<cuts.length;i++){
            const lo=cuts[i-1],hi=cuts[i];
            const rail=[stairPoint(lo,inside,.30),stairPoint(lo,outside,.30),
              stairPoint(hi,outside,.30),stairPoint(hi,inside,.30)];
            for(const edge of [inside,outside]){
              shape([stairPoint(lo,edge),stairPoint(lo,edge,.30),
                stairPoint(hi,edge,.30),stairPoint(hi,edge)],colors.railSide,0,outline,.50);
            }
            shape(rail,colors.rail,0,outline,.72);
            register(site,rail);
          }
          for(let i=0;i<12;i++){
            const t=.035+i*.077;
            const motif=[[0,.77],[.046,.77],[.046,.25],[.015,.25],[.015,.57],[.034,.57]];
            lineInSpace(motif.map(([u,v])=>stairPoint(t+u,inside+(outside-inside)*v,.321)),
              colors.greca,Math.min(1.35,scale*.26));
          }
        }
        // Five central stair blocks, located by the plan. Their reconstructed
        // heights and the exact dimensions of the three panels are approximate.
        function stairBlock(t,center,width,height,slots){
          const y0=center-width/2,y1=center+width/2,run=.042;
          const z=t*heightOfStair+.018;
          const front=stairRadius(t)+.09,back=stairRadius(t+run);
          const plan=[local(front,y0,0).slice(0,2),local(front,y1,0).slice(0,2),
            local(back,y1,0).slice(0,2),local(back,y0,0).slice(0,2)];
          solid(plan,plan,z,z+height,highlight,site);
          solid(plan,plan,z+height,z+height+.15,highlight,site,true);
          for(let i=0;i<slots;i++){
            const lo=y0+width*(i+.23)/slots,hi=y0+width*(i+.77)/slots;
            shape([local(front+.02,lo,z+height*.23),local(front+.02,hi,z+height*.23),
              local(front+.02,hi,z+height*.77),local(front+.02,lo,z+height*.77)],colors.well);
          }
        }
        const heightOfStair=height;
        for(const t of [.045,.225,.425,.62,.82])stairBlock(t,0,3.7,.78,3);
        for(const side of [-1,1])stairBlock(.91,side*4.49,.95,1.05,1);
      }
      for(const [i,[count,eastCount]] of nicheRows.entries()){
        const base=radii[i], terrace=radii[i+1];
        const z0=levels[i],z1=levels[i+1],height=z1-z0;
        // The tableau sits behind the staircase envelope at its upper edge.
        const face=base-(base-terrace)*.79;
        const eave=Math.min(base-.10,face+.27);
        const dado=z0+height*.35, soffit=z1-height*.23;
        for(const edge of edgeOrder){
          const lit=edge===1||edge===2?1:0;
          band(edge,base,face,z0,dado,colors.talud[lit]);
          nicheRow(edge,face,dado,soffit,count,eastCount);
          band(edge,face,eave,soffit,z1-.08,colors.red[lit],.92);
          band(edge,eave,eave,z1-.08,z1,colors.lip,.48);
        }
        for(const edge of edgeOrder){
          const trim=Math.max(terrace,eave-.35);
          if(illustrated)band(edge,eave,trim,z1,z1,colors.red[edge===1||edge===2?1:0],.55);
          band(edge,illustrated?trim:eave,terrace,z1,z1,colors.floor,.54);
        }
        if(i===6)shape(edgeOrder.map(edge=>facePoint(edge,0,terrace,z1)),colors.floor,0,outline,.72);
      }
      stair();
      uncertainty(site,poly.map(([x,y])=>[x+(x-cx)*.03,y+(y-cy)*.03]),false);
    }
    function architecture(poly,rise,site,highlight,key) {
      const profile=facadeDetails[key]??{};
      const [cx,cy]=centroid(poly);
      const inset=k=>poly.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]);
      const cardinal={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
      const silhouette=profile.measuredPlan || profile.profileRings?null:individualSilhouettes[key];
      const bands=elevationProfiles[key]?.bands;
      const graduated=profile.breaks??(profile.levels?[...Array(profile.levels+1)].map((_,i)=>i/profile.levels):[0,.26,.62,1]);
      const [fractions,rawRings]=profile.profileRings?.(poly,rise)??(bands?null:silhouette)
        ??[graduated,graduated.map(t=>inset(1-t*(profile.inset??.43)))];
      const footprint=poly;
      const center=centroid(footprint);
      const edges=footprint.map((p,i)=>p.map((n,j)=>footprint[(i+1)%footprint.length][j]-n));
      const axis=edges.reduce((a,b)=>Math.hypot(...a)>Math.hypot(...b)?a:b);
      const length=Math.hypot(...axis);
      const u=axis.map(v=>v/length),v=[-u[1],u[0]];
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
      const projectPlan=(p,basis)=>dot([p[0]-center[0],p[1]-center[1]],basis);
      const span=(ring,basis)=>{
        const values=ring.map(p=>projectPlan(p,basis));
        return Math.max(...values)-Math.min(...values);
      };
      // Photogrammetric crowns can drift sideways when sampled at different heights.
      // Retain the footprint and measured size changes on its fixed plan axes.
      function sizeOnAxes([x,y]){
        return footprint.map(p=>{
          const a=projectPlan(p,u)*x,b=projectPlan(p,v)*y;
          return [center[0]+a*u[0]+b*v[0],center[1]+a*u[1]+b*v[1]];
        });
      }
      const rings=bands?fractions.map(t=>t?sizeOnAxes(envelopeAt(bands,t)):footprint)
        :silhouette?rawRings.map((ring,i)=>i
          ?sizeOnAxes([span(ring,u)/span(rawRings[0],u),span(ring,v)/span(rawRings[0],v)])
          :footprint):rawRings;
      const area=footprint.reduce((sum,[x,y],i)=>{
        const [nx,ny]=footprint[(i+1)%footprint.length];
        return sum+x*ny-nx*y;
      },0);
      const winding=Math.sign(area)||1;
      const wallEdges=footprint.map(([x,y],i)=>{
        const [a,b]=footprint[(i+1)%footprint.length];
        const length=Math.hypot(a-x,b-y);
        return {i,length,normal:[winding*(b-y)/length,winding*(x-a)/length]};
      });
      const vector=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
      const offset=(p,normal,d)=>[p[0]+normal[0]*d,p[1]+normal[1]*d];
      function edgeFor(direction){
        const [dx,dy]=cardinal[direction];
        const score=({normal,length})=>Math.max(0,normal[0]*dx+normal[1]*dy)**2*length;
        return wallEdges.reduce((a,b)=>score(b)>score(a)?b:a);
      }
      function panel(surface,along,span){
        const a=surface(along-span,.48,.11),b=surface(along+span,.48,.11);
        const c=surface(along+span,.88,.11),d=surface(along-span,.88,.11);
        const p=surface(along-span*.74,.53,.027),q=surface(along+span*.74,.53,.027);
        const v=surface(along+span*.74,.83,.027),u=surface(along-span*.74,.83,.027);
        const shadow=illustrated?'#49302b':'#584737';
        shape([p,q,v,u],shadow);
        shape([a,b,q,p],'#d1b48b');
        shape([a,p,u,d],illustrated?'#9a5641':'#8b7253');
        shape([b,c,v,q],illustrated?'#854332':'#725d46');
        shape([d,u,v,c],shadow);
      }
      function stair(direction,count,totalWidth,options={}){
        if(options===true)options={end:.67};
        const {i,normal}=edgeFor(direction);
        const j=(i+1)%footprint.length;
        const tangent=[-normal[1],normal[0]];
        const start=options.start??0,end=options.end??1;
        const faceAt=t=>{
          const upper=Math.max(1,fractions.findIndex(f=>f>=t));
          const local=(t-fractions[upper-1])/(fractions[upper]-fractions[upper-1]);
          return [vector(rings[upper-1][i],rings[upper][i],local),vector(rings[upper-1][j],rings[upper][j],local)];
        };
        const range=t=>faceAt(t).map(p=>dot(p,tangent)).sort((a,b)=>a-b);
        const [lo,hi]=range(start),[topLo,topHi]=range(end);
        const left=Math.max(lo,topLo),right=Math.min(hi,topHi);
        const available=right-left;
        if(available<.65)return;
        const width=Math.min(totalWidth,available*.88);
        const gap=count>1?width*(options.divider??.13):0;
        const half=(width-(count-1)*gap)/count/2;
        const along=(left+right)/2+(options.shift??0)*(available-width);
        const zStart=start*rise,zEnd=end*rise;
        const stepCount=Math.min(68,Math.max(3,Math.round((zEnd-zStart)/(options.riser??.32))));
        // Each flight follows a single plan axis. Its width and center never
        // interpolate between the independently sampled edges of different tiers.
        function wallAt(t,lateral){
          const [a,b]=faceAt(t),u=dot(a,tangent),v=dot(b,tangent);
          const fraction=Math.max(0,Math.min(1,(lateral-u)/(v-u||1)));
          return dot(vector(a,b,fraction),normal);
        }
        for(let flight=0;flight<count;flight++){
          const axis=along+(flight-(count-1)/2)*(2*half+gap);
          const outside=(t,bias)=>Math.max(...[-half,0,half].map(side=>wallAt(t,axis+side)))+bias;
          const foot=outside(start,options.start?1.05:2.1);
          const terraceEdge=options.platform?dot([cx,cy],normal)+
            (wallAt(0,axis)-dot([cx,cy],normal))*.93:null;
          const head=options.platform?terraceEdge+.26:outside(end,.26);
          const landing=side=>(options.platform?terraceEdge:wallAt(end,axis+side))-.52;
          const riseAt=t=>zStart+(zEnd-zStart)*t;
          const world=(lateral,radial,z)=>[tangent[0]*lateral+normal[0]*radial,tangent[1]*lateral+normal[1]*radial,z];
          const point=(t,side,z=riseAt(t))=>world(axis+side,foot+(head-foot)*t,z);
          for(let k=0;k<stepCount;k++){
            const a=k/stepCount,b=(k+1)/stepCount,z=riseAt(b);
            const p=point(a,-half,z),q=point(a,half,z),r=point(b,half),s=point(b,-half);
            const tread=[p,q,r,s];
            shape([point(a,-half),point(a,half),q,p],'#aa8d66');
            shape(tread,highlight?'#ebba91':'#e0c899',0,illustrated?'#984d39':'#796950',.36);
            for(const side of [-half,half]){
              shape([point(a,side,zStart),point(a,side,z),point(b,side),point(b,side,zStart)],
                illustrated?'#aa644c':'#927b60');
            }
            register(site,tread);
          }
          const deck=[point(1,-half),point(1,half),world(axis+half,landing(half),zEnd),world(axis-half,landing(-half),zEnd)];
          const support=deck.map(([x,y])=>[x,y,zStart]);
          for(const i of [1,2,3]){
            const j=(i+1)%deck.length;
            shape([support[i],support[j],deck[j],deck[i]],illustrated?'#aa644c':'#927b60');
          }
          shape(deck,illustrated?'#efc598':'#d8c39c',0,illustrated?'#984d39':'#796950',.4);
          register(site,deck);
          if(options.stairPanels){
            for(let i=0;i<options.stairPanels;i++){
              const t=(i+1)/(options.stairPanels+1),lift=.12,extent=half*.33;
              const face=[point(t,-extent,riseAt(t)+lift),point(t,extent,riseAt(t)+lift),
                point(t,extent,riseAt(t)+.53),point(t,-extent,riseAt(t)+.53)];
              shape(face,'#b47151',0,'#724637',.5);
              shape([point(t,-extent*.66,riseAt(t)+.23),point(t,extent*.66,riseAt(t)+.23),
                point(t,extent*.66,riseAt(t)+.41),point(t,-extent*.66,riseAt(t)+.41)],'#795342');
            }
          }
          if(options.plain)continue;
          for(const side of [-1,1]){
            const inner=half*side,outer=inner+side*Math.min(options.railWidth??.90,half*(options.greca?.85:.45));
            const rail=(t,w)=>point(t,w,riseAt(t)+(options.railLift??.33));
            const cap=[rail(0,inner),rail(0,outer),rail(1,outer),rail(1,inner)];
            shape(cap,highlight?'#d99f71':'#c7ab7d',0,illustrated?'#3e5b62':'#826f55',.52);
            for(const w of [inner,outer]){
              shape([point(0,w),rail(0,w),rail(1,w),point(1,w)],illustrated?'#4c6770':'#907953');
            }
            if(illustrated && options.greca){
              for(let k=0;k<5;k++){
                const t=.08+k*.16;
                const motif=[[t,.2],[t+.10,.2],[t+.10,.8],[t+.03,.8],[t+.03,.47],[t+.07,.47]];
                lineInSpace(motif.map(([u,v])=>point(u,inner+(outer-inner)*v,riseAt(u)+(options.railLift??.33)+.02)),'#324e57',.8);
              }
            }
            if(options.finial){
              const base=riseAt(1)+(options.railLift??.33);
              const railEnd=[point(.92,inner),point(.92,outer),point(1,outer),point(1,inner)]
                .map(p=>p.slice(0,2));
              solid(railEnd,railEnd,base,base+.46,highlight,site,true);
              const a=point(.92,inner*.83+outer*.17,base+.10);
              const b=point(.92,inner*.17+outer*.83,base+.10);
              const lean=normal.map(value=>value*.035);
              const c=[b[0]+lean[0],b[1]+lean[1],base+.35];
              const d=[a[0]+lean[0],a[1]+lean[1],base+.35];
              shape([[a[0]+lean[0],a[1]+lean[1],a[2]],[b[0]+lean[0],b[1]+lean[1],b[2]],c,d],'#59382d');
            }
          }
        }
        if(count===2 && options.divider){
          const span=gap*.5;
          const radial=t=>wallAt(start,along)+2.05+(wallAt(end,along)-wallAt(start,along)-1.9)*t;
          const point=(t,lift=0)=>[tangent[0]*along+normal[0]*radial(t),tangent[1]*along+normal[1]*radial(t),zStart+(zEnd-zStart)*t+lift];
          const [a,b]=[point(0,.34),point(1,.34)];
          const at=(p,side)=>[p[0]+side*tangent[0]*span,p[1]+side*tangent[1]*span,p[2]];
          shape([at(a,-1),at(a,1),at(b,1),at(b,-1)],illustrated?'#87a8b5':'#aa9678',0,'#735246',.55);
        }
      }
      function summit() {
        if(!interiorLayouts[key] && profile.crown!=='columns')return;
        const top=rings.at(-1);
        const [mx,my]=centroid(top);
        const long=key==='I'?[poly[1][0]-poly[0][0],poly[1][1]-poly[0][1]]:top.map((a,i)=>{
          const b=top[(i+1)%top.length];
          return [b[0]-a[0],b[1]-a[1]];
        }).sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0];
        const norm=Math.hypot(...long), ux=long[0]/norm,uy=long[1]/norm;
        const longitudinal=top.map(([x,y])=>(x-mx)*ux+(y-my)*uy);
        const transversal=top.map(([x,y])=>(y-my)*ux-(x-mx)*uy);
        const length=Math.max(...longitudinal)-Math.min(...longitudinal);
        const breadth=Math.max(...transversal)-Math.min(...transversal);
        const place=(u,v)=>[mx+ux*u*length-uy*v*breadth,my+uy*u*length+ux*v*breadth];
        const layout=interiorLayouts[key];
        if(layout){
          for(const face of interiorFaces(layout,place,rise,[length,breadth]))faces.push({...face,site});
        }
        if(profile.crown==='columns'){
          const xs=top.map(([x])=>x);
          const xmin=Math.min(...xs),xmax=Math.max(...xs);
          let row=[];
          for(const fraction of [.77,.70,.63,.56]){
            const x=xmin+(xmax-xmin)*fraction;
            const crossings=top.flatMap(([a,b],i)=>{
              const [c,d]=top[(i+1)%top.length];
              return (a<=x && x<c)||(c<=x && x<a)?[b+(d-b)*(x-a)/(c-a)]:[];
            }).sort((a,b)=>a-b);
            if(crossings.length<2)continue;
            const north=crossings[0]+1;
            const south=crossings.at(-1)-1;
            if(south-north<10)continue;
            row=[.05,.19,.33,.67,.81,.95].map(t=>[x,north+(south-north)*t]);
            break;
          }
          for(const [x,y] of row){
            const ring=Array.from({length:10},(_,i)=>[x+.55*Math.cos(i*Math.PI/5),y+.55*Math.sin(i*Math.PI/5)]);
            for(let drum=0;drum<3;drum++){
              const level=rise+drum*.32;
              solid(ring,ring,level,level+.32,false,site,drum===2);
            }
          }
        }
      }
      const accesses=typeof profile.access==='function'?profile.access(fractions):profile.access??[];
      if(profile.platform){
        const terrace=footprint.map(([x,y])=>vector([cx,cy],[x,y],.93));
        solid(footprint,terrace,0,rise*.23,highlight,site);
      }
      for(let i=1;i<rings.length;i++){
        const bottom=rings[i-1],top=rings[i];
        const z0=rise*fractions[i-1],z1=rise*fractions[i];
        if(profile.profileRings && z1-z0<.05)continue;
        const bands=profile.levels || profile.trim || profile.niches==='all' || profile.bank || profile.bankToward;
        const wallTop=bands?bottom.map((point,index)=>vector(point,top[index],profile.wallInset??.91)):top;
        const cap=bands?z0+(z1-z0)*(profile.corniceAt??.76):z1;
        solid(bottom,wallTop,z0,cap,highlight,site);
        if(bands){
          const cornice=bottom.map((point,index)=>vector(point,top[index],Math.max(0,(profile.wallInset??.91)-(profile.corniceProjection??.05))));
          solid(wallTop,cornice,cap,z1,highlight,site,true);
        }
        const surface=(j,u,v,lift=0)=>{
          const edge=wallEdges[j],k=(j+1)%bottom.length;
          const p=vector(vector(bottom[j],bottom[k],u),vector(wallTop[j],wallTop[k],u),v);
          return [...offset(p,edge.normal,lift),z0+(cap-z0)*v];
        };
        if(profile.relief && z1-z0>.6){
          const [direction,motif]=profile.relief;
          const j=edgeFor(direction).i,k=(j+1)%bottom.length;
          const count=Math.max(3,Math.round(Math.hypot(bottom[j][0]-bottom[k][0],bottom[j][1]-bottom[k][1])/(motif==='fret'?3.2:2.55)));
          for(let n=0;n<count;n++){
            const start=(n+.19)/count,end=(n+.81)/count;
            if(profile.access && Math.abs(n+.5-count/2)<1.25)continue;
            const onFace=(u,v,lift)=>surface(j,u,v,lift);
            if(motif==='recess'){
              panel(onFace,(start+end)/2,(end-start)*.5);
            }else{
              shape([onFace(start,.39,.04),onFace(end,.39,.04),onFace(end,.86,.04),onFace(start,.86,.04)],
                illustrated?'#52777c':'#928068',0,illustrated?'#434d43':'#7c6956',.68);
              const fret=[[.14,.49],[.85,.49],[.85,.77],[.28,.77],[.28,.59],[.64,.59]];
              lineInSpace(fret.map(([u,v])=>onFace(start+(end-start)*u,v,.062)),
                illustrated?'#d0ded6':'#d2bc97',Math.min(1.25,scale*.26));
            }
          }
        }
        if(z1-z0<.6 || !profile.niches || profile.niches==='stair')continue;
        for(const edge of wallEdges){
          if(profile.niches==='lower' && i!==1)continue;
          if(profile.niches==='south-panel'){
            if(edge.i!==edgeFor('south').i || i!==rings.length-1)continue;
            for(const position of [.14,.86])panel((u,v,lift)=>surface(edge.i,u,v,lift),position,.052);
            continue;
          }
          if(profile.niches==='lower-upper' && i!==3 && i!==rings.length-1)continue;
          if(profile.niches==='basal-six'){
            if(i!==1)continue;
            const positions=edge.i===edgeFor('west').i?[.095,.215,.335,.665,.785,.905]:[.12,.27,.42,.58,.73,.88];
            for(const position of positions)panel((u,v,lift)=>surface(edge.i,u,v,lift),position,.043);
            continue;
          }
          if(cardinal[profile.niches] && edge.i!==edgeFor(profile.niches).i)continue;
          const next=(edge.i+1)%bottom.length;
          const length=Math.hypot(bottom[edge.i][0]-bottom[next][0],bottom[edge.i][1]-bottom[next][1]);
          const spacing=Math.max(2,Math.round(length/3.8));
          for(let n=1;n<spacing;n++)panel((u,v,lift)=>surface(edge.i,u,v,lift),n/spacing,Math.min((profile.nicheWidth??.27)/spacing,.065));
        }
      }
      if(profile.bank || profile.bankToward){
        const edge=profile.bankToward?wallEdges.reduce((best,edge)=>{
          const score=({normal,length})=>{
            const [x,y]=profile.bankToward;
            return Math.max(0,normal[0]*(x-cx)+normal[1]*(y-cy))**2*length;
          };
          return score(edge)>score(best)?edge:best;
        }):edgeFor(profile.bank);
        const a=footprint[edge.i],b=footprint[(edge.i+1)%footprint.length];
        for(let step=0;step<4;step++){
          const low=step*.052,high=low+.052;
          const strip=[vector(a,[cx,cy],low),vector(b,[cx,cy],low),
            vector(b,[cx,cy],high),vector(a,[cx,cy],high)];
          const top=rise*(.2+step*.14);
          solid(strip,strip,0,top,highlight,site);
        }
      }
      if(profile.annex){
        const [x,y]=centroid(profile.annex);
        const top=profile.annex.map(p=>vector([x,y],p,.76));
        const base=rise*fractions[1];
        solid(profile.annex,top,base,base+1.25,highlight,site);
      }
      summit();
      accesses.forEach(args=>stair(...args));
      if(key)uncertainty(site,footprint.map(p=>vector([cx,cy],p,1.027)),false);
    }
    function structure({poly,rise,tiers,site,spec,kind,profileKey}) {
      const highlight=site===active;
      const [midX,midY]=centroid(poly);
      const inset=k=>poly.map(([x,y])=>[midX+(x-midX)*k,midY+(y-midY)*k]);
      if(kind==='architectural' || kind==='mound'){
        architecture(poly,rise,site,highlight,profileKey);
        return;
      }
      if(spec?.kind==='remains'){
        const rim=rise*.7;
        solid(poly,inset(.84),0,rim,highlight,site);
        solid(inset(.9),inset(.88),rim,rise,highlight,site,true);
        uncertainty(site,poly,false);
        return;
      }
      if(tiers===1) {solid(poly,inset(.93),0,rise,highlight,site);return;}
      if(spec?.kind==='pyramid'){
        drawNichos(poly,rise,site,highlight);
        return;
      }
      const step=rise/tiers;
      for(let tier=0;tier<tiers;tier++){
        const footprint=1-tier*(.62/tiers);
        solid(inset(footprint),inset(footprint-.03),tier*step,(tier+1)*step,highlight,site);
      }
    }
    function showBank({poly,site,bank}) {
      const [a,b,d,c]=poly;
      const inner=[a,b], outer=[c,d];
      const lineAt=(fraction,height)=>inner.map(([x,y],i)=>[
        x+(outer[i][0]-x)*fraction,y+(outer[i][1]-y)*fraction,height
      ]);
      const profile=bank.short
        ? [[0,0],[0,.36],[.22,.36],[.22,.69],[.76,.69],[1,0]]
        : [[0,0],[0,.36],[.14,.36],[.24,1],[.53,1],[1,0]];
      const bands=profile.map(([f,h])=>lineAt(f,h*bank.rise));
      const colors=['#a6835b','#c1a77d','#9b7b59','#c4ac87','#a28b69'];
      const facets=bands.slice(1).map((edge,i)=>({
        face:[...bands[i],...edge.slice().reverse()],color:colors[i]
      }));
      for(const side of [0,1])facets.push({face:bands.map(line=>line[side]),color:'#ad936e'});
      for(const {face,color} of facets){
        shape(face,site===active?'#bc875e':color,0,'#84674c',.55);
        register(site,face);
      }
      uncertainty(site,poly);
    }
    function showTerrainTrace({poly,site,trace}) {
      const [a,b,c,d]=poly;
      const rings=trace.contours.map((ring,z)=>ring.map(([u,v])=>[
        (1-v)*(a[0]*(1-u)+b[0]*u)+v*(d[0]*(1-u)+c[0]*u),
        (1-v)*(a[1]*(1-u)+b[1]*u)+v*(d[1]*(1-u)+c[1]*u),
        z
      ]));
      for(const [level,ring] of rings.entries()){
        const next=rings[level+1];
        if(!next){
          shape(ring,site===active?'#b7a16c':'#a8a17a',0,'#777150',.8);
          continue;
        }
        const skirts=ring.map((p,i)=>{
          const j=(i+1)%ring.length;
          return [p,ring[j],next[j],next[i]];
        });
        for(const facet of skirts)shape(facet,level===0?'#99936f':'#ada37b',0,'#82775838',.6);
      }
      uncertainty(site,poly);
      for(const ring of rings)register(site,ring);
    }
    function showNorth({poly,site,northPart:{kind,rise,endRises,tiers,steps}}){
      const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
      const edge='#765a43';
      if(kind==='north-platform'){
        const center=centroid(poly);
        const shrink=factor=>poly.map(p=>mix(center,p,factor));
        solid(poly,shrink(.89),0,tiers===2?rise*.62:rise,site===active,site);
        if(tiers===2)solid(shrink(.74),shrink(.62),rise*.62,rise,site===active,site);
      }else if(kind==='north-stair'){
        const [a,b,c,d]=poly;
        for(let i=0;i<steps;i++){
          const lo=i/steps,hi=(i+1)/steps;
          const tread=[mix(a,d,lo),mix(b,c,lo),mix(b,c,hi),mix(a,d,hi)];
          solid(tread,tread,0,rise*hi,site===active,site);
        }
      }else{
        const [a,b,c,d]=poly;
        const heights=endRises;
        const band=(offset,z)=>[mix(a,d,offset),mix(b,c,offset)].map((p,i)=>[...p,heights[i]*z]);
        const rings=[band(0,0),band(.33,.36),band(.75,.73),band(1,1)];
        for(let i=1;i<rings.length;i++){
          const [left,right]=rings[i-1],[upperLeft,upperRight]=rings[i];
          const face=[left,right,upperRight,upperLeft];
          shape(face,['#8c7251','#a88b61','#b49b74'][i-1],0,edge,.72);
          register(site,face);
          const count=Math.max(2,Math.round(Math.hypot(right[0]-left[0],right[1]-left[1])/2.1));
          for(let j=1;j<count;j++){
            const t=(j+(i===2?.28:0))/count;
            const lower=mix(left,right,t),upper=mix(upperLeft,upperRight,t);
            lineInSpace([lower,upper],'#725a43a0',.24);
          }
        }
        const [left,right]=rings.at(-1);
        shape([left,right,[...c,0],[...d,0]],'#a28a65',0,edge,.65);
        const mid=p=>[p[0],p[1],p[2]+.04];
        lineInSpace([mid(left),mid(right)],'#d0bda0',.40);
      }
      uncertainty(site,poly,false);
    }
    function showGreca({poly,site,grecaPart:{kind,rise,tiers,anchored,endRises,caps,threshold}}){
      const [a,b,c,d]=poly;
      const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
      const ring=(inset,fraction)=>{
        const edge=[lerp(a,d,inset),lerp(b,c,inset)];
        const back=[lerp(c,b,inset),lerp(d,a,inset)];
        return [...edge,...back].map((p,i)=>[...p,fraction*(endRises?.[i===0||i===3?0:1]??rise)]);
      };
      const stone=illustrated?['#c16746','#a74434','#c24030','#efb27d']:['#a08b6b','#90785b','#aa9473','#ddc9a1'];
      const ink=illustrated?'#6d3e32':'#6e5a43';
      const sections=kind==='greca-wall'||kind==='joined-wall'
        ? [ring(0,0),ring(.23,.53),ring(.23,.82),ring(.16,1)]
        : kind==='greca-bank'
          ? [ring(0,0),ring(.11,.42),ring(.25,.82),ring(.32,1)]
          : null;
      if(!sections){
        const center=centroid(poly);
        const inset=ratio=>poly.map(p=>lerp(center,p,ratio));
        if(tiers===2){
          solid(poly,inset(.79),0,rise*.54,false,site);
          solid(inset(.67),inset(.55),rise*.54,rise,false,site,true);
        }else solid(poly,inset(.71),0,rise,false,site);
        uncertainty(site,poly,false);
        return;
      }
      const faces=[];
      const subFace=(quad,start,end)=>{
        const [a,b,c,d]=quad;
        return [lerp(a,b,start),lerp(a,b,end),lerp(d,c,end),lerp(d,c,start)];
      };
      for(let level=0;level<sections.length-1;level++){
        const lo=sections[level],hi=sections[level+1];
        for(let i=0;i<4;i++){
          if(caps && ((i===3 && !caps[0]) || (i===1 && !caps[1])))continue;
          const j=(i+1)%4;
          const quad=[lo[i],lo[j],hi[j],hi[i]];
          if(threshold && (i===0 || i===2)){
            const [start,end]=i===0?threshold:[1-threshold[1],1-threshold[0]];
            faces.push({quad:subFace(quad,0,start),level,edge:i});
            faces.push({quad:subFace(quad,end,1),level,edge:i});
          }else faces.push({quad,level,edge:i});
        }
      }
      for(const {quad,level,edge} of faces){
        shape(quad,stone[level],0,ink,.72);
        register(site,quad);
        if(anchored && level===1 && edge===0 && scale>1.8 && Math.hypot(quad[1][0]-quad[0][0],quad[1][1]-quad[0][1])>8){
          const [a,b,c,d]=quad;
          const face=(u,v)=>lerp(lerp(a,b,u),lerp(d,c,u),v);
          // Repeated recesses are a schematic reading of the documented
          // southeast corner. The count and their distribution are illustrative.
          for(let i=0;i<10;i++){
            const left=.009+i*.024,right=left+.015;
            const niche=[face(left,.14),face(right,.14),face(right,.93),face(left,.93)];
            shape(niche,illustrated?'#57312a':'#63503d',0,ink,.35);
            shape([face(left,.14),face(right,.14),face(right,.30),face(left,.30)],stone[3]);
          }
        }
      }
      const cap=sections.at(-1);
      const crownColor=illustrated && kind==='greca-wall'?'#d65e43':stone[3];
      if(threshold){
        const [start,end]=threshold;
        for(const range of [[0,start],[end,1]])shape(subFace(cap,...range),crownColor,0,ink,.75);
        const point=(t,depth,z)=>{
          const front=lerp(a,b,t),back=lerp(d,c,t);
          return [...lerp(front,back,depth),z];
        };
        const platform=.78;
        for(const t of [start,end]){
          const outer=t+(t===start?-.004:.004);
          const jamb=[point(t,0,0),point(outer,0,0),point(outer,1,0),point(t,1,0)].map(p=>p.slice(0,2));
          solid(jamb,jamb,0,platform+1.4,false,site);
        }
        const stepCount=4;
        for(let i=0;i<stepCount;i++){
          const low=-.8+i*.8/stepCount,high=low+.8/stepCount;
          const tread=[point(start,low,0),point(end,low,0),point(end,high,0),point(start,high,0)]
            .map(p=>p.slice(0,2));
          solid(tread,tread,0,platform*(i+1)/stepCount,false,site);
        }
        const door=[point(start,0,0),point(end,0,0),point(end,1,0),point(start,1,0)].map(p=>p.slice(0,2));
        solid(door,door,0,platform,false,site);
        solid(door,door,platform+1.4,platform+1.65,false,site,true);
        uncertainty(site,door,false);
      }else shape(cap,crownColor,0,ink,.75);
      register(site,cap);
      if(!anchored)uncertainty(site,poly,false);
    }
    function visitorVolume(poly,base,top,roof,wall) {
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length];
        const [x,y]=a,[u,v]=b;
        const light=(u-x+v-y)/(Math.hypot(u-x,v-y)||1);
        shape([[x,y,base],[u,v,base],[u,v,top],[x,y,top]],light>0?wall:'#8b8072',0,'#6f6456',.5);
      }
      shape(poly,roof,top,'#6d6054',.65);
    }
    function drawVisitorAccess(){
      const {south,north}=porticoAxis;
      const dxAxis=north[0]-south[0],dyAxis=north[1]-south[1],lengthAxis=Math.hypot(dxAxis,dyAxis);
      const railPoint=(t,offset)=>[south[0]+dxAxis*t-dyAxis/lengthAxis*offset,south[1]+dyAxis*t+dxAxis/lengthAxis*offset];
      const bay=(a,b,left,right)=>[railPoint(a,left),railPoint(b,left),railPoint(b,right),railPoint(a,right)];
      const slate='#b88d76',stone='#c6ad97',canvasWall='#b09b88',glass='#75908a';
      for(const {poly,height,color,service} of visitorCampus.roofs){
        if(service==='portico')continue;
        faceSite=accessByKind.get(service)??null;
        const roof=faceSite && faceSite===active?'#d3a38a':color;
        visitorVolume(poly,0,height,roof,canvasWall);
        visitorVolume(poly,height-.12,height+.18,roof,stone);
      }

      faceSite=null;
      for(const [x,y] of [[379,1057],[384,1056],[379,1061],[385,1060],[367,1090],[371,1090],[376,1090],[368,1094],[374,1094]]){
        const height=y<1070?5.29:4.88;
        visitorVolume(measuredRectangle(x,y,1.55,1.35,0),height,height+.26,'#d7bd9e','#b4a091');
      }
      for(let y=1068;y<1081;y+=2.3){
        visitorVolume(measuredRectangle(384.6,y,16.6,.44,-3),2.8,3.15,'#bc9e81',stone);
      }
      for(const x of [376.7,392.6]){
        for(const y of [1067.9,1079.3])visitorVolume(measuredRectangle(x,y,.64,.64,0),0,3.13,stone,stone);
      }

      // The central passage remains open between the modeled concrete supports.
      faceSite=null;
      for(let i=0;i<15;i++){
        const a=i/15,b=(i+1)/15;
        const top=4.5+.7*Math.abs(i-5)/9;
        for(const edge of [-2.45,2.45]){
          visitorVolume(bay(a,a+.011,edge-.36,edge+.36),0,top-.17,stone,stone);
        }
        visitorVolume(bay(a,b,-3.25,3.25),top-.34,top,i%3===1?'#be957d':slate,stone);
        if(scale>1.8)lineInSpace([-3.17,3.17].map(offset=>[...railPoint(a,offset),top+.02]),'#8e6a55',.66);
      }
      for(const t of [0,.986]){
        visitorVolume(bay(t,t+.014,-3.2,-2.1),0,5.35,stone,stone);
        visitorVolume(bay(t,t+.014,2.1,3.2),0,5.35,stone,stone);
        visitorVolume(bay(t,t+.014,-3.2,3.2),4.86,5.42,'#c3a08a',stone);
      }

      faceSite=accessByKind.get('museum');
      const skylight=[[405,1088],[419,1088],[416,1094],[412,1098],[408,1101],[402,1103]];
      shape(skylight,glass,5.65,'#e6cdb1',1.0);
      if(scale>1.75){
        for(const [x,y,end] of [[404,1090,418],[404,1092,417],[404,1094,416],[403,1096,414],[403,1098,412],[403,1100,409]]){
          lineInSpace([[x,y,5.71],[end,y,5.71]],'#e9d2b8',.85);
        }
        for(const [x,end] of [[405,1102],[407,1102],[409,1100],[411,1099],[413,1097],[415,1095],[417,1092]]){
          lineInSpace([[x,1088,5.71],[x-.8,end,5.71]],'#e9d2b8',.82);
        }
      }

      faceSite=accessByKind.get('ticket');
      const booth=visitorCampus.booth;
      visitorVolume(booth.poly,0,booth.height,active===faceSite?'#e5c08d':booth.color,'#c2a486');
      shape([[394,1081.6,1.2],[395.6,1083.1,1.2],[395.6,1083.1,2.45],[394,1081.6,2.45]],'#5c7e77',0,'#dabfa0',.6);

      faceSite=null;
      const [x,y]=arrivalCourt.center;
      const arc=(t,r)=>[x+Math.cos(t)*r,y+Math.sin(t)*r];
      for(let i=0;i<12;i++){
        const a=(.66+i*.084)*Math.PI,b=(.66+(i+1)*.084)*Math.PI;
        visitorVolume([arc(a,21.8),arc(b,21.8),arc(b,17.6),arc(a,17.6)],2.45,2.92,i%3===1?'#ae7b65':'#a16e5c',stone);
        const [px,py]=arc(a,18.3);
        visitorVolume(measuredRectangle(px,py,.69,.69,a*180/Math.PI),0,2.5,stone,stone);
      }

      faceSite=accessByKind.get('bridge');
      const {start,end,width}=entryBridge;
      const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
      const point=(t,offset)=>[start[0]+dx*t-dy/length*offset,start[1]+dy*t+dx/length*offset];
      const strip=(a,b,offset,w)=>[point(a,offset-w/2),point(b,offset-w/2),point(b,offset+w/2),point(a,offset+w/2)];
      visitorVolume(bridgeFootprint,-.4,.22,active===faceSite?'#e4d7b4':'#c7bba1','#a99e90');
      for(const side of [-1,1]){
        const offset=side*(width/2-.28);
        visitorVolume(strip(0,1,offset,.32),.23,.44,'#b0a293','#a99e90');
        for(let i=0;i<=5;i++){
          const t=i/5;
          visitorVolume(strip(Math.max(0,t-.013),Math.min(1,t+.013),offset,.28),.43,1.43,'#c1b7a7','#ada18e');
        }
        for(const z of [.91,1.43])visitorVolume(strip(0,1,offset,.15),z-.12,z,'#887963','#9c8c75');
      }
      faceSite=null;
    }
    {
      for(const {poly,rise} of masses){
        if(rise>=3)shape(poly.map(([x,y])=>[x+rise*.34,y+rise*.4]),'#4c463629');
      }
      collect=true;
      drawVisitorAccess();
      for(const mass of masses){
        faceSite=mass.site;
        if(mass.northPart)showNorth(mass);
        else if(mass.grecaPart)showGreca(mass);
        else if(mass.bank)showBank(mass);
        else if(mass.trace)showTerrainTrace(mass);
        else structure(mass);
      }
      collect=false;
      for(const face of arroyoHits)faces.push(face);
      if(faces.length)ctx.drawImage(renderDepth(faces,width,height,dpr,project,depth),0,0,width,height);
    }
    if(illustrated){
      ctx.save();
      ctx.globalAlpha=.32;
      ctx.fillStyle=grain;
      ctx.fillRect(0,0,width,height);
      ctx.restore();
    }
    if(active && camera.zoom>=1.9){
      ctx.font='650 11px system-ui';
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const {name,point,rise=0} of partNames[active.name]??[]){
        const [x,y]=project(...point,rise);
        ctx.lineWidth=3;ctx.strokeStyle='#fff9e9';ctx.strokeText(name,x,y-3);
        ctx.fillStyle='#394333';ctx.fillText(name,x,y-3);
      }
    }
    function pick(x,y){
      let nearest=null;
      let best=-Infinity;
      const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const target=[x,y];
      for(const {site,points,color} of faces){
        if(!site || !color || color.length===9)continue;
        const polygon=points.map(p=>[...project(...p),depth(p)]);
        if(!inside(x,y,polygon))continue;
        const a=polygon[0];
        for(let i=1;i<polygon.length-1;i++){
          const b=polygon[i],c=polygon[i+1],total=orient(a,b,c);
          if(Math.abs(total)<.001)continue;
          const u=orient(b,c,target)/total,v=orient(c,a,target)/total,t=1-u-v;
          if(Math.min(u,v,t)<-.00001)continue;
          const z=u*a[2]+v*b[2]+t*c[2];
          if(z>best){best=z;nearest=site;}
        }
      }
      return nearest??hitAreas.findLast(([,poly])=>inside(x,y,poly))?.[0]??null;
    }
    function bounds(site){
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      function include([x,y]){
        left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      }
      for(const face of faces){
        if(face.site===site && face.color && face.color.length!==9)face.points.forEach(point=>include(project(...point)));
      }
      for(const [owner,polygon] of hitAreas){
        if(owner===site)polygon.forEach(include);
      }
      return Number.isFinite(left)?{left,top,right,bottom}:null;
    }
    return {
      project,
      bounds,
      locate:site=>project(...site.center,(site.access==='ticket'?visitorCampus.booth.height:visitorCampus.roofs.find(roof=>roof.service && roof.service===site.access)?.height??modelRise(site))+2),
      hit:pick
    };
  }
  return {draw};
}
