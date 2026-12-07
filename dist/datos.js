const sources = {
  ortho:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=889463272946',
  terrain:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=702825346621',
  photoLabel:'INEGI · F14D75c2 · 1 m · 2006'
};
const sites = [
  {name:'Pirámide de los Nichos', type:'Pirámide', center:[367,481],
    shapes:[], measured:measuredRectangle(365.5,481,36,36,10.5), dimensions:'Base 36 × 36 m · altura de referencia 18 m · siete cuerpos', refs:[['Registro CNCPC–INAH','https://revistas.inah.gob.mx/index.php/cr/article/download/12175/12960/23954#page=2'],['Altura de referencia · Secretaría de Cultura','https://www.gob.mx/cultura/prensa/se-inaugura-la-version-15-de-cumbre-tajin']],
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
    shapes:[], dimensions:'Plantas ajustadas a la ortofoto · alzados aproximados', refs:[['Ortofoto fotogramétrica UNAM','https://www.mecate.esteticas.unam.mx/el-tajin.html'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255']],
    info:'Conjunto de edificios sobre una terraza elevada al norte de la Pirámide de los Nichos. La maqueta muestra la terraza, patios y edificios por separado.'},
  {name:'Edificio de las Pinturas', type:'Edificio', center:[474,317],
    shapes:[], measured:measuredRectangle(474,317,20,12.5,-53), dimensions:'Basamento de 20 × 12,5 m · alzado aproximado', refs:[['Ficha arquitectónica INAH','https://tajinedificioi.inah.gob.mx/index.php?a=edificio&c=publico&id=NA%3D%3D']],
    info:'El Edificio I de Tajín Chico conserva pintura mural. Su posición se contrastó con el plano de conservación y la ortofoto de la UNAM.'},
  {name:'Conjunto de las Columnas', type:'Conjunto', center:[345,170],
    shapes:[], dimensions:'Planta a partir del levantamiento 1:1 000 · alturas relativas estimadas de las curvas', refs:[['Levantamiento 2019 · figura 1','https://www.scielo.org.mx/pdf/aa/v57n1/2448-6221-aa-57-01-9.pdf#page=2']],
    info:'Conjunto de la parte alta del sitio que incluye el edificio asociado al gobernante Trece Conejo. Se representan la plaza, los edificios 40, 41 y 42 y los arranques de muros que delimitan la terraza.'},
  {name:'Juego de Pelota Norte', type:'Juego de pelota', center:[500,446],
    shapes:[],
    info:'Cancha del sector central, entre las terrazas de Tajín Chico y el conjunto de los Nichos. Ubicación aproximada según el plano de referencia.'},
  {name:'Gran Xicalcoliuhqui', type:'Conjunto', center:[663,294],
    shapes:[], dimensions:'Tramo principal visible anclado a la ortofoto · resto de la planta interpretado', refs:[['Descripción de Lugares INAH','https://lugares.inah.gob.mx/es/node/4343'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255']],
    info:'La Gran Greca es un recinto de muro escalonado. Se distinguen el muro en greca, el recinto y las huellas interiores que aparecen en el plano de conservación.'}
];

