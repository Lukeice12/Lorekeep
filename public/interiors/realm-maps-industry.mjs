export const industry=[
  {
    setting:'kana',title:'Kiteworks Junction',culture:'steampunk',ground:'gravel',paving:'brickroad',
    description:'Follow the mail train past a glass ticket hall to the flight field and a workshop chilled by a pocket of winter.',
    plant:['wild-mountain-shale','field-debris','wild-grassland-tufts','wild-grassland-gorse','wild-forest-birch'],
    plan({place,items,rect,lane,row,lot,plaza,fence,avenue,terrace}){
      rect('flagstone',42,17,84,7);rect('clay',23,36,37,21);rect('shale',64,42,33,33);
      lane(5,[0,23],[50,23],[61,29],[84,29]);lane(5,[44,0],[44,23],[41,42],[44,60],[44,64]);
      lane(4,[0,47],[42,47],[61,52],[84,52]);
      row('transit-track',2,16,21,4,0);
      row('transit-platform',7,19.1,5,6,0);
      row('transit-station-canopy',52,19.1,3,6,0);
      row('transit-freight-platform',70,19.1,2,6,0);
      items(['transit-locomotive',37,16],['transit-tender',30.9,16],['transit-coach',24.6,16],
        ['transit-saloon',17.3,16],['transit-semaphore',51,13.7],['transit-points',69,13.3]);
      lot('roof-build-steamhall',21,7,13,0,'The Blue Kite Booking Hall','cartography','study');
      lot('roof-build-guild',61,7,12,0,'The Airmail Exchange','general');
      lot('roof-forge',19,55.5,12,180,'Rime Engine Repair','blacksmith','forge');
      lot('roof-build-signal-post',6,7,6,0);lot('roof-build-hayloft',34,7,9,0);
      lot('roof-build-winter',75,7,9,0);lot('roof-build-corner-keep',33,56,7,0);
      row('transit-runway',51,39,5,6,0);place('transit-threshold',78.5,39);
      rect('ice',10,35,10,14);rect('snow',10,33,8,7);
      items(['@frozen-engine',10,33,12,1.3],['wild-glacier-needles',7,38],['glow-arc',13,39],
        ['@ornithopter',58,39,-7,1.18],['transit-biplane',69,39,13],['transit-windsock',76,34],
        ['transit-hangar',62,57.8,0,1.27],['transit-dynamo',31,31],['transit-panel',35,32],
        ['transit-pipe',33,31],['transit-steam-car',32,43],['field-handcart',53,48,-31],
        ['@standard',47,32],['@beacon',47,45],['@beacon',79,45]);
      plaza(23,36,7.5,'windrose','@sky-lift','Kite test lift',1.45);
      items(['transit-airship',59,24,0,.81],['transit-turbine',37,38,10,1.15],['transit-coil',32,36],
        ['transit-rotor',77,56,22,1.2],['transit-windsock',72,57],['transit-fuel',70,58],['transit-cargo',73,48],
        ['transit-battery',35,35],['transit-parcel',5.5,53],['transit-goods',7,56,90],['transit-manifest',4.5,56]);
      terrace(51,7);terrace(51,48);row('transit-iron-box',70,24,3,1.9,0);
      row('transit-twin-lines',32,33.2,3,2,0);
      fence('build-factory-wall',[49,33],[72,33]);avenue('glow-gas',[4,25.9],[40,25.9],7);
      avenue('glow-search',[50,44],[75,44],6);avenue('build-iron-pipe',[49,6],[49,12],3);
    },
  },
  {
    setting:'rain',title:'The Clockmakers’ Cut',culture:'human',ground:'mud',paving:'boardwalk',
    description:'Wooden arcades frame a rain channel. Catch a hansom to the umbrella maker, the bell works or the coffee room.',
    plant:['wild-swamp-duckweed','wild-swamp-rushes','wild-swamp-cotton','field-water','wild-forest-birch'],
    plan({items,rect,trail,lane,row,span,lot,plaza,avenue,stalls,fence,terrace}){
      rect('walnut',42,32,78,58);
      const channel=[[34,0],[34,23],[47,41],[47,64]];
      trail('pebbles',13,channel);trail('water',9,channel);trail('deepwater',4,channel);
      lane(5,[0,20],[84,20]);lane(5,[0,45],[84,45]);
      lane(4,[24,0],[24,64]);lane(4,[61,0],[61,64]);
      span('build-covered-bridge',34,20,13,4.6);span('build-lift-bridge',47,45,13,4.6);
      lot('roof-clock',13,32,13,0,'The Pendulum Room','music','forge');
      lot('roof-build-canal',71.5,10,12,0,'The Copper Umbrella','tailor');
      lot('roof-tavern',68.5,54.75,12,180,'The Third Bell Coffee Room','bakery','cafe');
      lot('roof-build-canal',12,10,11,0);lot('roof-build-hayloft',48,10,10,0);
      lot('roof-build-guild',13,55,12,180);lot('roof-build-tollhouse',32,54,10,180);
      plaza(68,32,8,'windrose','@big-bell','The Rain Bell',1.38);
      items(['@gutter',30,29,53],['@gutter',39,39,55],['@gutter',51.5,36,7],
        ['transit-cab',16,20,0],['transit-cab',24,35,90],['transit-stagecoach',66,45,180],
        ['field-wheel-ruts',12,45,90],['field-spilled-ale',59,48.4],['@standard',55,23],
        ['glow-bridge',26.5,18],['glow-bridge',54,43],['field-broom',61,55]);
      row('@umbrella',51,26.5,6,0,2.7,.92);
      stalls(55,28,0,5,['tailor','toys','books'],90);
      items(['transit-skiff',34,10,90,1.2],['transit-barge',47,54,90],['transit-canoe',40,32,55],
        ['build-clock-column',6,25],['build-clock-column',20,25],['transit-gears',21,31],
        ['transit-gears',21,34,.5,.75],['field-water',20,37],['field-water',19,40],
        ['glow-storm',39,18],['glow-storm',42,43],['transit-parcel',39,54],['field-handcart',40,50,5]);
      terrace(55.5,53,90);terrace(55.5,58,90);terrace(78.5,54);terrace(78.5,59);
      row('wild-elven-willow',6,29,3,0,5,.84);row('wild-elven-willow',79,28,3,0,5,.84);
      row('wild-swamp-rushes',30,5,4,0,3.3);row('wild-swamp-rushes',51,50,4,0,3.3);
      fence('build-post-rail',[28.5,5],[28.5,15]);fence('build-post-rail',[53,49],[53,60]);
      avenue('glow-gas',[5,23.5],[25,23.5],5);avenue('@beacon',[60,40],[80,40],5);
      avenue('field-water',[6,41.5],[32,41.5],5);
    },
  },
  {
    setting:'blood',title:'The Garnet Ledger',culture:'vampiric',ground:'night',paving:'shale',
    description:'Cross chain bridges above the blood pool to a pawnshop, a private auction and a lantern-lit counting house.',
    plant:['wild-bloodlands-garnet','wild-bloodlands-petals','wild-bloodlands-thorn','wild-haunted-asphodel'],
    plan({items,rect,oval,span,lot,plaza,ring,fence,avenue}){
      oval('ashland',42,32,39,29);
      oval('bloodtide',42,32,37,27);
      for(const [x,y] of [[17,15],[67,15],[17,49],[67,49]]){
        oval('gloom',x,y,13.5,12.5);oval('night',x,y,11.8,10.8);
        span('build-grille-bridge',x,32,17,3.8,90);
        span('build-copper-bridge',x<42?31:53,y,12,3);
      }
      rect('night',42,32,11,56);rect('gloom',42,32,16,18);
      plaza(42,32,9,'blackoctagon','@sump','The red lock',1.7);
      ring('@gargoyle',42,32,7.55,4,1,45);
      lot('@iron',17,13,12,0,'The Darksteel Exchange','auction','study');
      lot('roof-darksteel',67,13,12,0,'The Quiet Appraiser','pawn');
      lot('roof-build-needle',67,50,10,180,'The Garnet Counting House','smuggler','study');
      lot('roof-build-sanctum',17,50,12,180);
      items(['@standard',38,9],['@standard',46,9],['wild-bloodlands-pool',29,32,8,3],
        ['wild-bloodlands-pool',55,32,9,2.75],['wild-bloodlands-arteries',30,23],
        ['field-theft',72,21],['field-coins',63,44],['transit-cargo',15,43],['transit-iron-box',19,43]);
      for(const x of [17,67])for(const y of [23,41])items(['glow-crypt',x-3,y],['glow-evil',x+3,y]);
      for(const x of [37,47])for(const y of [7,21,43,56])items(['@beacon',x,y]);
      for(const x of [8,26,58,76])for(const y of [12,50]){
        items(['wild-bloodlands-thorn',x,y,19,1.5],['field-grave-roses',x,y<30?y+4:y-4]);
      }
      items(['transit-hearse',42,12,90,1.15],['field-blood-trail',42,19,9,1.2],['transit-hearse',42,50,-90],
        ['transit-cargo',62,43],['transit-iron-box',70,43],['field-theft',22,42]);
      fence('build-chain-line',[37,38],[37,52]);fence('build-chain-line',[47,12],[47,26]);
    },
  },
  {
    setting:'dashnormantica',title:'No. 6 Rolling Mill',culture:'dwarven',ground:'ashland',paving:'gravel',
    description:'A freight loop serves an open forge, an ordnance yard and a quay where plate steel is loaded by crane.',
    plant:['field-charcoal','wild-volcanic-scoria','field-oil','wild-volcanic-glass','wild-volcanic-basalt'],
    plan({place,items,rect,lane,row,lot,plaza,span,avenue,fence}){
      rect('water',76,32,16,64);rect('deepwater',79,32,10,64);rect('boardwalk',66,32,6,64);
      rect('brickroad',34,26,52,21);lane(5,[0,41],[64,41]);lane(5,[30,0],[30,64]);
      rect('gravel',35,14,66,5);rect('gravel',58,31,5,34);rect('gravel',32,50,60,5);
      row('transit-track',2,14,14,4,0);place('transit-track-curve',58,14);
      row('transit-track',58,18,8,0,4,1,90);place('transit-track-curve',58,50,90);
      row('transit-track',2,50,14,4,0);
      items(['transit-freight-engine',43,14],['transit-ore',51,17],['transit-tender',37,14],
        ['transit-log-car',31,14],['transit-boxcar',24.5,14],['transit-freight-car',18,14],
        ['transit-points',53,21],['transit-semaphore',61,14],
        ['transit-freighter',76,33,90,1.42],['transit-crane',67,31,0,1.3],['transit-wharf',69,22,90],
        ['@works',15,28,0,1.8],['@gun',24,28,30,1.22],['@turntable',41,30,0,1.8],
        ['transit-refinery',51,31],['transit-boiler',51,24],['transit-press',24,35],
        ['transit-ordnance',15,35],['transit-steam-car',35,41],['field-oil',44,37],
        ['@standard',9,19],['@beacon',29,20],['@beacon',49,37],['@roundel',30,41]);
      row('transit-conveyor',15,21,3,3.75,0);row('transit-iron-box',66,43,5,0,2.25);
      row('transit-loaded-belt',13,32,3,3.8,0);row('transit-pipe',37,21,6,2,0);
      row('transit-ore',35,35,3,2.5,0,1.16);row('transit-cargo',67,8,5,0,2.5);
      items(['transit-crucible',35,25],['transit-chimney',32.5,26],['transit-tank-vessel',35,21],
        ['transit-valve-wheel',45,21],['transit-refinery',6,10],['transit-tanker',7,50],
        ['transit-barge',74,12,90,1.16],['transit-skiff',73,52,90],['transit-anchor',70,46],['field-oil',56,56]);
      lot('roof-build-sawmill',14,6.3,12,0,'Railway Pattern Shop','blacksmith','forge');
      lot('roof-build-steamhall',42,6.3,12,0,'The Proofing Bench','weaponsmith','forge');
      lot('roof-build-guild',43,57.5,12,180,'The Foundry Kitchen','butcher','inn');
      lot('roof-forge',14,57.5,10,180);
      fence('build-factory-wall',[7,18],[7,36]);avenue('glow-foundry',[8,44.5],[54,44.5],7);
      avenue('glow-pier',[63,9],[63,57],9);
    },
  },
];
