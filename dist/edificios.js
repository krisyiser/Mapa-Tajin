'use strict';
const mecateReference=['Fotogrametría de 2023 · Laboratorio Mecate, UNAM','https://www.mecate.esteticas.unam.mx/el-tajin.html'];
const planReference=['Plano de Arturo Reséndiz, reproducido por Mair Sitton','https://tesiunamdocumentos.dgb.unam.mx/ptb2010/noviembre/0664544/0664544_A1.pdf#page=33'];
const arroyoReference=['Análisis morfológico · Valle Chavarría y colaboradores','https://www.scielo.org.mx/pdf/ns/v8n16/2007-0705-ns-8-16-00313.pdf'];
const pinaReference=['Piña Chan y Castillo Peña · Tajín, la ciudad del dios Huracán','https://www.academia.edu/33222918/TAJ%C3%8DN_LA_CIUDAD_DEL_DIOS_HURAC%C3%81N_Rom%C3%A1n_Pi%C3%B1a_Chan_y_Patricia_Castillo_Pe%C3%B1a_pdf'];
// Photo-visible footprints, numbered by the published site plan.
const mappedBuildings=[
  [2,'399,495 413,497 412,513 397,510','Basamento adosado al norte de la plataforma del Edificio 5. La publicación arqueológica da aproximadamente 16 × 13 m de base y 3,75 m de altura.'],
  [3,'443,472 477,478 469,513 437,506','Basamento al oriente de la Plaza de los Nichos, junto al Edificio 23.'],
  [4,'413,424 451,444 439,468 397,455','Basamento al norte del conjunto central. En la fotogrametría se distingue su plataforma y el espacio superior.'],
  [5,'374,501 423,509 431,546 422,554 368,550','Flanco norte del Juego de Pelota Sur. La monografía distingue una plataforma de 3 124 m² y 2,55 m de altura, además de tres cuerpos del edificio superior.'],
  [6,'365,564 425,566 425,578 414,592 379,598 363,588','Flanco sur del Juego de Pelota Sur. Las excavaciones documentaron graderías y accesos en sus extremos.'],
  [7,'344,570 359,576 354,587 340,581','Uno de los dos basamentos de la cancha 7–8, al oeste del Edificio 6.'],
  [8,'343,589 357,593 352,606 337,601','Uno de los dos basamentos de la cancha 7–8, al oeste del Edificio 6.'],
  [10,'310,532 346,540 335,563 301,554','Basamento del sector occidental de Tajín Grande.'],
  [11,'329,503 359,508 356,527 322,520','Basamento del juego de pelota al poniente de la plaza de los Nichos. El INAH documenta pintura mural en una subestructura.'],
  [12,'289,484 319,484 320,514 286,519','Basamento occidental de la plaza de los Nichos.'],
  [13,'423,578 439,581 438,618 420,617','Flanco occidental de la cancha 13–14, entre la zona central y el Grupo del Arroyo.'],
  [14,'447,579 460,582 459,622 445,620','Flanco oriental de la cancha 13–14.'],
  [15,'463,520 483,522 479,561 457,561','Estructura al oriente del Edificio 5, en la parte central del sitio.'],
  [16,'413,635 467,640 466,673 404,680','Basamento al norte de la Plaza del Arroyo. El estudio morfológico distingue cinco cuerpos y escalinatas al norte y al sur.'],
  [17,'480,600 501,606 495,652 474,651','Basamento al noreste del Grupo del Arroyo.'],
  [18,'481,690 513,699 511,736 503,773 467,766','Basamento al oriente de la Plaza del Arroyo. El estudio morfológico distingue siete cuerpos y restos de templos superiores.'],
  [19,'395,759 449,774 440,817 382,807','Basamento al sur de la Plaza del Arroyo. La planta publicada documenta escalinatas en los cuatro lados.'],
  [20,'360,674 396,682 391,739 354,743','Basamento al poniente de la Plaza del Arroyo según el plano de planta.'],
  [21,'327,638 337,636 347,709 338,712','Huella en el plano histórico. La vegetación reduce la certeza de su posición y altura.',true],
  [22,'547,450 564,455 531,535 516,530','Basamento alargado al oriente del núcleo ceremonial.'],
  [23,'481,481 514,487 509,518 474,513','Basamento contiguo al Edificio 3, al oriente de la plaza central.'],
  [24,'442,432 468,420 474,428 449,442','Flanco del Juego de Pelota Norte, numerado 24 en el plano de Reséndiz.'],
  [25,'446,417 471,404 477,413 451,426','Flanco del Juego de Pelota Norte, numerado 25 en el plano de Reséndiz.'],
  [26,'481,659 508,662 505,686 478,680','Basamento bajo al noreste de la Plaza del Arroyo.'],
  [27,'507,605 521,611 520,655 505,653','Basamento al oriente del Edificio 17.'],
  [34,'329,802 365,791 371,802 334,814','Huella en planta de uno de los flancos de la cancha 34–35. La cobertura vegetal limita la verificación.',true],
  [35,'333,769 370,757 374,768 338,782','Huella en planta del segundo flanco de la cancha 34–35. La cobertura vegetal limita la verificación.',true],
  [36,'391,839 431,847 430,856 389,849','Basamento al sur del Grupo del Arroyo, documentado en el plano histórico.',true]
];
const buildingSites=mappedBuildings.map(([number,outline,info,limited=false])=>{
  const poly=outline.split(' ').map(pair=>pair.split(',').map(Number));
  const center=poly.reduce(([x,y],[a,b])=>[x+a/poly.length,y+b/poly.length],[0,0]);
  const name='Edificio '+number;
  const refs=[planReference];
  if([16,18,19,20].includes(number))refs.push(arroyoReference);
  if([2,5,6].includes(number))refs.push(pinaReference);
  return {name,type:'Edificio',center,shapes:[outline],surface:limited?null:String(number),
    detailOnly:number!==5, limited, info, refs};
});
const buildingFive=buildingSites.find(site=>site.name==='Edificio 5');
const courtSur={name:'Juego de Pelota Sur',type:'Juego de pelota',center:[397,557],shapes:[],
  measured:measuredRectangle(397,557,61.4,11,2),court:true,
  dimensions:'Cancha de 61,4 × 11 m según Piña Chan y Castillo Peña',
  info:'El pasillo central está entre los edificios 5 y 6. Sus banquetas conservan paneles esculpidos.',
  refs:[pinaReference,planReference]};
const courtNorte={name:'Juego de Pelota Norte',type:'Juego de pelota',center:[461,425],
  shapes:['444,423 468,411 474,419 450,432'],court:true,
  dimensions:'Cancha estimada en planta · edificios 24 y 25',
  info:'Los dos flancos se muestran por separado con los números del plano. La cancha es el espacio entre ambos.',
  refs:[planReference,pinaReference]};
