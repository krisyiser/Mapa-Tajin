'use strict';
// Relative heights and envelope ratios from the Mecate sample, with separately documented values.
// Bands are at 25%, 50%, 75% and 90% of the visible rise, not construction joints.
const elevationProfiles={
  "2":{"rise":3.75,"sample":4.8,"coverage":0.96,"published":3.75,"bodies":2,"documentedRise":true},
  "3":{"rise":10.5,"sample":10.2,"coverage":0.98,"bodies":7,"bands":[[0.78,0.76],[0.68,0.66],[0.56,0.54],[0.52,0.42]]},
  "4":{"rise":9,"sample":8.8,"coverage":0.42,"bodies":2,"limited":true},
  "5":{"rise":12,"sample":9.4,"coverage":0.93,"bodies":3},
  "6":{"rise":9.5,"sample":8.3,"coverage":0.94,"published":9.5,"bodies":5,"documentedRise":true,"bands":[[0.73,0.75],[0.61,0.63],[0.45,0.44],[0.35,0.29]]},
  "10":{"rise":4.6,"sample":4.6,"coverage":0.98,"bands":[[0.69,0.66],[0.61,0.51],[0.55,0.42],[0.5,0.34]]},
  "11":{"rise":3.7,"sample":3.7,"coverage":0.74,"bands":[[0.79,0.55],[0.74,0.47],[0.67,0.37],[0.53,0.33]]},
  "12":{"rise":7,"sample":7.0,"coverage":1.0,"bodies":2,"bands":[[0.7,0.77],[0.48,0.53],[0.38,0.4],[0.35,0.31]]},
  "13":{"rise":3.4,"sample":3.4,"coverage":0.92,"bands":[[0.84,0.73],[0.76,0.54],[0.68,0.4],[0.57,0.32]]},
  "14":{"rise":3.1,"sample":3.1,"coverage":0.95,"bands":[[0.75,0.86],[0.72,0.65],[0.63,0.38],[0.57,0.32]]},
  "15":{"rise":7.5,"sample":7.5,"coverage":0.87,"bodies":2,"bands":[[0.85,0.61],[0.74,0.48],[0.68,0.38],[0.6,0.27]]},
  "16":{"rise":11.9,"sample":11.9,"coverage":0.98,"published":18,"bodies":5,"bands":[[0.68,0.77],[0.58,0.62],[0.49,0.47],[0.41,0.4]]},
  "17":{"rise":5.3,"sample":5.3,"coverage":0.85,"bands":[[0.84,0.56],[0.8,0.48],[0.76,0.35],[0.64,0.24]]},
  "18":{"rise":11.6,"sample":11.6,"coverage":0.44,"published":25.8,"bodies":7,"limited":true,"bands":[[0.77,0.83],[0.64,0.71],[0.45,0.69],[0.32,0.65]]},
  "19":{"rise":11.7,"sample":11.7,"coverage":0.77,"published":18.75,"bodies":18,"bands":[[0.76,0.83],[0.65,0.68],[0.54,0.52],[0.47,0.42]]},
  "20":{"rise":12.2,"sample":12.2,"coverage":0.49,"published":22,"bodies":7,"limited":true,"bands":[[0.65,0.79],[0.55,0.75],[0.44,0.64],[0.33,0.59]]},
  "22":{"rise":3,"sample":8.0,"coverage":0.72,"limited":true},
  "23":{"rise":10.5,"sample":10.8,"coverage":0.95,"bands":[[0.78,0.78],[0.66,0.7],[0.53,0.51],[0.4,0.4]]},
  "24":{"rise":1.5,"sample":1.5,"coverage":0.65,"limited":true},
  "25":{"rise":1.7,"sample":1.7,"coverage":0.55,"limited":true},
  "26":{"rise":4.6,"sample":4.6,"coverage":0.58,"limited":true,"bands":[[0.8,0.81],[0.73,0.77],[0.47,0.67],[0.43,0.65]]},
  "27":{"rise":5.2,"sample":5.2,"coverage":0.81,"bands":[[0.74,0.59],[0.67,0.49],[0.59,0.33],[0.5,0.24]]}
};
const profileStops=[0,.25,.50,.75,.90,1];

function envelopeAt(bands,fraction){
  const widths=[[1,1],...bands,bands.at(-1)];
  const hi=Math.max(1,profileStops.findIndex(stop=>stop>=fraction));
  const t=(fraction-profileStops[hi-1])/(profileStops[hi]-profileStops[hi-1]);
  return widths[hi-1].map((width,axis)=>width+(widths[hi][axis]-width)*t);
}

function modelRise(site){
  return elevationProfiles[site.surface]?.rise??buildingSurfaces[site.surface]?.[7]
    ??site.model?.rise??art[site.name]?.rise??0;
}
