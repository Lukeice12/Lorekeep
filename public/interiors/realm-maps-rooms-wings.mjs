// Rooms use local coordinates in an eight-square bay. Keep the four wall
// midpoints and the cross between them free for through traffic.
export const wings = {
  office:['Private office','walnut',[
    ['$rug',0,0],['@office',-2.05,-2.62,0,.92],['@seat',-2,-1.2,180,.69],
    ['field-orders',-2.62,-2.67,4,.65],['glow-scroll',-1.22,-2.51,0,.69],
    ['safe-deposit',2.1,-2.8,0,.83],['$chest',2.52,-1.29],
    ['@standard',-2.7,2.52,0,.88],['$shelf',2.6,2.15,90],['letters',2.6,2.11,-9,.82],
  ]],
  vault:['Strongroom','vaultstone',[
    ['depth-timeplate',0,0],['depth-bullion',-2.1,-2.05,0,.95],['strongbox',-2.13,-2.32],
    ['safe-deposit',2.21,-2.95,0,.8],['safe-deposit',2.21,-1.52,0,.8],
    ['glow-mine',-3,1.3],['transit-iron-box',-2.54,2.87],['transit-iron-box',2.6,2.65],
    ['field-coins',1.45,1.54,33,.88],['loose-keys',-1.4,2.05,-19,.75],
  ]],
  mail:['Dispatch room','ash',[
    ['mat',0,1.9],['$shelf',-2.18,-2.96],['$shelf',-2.18,-1.65],
    ['transit-iron-box',2.65,-2.78],['transit-parcel',1.3,-1.52],['transit-parcel',2.86,-1.24],
    ['writing-desk',2.17,2.64,0,.91],['transit-manifest',2.2,2.54,-8,.9],['$lantern',3.3,2.32],
    ['chair',2.16,1.29],['luggage',-2.4,2.85],['letters',-2.24,2.85,13],
  ]],
  records:['Reading stacks','basketparquet',[
    ['runner',0,0],['$shelf',-2.15,-3],['$shelf',2.15,-3],
    ['bookcase',-2.15,-1.45],['bookcase',2.15,-1.45],
    ['$desk',-2.16,2.78],['quill',-1.25,2.7],['book',-2.54,2.66,-17],['$chair',-2.15,1.34],
    ['armchair',2.57,2.64,-40],['glow-finger',1.37,2.83],['book-stack',2.84,1.38],
  ]],
  maps:['Chart room','chevronwood',[
    ['round-rug',0,0],['chart-table',-2.04,-2.35,0,.89],['field-treasure-map',-2.05,-2.36,9,.72],
    ['glow-scroll',-3,-2.17,0,.59],['$stool',-2.06,-1],
    ['easel',2.47,-2.76,16,1.1],['globe',1.33,-1.17],['field-scrolls',2.88,-1.13,18,.66],
    ['telescope',-2.37,2.24,48,1.28],['$shelf',2.25,2.98],['field-papers',2,1.8,-18,.83],
  ]],
  music:['Rehearsal room','herringbone',[
    ['dance-floor',0,0,45,1.12],['harp',-2.52,-2.22,7,1.28],['organ',2.1,-2.61,0,.92],
    ['$stool',2.06,-1.12],['drums',-2.36,2.63,-12,1.14],['glow-finger',-3.1,1.4],
    ['$bench',2.13,2.26,90],['fiddle',2.12,2.26,80,.92],['$lantern',3.38,1.35],
  ]],
  tools:['Finishing bench','stone',[
    ['hide',0,0,17],['%work',-2.19,-2.64],['%wares',-2.23,-2.55,-12],['$stool',-2.16,-1.3],
    ['workbench',2.07,-2.62,0,.94],['field-hammer',2.54,-2.59,12,.73],
    ['glow-mine',1.13,-2.66,0,.76],['sawhorse',-2.51,2.18,90,.93],
    ['grindstone',2.76,2.81,10],['field-splinters',1.36,1.7,-19,.72],
  ]],
  cloth:['Fabric store','patchrug',[
    ['mat',0,0],['loom',-2.28,-2.46,0,1.14],['$stool',-2.32,-1],
    ['$shelf',2.19,-2.97],['silk-bolts',2.18,-1.48],['basket',1.33,2.77],
    ['spinning-wheel',2.78,1.65,14,.91],['glow-fringe',-2.95,1.42],
    ['$bench',-2.12,2.96],['field-cloth',-2.18,2.85,-19,.79],
  ]],
  store:['Stockroom','crossbrace',[
    ['transit-cargo',-2.83,-2.72],['transit-cargo',-1.22,-2.72],['transit-parcel',-2.81,-1.18],
    ['%display',2.13,-2.87,0,.94],['%wares',2.05,-1.43],['glow-tin',3.1,-1.42,0,.83],
    ['barrel',-2.95,1.53],['barrel',-1.76,1.53],['barrel',-2.38,2.72],
    ['crate',1.36,1.85],['crate',2.65,2.92],['field-broom',3,1.51,78,.69],
  ]],
  armoury:['Weapon racks','steelgrill',[
    ['runner',0,0],['depth-armoury',-2.12,-2.51],['transit-arms',2.07,-2.27,0,.87],
    ['transit-weapons-bench',-2.18,2.37,90,.93],['glow-foundry',2.91,2.82,0,.82],
    ['field-sword',1.71,2.1,17,.8],['field-shield',2.9,1.42],
  ]],
  plant:['Engine room','ironmesh',[
    ['grate',0,0],['transit-boiler',-2.25,-2.19,0,.78],['transit-dynamo',2.26,-2.28],
    ['transit-battery',-2.13,2.37,90,.97],['transit-panel',2.4,2.55,0,.95],
    ['glow-arc',2.25,1.02,0,.54],['field-oil',-1.08,-1.1,21,.78],
  ]],
  still:['Distilling room','copperhex',[
    ['mosaic',0,0],['alchemy',-2.13,-2.84],['potions',-2.61,-2.87],['depth-reagents',-2.27,-1.29,0,.79],
    ['depth-specimen',2.39,-2.34,0,1.12],['glow-elixir',-2.21,2.28],['%work',2.18,2.74],
    ['%wares',2.14,2.8,-7],['herbs',2.19,1.32,-14],
  ]],
  kitchen:['Cooking hearth','kilntile',[
    ['stove',-2.65,-2.83],['pot',-2.62,-2.83],['glow-cookpot',2.35,-2.35,0,1.04],
    ['woodpile',-2.33,-1.38],['kitchen-counter',-2.16,2.72,0,.95],['bread',-2.75,2.64],['pan',-1.44,2.68],
    ['field-grain-sacks',-2.15,1.23,0,.65],['sink',2.39,2.92],['dish-rack',2.52,1.56],
  ]],
  larder:['Pantry','brick',[
    ['cask-rack',-2.09,-2.55,0,.88],['wine-rack',2.29,-3],['pantry',2.19,-1.61],
    ['barrel',-2.95,1.37],['barrel',-1.73,1.37],['field-grain-sacks',-2.36,2.86,0,.89],
    ['basket',2.78,1.51],['fruit',2.83,1.43],['$bench',2.19,3],['cheese',1.46,3],['glow-drip',3.1,2.98],
  ]],
  bunks:['Shared sleeping room','oak',[
    ['runner',0,0,0,1.2],['cot',-2.84,-2.06],['cot',-1.39,-2.06],['cot',2.83,-2.06],
    ['nightstand',1.48,-2.98],['$lantern',1.48,-2.98],['luggage',1.38,-1.45,8,.84],
    ['cot',2.84,2.05,180],['travel-pack',1.46,2.64,0,.82],['$chest',-2.53,2.88],
    ['field-hide-roll',-2.36,1.48,5,.9],
  ]],
  flat:['Private room','walnut',[
    ['$rug',0,0,90],['$bed',-2.58,-2.1],['nightstand',-1.09,-2.97],['$lantern',-1.09,-2.97],
    ['wardrobe',2.41,-2.98],['$chest',2.52,-1.58],['washbasin',-2.82,1.6],
    ['$screen',-2,2.98],['$desk',2.15,2.78],['field-letter',2.16,2.69,-13,.8],['$chair',2.16,1.31],
  ]],
  lounge:['Fireside parlour','versailles',[
    ['round-rug',0,0,0,1.38],['$hearth',-2.21,-2.82],['sheepskin',-2.15,-1.24,90,.83],
    ['sofa',2.15,-2.83,0,.96],['tea-table',2.29,-1.37,0,.84],['tea-service',2.27,-1.37,0,.75],
    ['armchair',-2.4,2.43,-145],['glow-fringe',-1.24,3.01,0,.65],['$centerpiece',2.28,2.36],
  ]],
  bath:['Private bath','seaglass',[
    ['mosaic',0,0],['pearl-bath',-2.15,-2.17,0,.83],['silk-screen',2.21,-2.94,0,.87],
    ['folded-towels',2.13,-1.47],['vanity',2.38,2.96],['perfume-tray',2.3,2.97,0,.72],
    ['glow-pearl',-2.73,2.76],['plant',-1.41,1.5],
  ]],
  garden:['Winter garden','olivetile',[
    ['pearl-inlay',0,0],['garden',-2.1,-2.65],['flowers',-2.14,-1.32],['palm',2.27,-2.32,-17,1.31],
    ['glow-wish',2.93,2.96],['wild-elven-star-lilies',1.92,1.76,23,.9],
    ['$bench',-2.12,2.55],['book',-1.58,2.55,9],
  ]],
  gallery:['Display gallery','marble',[
    ['round-rug',0,0],['%display',-2.16,-2.84],['%display',2.15,-2.84],
    ['glow-votive',-3.16,-1.39],['glow-votive',3.16,-1.39],
    ['side-table',-2.41,2.36],['%wares',-2.45,2.31],['side-table',2.41,2.36],['$centerpiece',2.41,2.36,0,.78],
  ]],
  reliquary:['Reliquary','cathedralglass',[
    ['@roundel',0,0],['$shrine',-2.29,-2.37,0,1.27],['offering',-2.21,-1.14],
    ['opal-coffer',2.37,-2.32],['$screen',-2.28,2.21,90],['glow-shrine',2.41,2.38],
    ['field-wreath',-1.37,2.31,0,.83],
  ]],
};
