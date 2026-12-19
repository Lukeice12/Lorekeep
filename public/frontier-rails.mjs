// Stations are enterable addresses in their host settlements. Each run of
// adjacent stops is one surveyed track, shared by the atlas and timetable.
export const frontierLines = [
  {id:'divide',name:'Great Divide Railway',color:'#9dd4e9',
    stops:['elk-crossing','northstar','frostvein','pinehook','calico-ford','sunspur']},
  {id:'prairie',name:'Prairie & Gulf',color:'#f4cc76',
    stops:['northstar','calico-ford','high-lariat','jackrabbit','reedbank','port-mercy']},
  {id:'cinder',name:'Cinder Valley Line',color:'#eb9877',
    stops:['pinehook','cinder-bluff','jackrabbit']},
  {id:'summit',name:'Summit & Eastern',color:'#ddd5aa',
    stops:['apricot-bend','aurelia','silver-crown','wolf-bell','flintlock']},
  {id:'ore',name:'Copper Range Railroad',color:'#e4a577',
    stops:['flintlock','tin-cup','kiln-pass','copperhead','dusthaven']},
  {id:'cypress',name:'Cypress Southern',color:'#98d6b7',
    stops:['dusthaven','mossbank','cypress-landing']},
  {id:'orchard',name:'Rosemere Orchard Line',color:'#f2b1c6',
    stops:['briarvale','bellflower','petalwharf']},
];
export const frontierServices = slug => frontierLines.filter(line => line.stops.includes(slug));
