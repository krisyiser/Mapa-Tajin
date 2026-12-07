const sources = {
  ortho:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=889463272946',
  terrain:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=702825346621',
  photoLabel:'INEGI · F14D75c2 · 1 m · 2006'
};
const sites = [
  {name:'Pirámide de los Nichos', type:'Pirámide', center:[367,481],
    shapes:['350,462 389,469 382,505 342,499'],
    info:'El Edificio 1 domina la plaza del conjunto de los Nichos. Sus cuerpos escalonados se distinguen por las hileras de nichos.'},
  {name:'Plaza del Arroyo', type:'Plaza', center:[435,729],
    shapes:['417,690 445,698 463,724 457,767 412,753 404,725'],
    info:'La plaza del sector sur está rodeada por cuatro grandes basamentos. El trazo señala el espacio abierto central.'},
  {name:'Juego de Pelota Sur', type:'Juego de pelota', center:[395,555],
    shapes:['367,544 425,547 425,561 366,559'],
    info:'Cancha del conjunto de los Nichos, conocida por sus paneles en relieve con escenas rituales. Se indica el espacio de juego.'},
  {name:'Edificio 5', type:'Edificio', center:[392,532],
    shapes:['376,512 416,513 414,546 372,546'],
    info:'Basamento monumental junto al Juego de Pelota Sur. En este edificio se encontró la escultura conocida como Dios Tajín.'},
  {name:'Tajín Chico', type:'Conjunto', center:[464,270],
    shapes:['431,209 457,213 500,238 507,254 484,298 461,304 441,284 433,255 421,237'],
    info:'Conjunto de edificios sobre una terraza elevada al norte de la Pirámide de los Nichos. El trazo abarca el grupo visible.'},
  {name:'Edificio de las Pinturas', type:'Edificio', center:[498,374],
    shapes:['454,339 544,377 535,410 449,370'],
    info:'El Edificio I de Tajín Chico conserva pintura mural. El marcador indica una ubicación interpretativa dentro del sector de terrazas.'},
  {name:'Conjunto de las Columnas', type:'Conjunto', center:[383,153],
    shapes:[],
    info:'Conjunto de la parte alta del sitio que incluye el edificio asociado al gobernante Trece Conejo. El marcador indica el sector aproximado entre la vegetación.'},
  {name:'Juego de Pelota Norte', type:'Juego de pelota', center:[500,446],
    shapes:[],
    info:'Cancha del sector central, entre las terrazas de Tajín Chico y el conjunto de los Nichos. Ubicación aproximada según el plano de referencia.'},
  {name:'Gran Xicalcoliuhqui', type:'Conjunto', center:[660,347],
    shapes:['648,359 720,269 698,251 701,248 727,268 651,363'],
    info:'La Gran Greca es un recinto de muro escalonado. El trazo resalta un tramo visible; el marcador orienta dentro del sector.'}
];

