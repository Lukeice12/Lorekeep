// Map-safe, stable material IDs. The palette supplies the joint colour,
// midtone, lit face and contrasting inlay. Each pattern is drawn lazily.
const halls = {
  'Timber & parquet': `
herringbone|Herringbone oak|3d261e 985632 dfa061 5c382c
basketparquet|Basket parquet|392621 b87540 e5ba7a 74412b
versailles|Palace parquet|34211e 905032 e0ac68 60311f
chevronwood|Chevron walnut|2b1d20 78422b b9824d 4b2a25
teakdeck|Teak ship deck|312725 985b40 cd905d 665f4e
bamboo|Split bamboo|463a22 af934c e0c579 625a2f
sawnlogs|End grain rounds|493125 936240 e2b77b 643523
marquetry|Star marquetry|251c24 6e382e eabf70 354658
crossbrace|Barn boards|332726 875f40 c39970 614533
blackwood|Ebony inlay|241c21 43333a 82706c c49548
driftplank|Salvaged planks|302d29 8c7054 c8ac84 4d6c6d
latticewood|Cedar lattice|351c20 90402d e1844a 553323`,
  'Stone & masonry': `
limestone|Limestone ashlar|494034 b8a385 e6d8b8 806b58
granite|Dressed granite|242730 767b86 b0b6bc 535463
hexbasalt|Basalt columns|161827 484657 787582 393b49
rustica|Rustic masonry|3f2a22 86614e c0986e 705040
pavonazzo|Veined marble|54433f cdbfbb f7ecd2 755672
travertine|Travertine|796044 c6a172 f1d399 8d704a
opus|Roman opus|554030 b18d6a e7d1a0 975338
onyxhall|Onyx borders|151621 31313c 62616e d0aa61
vaultstone|Vault paving|29252b 675a58 a08c77 473938
chessmarble|Chess marble|373539 c2b99f ffefce 3a4754
rosebrick|Rose brick bond|543632 a95b47 e1a979 723738
blueclinker|Fired clinker|3f3941 625465 9e8a7a 394555`,
  'Ceramics & mosaics': `
azulejo|Cobalt rosettes|3e5759 d6e3cf fff6de 265986
lotusporcelain|Lotus porcelain|315755 589995 c7d7b4 f3db9b
sunmosaic|Sunburst mosaic|682e1f b85a31 f6be63 f7e2a5
olivetile|Olive wreaths|404832 829164 bcd09b f4dea6
claylozenge|Clay lozenges|5b392e af6244 e6a774 663f36
windrose|Compass roses|323d44 738d86 c6d3bc c38e45
cubicmosaic|Tumbling blocks|523a37 9a5c46 e6ac73 604354
waveceramic|Wave scales|173844 246b7d 62b6bf d1dfcc
blackoctagon|Ivory octagons|2c2930 cfc7b1 f6eccd 353247
kilntile|Glazed squares|522b2a a54331 d5814e f2bb76
bluefret|Meander tile|183746 44798a 84b3be e9d9a1
moonceramic|Crescent court|24283f 41426d 8184ae e1dcad`,
  'Foundry & workshop': `
riveted|Riveted plates|191d29 53616c 99a8af b58d4c
diamondplate|Diamond plate|29272a 666363 aca792 403b3a
brassgear|Brass clockwork|2b2527 765136 d1a051 453633
ironmesh|Iron grating|141722 4b565f 818e8d 313441
copperpipe|Pipe channels|1d272c 984e34 dc9755 497870
copperhex|Copper honeycomb|372927 9e5639 e19b66 57786f
steelgrill|Vent panels|1e2329 656e72 a4aa9c 383b43
yardsteel|Yard steel|242529 504c4b 8b8573 d6a446
goldleaf|Gilded panels|53391e b3833b f0ce70 714829
chainmail|Chain mesh|171b22 5f6872 acb9b6 35394a`,
  'Glass & crystal': `
prismglass|Prism glass|141d3b 416893 a5e6f4 914ba2
seaglass|Sea glass|1f464a 408376 9ad3c5 9dbc7c
cathedralglass|Rose window glass|1f2038 4e518b 95a3d8 b64358
malachite|Malachite slabs|142b2e 246454 61ac85 3a9077
obsidian|Obsidian fractures|0e131f 28283d 58536d 593b74
runicfloor|Rune circles|1b202c 3c4455 687794 73eadd
aetherglass|Astral lens|241838 514270 9988b8 f0c282
iceblock|Ice blocks|375a7a 80bacc d2f5ee 6a9db7
amberfloor|Amber facets|55251b b56225 ffc86a af3527
crystalgarden|Crystal clusters|30223d 504364 ae89c9 7086d9`,
  'Textiles & mats': `
tatami|Tatami mats|403b22 b5a65f dec57d 2b4840
reedmat|Reed matting|4d341e a0793a d5a651 714324
kilim|Kilim diamonds|3b232b 93352d cf6442 eab765
houndstooth|Houndstooth|26242c 4d4750 bdb29c d3ccb7
royalbrocade|Court brocade|311d32 69243d a84150 dca753
patchrug|Patchwork wool|3c3332 995b44 d3976f 3a666f
tartan|Tartan weave|142833 265047 467463 a14140
fleece|Fleece rugs|4a3027 aa8668 e2cca9 795644`,
};
const lands = {
  'Orchards & wildflowers': `
cornfield|Corn rows|4b481f 868e37 c1b957 eadb88
ricepaddy|Rice paddies|364b31 677539 b0b655 708c70
lavender|Lavender fields|343728 52603a 9c9b57 a184d0
orchardgrass|Windfall orchard|364425 70803a 94aa51 bd4830
redpoppies|Poppy meadow|354926 627837 909d46 e65036
cottonfield|Cotton rows|4e4228 777344 9c9c57 fbf1cc
fernbank|Fern cover|19342a 385d34 5f8b45 9faf5f
briar|Briar patch|332e23 574d2d 856637 9e374b
blossom|Cherry petals|4b4931 7c794d b39c6c fac6c3
fungal|Fungal colony|35263a 51415a 785571 84dbc9`,
  'Wastes & highlands': `
saltflat|Salt polygons|8b817c c2bba6 e8dbc4 b7cfcc
rustmesa|Mesa strata|6f3022 a04d2c d67c47 f0ac6d
snowdunes|Wind-packed snow|7893ad b2c9df dbe9eb f6f9fa
scree|Mountain scree|3a3740 646067 958c89 a59782
caldera|Cooling lava|211c28 3b3440 665359 f26b25
sulfurfield|Sulphur crust|63522d 897b35 bba93b e1cd62
coalfield|Coal seam|18191e 302f35 46464d 898884
dragonbone|Bone wastes|5a3b2b 95684c b58961 dfc9a0
crackedmud|Dried lake bed|4b3229 896042 b08962 6c462e
cinderfield|Smouldering ash|2e2025 463435 68504c ef873d`,
  'Trails & causeways': `
milestone|Imperial road|363337 837e6f b5af96 575955
tramwood|Timber sleepers|29272a 77604b a18b70 4c4240
corduroy|Log causeway|302521 855638 b67e4d 533423
oysterpath|Shell path|776647 ae9670 d9b587 fae6cc
leafpath|Pressed leaf trail|372720 69452d 986c3c e2a240
horsetrack|Hoofprints|432e26 775031 ab7d49 4e3424
dustroad|Dust road|7b5335 b57b4a d7a367 845b3b
redsetts|Fan paving|512e29 994d35 c87953 754636
blackpavers|Obsidian road|181e25 414654 747c86 a98a53
marshstones|Marsh stepping stones|1b3736 355753 618076 908776
shellbrick|Quay bricks|3a3b3b a1785e bd9f87 677676
canalgrate|Drain paving|303635 6b685d a19679 42484b`,
  'Water, reefs & ice': `
oceanfoam|Whitecaps|164468 256487 499aab d0f6ea
coralbed|Coral reef|154749 277477 58a699 e9786b
kelpforest|Kelp beds|143738 215353 376f67 7f994a
lotuspool|Flowering lotus|1e4a4b 316160 457d77 efc4bd
sulphurpool|Mineral springs|416455 578f7d 7dc6b1 ecd68b
floatice|Pack ice|265374 497e9a 77b3ba c1dfe8
glacialrift|Glacial rifts|335e7c 81a8c7 b5cedd 32597e
tarbog|Tar pools|201c25 342b31 564340 a39071
luminoussea|Luminous shallows|12203c 183d62 286788 59f0ec
bloodtide|Crimson tide|371c30 7d2f3d a44343 e58f80`,
  'Otherworlds': `
stardust|Astral dust|111329 282344 463761 ffe0ac
sporecloud|Spore forest|2d2347 55457c 875798 c7f08f
graveearth|Grave soil|241c20 48362c 674b39 958467
voidrifts|Void rifts|171322 282134 452e4d a373df
emberstream|Magma floes|3b161d b73017 ec6c22 432a31
dragonhoard|Loose coins|4b2d1f 89612b c39539 f8d272`,
};

export const materials = new Map();
function read(groups, outdoor) {
  return Object.entries(groups).map(([title, data]) => {
    const labels = {};
    for (const row of data.trim().split('\n')) {
      const [id, label, colors] = row.split('|');
      const palette = colors.split(' ');
      materials.set(id, {id,label,palette,outdoor,group:title});
      labels[id] = label;
    }
    return [title, labels];
  });
}
export const interiorMaterialGroups = read(halls, false);
export const exteriorMaterialGroups = read(lands, true);
export const interiorMaterials = Object.assign({}, ...interiorMaterialGroups.map(([,labels]) => labels));
export const pathEdges = {
  none:'Plain edge', verge:'Grass verge', curb:'Stone kerb', track:'Wheel tracks',
  rail:'Railway', rope:'Rope border', runes:'Runic border',
};

// Use precisely the same offset lines to draw the full road and to cut
// visible fragments at the fog boundary on the host.
export function pathLines(o) {
  const edge=o.pathEdge,w=o.pathWidth;
  const h=edge==='track'||edge==='rail'?.26:.446;
  const nodes=o.route.map(([a,b])=>[(a-.5)*Math.max(0,o.w-w),(b-.5)*Math.max(0,o.h-w)]);
  const line=sign=>nodes.map(([x,y],i)=>{
    const p=nodes[i-1]||nodes[i],q=nodes[i+1]||nodes[i];
    const dx=q[0]-p[0],dy=q[1]-p[1],t=sign*h*w/(Math.hypot(dx,dy)||1);
    return [x-dy*t,y+dx*t];
  });
  return [edge==='rail'?nodes:[],line(-1),line(1)];
}
// Separate paths leave the existing world-space centreline for the grid.
export function drawPathEdges(g,o,px) {
  const edge=o.roadTrim?.edge??o.pathEdge;
  if(!edge||edge==='none'||!Object.hasOwn(pathEdges,edge)||!o.roadTrim&&!(o.route?.length>=2))return;
  const w=o.roadTrim?.width??o.pathWidth;
  const lines=o.roadTrim?.lines||pathLines(o);
  const path=index=>{
    const curve=new Path2D();
    if(o.roadTrim){
      for(const [a,b,x,y] of lines[index]){curve.moveTo(a,b);curve.lineTo(x,y)}
    }else for(const [a,b] of lines[index])curve.lineTo(a,b);
    return curve;
  };
  g.save();
  if(!o.roadTrim) {
    g.translate(o.x,o.y);
    g.rotate(o.angle*Math.PI/180);
  }
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  const unit = Math.min(1.35, w);
  const mark = (p, width, color, dash = []) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.setLineDash(dash.map(d => d*unit));
    g.stroke(p);
  };
  if (edge === 'rail') mark(path(0), w*.82, '#452e24dc', [.11,.24]);
  for (const side of [1,2]) {
    const p = path(side);
    if (edge === 'rail') {
      mark(p, .13*unit, '#211d24');
      mark(p, .082*unit, '#6d767a');
      mark(p, .027*unit, '#d3cebc');
    } else if (edge === 'curb') {
      mark(p, .118*unit, '#342821');
      mark(p, .094*unit, '#c6b194', [.29,.033]);
      mark(p, .041*unit, '#827b72', [.29,.033]);
    } else if (edge === 'verge') {
      mark(p, .11*unit, '#39572bbf');
      if (px > 4) mark(p, .134*unit, '#859a47', [.06,.04,.13,.03,.04,.08]);
    } else if (edge === 'track') {
      mark(p, .119*unit, '#46211491');
      mark(p, .037*unit, '#25100f44');
    } else if (edge === 'rope') {
      mark(p, .077*unit, '#42291c');
      mark(p, .046*unit, '#d3aa62', [.052,.02]);
      mark(p, .124*unit, '#543829', [.12,.82]);
    } else {
      mark(p, .11*unit, '#172643b3');
      mark(p, .051*unit, '#94f5ed', [.15,.04,.032,.069,.17,.08]);
    }
  }
  g.restore();
}
