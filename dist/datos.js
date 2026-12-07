const sources = {
  ortho:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=889463272946',
  terrain:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=702825346621',
  photoLabel:'INEGI · F14D75c2 · 1 m · 2006'
};
const sites = [
  {name:'Pirámide de los Nichos', type:'Pirámide', center:[367,481],
    shapes:[], measured:measuredRectangle(365.5,481,36,36,10.5), dimensions:'Base 36 × 36 m · altura de referencia 18 m · siete cuerpos', refs:[['Registro de fachadas y nichos · CNCPC–INAH','https://revistas.inah.gob.mx/index.php/cr/article/view/12175'],pinaReference,['Altura de referencia · Secretaría de Cultura','https://www.gob.mx/cultura/prensa/se-inaugura-la-version-15-de-cumbre-tajin']],
    info:'El Edificio 1 domina la plaza del conjunto de los Nichos. Sus cuerpos escalonados se distinguen por los nichos bajo cornisas voladas. La escalinata oriental de 10 m lleva dos alfardas con grecas. La maqueta usa una paleta interpretativa y simplifica el ritmo de los nichos.'},
  {name:'Plaza del Arroyo', type:'Plaza', center:[435,729],
    shapes:['417,690 445,698 463,724 457,767 412,753 404,725'],
    info:'La plaza del sector sur está rodeada por cuatro grandes basamentos. El trazo señala el espacio abierto central.'},
  courtSur,
  buildingFive,
  {name:'Tajín Chico', type:'Conjunto', center:[464,270],
    shapes:[], dimensions:'Plantas cotejadas con la ortofoto · superficies visibles de seis basamentos', components:[['Edificio A','Base publicada de 35 × 22 m y 5,5 m de altura.'],['Edificio B','Base publicada de 30 × 16 m y 5 m de altura.']], refs:[pinaReference,['Ortofoto fotogramétrica UNAM','https://www.mecate.esteticas.unam.mx/el-tajin.html'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255']],
    info:'Conjunto de edificios sobre una terraza elevada al norte de la Pirámide de los Nichos. La maqueta muestra la terraza, patios y edificios por separado. Los muros secundarios discontinuos tienen trazado aproximado.'},
  {name:'Edificio de las Pinturas', type:'Edificio', center:[474,317],
    shapes:[], measured:measuredRectangle(474,317,20,12.5,-53), dimensions:'Basamento de 20 × 12,5 m · alzado aproximado', refs:[['Ficha arquitectónica INAH','https://tajinedificioi.inah.gob.mx/index.php?a=edificio&c=publico&id=NA%3D%3D']],
    info:'El Edificio I de Tajín Chico conserva pintura mural. Su posición se contrastó con el plano de conservación y la ortofoto de la UNAM.'},
  {name:'Conjunto de las Columnas', type:'Conjunto', center:[345,170],
    shapes:[], dimensions:'Planta a partir del levantamiento 1:1 000 · alturas relativas estimadas de las curvas', components:[['Edificio 42','Huella del montículo aprox. 63 × 42 m · desnivel modelado aprox. 10 m.'],['Edificio 40','Huella aprox. 29 × 17 m · desnivel modelado aprox. 2 m.'],['Edificio 41','Huella del montículo aprox. 43 × 42 m · desnivel modelado aprox. 9 m.']], refs:[['Levantamiento 2019 · figura 1','https://www.scielo.org.mx/pdf/aa/v57n1/2448-6221-aa-57-01-9.pdf#page=2']],
    info:'Conjunto de la parte alta del sitio que incluye el edificio asociado al gobernante Trece Conejo. Se representan la plaza y los edificios 40, 41 y 42 con el levantamiento de 2019. Los dos cerros arquitectónicos se perfilan por curvas, sin añadir pisos.'},
  courtNorte,
  ...studiedCourts,
  {name:'Gran Xicalcoliuhqui', type:'Conjunto', center:[663,294],
    shapes:[], dimensions:'Tramo recto modelado de unos 114 m · muro completo de unos 360 m según la monografía', refs:[pinaReference,['Descripción de Lugares INAH','https://lugares.inah.gob.mx/es/node/4343'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255']],
    info:'La Gran Greca es un recinto de muro escalonado. El tramo recto tiene apoyo fotogramétrico. Los restantes tramos del muro en greca se muestran con huella aproximada según el plano de conservación.'},
  ...buildingSites.filter(site=>site!==buildingFive)
];

