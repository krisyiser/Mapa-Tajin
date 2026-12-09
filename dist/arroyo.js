'use strict';

// Each base uses its traced plan corners. The profiles describe the elevations.
const arroyoProfiles={
  '16':{levels:5,top:[.62,.45],doors:[0,2].map(edge=>({
    edge,centers:[0],width:.28,divider:.45,blocks:[[.86,4],[.90,1,-.48],[.90,1,.48]]
  })),wallNiches:true,crown:2},
  '18':{longY:true,levels:7,top:[.52,.77],doors:[
    {edge:3,centers:[-.23,0,.23],width:.12,blocks:[[.17,3],[.37,3],[.56,3],[.74,3]]}
  ],baseNiches:8,crown:3},
  '19':{levels:18,top:[.44,.45],doors:[
    {edge:0,centers:[0],width:.28,blocks:[[.17,7],[.34,7],[.51,7],[.68,7]]},
    {edge:1,centers:[0],width:.22},
    {edge:2,centers:[0],width:.28,blocks:[[.17,7],[.34,7],[.51,7],[.68,7]]},
    {edge:3,centers:[0],width:.22}
  ],crown:1},
  '20':{longY:true,levels:7,top:[.46,.75],doors:[
    {edge:1,centers:[-.23,0,.23],width:.12,blocks:[[.17,3],[.37,3],[.56,3],[.74,3]]}
  ],baseNiches:6,crown:3}
};

function buildArroyo(footprint,rise,profile,illustrated){
  const colors=illustrated?{
    wall:['dc9166','b86146','c87957','e6a278'],trim:['bd4936','aa4031','ba4834','d85b41'],
    floor:'efcfa1',step:'e7b181',riser:'9c5845',rail:'7398a6',railSide:'4a6975',
    frame:'db986e',well:'50322c',inner:'79503e',sill:'efb880',end:'a76a51'
  }:{
    wall:['ad987a','927b5e','a18a69','c0aa8a'],trim:['b19b76','977e5d','aa906e','cbb291'],
    floor:'ddc8aa',step:'ccb699',riser:'927b61',rail:'b0a38e',railSide:'8a7b66',
    frame:'b8a080',well:'514235',inner:'75604b',sill:'c4a983',end:'9f876a'
  };
  const [nw,ne,se,sw]=footprint;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const rx=(distance(nw,ne)+distance(sw,se))/4;
  const ry=(distance(nw,sw)+distance(ne,se))/4;
  const mix=(a,b,t)=>a+(b-a)*t;
  const world=([x,y,z])=>{
    const u=(x/rx+1)/2,v=(y/ry+1)/2;
    return [...nw.map((value,i)=>mix(mix(value,ne[i],u),mix(sw[i],se[i],u),v)),z];
  };
  const faces=[];
  const add=(points,color)=>faces.push({points:points.map(world),color});
  const ring=(x,y,z)=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const at=(edge,u,r,z)=>{
    const a=r[edge],b=r[(edge+1)%4];
    return [mix(a[0],b[0],u),mix(a[1],b[1],u),z];
  };
  const side=(edge,along,depth,z)=>
    [[along,-depth,z],[depth,along,z],[-along,depth,z],[-depth,-along,z]][edge];
  const widthRadius=edge=>edge%2?ry:rx;
  const outward=(edge,point,d)=>{
    const vector=[[0,-1],[1,0],[0,1],[-1,0]][edge];
    return [point[0]+vector[0]*d,point[1]+vector[1]*d,point[2]];
  };
  function recess(edge,r,z0,z1,u,v){
    const p=(t,z,d)=>outward(edge,at(edge,t,r,z),d);
    const outer=[p(u,z0,.18),p(v,z0,.18),p(v,z1,.18),p(u,z1,.18)];
    const inset=(v-u)*.14,margin=(z1-z0)*.17;
    const inner=[p(u+inset,z0+margin,.032),p(v-inset,z0+margin,.032),
      p(v-inset,z1-margin,.032),p(u+inset,z1-margin,.032)];
    add(inner,colors.well);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      add([outer[i],outer[j],inner[j],inner[i]],i===0?colors.sill:i===2?colors.inner:colors.frame);
    }
  }
  function frame(edge,lower,upper,color){
    const j=(edge+1)%4;
    add([lower[edge],lower[j],upper[j],upper[edge]],color);
  }
  const dimensions=t=>{
    const [x,y]=profile.bands?envelopeAt(profile.bands,t):profile.top.map(value=>mix(1,value,t));
    return [rx*x,ry*y];
  };
  for(let tier=0;tier<profile.levels;tier++){
    const base=tier/profile.levels,top=(tier+1)/profile.levels;
    const z0=base*rise,z1=top*rise,h=z1-z0;
    const lo=ring(...dimensions(base),z0);
    const [tx,ty]=dimensions(mix(base,top,.90));
    const tablero=ring(tx,ty,z0+h*.48),rim=ring(tx,ty,z0+h*.84);
    const projection=profile.levels===18?.10:.24;
    const cap=ring(tx+projection,ty+projection,z1);
    const next=ring(...dimensions(top),z1);
    for(let edge=0;edge<4;edge++){
      frame(edge,lo,tablero,colors.wall[edge]);
      frame(edge,tablero,rim,profile.levels===18?colors.wall[edge]:colors.trim[edge]);
      frame(edge,rim,cap,colors.trim[edge]);
      frame(edge,cap,next,colors.floor);
      if(profile.wallNiches){
        const count=Math.max(4,Math.round(2*(edge%2?ty:tx)/2.85));
        for(let i=0;i<count;i++)recess(edge,rim,z0+h*.52,z0+h*.77,(i+.19)/count,(i+.81)/count);
      }
    }
  }
  const top=ring(...dimensions(1),rise);
  add(top,colors.floor);
  for(const access of profile.doors){
    const {edge,centers,width,divider,blocks=[]}=access;
    const radiusAlong=widthRadius(edge);
    const frontAxis=edge%2?0:1, alongAxis=1-frontAxis;
    const stairWidth=radiusAlong*2*width;
    const steps=Math.round(rise/.33);
    const bottom=dimensions(0),top=dimensions(1);
    const radial=t=>mix(bottom[frontAxis]+2.6,top[frontAxis]-.13,t);
    function point(t,u,z){
      return side(edge,2*u*radiusAlong,radial(t),z);
    }
    for(const center of centers){
      // All runs, rails and niche blocks live in the same building coordinate system.
      const axis=t=>center*mix(bottom[alongAxis],top[alongAxis],t)/radiusAlong;
      const half=width*.5;
      const lanes=divider?[[-half,-half*divider],[half*divider,half]]:[[-half,half]];
      for(const [left,right] of lanes){
        for(let i=0;i<steps;i++){
          const a=i/steps,b=(i+1)/steps,za=a*rise,zb=b*rise;
          const p=point(a,axis(a)+left,za),q=point(a,axis(a)+right,za);
          const r=point(a,axis(a)+right,zb),s=point(a,axis(a)+left,zb);
          const t=point(b,axis(b)+right,zb),u=point(b,axis(b)+left,zb);
          add([p,q,r,s],colors.riser);
          add([s,r,t,u],colors.step);
          add([point(a,axis(a)+left,0),s,u,point(b,axis(b)+left,0)],colors.end);
          add([point(a,axis(a)+right,0),point(b,axis(b)+right,0),t,r],colors.end);
        }
      }
      const railWidth=Math.min(.035,1.22/(2*radiusAlong));
      const railPositions=[[-half-railWidth,-half],[half,half+railWidth]];
      if(divider)railPositions.push([-half*divider,half*divider]);
      for(const [left,right] of railPositions){
        const rail=(t,u,h)=>point(t,axis(t)+u,t*rise+h);
        for(let i=1;i<profileStops.length;i++){
          const a=profileStops[i-1],b=profileStops[i];
          const low=mix(.51,.35,a),high=mix(.51,.35,b);
          add([rail(a,left,low),rail(a,right,low),rail(b,right,high),rail(b,left,high)],colors.rail);
          for(const side of [left,right])add([rail(a,side,0),rail(a,side,low),rail(b,side,high),rail(b,side,0)],colors.railSide);
        }
      }
      const nicheBlocks=profile.baseNiches?[[.024,profile.baseNiches],...blocks]:blocks;
      for(const [t,count,offset=0] of nicheBlocks){
        const fraction=t<.04?.44:count===1?.082:divider?.22:count===7?.23:.22;
        const center=axis(t)+offset*width;
        const w=width*fraction,l=center-w,r=center+w,z=t*rise;
        const front=(u,h)=>outward(edge,point(t,u,z+h),.19);
        const h=Math.min(1.03,stairWidth*.13),back=Math.min(1,t+.025);
        const face=[front(l,.02),front(r,.02),front(r,h),front(l,h)];
        const leftBack=point(back,l,z+h),rightBack=point(back,r,z+h);
        add(face,colors.frame);
        add([face[3],face[2],rightBack,leftBack],colors.trim[edge]);
        add([face[0],face[3],leftBack,point(back,l,z)],colors.inner);
        add([face[1],point(back,r,z),rightBack,face[2]],colors.inner);
        for(let i=0;i<count;i++){
          const a=mix(l,r,(i+.19)/count),b=mix(l,r,(i+.81)/count);
          const shadow=(u,z)=>outward(edge,front(u,z),.025);
          add([shadow(a,h*.25),shadow(b,h*.25),shadow(b,h*.76),shadow(a,h*.76)],colors.well);
        }
      }
    }
  }
  const [tx,ty]=dimensions(1);
  const patches=profile.crown===1?[[0,.53,.43]]:
    profile.crown===2?[[-.48,.34,.41],[.48,.34,.41]]:
      [[-.58,.26,.40],[0,.15,.24],[.58,.26,.40]];
  for(const [along,w,d] of patches){
    const [x,y]=profile.longY?[0,along*ty]:[along*tx,0];
    const [hx,hy]=profile.longY?[d*tx,w*ty]:[w*tx,d*ty];
    const box=ring(hx,hy,rise).map(([u,v,z])=>[u+x,v+y,z]);
    for(let i=0;i<4;i++){
      if(i===2)continue;
      const a=box[i],b=box[(i+1)%4];
      const c=[mix(b[0],x,.18),mix(b[1],y,.18),rise];
      const d=[mix(a[0],x,.18),mix(a[1],y,.18),rise];
      const strip=[a,b,c,d],t=strip.map(([x,y,z])=>[x,y,z+.75]);
      for(let edge=0;edge<4;edge++)frame(edge,strip,t,colors.wall[edge]);
      add(t,colors.trim[i]);
    }
  }
  return {faces,footprint:ring(rx,ry,0).map(world)};
}
