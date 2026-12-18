export const winter=[
  {
    setting:'leinum',title:'Mothlight Row',culture:'human',ground:'snow',parks:['snowdunes'],paving:'corduroy',grove:26,
    description:'Follow the coloured lights past the sleigh stand to a timber lodge, a winter outfitter and a toy workshop beside a skating pond.',
    plant:['wild-snow-spruce','wild-snow-birch','wild-snow-holly','wild-snow-drift','wild-snow-pine-young','wild-snow-oak','wild-snow-tracks'],
    plan({items,oval,lane,lot,ring,plaza,fence,avenue,terrace}){
      oval('snowdunes',42,32,41,31);oval('ice',18,17,14,13);
      lane(5,[0,35],[16,35],[42,27],[62,29],[75,35],[84,35]);
      lane(4,[41,0],[41,34],[32,50],[32,64]);lane(4,[10,35],[10,44],[31,44],[45,50],[68,50],[68,33]);
      lot('@cabin',16,51,12,180,'The Snowbell Lodge','bakery','inn');
      lot('roof-build-winter',56,17,14,0,'The Mothproof Coat','outfitter');
      lot('@cabin',56,42,10,180,'The Wooden Moon','toys');
      lot('@cabin',35,11,8,90);lot('roof-frost',73,16,11,0);lot('roof-frost',76,50,10,90);
      lot('roof-build-winter',44,57,10,180);lot('@cabin',60,57,8,180);
      plaza(42,30,7.8,'iceblock','@swarm','The moth lantern',1.45);
      ring('glow-wish',42,30,6.65,7,1.08);ring('wild-snow-snowflakes',18,17,9,7);
      fence('build-frost-rail',[6,27],[25,27]);fence('build-post-rail',[48,34],[64,34]);
      items(['@standard',33,26],['@standard',44,21],['@beacon',25,27],['@beacon',6,27],
        ['@swarm',18,17,0,1.48],['@swarm',75,28],['@sledge',24,34,-13],['@sledge',64,29,17],
        ['transit-supplies',28,40],['transit-hay',34,48,90],['field-snow-paws',9,21],
        ['field-firewood',10,57],['field-signpost',71,35],['wild-snow-ice-hole',24,10],['wild-glacier-prism',8,14]);
      for(const [a,b] of [[[2,32],[17,32]],[[17,32],[36,26]],[[47,25],[65,26]],[[65,26],[82,32]]]){
        fence('build-rope-line',a,b);avenue('glow-tea',a,b,3,.87);
      }
      avenue('@beacon',[3,38],[16,38],4,.8);avenue('@beacon',[71,38],[82,38],4,.8);
      terrace(24,49,90);terrace(24,55,90);
      items(['field-log-seat',5,24,90],['field-log-seat',9,29],['glow-iron',5,28],
        ['field-bootprints',13,22],['wild-glacier-sheet',18,10,26,1.15],['wild-snow-snowflakes',23,21],
        ['@sledge',31,23,-22],['field-hide-roll',29,21],['field-pack',31,21],['field-firewood',68,55]);
    },
  },
  {
    setting:'xinagaom',title:'The Cartographers’ Gate',culture:'japanese',ground:'snow',paving:'oldroad',grove:16,
    description:'Paper lanterns lead through plum groves and burnt courtyards to a drum shrine, a map printer and a workshop for repairing screens.',
    plant:['wild-snow-birch','wild-snow-cedar','wild-snow-holly','wild-snow-drift','wild-snow-snowcap','wild-snow-pine-young'],
    plan({place,items,poly,trail,lane,lot,row,span,plaza,fence,avenue}){
      poly('cinderfield',[[0,39],[15,34],[28,38],[37,53],[34,64],[0,64]]);
      trail('pebbles',11,[[0,29],[20,29],[45,36],[59,41],[84,41]]);
      trail('ice',7,[[0,29],[20,29],[45,36],[59,41],[84,41]]);
      lane(4,[0,18],[50,18],[66,22],[84,22]);lane(4,[16,0],[16,56],[43,54],[66,55],[84,55]);
      lane(5,[48,0],[48,64]);lane(3,[67,22],[67,52]);
      span('@sundered',16,29,11,4.4,90);span('build-arch-bridge',48,37,12,5,90);span('build-rope-bridge',67,41,11,3.8,90);
      lot('roof-build-imperial',48,8,17,0,'The Plum Drum Shrine','music','shrine');
      lot('roof-clay',28,10,12,0,'Snowline Cartography','cartography','study');
      lot('roof-build-sawmill',76,48.5,11,0,'The Paper Screen House','furniture');
      lot('roof-build-corner-keep',7,9,8,0);lot('roof-build-tower-garden',76,12,9,0);
      plaza(48,24,7,'redsetts','@frost-drum','Drum of the First Snow',2);
      for(const y of [17,31,44,59])place('@vermillion',48,y,0,1.32);
      for(const x of [38,58])for(const y of [6,12,22,28])place('wild-feywild-cherry',x,y,0,1.03);
      items(['@standard',44,31],['@standard',52,31],['field-handcart',60,54,23],
        ['transit-carriage',29,18],['field-fallen-roof',8,44,15,1.6],['field-foundation',27,46,0,1.65],
        ['field-broken-fence',21,43],['field-splinters',26,44],['wild-forest-oak-burnt',6,56,0,1.2],
        ['wild-pine-spruce-burnt',31,56],['field-scorch',29,52,13,1.75],['field-ash',9,50],
        ['field-war-map',22,50],['field-stone-debris',16,57],['field-warning',14,37],['field-papers',31,22]);
      fence('build-bamboo-rail',[36,3],[36,15]);fence('build-bamboo-rail',[60,3],[60,15]);
      row('field-ruined-wall',5,39,3,3.8,0);row('field-root-wall',20,42,3,4,0);
      row('$screen',4,48,3,2.7,0);row('$screen',23,47,3,3.1,0);
      items(['field-fallen-standard',23,59,-14,1.36],['field-gateposts',9,54],['field-arrows',4,53],
        ['field-split-shield',7,59],['field-helmet',9,59],['wild-glacier-ridges',34,32,14],['wild-glacier-floes',57,39,19]);
      for(const x of [44,52])avenue('glow-fringe',[x,45],[x,62],4);
      fence('build-rope-line',[2,15],[20,15]);avenue('glow-tea',[2,15],[20,15],3,.88);
      avenue('@beacon',[62,25],[81,25],4,.83);avenue('wild-feywild-cherry',[72,30],[81,30],4);
    },
  },
  {
    setting:'satus',title:'The Sword Steps',culture:'human',ground:'snowdunes',paving:'shale',parks:['tundra','snow'],
    description:'Above a gate kitchen and a weathered inn, three flights of steps lead to a broken sword and an open hall for travellers.',
    plant:['wild-mountain-snow','wild-mountain-crag','wild-mountain-scree','wild-mountain-juniper','wild-snow-spruce','wild-snow-drift'],
    plan({place,items,oval,lane,lot,terrace,plaza,ring,fence,avenue}){
      for(const [x,y,a,b,style] of [[42,31,39,30,'scree'],[42,29,36,26,'tundra'],[42,21,24,20,'snow'],[42,15,15,13,'granite']]){
        oval(style,x,y,a,b);
      }
      lane(5,[42,64],[42,12]);lane(4,[0,44],[84,44]);lane(4,[16,44],[16,26],[31,18],[52,18],[68,26],[68,44]);
      for(const y of [27,34,41])place('@ascent',42,y,0,1.6);
      plaza(42,13,10,'scree','@sword','Summit of the Broken Sword',1.9);
      ring('field-grave-slab',42,13,9.7,10,.89,18);
      lot('@wind-shelter',23,35,11,0,'Last Pass Lodging','outfitter','inn');
      lot('roof-build-winter',61,35,14,0,'The Open Hall','general','inn');
      lot('@wind-shelter',57,52,10,180,'The Gate Kitchen','butcher','cafe');
      lot('roof-frost',14,17,11,0);lot('roof-frost',71,17,11,0);lot('@wind-shelter',26,52,8,180);
      items(['@standard',35,24],['@standard',49,24],['@beacon',38,55],['@beacon',46,55],
        ['glow-iron',38,46],['glow-iron',46,46],['field-field-kitchen',50,50,90],
        ['field-cookpot',48,49],['field-cook-supplies',49,54],['field-firewood',52,57],
        ['transit-supplies',22,44],['transit-hay',68,44],['field-traveller-tent',34,49],
        ['field-campfire',34,53],['field-log-seat',31,54,45],['field-log-seat',36,55,-38],
        ['field-cairn',6,41],['field-signpost',73,41],['wild-mountain-cairn',54,12]);
      for(const x of [37,47])avenue('glow-pyre',[x,25],[x,43],6);
      terrace(51.5,33,90);terrace(51.5,39,90);terrace(31,35,90);
      items(['wild-mountain-crag',29,12,23,1.54],['wild-mountain-crag',56,10,35,1.39],
        ['wild-mountain-snow',22,19],['wild-mountain-snow',64,16],['wild-mountain-fir',8,33,9,1.32],
        ['wild-mountain-fir',73,34,11,1.39],['field-cookpot',52,36],['field-grain-sacks',50,36]);
      for(const [a,b] of [[[8,47],[25,59]],[[25,59],[39,59]],[[45,59],[59,59]],[[59,59],[76,47]]])fence('build-frost-wall',a,b);
      avenue('wild-mountain-fir',[25,5],[11,10],5);avenue('wild-mountain-fir',[59,5],[73,10],5);
    },
  },
  {
    setting:'nym',title:'Kettle Bay Landing',culture:'dwarven',ground:'deepwater',paving:'boardwalk',parks:['snow','tundra'],grove:20,
    description:'A bell tower and a sledge inn mark two snowy islands. Cross the ice to the rope works or hire a boat at the loading pier.',
    plant:['wild-snow-cedar','wild-snow-birch','wild-snow-pine-young','wild-snow-drift','wild-mountain-snow','wild-glacier-chips'],
    plan({place,items,oval,poly,lane,lot,row,span,terrace,avenue}){
      poly('water',[[0,0],[84,0],[84,44],[64,46],[42,35],[10,48],[0,48]]);
      for(const [x,y,a,b] of [[20,21,20,20],[62,14,21,14],[63,48,17,15]]){
        oval('floatice',x,y,a,b);oval('tundra',x,y,a-1.6,b-1.6);oval('snow',x,y,a-3.1,b-3.1);
      }
      lane(4,[0,22],[24,22],[49,18],[65,18],[84,18]);lane(4,[23,22],[23,42]);
      lane(3.5,[60,20],[60,32],[61,46],[74,47]);
      span('build-lift-bridge',41,19,15,4.8,-10);span('build-pontoon',60.5,30.5,16,4.2,90);
      lot('@ridge',19,13,14,0,'The Sledge Bell Inn','outfitter','inn');
      lot('roof-build-bell-tower',62,10,10,0,'The Brass Call','music','forge');
      lot('@ridge',62,53,13,180,'Frostline Rope Works','fishing');
      lot('roof-frost',14,30,10,180);lot('roof-frost',75,10,8,0);
      row('transit-wharf',17,39,4,6,0);row('transit-pier',23,43,3,0,6,1,90);
      items(['@standard',20,35],['@standard',26,35],['@roundel',23,22],['@beacon',47,15],
        ['@winch',31,36],['@winch',16,36],['transit-freighter',15,49,90,1.27],['transit-longboat',29,50,-90],
        ['transit-cargo',21,36],['transit-nets',26,39],['transit-iron-box',33,39],['field-handcart',24,30,90],
        ['wild-glacier-iceberg',39,51,25,1.25],['wild-glacier-floes',72,30,-26],['wild-glacier-floes',8,57],
        ['wild-glacier-seracs',36,8],['wild-snow-tracks',53,43],['field-snow-paws',68,43],['field-firewood',72,53]);
      for(const [x,y] of [[6,46],[21,59],[34,57],[43,42],[52,31],[79,37]])place('@buoy',x,y,0,1.23);
      terrace(30,11,90);terrace(30,16,90);
      row('field-firewood',69,14,4,2.6,0);row('transit-rope',71,50,3,0,2.5);
      items(['transit-barge',44,30,17,1.32],['transit-canoe',44,59,-13,1.1],
        ['transit-skiff',8,53,37],['transit-barrel',29,33],['transit-barrel',31,33],['transit-cargo',33,33],
        ['wild-glacier-floes',7,45,19],['wild-glacier-needles',42,6,9,1.33],['wild-glacier-floes',34,43,59],
        ['wild-snow-spruce',51,47,26,1.4],['wild-snow-cedar',48,10,6,1.37]);
      avenue('glow-pier',[21,41],[21,57],5);avenue('glow-pier',[25,41],[25,57],5);
      avenue('wild-snow-spruce',[5,8],[5,26],6);avenue('glow-storm',[55,20],[55,38],5);
    },
  },
];
