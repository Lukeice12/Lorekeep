// The symbol prefixes are resolved in furnish. $ is the local culture, @ the
// city, and % the trade. A feature uses the individual address's focal object.
export function furnishHall(use,{put,items,feature,w,h,setting,trade}) {
  const x=w/2-1.1,y=h/2-1.15;
  const seat=(u,v,a=0)=>put('$chair',u,v,a);
  const bench=(u,v,a=0)=>put('$bench',u,v,a);
  const placeSetting=(u,v,dish='feast')=>{
    items(['$table',u,v],[dish,u,v,0,.9],['$vessel',u-1.07,v,0,.74],['$vessel',u+1.07,v,0,.74]);
    bench(u,v-1.65);bench(u,v+1.65,180);
  };
  const tea=(u,v,dish='tea-service')=>{
    items(['round-table',u,v,0,.96],[dish,u,v,-13,.92],['$vessel',u+.59,v+.61,14,.62]);
    seat(u-1.72,v,90);seat(u+1.72,v,-90);
  };
  const desk=(u,v,paper='book',a=0)=>{
    put('$desk',u,v,a);put(paper,u-.28,v,a-7,.85);put('quill',u+.77,v,a,.77);
    seat(u,v+(a?-1.42:1.42),a?0:180);
  };
  const shelf=(u,v,a=0)=>put('%display',u,v,a);
  const stall=(u,v,a=0)=>{
    put('market-stall',u,v,a);put('%wares',u,v+.25,a);put('field-coins',u+.95,v+.39,17,.59);
  };
  const lamps=(u,v,id='$lantern')=>{put(id,-u,v);put(id,u,v);};
  const runner=(v,scale=1)=>put('runner',0,v,0,scale);
  const row=(id,u,v,n,dx,dy,a=0,s=1)=>{
    for(let i=0;i<n;i++)put(id,u+i*dx,v+i*dy,a,s);
  };

  switch(use){
    case 'tickets':
      // Twin ticket counters and two facing banks of waiting benches.
      put('@roundel',0,1.3,0,1.75);
      for(const side of [-1,1]){
        const u=side*4.9;
        put('$bar',u,-3.9);put('letters',u,-3.85);put('$lantern',u+1.8,-3.9);
        seat(u,-5.55);bench(u,1.25,90);bench(u,4.27,90);
        items(['luggage',side*7.8,4.81],['travel-pack',side*7.6,3.37]);
      }
      feature(0,-2.25,2.4);
      items(['%sign',-7.5,-5.42],['transit-station-time',7.54,-5.5],['field-receipt',2.92,-3.98]);
      break;
    case 'exchange':
      put('dance-floor',0,-1.7,45,1.4);feature(0,-1.7,4.65);
      items(['transit-conveyor',-4.77,-4.76],['transit-loaded-belt',-4.77,-1.84],
        ['transit-crane',5.38,-3.91,0,.89],['transit-parcel',5.4,-1.35],['transit-rope',7.48,-4.71]);
      row('transit-cargo',-7.55,-4.68,3,0,1.74);
      desk(4.93,3.48,'transit-manifest');desk(-4.93,3.48,'letters');
      lamps(7.6,4.16,'glow-tin');runner(4.13);
      break;
    case 'bank':
      runner(2,1.55);
      items(['@office',0,-2.42,0,1.45],['@seat',0,-4.58],['field-orders',-.75,-2.4],['scales',.9,-2.35],
        ['depth-guild-lock',-6.42,5],['depth-purse',-4.25,4.78],['field-coins',4.42,4,0,1.26]);
      for(const side of [-1,1]){
        const u=side*5.13;
        put('safe-deposit',u,-5.65,0,1.16);put('safe-deposit',u,-3.81,0,1.16);
        put('judges-bench',u,.34,90);seat(u+side*1.65,.34,side*90);
        put('coins',u,1.36);put('book',u,-.52,90);put('glow-crypt',side*2.35,-4.43,0,.81);
      }
      feature(6.32,4.83,2.32);
      break;
    case 'auction':
      put('court-carpet',0,2.53,0,1.77);put('velvet-dais',0,-3.7,0,1.72);
      put('side-table',0,-3.65,0,1.46);feature(0,-3.65,1.56);
      for(const side of [-1,1]){
        const u=side*4.18;
        items(['$screen',side*5.43,-5.75],['%display',side*5.43,-3.91],['@standard',side*7.91,-4.81],
          ['build-acanthus',side*2.94,-4.32],['glow-votive',side*2.94,-4.32]);
        for(const v of [.33,2.46,4.6])put('pew',u,v,0,1.12);
      }
      lamps(x,5.25,'glow-crown');
      break;
    case 'showroom':
      put('round-rug',0,-.8,0,1.8);put('card-table',0,-.8,0,1.48);feature(0,-.8,2.43);
      for(const side of [-1,1]){
        const u=side*4.32;
        shelf(u,-y);shelf(u,-y+1.77);shelf(side*x,-3.81,90);
        put('$centerpiece',side*2.27,-5.4,0,.77);
        put('side-table',u,1.44,0,1.34);put('%wares',u,1.44,13,1.12);
      }
      desk(-4.28,4.52,'field-receipt',180);
      items(['sofa',4.83,5.45,180],['tea-table',4.83,3.85],['ivory-chips',4.99,3.85]);
      lamps(x,4.78,'glow-fringe');
      break;
    case 'market':
      runner(0,1.76);
      for(const side of [-1,1]){
        stall(side*3.93,-3.33);stall(side*3.93,1.48);
        shelf(side*3.93,-y);put('glow-tin',side*6.49,-4.48);
        row('transit-barrel',side*6.6,2.42,3,0,1.35);
      }
      feature(3.88,4.94,3.43);
      items(['%work',-3.98,4.88],['scales',-4.19,4.85],['field-receipt',-3.15,5,11,.59]);
      if(trade==='fishmonger'){
        put('glow-fish',0,-2.6,0,1.05);row('transit-fish',-6.31,-2.67,2,0,1.44,0,.83);
      }else if(trade==='exotic')row('transit-spices',-6.37,-2.48,2,0,1.54,0,.88);
      else row('basket',-6.61,-2.51,2,0,1.37);
      break;
    case 'atelier':
      put('$rug',-3.42,-.49,90,1.63);
      items(['%work',-4.15,-1.07,0,1.24],['%wares',-4.14,-1.1],['$stool',-4.11,.57],
        ['field-receipt',-5.13,-1.13,13,.61],['$bar',3.91,2.64,90],['$vessel',3.98,4.17],
        ['%wares',3.94,2.33,-13],['$stool',2.44,1.87],['$stool',2.44,3.62],
        ['$shelf',-4.43,-y],['%display',4.53,-y],['$shelf',x,3.41,90],
        ['glow-tin',-6.26,-1.24],['glow-tin',6.36,-4.37]);
      feature(3.78,-2.41,3.38);
      if(trade==='jeweller'){
        items(['anvil',-4.31,-3.86],['glow-smith',-4.49,4.21,0,.85],['field-hammer',-3.94,-3.92]);
      }else if(trade==='furniture'){
        items(['sawhorse',-4.31,-3.75],['workbench',-4.53,4.25],['field-splinters',-4.68,5.78]);
      }else{
        items(['silk-bolts',-4.42,-3.73],['loom',-3.37,4.15],['spinning-wheel',-5.84,4.35],['basket',-5.83,2.72]);
      }
      break;
    case 'ropewalk':
      items(['runner',0,-1.48,90,1.98],['transit-rope',-4.4,-3.63],['transit-rope',4.4,-3.63],
        ['transit-net',-7.17,-3.89],['transit-anchor',7.07,-3.92],['transit-bollard',-7.11,1.58],
        ['transit-bollard',7.11,1.58],['%work',4.6,4.42],['%wares',4.6,4.41],['glow-mine',6.66,4.33]);
      feature(0,-1.47,3.91);
      row('rope-coil',-7.04,4.49,3,1.66,0);row('transit-rope',-5.42,-1.45,2,1.73,0);
      row('transit-rope',3.69,-1.45,2,1.73,0);lamps(8.7,4.7,'glow-bridge');
      break;
    case 'foundry':
      put('grate',0,-.81,0,2.8);feature(0,-.81,3.9);
      items(['glow-smith',-4.89,-4.86],['bellows',-2.6,-4.92],['anvil',-4.54,-2.39],
        ['field-hammer',-4.54,-2.44,-17,.75],['transit-press',4.91,-4.6],
        ['transit-ore',3.73,-1.64],['transit-ore',5.92,-1.48],['transit-mould',-4.81,2.66],
        ['transit-crucible',-4.81,5.47],['transit-weapons-bench',4.45,3.51],
        ['transit-panel',6.97,3.38,0,.85],['glow-coal',4.41,5.89]);
      row('transit-twin-lines',-1.95,-5.75,3,2,0,0,.81);
      break;
    case 'mill':
      feature(-3.92,-1.96,4.55);put('transit-gears',-5.71,-5.74,0,.8);
      items(['build-timber-pier',2.09,-4.83],['build-timber-pier',6.26,-4.83],['%work',4.19,-4.78],
        ['%wares',4.19,-4.74],['$stool',4.23,-3.24],['transit-conveyor',4.14,-.27],
        ['transit-loaded-belt',4.14,2.52],['glow-tin',6.78,2.14],['glow-mine',-6.8,4.9]);
      if(setting==='purlpurn'){
        row('cask-rack',-4.2,2.03,2,0,1.96);row('barrel',3.65,5,3,1.31,0);
      }else if(setting==='ahenia'){
        row('field-grain-sacks',-5.43,2.69,2,2.65,0);row('sack',-5.72,4.95,4,1.2,0);
        put('grindstone',4.24,5.19);
      }else{
        items(['transit-saw',-5.26,3.19],['transit-iron-box',-2.71,2.89],
          ['transit-iron-box',-2.71,4.75],['sawhorse',4.1,5.03]);
      }
      break;
    case 'clockmaker':
      put('mosaic',0,-.89,0,1.66);feature(0,-.89,4.43);
      for(const side of [-1,1]){
        const u=side*4.7;
        items(['%work',u,3.32],['%wares',u,3.32],['$stool',u,4.72],['glow-tin',side*6.51,3.34],
          ['build-clock-column',side*2.63,-4.92],['$shelf',side*4.86,-y]);
      }
      items(['depth-escapement',-4.98,-3.4,0,.91],['transit-gears',4.92,-3.48],
        ['depth-pendulum',-4.78,-.59],['depth-chimes',4.88,-.74,0,1.3]);
      lamps(2.54,5.87,'glow-finger');
      break;
    case 'laboratory':
      put('magic-circle',0,-1.34,0,1.27);feature(0,-1.34,3.02);
      items(['depth-experiment',-4.71,-4.19],['depth-reagents',-4.31,-2.06],['depth-specimen',4.42,-4.28],
        ['depth-instruments',4.36,-1.65],['depth-centrifuge',-5.71,2.14],['glow-elixir',-3.1,2.19],
        ['alchemy',-4.44,4.9],['herbs',-4.39,4.79],['%work',4.39,4.32,0,1.32],
        ['%wares',4.3,4.19],['$stool',4.37,2.55],['glow-bottle',5.47,4.31,0,.74]);
      lamps(2.27,-5.24,'glow-veil');
      break;

    case 'library':
      put('court-carpet',0,1.3,0,1.91);feature(0,-2.36,3.54);
      for(const side of [-1,1]){
        const u=side*4.8;
        row('bookshelf',u,-y,3,0,1.63);
        desk(u,1.38,setting==='graindonedain'?'scroll':'book-stack');
        desk(u,5.46,'book');
        put('glow-scroll',side*6.66,1.27,0,.81);
        put('glow-finger',side*6.66,5.34);
      }
      break;
    case 'maps':
      put('@roundel',0,-1.34,0,1.76);feature(0,-1.34,4.14);
      items(['field-treasure-map',0,-1.34,11,.95],['quill',1.33,-1.21],
        ['easel',-4.81,-3.83,-23,1.27],['easel',4.78,-3.92,31,1.27],
        ['globe',4.91,-1.53,0,1.4],['field-scrolls',-4.57,-1.52,7],
        ['%display',-4.85,-y],['%display',4.83,-y]);
      desk(-4.3,4.42,'field-orders',180);desk(4.3,4.42,'scroll',180);
      lamps(6.48,4.68,'glow-scroll');runner(4.55,.76);
      break;
    case 'orrery':
      put('magic-circle',0,-.8,0,1.89);feature(0,-.8,4.92);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        put('glow-wish',3.61*Math.cos(a),-.8+3.61*Math.sin(a),0,.68);
      }
      for(const side of [-1,1]){
        put('telescope',side*5.61,-5.45,side*27,1.56);
        put('astrolabe',side*5.63,-1.72,0,1.37);
        put('chart-table',side*5.04,4.52,0,1.13);
        put('field-scrolls',side*5.04,4.52,side*17,.78);
        seat(side*5.04,6.32,180);
      }
      break;
    case 'lecture':
      put('velvet-dais',0,-3.94,0,1.44);feature(0,-3.95,3.34);
      for(const side of [-1,1]){
        for(const v of [.17,3.2,6.21])for(const u of [3.06,5.96]){
          put('school-desk',side*u,v);
          put('$stool',side*u,v+1.24);
          if(u<5)put('book',side*u,v,-7,.88);
        }
        put('build-star-pillar',side*4.53,-3.96);
        put('glow-orbits',side*6.79,-5.26,0,.91);
      }
      break;
    case 'recital':
      put('velvet-dais',0,-3.45,0,1.88);
      feature(0,-3.69,3.47);
      items(['harp',-3.39,-3.69,7,1.15],['drums',3.47,-3.67,-4,1.1],
        ['%display',-6.49,-5.54],['%display',6.49,-5.54]);
      put('court-carpet',0,3.42,0,1.33);
      for(const side of [-1,1]){
        row('pew',side*3.83,.41,3,0,2.25,0,1.26);
        put('build-acanthus',side*7.42,2.42);put('glow-fringe',side*7.42,2.42);
        put('build-acanthus',side*7.42,5.36);put('glow-fringe',side*7.42,5.36);
        put('glow-fleur',side*6.27,-2.98,0,.95);
      }
      break;
    case 'sanctuary':
      put('@roundel',0,-3.91,0,1.84);
      put('court-carpet',0,3.86,0,1.62);feature(0,-3.91,4.48);
      for(const side of [-1,1]){
        put('$shrine',side*4.78,-y,0,1.27);
        put('offering',side*4.78,-y+1.57);
        put('glow-shrine',side*3.75,-3.31);
        put('@standard',side*6.45,-3.75);
        for(const v of [.34,3.1,5.86]){
          put(setting==='xinagaom'?'mat':'pew',side*3.86,v,0,1.14);
          const pillarY=v===.34?-1.82:v;
          put('build-ionic',side*x,pillarY,0,.88);
          put('glow-votive',side*x,pillarY,0,.82);
        }
      }
      break;
    case 'baths':
      put('pearl-inlay',0,-.96,90,2.25);
      feature(0,-.96,5.9);
      for(const side of [-1,1]){
        items(['pearl-bath',side*5.54,-4.47,90],['folded-towels',side*5.64,-1.96],
          ['chaise',side*5.67,2.2,90,1.25],['silk-screen',side*5.66,4.9],
          ['glow-pearl',side*3.54,3.82],['palm',side*3.16,-5.71]);
      }
      break;
    case 'taproom':
      put('dance-floor',0,.39,0,1.01);put('@roundel',0,.39);
      items(['corner-bar',-5.01,-3.78,90,1.12],['ale-taps',-5.18,-4.97],['ale-flight',-4.83,-2.65],
        ['keg',-7.58,-4.95],['$stool',-4.21,-1.27],['$stool',-2.37,-3.51],
        ['back-bar',4.71,-y],['%display',4.72,-y+1.52]);
      feature(4.7,-2.43,2.7);
      placeSetting(-4.75,3.67);placeSetting(4.75,3.67,'pie');
      lamps(2.55,-y,'glow-keep');
      break;
    case 'teaGarden':
      put('round-rug',0,-2.21,0,1.81);
      feature(0,-2.21,3.96);
      for(const side of [-1,1]){
        tea(side*4.84,3.28);
        put('garden',side*4.99,-5.44);
        put('palm',side*5.76,-2.89,0,1.2);
        put('flowers',side*3.39,-3.23);
        put('glow-wish',side*2.35,.31);
        put('$bench',side*4.84,5.69);
      }
      break;
    case 'tearoom':
      put('$rug',-3.93,2.08,0,1.46);feature(4.91,-4.25,3.11);
      items(['$bar',-4.38,-3.52],['tea-service',-4.37,-3.54],['bread',-6.01,-3.51],['pie',-2.81,-3.5],
        ['%display',-4.76,-y],['glow-fringe',-2.55,-y]);
      row('$stool',-5.89,-2,3,1.45,0);
      tea(-4.42,2.26);tea(4.58,.44,'pie');tea(4.58,4.49);
      items(['sofa',-4.84,5.63,180],['glow-tea',-7.03,5.64]);
      break;
    case 'lodge':
      put('hide',0,-.81,30,1.71);
      items(['glow-hearth',-4.66,-y,0,.91],['woodpile',-4.66,-y+1.71],['$rug',4.42,-3.76,90,1.38],
        ['armchair',-5.92,-2.42,-135],['armchair',-3.21,-2.42,135],
        ['tea-table',-4.6,-.6],['$vessel',-4.59,-.57],['$chest',4.62,-y]);
      feature(4.49,-3.51,3.3);
      placeSetting(4.42,2.96,'bread');placeSetting(-4.55,3.81,'ale-flight');
      lamps(6.84,5.49,'glow-tin');
      break;
    case 'refectory':
      runner(1.05,2.22);feature(0,-3.64,3.81);
      for(const side of [-1,1]){
        const u=side*4.43;
        for(const v of [-.29,4.35]){
          put('long-table',u,v,90);
          put('banquet-service',u,v,90);
          for(const d of [-1,1])bench(u+d*1.72,v,90);
        }
        items(['%display',u,-y],['$hearth',u,-y+1.86],['glow-branches',u,-y+2.99,0,.85]);
      }
      break;
    case 'soup':
      feature(-4.46,-3.7,3.57);
      items(['kitchen-counter',4.21,-y],['bread',4.21,-y],['bottles',5.14,-y],
        ['$bar',4.21,-3.29],['pot',3.18,-3.24],['dish-rack',4.8,-3.27],
        ['field-firewood',-6.94,-4.22,90,.66],['glow-iron',-1.68,-3.25]);
      row('plate',2.93,-1.74,4,.9,0);
      placeSetting(-4.51,1.13,'bread');placeSetting(4.37,2.25,'cheese');
      put('cask-rack',-4.94,4.99);runner(2.81);
      break;
    default:
      throw Error('Unknown public room '+use);
  }
  // Visitors can identify the street from these fittings on either side of the door.
  const [inset,edge]=use==='lecture'?[1.87,y+.24]:[2.51,y];
  put('@standard',-inset,edge,0,.71);
  put('@beacon',inset,edge,0,.78);
}
