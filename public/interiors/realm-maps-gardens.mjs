export const gardens=[
  {
    setting:'graindonedain',title:'The Dawn Canopy',culture:'high-elf',ground:'mossland',paving:'leafpath',grove:28,
    description:'Walk the upper boughs from a glass scriptorium to a branch-top observatory and a tea room above the river.',
    plant:['wild-ancient-elm','wild-elven-mallorn','wild-ancient-fiddlehead','wild-ancient-oak','wild-ancient-lichen','wild-elven-star-lilies'],
    plan({place,items,oval,trail,lane,span,lot,ring,avenue,terrace}){
      const river=[[0,46],[5,46],[25,36],[42,37],[59,32],[79,19],[84,19]];
      trail('fernbank',15,river);trail('water',10,river);
      lane(4,[0,18],[18,18],[42,13],[65,13],[79,8],[84,8]);
      lane(4,[0,58],[5,58],[27,50],[48,52],[64,48],[80,52],[84,52]);
      for(const [x,y,r] of [[17,17,11],[43,14,9],[66,12,8],[27,50,9],[52,50,11],[73,48,8]]){
        oval('moss',x,y,r,r);place('@bough',x,y,0,r*.269);
      }
      for(const [x,y,len,a] of [[30,16,11,-7],[55,13,11,-5],[22,34,21,74],[48,31,22,76],[70,30,24,80],[39,50,10,0],[63,49,9,-7]]){
        span('@sky-walk',x,y,len,3.8,a);
      }
      lot('@citadel',17,15,12,0,'Eastlight Scriptorium','scrolls','study');
      lot('roof-build-conservatory',66,10.5,8,0,'The Branch Observatory','cartography','study');
      lot('roof-build-greenhouse',52,52,13,180,'Tea Above the River','bakery','cafe');
      lot('roof-build-tower-garden',73,48,8,90);
      items(['@standard',12,22],['@standard',22,22],['wild-elven-moonwell',43,14],['wild-elven-sun-bower',27,50],
        ['@roundel',43,14,0,2],['transit-canoe',35,37,-9],['transit-canoe',56,34,-23],['field-signpost',8,20],
        ['build-helix-wood',23,46],['build-helix-wood',44,8],['wild-ancient-buttress',32,26,34,1.35]);
      ring('glow-wish',43,14,4.2,6);ring('glow-pollen',27,50,4.5,5);
      terrace(16,54);terrace(63,57);
      items(['wild-ancient-oak',6,27,22,1.22],['wild-ancient-elm',12,32,55,1.32],
        ['wild-elven-mallorn',24,28,30],['wild-ancient-yew',38,27,0,1.2],['wild-ancient-elm',54,23,20,1.13],
        ['wild-elven-mallorn',78,31,20,1.46],['wild-ancient-oak',64,38,10,1.2],
        ['wild-ancient-yew',12,49,10,1.21],['wild-elven-mallorn',6,53,20,1.26],
        ['wild-elven-willow',36,44,0,1.27],['wild-ancient-elm',78,5,20,1.1],
        ['wild-ancient-oak',35,57.5,14,1.4],['wild-elven-mallorn',6,6,9,1.3]);
      avenue('wild-elven-star-lilies',[25,29],[43,29],3);
      avenue('wild-elven-star-lilies',[54,42],[68,36],3);
      avenue('wild-ancient-oak',[7,7],[64,4],10,.95);avenue('glow-bridge',[51,21],[55,41],5);
    },
  },
  {
    setting:'ahenia',title:'Goose Green',culture:'halfling',ground:'grass',paving:'cobble',
    description:'The toll road passes a walled fair green with an orchard, a flour mill and a long table for the harvest supper.',
    plant:['wild-grassland-gorse','wild-grassland-tufts','wild-grassland-daisies','wild-forest-oak-young','wild-forest-oak'],
    plan({items,rect,lane,lot,row,fence,plaza,stalls,avenue,terrace}){
      rect('orchardgrass',13,17,20,24);rect('field',13,47,19,23);
      rect('oldroad',52,31,51,50);rect('grass',52,31,46,45);
      lane(5,[0,32],[84,32]);lane(4,[51,0],[51,64]);lane(4,[35,22],[68,22],[68,43],[35,43],[35,22]);
      for(const x of [26,77])for(const [a,b] of [[8.9,29],[35,53.1]])fence('build-field-wall',[x,a],[x,b]);
      for(const y of [6,56])for(const [a,b] of [[28.7,48],[54,74.3]])fence('build-field-wall',[a,y],[b,y]);
      for(const x of [26,77])for(const y of [6,56])lot('@rook',x,y,6,0);
      lot('roof-tavern',37,15,12,0,'The Silver Goose','bakery','inn');
      lot('roof-build-hayloft',65,15,15,0,'Greenmarket Guild','general');
      lot('roof-build-windmill',37,49,9,180,'West Mill','bakery','shop');
      lot('roof-thatch',60,49,9,180);lot('roof-thatch',70,49,8,180);
      plaza(51,32,8.5,'meadow','@fair','The supper tent',1.45);
      stalls(43,26,6.1,0,['florist','tailor','toys','leatherworker']);
      stalls(43,38,6.1,0,['butcher','bakery','general','pets'],180);
      for(const x of [6,11,16,21])row('wild-autumn-apple',x,9,4,0,5);
      for(const x of [7,11,15,19])row(x<13?'field-wheat':'field-pumpkins',x,40,4,0,5);
      items(['@toll',26,32,90,1.12],['@standard',28,28],['@standard',28,36],['transit-hay',17,32],
        ['field-plough',7,36],['field-grain-sacks',22,42],['field-grain-cart',31,37,90],
        ['field-fork-sign',50,58],['field-watering-can',8,27],['transit-market',70,32,180]);
      fence('field-wattle-fence',[4,28],[19,28]);avenue('glow-gas',[32,25],[32,41],5);
      terrace(38,28,90);terrace(38,36,90);terrace(65,28,90);terrace(65,36,90);
      row('field-hay-bale',21,36,3,1.9,0);row('wild-grassland-poppies',30,9,6,0,2.1);
    },
  },
  {
    setting:'lilium',title:'The Prism Pools',culture:'elven',ground:'stardust',paving:'aetherglass',grove:21,
    description:'Three moonlit gardens meet at an oracle. Follow the floating lamps to a perfumery, a crystal cutter or a shrine.',
    plant:['wild-feywild-cherry','wild-feywild-moonwillow','wild-feywild-dreamthorn','wild-feywild-parasols','wild-feywild-petals'],
    plan({place,items,oval,lane,ring,lot,plaza,span,avenue}){
      oval('luminoussea',41,32,32,29);oval('lotuspool',41,32,27,25);
      for(const [x,y] of [[17,20],[65,20],[41,50]]){
        oval('blossom',x,y,14,12);oval('crystalgarden',x,y,10,9);
        ring('wild-feywild-dreamglass',x,y,10.7,9,.83,19);
      }
      lane(3.2,[0,25],[16,25],[41,32],[66,25],[84,25]);
      lane(3.2,[41,0],[41,64]);
      span('build-prism-bridge',29,28.5,12,3.5,16);span('build-prism-bridge',53,28.5,12,3.5,-16);
      span('build-prism-bridge',41,14.5,20,3.5,90);span('build-prism-bridge',41,41,6.5,3.8,90);
      plaza(41,32,8,'moonceramic','@oracle','Moon mirror',1.6);ring('glow-fairy',41,32,6.2,9);
      lot('@nocturne',41,51.5,11,180,'Chapel of the Second Moon','magic','shrine');
      lot('roof-build-alchemist',17,18,10,0,'Night Garden Perfumes','potions','lab');
      lot('roof-crystal',65,18,12,0,'Iris Lapidary','jeweller');
      lot('roof-build-tower-garden',10,47,8,0);lot('roof-build-needle',73,45,8,0);
      items(['@standard',37,41],['@standard',45,41],['transit-canoe',26,39,36],
        ['field-marker',4,27],['wild-feywild-fairy-ring',72,55,0,1.36],['wild-feywild-mirror',13,56],
        ['wild-feywild-pixies',55,38],['wild-feywild-pixies',33,21]);
      for(const [x,y] of [[8,32],[56,46],[28,10],[53,12],[23,49],[72,32]])place('@fairy',x,y,0,1.27);
      for(const [x,y] of [[9,14],[25,17],[57,17],[73,14],[33,54],[49,54]]){
        items(['wild-feywild-moonwillow',x,y,15,1.21],['wild-feywild-sunburst',x,y-3,0,.94]);
      }
      items(['wild-feywild-pixies',27,25],['wild-feywild-wishstone',18,30],['wild-feywild-wishstone',64,30],
        ['transit-canoe',51,34,-23],['wild-feywild-mirror',31,16,24,1.3],['wild-feywild-mirror',51,16,-24,1.3]);
      avenue('glow-orbits',[38,5],[38,23],5);avenue('glow-orbits',[44,5],[44,23],5);
    },
  },
  {
    setting:'vernie',title:'The Lower Lecture Ring',culture:'gnomish',ground:'grass',paving:'flagstone',
    description:'Take a tram beside the sinkhole. Its observation ring connects two rival lecture halls and an experimental workshop.',
    plant:['wild-forest-birch','wild-forest-birch-young','wild-grassland-cornflowers','wild-forest-oak','wild-elven-moonstone'],
    plan({place,items,rect,oval,lane,row,lot,ring,avenue,terrace}){
      rect('tramwood',42,51,84,6);lane(5,[0,27],[84,27]);lane(4,[13,6],[13,47],[71,47],[71,5]);
      lane(4,[13,18],[71,18]);lane(4,[42,0],[42,64]);
      oval('brickroad',42,27,18,18);oval('limestone',42,27,16,16);
      oval('gloom',42,27,12,12);oval('night',42,27,10,10);
      place('@sink',42,27,0,2.77,'Observation pit');
      ring('build-iron-grille',42,27,12.25,22,.86,8);
      for(const [x,y] of [[30,15],[54,15],[30,39],[54,39]])lot('roof-build-needle',x,y,5,0);
      lot('@hall',13,10,12,0,'The Applied Aether Hall','magic','study');
      lot('roof-build-sanctum',71,10,15,0,'College of Natural Law','books','study');
      lot('roof-build-steamhall',13,38,14,180,'Student Instrument Works','alchemy','lab');
      lot('roof-build-guild',71,38,15,180);
      row('transit-track',2,51,21,4,0);row('transit-platform',33,54.1,4,6,0);
      items(['@standard',22,18],['@standard',62,18],['@beacon',26,29],['@beacon',58,29],
        ['@roundel',42,44],['transit-coach',48,51],['transit-coach',40.75,51],['transit-express',33.15,51,180],
        ['transit-station-time',56,55],['transit-semaphore',24,53],['field-papers',36,54],
        ['@apparatus',21,22],['@apparatus',63,22],['@apparatus',42,6],['transit-gears',20,31]);
      ring('glow-arc',42,27,14,8,.95,23);
      terrace(6,22,90);terrace(78,22,90);terrace(7,31,90);terrace(77,31,90);
      row('build-star-pillar',24,6,3,0,4);row('build-star-pillar',60,6,3,0,4);
      avenue('glow-boulevard',[14,58],[70,58],8);avenue('wild-forest-birch',[8,59],[29,59],5);
    },
  },
  {
    setting:'purlpurn',title:'Chestnut Stair',culture:'wood-elf',ground:'autumn',paving:'leafpath',grove:34,
    description:'High walkways cross the cider terraces. Descend to the press yard, a harvest inn and the keep’s music room.',
    plant:['wild-autumn-maple','wild-autumn-birch','wild-autumn-maple-leaves','wild-autumn-oak','wild-autumn-chanterelle'],
    plan({items,rect,oval,trail,lane,lot,row,span,terrace,fence,avenue,place}){
      const river=[[0,16],[5,16],[28,23],[50,22],[64,40],[79,42],[84,42]];
      trail('rustmesa',13,river);trail('water',6,river);
      lane(4,[0,36],[29,36],[47,41],[54,56],[80,55],[84,55]);lane(4,[20,64],[20,35],[35,11],[84,11]);
      for(const [x,y] of [[18,35],[38,11],[65,12],[47,43],[71,55]]){
        oval('crossbrace',x,y,8,8);place('@red-leaves',x,y,0,2.24);
      }
      span('@walkway',28,23,19,3.5,-51);span('@walkway',51.5,11,14,3.5);
      span('@walkway',56,27,24,3.25,-60);span('@walkway',59,49,14,3.25,27);
      lot('roof-build-vineyard',18,33,12,0,'The Little Cider Press','general');
      lot('roof-tavern',47,45,11,180,'Inn of the Russet Bough','bakery','inn');
      lot('roof-build-corner-keep',65,10,10,0,'Chestnut Recital Hall','music','study');
      lot('roof-thatch',71,55,9,90);
      rect('orchardgrass',31,51,14,19);
      for(const x of [26.5,31,35.5])row('wild-autumn-apple',x,44,4,0,4.5,.9);
      fence('field-rail-fence',[23.5,43],[23.5,60]);
      items(['@standard',37,5],['@roundel',38,11,0,2.2],['@cider',38,11,0,1.35],
        ['@cider',12,44],['@cider',16,44],['transit-ale',20,49,90],['transit-barrel',12,48],
        ['field-grain-cart',8,36],['field-handcart',33,38],['field-signpost',50,52],['build-helix-wood',74,29],
        ['wild-autumn-maple-fall',52,33],['wild-autumn-pumpkins',8,55]);
      avenue('glow-antlers',[9,40],[21,40],4);avenue('glow-wish',[44,8],[58,8],4);
      terrace(42,53);terrace(47,53);terrace(13,52);
      row('transit-barrel',9,46,3,0,1.75);row('field-grain-sacks',26,39,3,2.3,0);
    },
  },
];
