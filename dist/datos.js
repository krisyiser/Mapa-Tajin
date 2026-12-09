const sources = {
  ortho:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=889463272946',
  terrain:'https://www.inegi.org.mx/app/biblioteca/ficha.html?upc=702825346621',
  photoLabel:'INEGI · F14D75c2 · 1 m · 2006'
};
const visitorPlan=['Plano superior del Museo de Sitio · INAH','https://lugares.inah.gob.mx/sites/default/files/museos/museo_sitio_tajin_ver.pdf'];
const routePlan=['Plano del acceso turístico · INAH','https://historico.inah.gob.mx/images/zonas_arqueologicas/veracruz/tajin/20220408_plano_digital_tajin.pdf'];
const arrivalSketch=['Croquis de llegada, estacionamiento y sanitarios · INAH','https://lugares.inah.gob.mx/sites/default/files/zonasf/193_tajin.pdf'];
const accessSites=[
  {name:'Estacionamiento',type:'Servicios',center:[437,1178],shapes:[],measured:parkingArea,access:'parking',locationOnly:true,
    refs:[arrivalSketch,orthoReference]},
  {name:'Museo de Sitio',type:'Servicios',center:[418,1071],shapes:[],measured:visitorCampus.roofs.find(roof=>roof.service==='museum').poly,access:'museum',visitStatus:'Cerrado temporalmente',
    refs:[visitorPlan,arrivalSketch,orthoReference,
      ['Estado de apertura del museo · Sistema de Información Cultural','https://sic.cultura.gob.mx/ficha.php?table=museo&table_id=601'],
      ['Trabajos de rehabilitación del Museo de Sitio · INAH','https://www.inah.gob.mx/boletines/reabriran-los-museos-de-sitio-de-el-tajin-y-fuerte-de-san-juan-de-ulua-en-veracruz-con-inversion-de-6-5-millones'],
      ['Salas y colección arqueológica · INAH','https://lugares.inah.gob.mx/es/node/4512'],
      ['Autoría del Museo de Sitio · INAH','https://www.inah.gob.mx/museos/256-museo-de-sitio-de-el-tajin'],
      ['Plantas y cortes del conjunto · Biblioteca UNAM','https://tesiunamdocumentos.dgb.unam.mx/ptd2009/mayo/0643651/0643651.pdf#page=38']]},
  {name:'Baños',type:'Servicios',center:[372,1091],shapes:[],measured:visitorCampus.roofs.find(roof=>roof.service==='restrooms').poly,access:'restrooms',locationOnly:true,
    refs:[visitorPlan,arrivalSketch]},
  {name:'Taquilla',type:'Servicios',center:[391,1084],shapes:[],measured:visitorCampus.booth.poly,access:'ticket',
    refs:[['Horarios, tarifas y reglamento · INAH','https://lugares.inah.gob.mx/es/node/5407'],visitorPlan,routePlan,orthoReference]},
  {name:'Puente de acceso',type:'Acceso',center:[443,853.5],shapes:[],measured:bridgeFootprint,access:'bridge',
    refs:[routePlan,['Recorrido y puente hacia la Plaza del Arroyo · Anales de Antropología, UNAM','https://repositorio.unam.mx/contenidos/38341'],orthoReference]}
];
const surveyPlans=[
  arrivalSketch,
  ['Levantamiento Krotser e INAH, figura 1','https://www.latinamericanstudies.org/tajin/el-tajin.pdf#page=2'],
  planReference,liraReference,orthoReference,mecateReference
];
const surveySites=[
  {name:'Vestigios del poniente',center:[321,573],
    components:[
      ['Plataforma junto al Edificio 11','En la ortofoto de 2023 se distingue una franja paralela al edificio. Se dibuja como un relieve bajo. El contorno, la altura y su relación con el Edificio 11 son aproximados.'],
      ['Edificio 9 y otros restos','Se indican la huella entre los edificios 10 y 7–8, la terraza detrás del sector y dos huellas menores cerca del Edificio 21 y de la cancha 34–35. Sus límites y alturas quedan por confirmar.']
    ]},
  {name:'Basamentos al oriente del Arroyo',center:[619,650],
    components:[
      ['Edificios 82 y 83','El plano general numera dos basamentos paralelos. Se alinearon con los edificios 16 a 20, 26 y 27 del sector. El bosque cubre esta franja en la ortofoto.'],
      ['Huellas menores','Los planos también dibujan cinco formas menores en esta zona. Sus límites proceden del plano y su posición es orientativa.']
    ]},
  {name:'Vestigios alrededor de la Gran Greca',center:[607,413],
    components:[
      ['Edificio 33 y huella menor','Los planos ubican un basamento alargado fuera de la Gran Greca y una huella menor hacia Tajín Chico. Se dibujan con límites orientativos.'],
      ['Basamentos y terraza al norte','Los trazos siguen los relieves del levantamiento y su disposición en el croquis. La correspondencia individual con las numeraciones 30, 31 y 31 bis queda por confirmar.']
    ]}
].map(site=>({...site,type:'Conjunto',shapes:[],detailOnly:true,refs:surveyPlans}));

const sites = [
  ...accessSites,
  {name:'Pirámide de los Nichos', type:'Pirámide', center:[367,481],
    shapes:[], measured:measuredRectangle(365.5,481,36,36,10.5), dimensions:'Base 36 × 36 m · altura de referencia 18 m · siete cuerpos', refs:[inahPanorama('025','Lajas expuestas de la plaza · INAH'),['Registro fotográfico y planta de nichos, figs. 4 y 6 · CNCPC–INAH','https://revistas.inah.gob.mx/index.php/cr/article/download/12175/12960/23954#page=6'],['Registro de fachadas y nichos · CNCPC–INAH','https://revistas.inah.gob.mx/index.php/cr/article/view/12175'],['Fachada, fotografía de Benjamin Blaisot · INAH','https://lugares.inah.gob.mx/sites/default/files/zonas/Foto_del_edificio_de_los_Nichos_con_el_cerro_como_Eje_Foto_de_Benjamin_Blaisot.jpg'],['Descripción de la escalinata oriental · INAH','https://lugares.inah.gob.mx/es/node/6134'],pinaReference,['Los nichos y el ciclo solar · INAH','https://www.inah.gob.mx/foto-del-dia/el-tajin-memoria-solar'],['Altura de referencia · Secretaría de Cultura','https://www.gob.mx/cultura/prensa/se-inaugura-la-version-15-de-cumbre-tajin']],
    info:'El Edificio 1 domina la plaza del conjunto de los Nichos. Sus cuerpos escalonados se distinguen por los nichos bajo cornisas voladas. La escalinata oriental de 10 m lleva dos alfardas con grecas. Los nichos tienen jambas y fondo modelados. Su profundidad, número por hilera y las dimensiones finas de los peldaños y alfardas son aproximados. La paleta es interpretativa.'},
  {name:'Plaza del Arroyo', type:'Plaza', center:[435,729],
    shapes:['401,678 466,680 476,741 463,762 399,756 391,720'],
    dimensions:'Plaza abierta · acabado del suelo ilustrativo',
    refs:[inahPanorama('013','Césped y lajas de la plaza · INAH'),arroyoReference,['Complejo del Arroyo · INAH','https://lugares.inah.gob.mx/es/node/4343'],liraReference],
    info:'La plaza del sector sur está rodeada por cuatro grandes basamentos. El espacio abierto reúne las fachadas de los edificios 16, 18, 19 y 20. Los senderos desembocan en la plaza y las pequeñas manchas de piedra evocan el piso enlajado que se conserva parcialmente.'},
  courtSur,
  buildingFive,
  {name:'Tajín Chico', type:'Conjunto', center:[464,270],
    shapes:[], dimensions:'Medidas publicadas para A, B y C · paleta interpretativa',
    components:[
      ['Edificio A','Recinto superior de 19,5 × 8,2 m según la planta publicada. Se separan los arranques conservados de los tramos aproximados de las ampliaciones.'],
      ['Edificio B','Basamento de 30 × 16 m y 5 m de alto. Recinto alargado de unos 9 m de largo descrito en la monografía. La distribución fina y las alturas de los muros son aproximadas.'],
      ['Edificio C','Frente de 28 m y basamento de 4,8 m de alto. Dos cuerpos con grecas y cornisas. Se dibuja un recinto alto abierto a partir de las huellas visibles. El ancho del basamento y el cierre del recinto son aproximados.'],
      ['Edificio I','Basamento de 20 × 12,5 m. Banquetas y tramos transversales cotejados con la planta del INAH. Las alturas son aproximadas.'],
      ['Plazoletas','Espacio abierto entre A, B y C y una plaza menor hacia el Edificio I. El límite de la segunda se dibuja con línea discontinua.'],
      ['Basamentos menores','Huellas y alzados aproximados, indicados con borde discontinuo. La piedra visible junto al Edificio B orienta el retorno de su terraza.']
    ], refs:[inahPanorama('039','Camino, taludes y escalones de la terraza · INAH'),pinaReference,liraReference,['Complejo de Tajín Chico · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2274'],['Conservación de los relieves del Edificio A · INAH','https://conservacion.inah.gob.mx/pdf/publicaciones/pub_ant/pub_ant%2871791%29-1669.pdf#page=58'],['Grecas del Edificio C · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2265'],['Ortofoto fotogramétrica UNAM','https://www.mecate.esteticas.unam.mx/el-tajin.html'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255']],
    info:'Conjunto de edificios sobre una terraza elevada al norte de la Pirámide de los Nichos. A, B y C conservan perfiles distintos en torno a los patios. Las líneas discontinuas indican recintos y muros de alzado aproximado.'},
  {name:'Edificio de las Pinturas', type:'Edificio', center:[480,316],
    shapes:[], measured:measuredRectangle(480,316,20,12.5,-53), dimensions:'Basamento de 20 × 12,5 m · alzado aproximado', refs:[['Planta de los cambios y muros del Edificio I · INAH','https://tajinedificioi.inah.gob.mx/img/multimedia_etapas/1752247651.JPG'],['Planta de la etapa antigua · INAH','https://tajinedificioi.inah.gob.mx/img/multimedia_etapas/1752247579.JPG'],['Técnica pictórica en El Tajín · INAH','https://revistas.inah.gob.mx/index.php/cr/article/download/12560/13686/25075'],['Ficha arquitectónica INAH','https://tajinedificioi.inah.gob.mx/index.php?a=edificio&c=publico&id=NA%3D%3D']],
    info:'El Edificio I de Tajín Chico conserva pintura mural. Su posición se contrastó con el plano de conservación y la ortofoto de la UNAM.'},
  {name:'Conjunto de las Columnas', type:'Conjunto', center:[345,170],
    shapes:[], dimensions:'Plantas del levantamiento 1:1 000 · alzados aproximados',
    components:[
      ['Edificio 42','Huella aproximada de 63 × 42 m y desnivel conservado modelado de 9,5 m. Se distingue el pórtico del recinto superior. La huella de este último se dibuja discontinua porque su cierre y alzado son aproximados.'],
      ['Edificio 40','Huella aproximada de 29 × 17 m y desnivel conservado modelado de 2,4 m. La galería de cuartos está documentada por excavación. Sus divisiones se indican con trazos aproximados en planta.'],
      ['Edificio 41','Huella aproximada de 43 × 42 m y desnivel conservado modelado de 8,5 m. Los dos templos documentados se representan mediante huellas discontinuas. Su separación exacta y el alzado siguen por confirmar.'],
      ['Terraza occidental','El levantamiento de 2019 muestra un relieve menor dentro de la terraza. Su contorno se señala en planta. La forma del basamento y su identificación quedan por confirmar.']
    ], refs:[['Levantamiento 2019 · Pascual, Barba y Cerritos','https://www.scielo.org.mx/pdf/aa/v57n1/2448-6221-aa-57-01-9.pdf#page=2'],['Pascual Soto · El Conjunto Palaciego, capítulo 7','https://www.academia.edu/119559230'],pinaReference],
    info:'Conjunto de la parte alta del sitio que incluye el edificio asociado al gobernante Trece Conejo. La plaza deja un paso estrecho entre el Edificio 40 y el 42. Se distinguen la galería del 40, las huellas de los templos del 41 y el pórtico del 42. Los contornos discontinuos señalan alzados aproximados, incluidos los muros del recinto.'},
  {name:'Terrazas al norte de los Nichos',type:'Conjunto',center:[424,397],shapes:[],detailOnly:true,
    components:[
      ['Muro y escuadra','El INAH documenta el muro de contención que separa la parte baja de Tajín Chico. La maqueta sigue la piedra expuesta junto a la Pirámide y el giro al norte de la cancha. Los anchos y perfiles son aproximados.'],
      ['Basamentos y plataformas','Se incorporaron el basamento occidental, los restos bajos detrás del Edificio 4, una plataforma intermedia y el cuerpo alargado junto al Edificio I. Sus alturas y su identificación individual siguen por confirmar.'],
      ['Escalinatas','El recorrido muestra cambios de nivel y escaleras en este sector. Los tramos dibujados tienen posición, alzado y peldaños orientativos.'],
      ['Huellas del plano','Los candidatos S, T y U y la prolongación lateral bajo vegetación se señalan con líneas discontinuas.']
    ],
    refs:[planReference,liraReference,orthoReference,mecateReference,pinaReference,
      ['Muro de contención que separa Tajín Chico · INAH','https://lugares.inah.gob.mx/es/node/6134'],
      inahPanorama('027','Terrazas y pasos del núcleo norte · INAH'),
      inahPanorama('039','Escalinatas y taludes hacia Tajín Chico · INAH'),
      inahPanorama('040','Plataformas y piedra expuesta · INAH')]},
  courtNorte,
  ...studiedCourts,
  {name:'Gran Xicalcoliuhqui', type:'Conjunto', center:[663,294],
    shapes:[], dimensions:'Recinto de alrededor de 1 ha según INAH · muro de unos 360 m según Piña Chan y Castillo Peña',
    componentLabel:'Proporciones y evidencia',
    components:[
      ['Tramo recto · unos 114 m','Huella alineada con la ortofoto y la fotogrametría. El modelo usa un desnivel visible de alrededor de 1 m. El talud, el tablero con nichos y la cornisa del sector sureste se dibujan de forma esquemática.'],
      ['Giros y retornos','Trazado ajustado al plano CNCPC–INAH. El ancho y la altura de los tramos discontinuos son aproximados.'],
      ['Patios y basamentos','Los límites deducidos de los espacios abiertos y de los basamentos se dibujan en planta. La vegetación dificulta verificar los cierres y las alturas.'],
      ['Canchas','El INAH documenta dos. El primer par de flancos se dibuja con volumen bajo esquemático. El segundo queda con huellas discontinuas y su identificación es provisional.']
    ], refs:[inahPanorama('036','Escalinata y vano adintelado · INAH'),...grecaTrailReferences,pinaReference,['Ficha de la Gran Xicalcoliuhqui · INAH','https://lugares.inah.gob.mx/es/pagina-de-elemento/2264'],['Croquis oficial · INAH','https://lugares.inah.gob.mx/sites/default/files/zonasf/193_tajin.pdf'],['Plano CNCPC–INAH','https://www.proyectopatrimonio.info/wp-content/uploads/2020/09/15.-Revista-Conservacion_y_Restauracion_13-14_se.pdf#page=255'],mecateReference],
    info:'El muro gira en ángulos hasta dibujar una greca. La maqueta distingue el tramo recto con apoyo fotogramétrico, los retornos, los patios y los basamentos bajos. El borde discontinuo señala las partes aproximadas. La unión de los tramos en los giros se representa de forma esquemática.'},
  ...centralRemains,
  ...surveySites,
  ...buildingSites.filter(site=>site!==buildingFive)
];

