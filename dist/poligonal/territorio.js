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

  const locate=([east,north])=>[(east-667300)/10,(2263920-north)/10];
  const outline=points=>'M'+points.map(locate).join(' L')+' Z';
  const $=id=>document.getElementById(id);
  const federal=outline(vertices), inner=outline(innerApproximation);
  $('federalBoundary').setAttribute('d',federal);
  $('bufferArea').setAttribute('d',federal+' '+inner);
  $('bufferTrace').setAttribute('d',inner);

  function svg(tag,attributes,parent){
    const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attributes))element.setAttribute(key,value);
    parent.append(element);
    return element;
  }
  const labelOffsets=[[-7,17],[13,15],[15,-5],[2,-12],[-13,-8],[-14,1],[-11,12]];
  const format=new Intl.NumberFormat('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
  vertices.forEach((vertex,i)=>{
    const [cx,cy]=locate(vertex),[dx,dy]=labelOffsets[i];
    const group=svg('g',{},$('decreeVertices'));
    svg('title',{},group).textContent='Vértice '+(i+1)+', '+vertex.map(value=>format.format(value)).join(' · ');
    svg('circle',{cx,cy,r:4},group);
    svg('text',{x:cx+dx,y:cy+dy},group).textContent=i+1;
    const row=$('vertexCoordinates').insertRow();
    [i+1,...vertex.map(value=>format.format(value))].forEach(value=>{row.insertCell().textContent=value;});
  });
  const [cx,cy]=locate([669200,2261740]);
  svg('circle',{cx,cy,r:4},$('coreLocation'));
  svg('text',{x:cx+10,y:cy+4},$('coreLocation')).textContent='Núcleo monumental';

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
