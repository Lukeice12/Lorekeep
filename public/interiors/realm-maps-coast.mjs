export const coast=[
  {
    setting:'granda',title:'Fireglass Baths',culture:'human',ground:'grass',parks:['beach'],paving:'oysterpath',grove:18,
    description:'A bathhouse, a mud apothecary and a terrace café overlook three hot pools and a yacht landing on the volcanic shore.',
    plant:['wild-beach-coconut','wild-beach-fan','wild-jungle-banana','wild-jungle-monstera','wild-jungle-orchid','wild-beach-palm-sapling'],
    plan({place,items,oval,poly,trail,lane,lot,row,terrace,avenue}){
      poly('caldera',[[0,0],[32,0],[26,12],[23,19],[15,26],[0,30]]);
      oval('ashland',8,8,7.7,7.9);oval('lava',8,8,5.6,5.7);
      trail('beach',16,[[0,45],[10,45],[36,50],[55,49],[76,38],[84,38]]);
      poly('oceanfoam',[[0,47],[10,47],[33,51],[49,51],[75,41],[84,40],[84,64],[0,64]]);
      poly('water',[[0,48],[10,48],[33,52],[49,52],[75,42],[84,41],[84,64],[0,64]]);
      poly('deepwater',[[0,54],[18,57],[34,63],[55,61],[77,49],[84,49],[84,64],[0,64]]);
      lane(4,[0,35],[20,35],[35,25],[57,26],[77,17],[84,17]);lane(4,[44,0],[44,23],[49,43]);
      lane(3,[15,35],[16,23],[30,15],[44,17],[61,16]);
      lot('@crater',30,9,12,0,'The Fireglass Baths','general','cafe');
      lot('roof-build-alchemist',9,23,10,0,'Mud and Mineral','potions','lab');
      lot('roof-build-bathhouse',64,9,15,0,'Terrace of the Morning Sun','bakery','cafe');
      lot('roof-build-vineyard',76,26,10,90);
      for(const [x,y,r] of [[25,23,6],[38,35,7],[59,35,5.5]]){
        oval('pebbles',x,y,r,r*.79);oval('sulphurpool',x,y,r-.7,r*.79-.7);
        place('@pool',x,y,0,r*.31);place('glow-geyser',x-1.6,y-2.6);
      }
      items(['@standard',40,17],['@roundel',44,23],['@beacon',50,40],['wild-volcanic-basalt',14,12],
        ['wild-volcanic-scoria',5,15],['wild-volcanic-glass',18,7],['field-cloth',33,39],
        ['transit-sloop',55,55,-72,1.3],['transit-skiff',18,51,7],['transit-rope',49,56],
        ['build-quay-stair',49,44,0,1.2],['wild-beach-surf',68,46,-19,1.5],['wild-beach-shells',26,48]);
      row('transit-pier',49,48.5,2,0,6,1,90);
      terrace(55,20);terrace(60,20);terrace(65,20);terrace(31,32);
      items(['wild-volcanic-caldera',8,8,0,1.19],['glow-geyser',12,6],['glow-geyser',6,11],
        ['wild-jungle-kapok',20,8,19,1.1],['wild-beach-coconut',79,9,21,1.61],
        ['transit-canoe',27,55,17,1.22],['wild-beach-starfish',8,45],['wild-beach-surf',39,52,10]);
      avenue('@canopy',[5,41],[31,45],6,1.16);avenue('@canopy',[58,43],[78,36],6);
      avenue('glow-sea',[30,29],[52,30],6);avenue('wild-beach-coconut',[48,5],[48,18],5);
    },
  },
  {
    setting:'akhmedella',title:'The Gold Stair',culture:'desert',ground:'sand',paving:'sandstone',
    description:'Climb from a patchwork market to the royal jeweller’s court, or take the longer palm walk to a spice merchant and a caravan inn.',
    plant:['wild-desert-dates','wild-desert-date-sapling','wild-desert-agave','wild-desert-rose','wild-desert-sandstone','wild-desert-mica'],
    plan({place,items,rect,poly,lane,lot,row,plaza,stalls,fence,avenue,terrace}){
      poly('rustmesa',[[0,0],[84,0],[84,25],[61,27],[52,32],[30,32],[23,24],[0,25]]);
      rect('travertine',42,12,61,24);rect('sunmosaic',42,21,30,12);
      lane(6,[42,0],[42,64]);lane(4,[0,46],[84,46]);lane(3,[22,64],[22,31],[10,25],[10,14],[25,14]);
      lane(3,[62,64],[62,29],[74,24],[74,13],[60,13]);rect('kilim',42,46,19,21);
      lot('@palace',42,9,16,0,'Palace of the Goldsmiths','jeweller','study');
      lot('roof-gold',12,37,12,0,'The Orange Caravan','exotic','inn');
      lot('roof-clay',72,37,12,0,'Red Saffron Exchange','exotic');
      for(const x of [6,14,30,54,70,78])lot('@shack',x,55+(x%3),6,180);
      for(const x of [18,66])lot('roof-build-needle',x,6,7,0);
      for(const x of [30,54]){
        rect('azulejo',x,14,5,14);rect('water',x,14,3,12);
        row('build-lotus-column',x<42?25:59,6,4,0,5,1.35);
      }
      for(const y of [26,30])place('@steps',42,y,0,1.32);
      for(const x of [34,50])stalls(x,36,0,5,['tailor','leatherworker','toys','exotic','general'],x<42?-90:90);
      plaza(42,46,6,'claylozenge','transit-market','The cloth auction',1.18);
      items(['@standard',38,25],['@standard',46,25],['@beacon',38,33],['@beacon',46,33],
        ['transit-royal-coach',51,23,180],['transit-spices',66,43],['transit-goods',24,46,16],
        ['field-wheel-ruts',59,46,90],['field-pavilion',25,37],['field-supplies',28,39],['field-handcart',7,50]);
      fence('build-clay-wall',[12,24],[35,24]);fence('build-clay-wall',[49,24],[72,24]);
      terrace(11,28);terrace(16,28);terrace(68,28);terrace(73,28);
      row('transit-spices',56,36,3,0,3);row('transit-cloth',25.5,51,3,0,2);
      avenue('wild-desert-dates',[4,3],[4,28],5);avenue('wild-desert-dates',[80,3],[80,28],5);
      avenue('glow-empire',[33,5],[33,19],5,.76);avenue('glow-empire',[51,5],[51,19],5,.76);
    },
  },
  {
    setting:'holy',title:'The Sunlit Locks',culture:'celestial',ground:'limestone',paving:'travertine',
    description:'Gilded footbridges cross the white city’s canals. Visit a sun chapel, a votive workshop and the pilgrims’ refectory.',
    plant:['wild-desert-dates','wild-desert-rose','wild-desert-agave','wild-desert-date-sapling'],parks:['orchardgrass'],
    plan({place,items,rect,lane,lot,row,span,plaza,ring,terrace,avenue,bed}){
      rect('marble',42,25,32,50);rect('sunmosaic',42,33,25,20);
      for(const x of [21,63]){
        rect('azulejo',x,32,9,64);rect('water',x,32,7,64);
      }
      rect('azulejo',42,47,84,8);rect('water',42,47,84,6);
      lane(5,[0,29],[84,29]);lane(5,[42,0],[42,64]);lane(3,[9,14],[9,64]);lane(3,[75,14],[75,64]);
      for(const x of [21,63]){
        span('build-marble-bridge',x,29,11,5);span('build-arch-bridge',x,57,11,3.8);
        span('build-aqueduct',x,10,11,3.4);place('@canal',x,38,90,1.33);
      }
      for(const x of [9,42,75])span('build-marble-bridge',x,47,10,4.8,90);
      lot('@basilica',42,11,17,0,'Chapel of the Zenith','magic','shrine');
      lot('roof-white',9,15,12,0,'The Votive Makers','jeweller');
      lot('roof-build-sanctum',75,15,13,0,'The Pilgrims’ Refectory','bakery','inn');
      lot('roof-dome',32,56.5,11,180);lot('roof-dome',52,56.5,11,180);
      plaza(42,31,9,'sunmosaic','@helios','The sun wheel',1.94);ring('glow-dawn',42,31,7,8,1.13,22);
      for(const x of [29,55]){
        row('build-acanthus',x,4,5,0,5,1.1);bed(x,36,5,10,'wild-elven-star-lilies','orchardgrass');
        row('glow-chapel',x,33,2,0,6);
      }
      items(['@standard',32,22],['@standard',52,22],['transit-barge',21,19,90],['transit-skiff',63,18,90],
        ['transit-canoe',30,47],['transit-canoe',54,47],['field-wreath',35,26],['field-wreath',49,26],
        ['glow-bridge',40,43],['glow-bridge',44,43],['build-quay-stair',14,42,90]);
      for(const x of [4,80])avenue('wild-desert-dates',[x,24],[x,43],5);
      for(const x of [5,13,71,79])terrace(x,6);
      avenue('glow-boulevard',[3,52],[17,52],4);avenue('glow-boulevard',[67,52],[81,52],4);
    },
  },
  {
    setting:'zenopolitan',title:'Banyan Reach',culture:'beastfolk',ground:'deepwater',paving:'boardwalk',parks:['grass','beach'],grove:29,
    description:'A fish quay and a net loft share a jungle inlet with a shark nursery. A tea house sits at the end of the winding boardwalk.',
    plant:['wild-jungle-fig','wild-beach-coconut','wild-jungle-monstera','wild-jungle-banana','wild-jungle-bromeliad','wild-beach-sea-oats'],
    plan({place,items,rect,oval,poly,lane,lot,row,span,terrace,stalls,avenue}){
      rect('water',33,26,66,52);oval('water',51,33,32,28);
      poly('beach',[[0,0],[68,0],[77,9],[70,18],[54,25],[36,24],[23,39],[22,48],[12,57],[0,58]]);
      poly('grass',[[0,0],[61,0],[71,9],[66,14],[48,21],[33,19],[17,39],[17,46],[8,53],[0,53]]);
      oval('beach',57,43,12,10);oval('grass',57,43,10.5,8.5);
      lane(4,[0,23],[15,23],[33,14],[57,15],[66,10]);lane(4,[10,0],[10,26],[12,43],[4,46],[0,46]);
      lane(4,[13,42],[57,42]);lane(4,[43,16],[43,42]);
      span('build-rope-bridge',43,32,18,3.8,90);span('build-pontoon',35,42,25,4.4);
      lot('@palm',11,35,10,0,'The Salt Net Loft','fishing');
      lot('roof-thatch',33,8,12,0,'Morning Catch Hall','fishmonger');
      lot('@palm',58,43,11,90,'Banyan Tea House','bakery','cafe');
      lot('roof-build-hayloft',53,7,10,0);lot('roof-pine',12,11,10,0);
      stalls(28,18,5,0,['fishmonger','exotic','outfitter']);
      row('transit-rope-pier',18,50,5,6,0);row('transit-wharf',30,53,2,0,6,1,90);
      items(['@standard',21,46],['@roundel',43,42,0,1.25],['@beacon',43,21],['@beacon',48,45],
        ['transit-trawler',22,56,180,1.35],['transit-canoe',35,57,90],['transit-fish',22,49],['transit-nets',26,51],
        ['field-handcart',25,24],['field-water',17,39],['build-helix-wood',39,21],['wild-jungle-kapok',52,48],
        ['@shark',62,28,12,1.2],['@shark',74,42,104],['@shark',67,55,-20,.83],['transit-sloop',76,13,-70,1.26]);
      for(const [x,y] of [[50,29],[70,22],[78,34],[74,54],[53,57],[39,53]]){
        oval('coralbed',x,y,4.1,3.1);place('@reef',x,y,0,1.46);place('glow-coral',x-2,y+2);
      }
      terrace(65,41,90);terrace(65,46,90);terrace(6,48);
      items(['wild-jungle-kapok',21,9,12,1.4],['wild-jungle-fig',44,7,9,1.27],
        ['wild-jungle-fig',6,29,17,1.2],['wild-jungle-banana',62,12,3,1.36]);
      avenue('glow-fish',[15,47],[43,47],5);avenue('wild-beach-coconut',[7,3],[26,3],5);
    },
  },
];
