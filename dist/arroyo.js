'use strict';

// Dimensions are the visible envelopes used by this atlas. Frontages in the
// comparative archaeological drawings refer to larger architectural extents.
const arroyoProfiles={
  '16':{angle:8,levels:5,top:[.62,.45],doors:[
    {edge:0,centers:[0],width:.26,divider:true,blocks:[[.85,4]]},
    {edge:2,centers:[0],width:.28,divider:true,blocks:[[.85,4]]}
  ],wallNiches:true,crown:2,view:-.35},
  '18':{angle:11,longY:true,levels:7,top:[.52,.77],doors:[
    {edge:3,centers:[-.26,0,.26],width:.15,blocks:[[.17,3],[.37,3],[.56,3],[.74,3]]}
  ],baseNiches:8,crown:3,view:-1.07},
  '19':{angle:13,levels:18,top:[.44,.45],doors:[
    {edge:0,centers:[0],width:.24,blocks:[[.17,7],[.34,7],[.51,7],[.68,7]]},
    {edge:1,centers:[0],width:.22},
    {edge:2,centers:[0],width:.24,blocks:[[.17,7],[.34,7],[.51,7],[.68,7]]},
    {edge:3,centers:[0],width:.22}
  ],crown:1,view:2.75},
  '20':{angle:9,longY:true,levels:7,top:[.46,.75],doors:[
    {edge:1,centers:[-.25,0,.25],width:.15,blocks:[[.17,3],[.37,3],[.56,3],[.74,3]]}
  ],baseNiches:6,crown:3,view:1.15}
};

function buildArroyo(center,metrics,profile,illustrated){
  const colors=illustrated?{
    wall:['dc9166','b86146','c87957','e6a278'],trim:['bd4936','aa4031','ba4834','d85b41'],
    floor:'efcfa1',step:'e7b181',riser:'9c5845',rail:'7398a6',railSide:'4a6975',
    frame:'db986e',well:'50322c',inner:'79503e',sill:'efb880',end:'a76a51'
  }:{
    wall:['ad987a','927b5e','a18a69','c0aa8a'],trim:['b19b76','977e5d','aa906e','cbb291'],
    floor:'ddc8aa',step:'ccb699',riser:'927b61',rail:'b0a38e',railSide:'8a7b66',
    frame:'b8a080',well:'514235',inner:'75604b',sill:'c4a983',end:'9f876a'
  };
  const [, , , , ,length,width,rise]=metrics;
  const [rx,ry]=(profile.longY?[width,length]:[length,width]).map(v=>v/2);
  const a=profile.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const world=([x,y,z])=>[center[0]+x*c-y*s,center[1]+x*s+y*c,z];
  const mix=(a,b,t)=>a+(b-a)*t;
  const faces=[];
  const add=(points,color)=>faces.push({points:points.map(world),color});
  const ring=(x,y,z)=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const at=(edge,u,r,z)=>{
    const a=r[edge],b=r[(edge+1)%4];
    return [mix(a[0],b[0],u),mix(a[1],b[1],u),z];
  };
  const side=(edge,along,depth,z)=>
    [[along,-depth,z],[depth,along,z],[-along,depth,z],[-depth,-along,z]][edge];
  const depthRadius=edge=>edge%2?rx:ry;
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
  const dimensions=t=>[rx*mix(1,profile.top[0],t),ry*mix(1,profile.top[1],t)];
  for(let tier=0;tier<profile.levels;tier++){
    const base=tier/profile.levels,top=(tier+1)/profile.levels;
    const z0=base*rise,z1=top*rise,h=z1-z0;
    const lo=ring(...dimensions(base),z0);
    const [tx,ty]=dimensions(mix(base,top,.90));
    const tablero=ring(tx,ty,z0+h*.48),rim=ring(tx,ty,z0+h*.80);
    const cap=ring(tx+.16,ty+.16,z1);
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
    const radius=depthRadius(edge);
    const radialTop=radius*profile.top[edge%2?0:1];
    const radiusAlong=widthRadius(edge);
    const alongTop=radiusAlong*profile.top[edge%2?1:0];
    const stairWidth=radiusAlong*2*width;
    const steps=Math.round(rise/.33);
    const radial=(t)=>mix(radius+2.6,radialTop-.13,t);
    function point(t,u,z){
      return side(edge,2*u*radiusAlong,radial(t),z);
    }
    for(const center of centers){
      // All runs, rails and niche blocks live in the same building coordinate system.
      const axis=t=>center*mix(1,alongTop/radiusAlong,t);
      const half=width*.5;
      const lanes=divider?[[-half,-half*.28],[half*.28,half]]:[[-half,half]];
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
      if(divider)railPositions.push([-half*.28,half*.28]);
      for(const [left,right] of railPositions){
        const rail=(t,u,h)=>point(t,axis(t)+u,t*rise+h);
        add([rail(0,left,.51),rail(0,right,.51),rail(1,right,.35),rail(1,left,.35)],colors.rail);
        for(const side of [left,right])add([rail(0,side,0),rail(0,side,.51),rail(1,side,.35),rail(1,side,0)],colors.railSide);
      }
      const nicheBlocks=profile.baseNiches?[[.024,profile.baseNiches],...blocks]:blocks;
      for(const [t,count] of nicheBlocks){
        const fraction=t<.04?.44:divider?.28:count===7?.41:.30;
        const w=width*fraction,l=axis(t)-w,r=axis(t)+w,z=t*rise;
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

function makeArroyoSoftwareRenderer(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let image,depths;
  return function draw(faces,width,height,dpr,project,depth){
    const factor=Math.min(1,dpr);
    const w=Math.round(width*factor),h=Math.round(height*factor);
    if(!image || image.width!==w || image.height!==h){
      canvas.width=w;canvas.height=h;
      image=ctx.createImageData(w,h);
      depths=new Float32Array(w*h);
    }
    image.data.fill(0);depths.fill(-Infinity);
    const orient=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
    for(const {points,color} of faces){
      const packed=Number.parseInt(color,16);
      const vertices=points.map(p=>{
        const [x,y]=project(...p);
        return [x*factor,y*factor,depth(p)];
      });
      for(let i=1;i<vertices.length-1;i++){
        const [a,b,c]=[vertices[0],vertices[i],vertices[i+1]];
        const area=orient(a,b,c[0],c[1]);
        if(Math.abs(area)<.001)continue;
        const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
        const right=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
        const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
        const bottom=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
        for(let y=top;y<=bottom;y++){
          for(let x=left;x<=right;x++){
            const u=orient(b,c,x+.5,y+.5)/area,v=orient(c,a,x+.5,y+.5)/area;
            const t=1-u-v;
            if(Math.min(u,v,t)<-.00001)continue;
            const z=u*a[2]+v*b[2]+t*c[2],index=y*w+x;
            if(z<depths[index])continue;
            depths[index]=z;
            const offset=index*4;
            image.data[offset]=packed>>16;image.data[offset+1]=(packed>>8)&255;
            image.data[offset+2]=packed&255;image.data[offset+3]=255;
          }
        }
      }
    }
    ctx.putImageData(image,0,0);
    return canvas;
  };
}

function makeArroyoDepthRenderer(){
  const canvas=document.createElement('canvas');
  const fallback=makeArroyoSoftwareRenderer();
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl)return fallback;
  const program=gl.createProgram();
  for(const [type,code] of [
    [gl.VERTEX_SHADER,'attribute vec3 point;attribute vec3 color;varying vec3 tint;void main(){gl_Position=vec4(point,1.0);tint=color;}'],
    [gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.0);}']
  ]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return fallback;
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return fallback;
  const buffer=gl.createBuffer();
  const point=gl.getAttribLocation(program,'point'),color=gl.getAttribLocation(program,'color');
  return function draw(faces,width,height,dpr,project,depth){
    if(gl.isContextLost())return fallback(faces,width,height,dpr,project,depth);
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const data=[];
    for(const {points,color} of faces){
      const packed=Number.parseInt(color,16);
      const red=(packed>>16)/255,green=((packed>>8)&255)/255,blue=(packed&255)/255;
      const vertices=points.map(point=>{
        const [x,y]=project(...point);
        return [2*x/width-1,1-2*y/height,-depth(point)/900,red,green,blue];
      });
      for(let i=1;i<vertices.length-1;i++)data.push(...vertices[0],...vertices[i],...vertices[i+1]);
    }
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);
    gl.drawArrays(gl.TRIANGLES,0,data.length/6);
    return canvas;
  };
}
