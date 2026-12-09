'use strict';

function meshColor(value){
  if(value.startsWith('rgb('))return [...value.slice(4,-1).split(',').map(Number),255];
  const hex=value.replace(/^#/,'');
  const n=Number.parseInt(hex,16);
  return hex.length===8?[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255]:[n>>>16,(n>>>8)&255,n&255,255];
}

function prepareMesh(faces,project,depth){
  const solids=[],ink=[];
  const cache=new Map();
  const shade=value=>{
    if(!cache.has(value))cache.set(value,meshColor(value));
    return cache.get(value);
  };
  const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function polygon(vertices,color){
    const target=color[3]===255?solids:ink;
    const add=(a,b,c)=>target.push([a,b,c,color]);
    if(vertices.length<=4){
      for(let i=1;i<vertices.length-1;i++)add(vertices[0],vertices[i],vertices[i+1]);
      return;
    }
    const ring=vertices.slice();
    const area=ring.reduce((sum,[x,y],i)=>{
      const [nx,ny]=ring[(i+1)%ring.length];
      return sum+x*ny-y*nx;
    },0);
    if(Math.abs(area)<.001)return;
    const sign=Math.sign(area);
    while(ring.length>3){
      const ear=ring.findIndex((b,i)=>{
        const a=ring[(i+ring.length-1)%ring.length],c=ring[(i+1)%ring.length];
        if(sign*turn(a,b,c)<.00001)return false;
        return !ring.some(p=>p!==a && p!==b && p!==c &&
          [turn(a,b,p),turn(b,c,p),turn(c,a,p)].every(n=>sign*n>.00001));
      });
      if(ear<0)return;
      const a=ring[(ear+ring.length-1)%ring.length],b=ring[ear],c=ring[(ear+1)%ring.length];
      add(a,b,c);ring.splice(ear,1);
    }
    add(...ring);
  }
  function stroke(vertices,color,width,dash,closed){
    const n=vertices.length;
    for(let i=0;i<(closed?n:n-1);i++){
      const a=vertices[i],b=vertices[(i+1)%n];
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      if(length<.005)continue;
      const x=-dy*width/(2*length),y=dx*width/(2*length);
      const point=(u,side)=>[a[0]+dx*u+x*side,a[1]+dy*u+y*side,a[2]+(b[2]-a[2])*u+.025];
      const step=dash.length?dash[0]+dash[1]:length;
      for(let offset=0;offset<length;offset+=step){
        const lo=offset/length,hi=Math.min(length,offset+(dash[0]??length))/length;
        const p=point(lo,1),q=point(lo,-1),r=point(hi,-1),s=point(hi,1);
        ink.push([p,q,r,color],[p,r,s,color]);
      }
    }
  }
  for(const face of faces){
    const {points,color,lineColor,width=1,dash=[],closed=true}=face;
    const vertices=points.map(p=>[...project(...p),depth(p)]);
    if(color)polygon(vertices,shade(color));
    if(lineColor)stroke(vertices,shade(lineColor),width,dash,closed);
  }
  return [solids,ink];
}

function makeSoftwareDepthRenderer(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let image,depths;
  return function draw(geometry,width,height){
    const w=Math.round(width),h=Math.round(height);
    if(!image || image.width!==w || image.height!==h){
      canvas.width=w;canvas.height=h;
      image=ctx.createImageData(w,h);
      depths=new Float32Array(w*h);
    }
    image.data.fill(0);depths.fill(-Infinity);
    const orient=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
    for(const [layer,triangles] of geometry.entries()){
      for(const [a,b,c,color] of triangles){
        const area=orient(a,b,c[0],c[1]);
        if(Math.abs(area)<.001)continue;
        const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
        const right=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
        const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
        const bottom=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
        for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
          const u=orient(b,c,x+.5,y+.5)/area,v=orient(c,a,x+.5,y+.5)/area,t=1-u-v;
          if(Math.min(u,v,t)<-.00001)continue;
          const z=u*a[2]+v*b[2]+t*c[2],index=y*w+x;
          if(z<depths[index]-.0001)continue;
          const offset=index*4;
          if(!layer)depths[index]=z;
          const alpha=color[3]/255,previous=image.data[offset+3]/255;
          const opacity=alpha+previous*(1-alpha);
          for(let k=0;k<3;k++)image.data[offset+k]=(color[k]*alpha+image.data[offset+k]*previous*(1-alpha))/opacity;
          image.data[offset+3]=opacity*255;
        }
      }
    }
    ctx.putImageData(image,0,0);
    return canvas;
  };
}

function makeDepthRenderer(){
  const canvas=document.createElement('canvas');
  const fallback=makeSoftwareDepthRenderer();
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  const drawSoftware=(faces,width,height,dpr,project,depth)=>fallback(prepareMesh(faces,project,depth),width,height);
  if(!gl)return drawSoftware;
  const program=gl.createProgram();
  for(const [type,code] of [
    [gl.VERTEX_SHADER,'attribute vec3 point;attribute vec4 color;varying vec4 tint;void main(){gl_Position=vec4(point,1.0);tint=color;}'],
    [gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 tint;void main(){gl_FragColor=vec4(tint.rgb*tint.a,tint.a);}']
  ]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return drawSoftware;
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return drawSoftware;
  const buffer=gl.createBuffer();
  const point=gl.getAttribLocation(program,'point'),color=gl.getAttribLocation(program,'color');
  return function draw(faces,width,height,dpr,project,depth){
    if(gl.isContextLost())return drawSoftware(faces,width,height,dpr,project,depth);
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,3,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,4,gl.FLOAT,false,28,12);
    const mesh=prepareMesh(faces,project,depth);
    for(const [index,triangles] of mesh.entries()){
      const data=new Float32Array(triangles.length*21);
      let offset=0;
      for(const [a,b,c,color] of triangles){
        for(const [x,y,z] of [a,b,c]){
          data[offset++]=2*x/width-1;data[offset++]=1-2*y/height;data[offset++]=-z/900;
          for(const channel of color)data[offset++]=channel/255;
        }
      }
      gl.depthMask(index===0);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,data.length/7);
    }
    return canvas;
  };
}
