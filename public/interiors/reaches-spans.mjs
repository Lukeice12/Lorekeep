import { floor } from './model.mjs';
import { drawing, exterior, regular } from './reaches-drawing.mjs';

// Draw from the island outwards, then turn the complete scene, including the
// landings of the Bellspan's second deck, to the compass bearing on the atlas.
const designs = {
  north:{ turn:-90, shore:'dune', road:'track', deck:'oldroad', width:21, pier:'shale' },
  west:{ turn:180, shore:'pine', road:'trail', deck:'moss', width:13, pier:'oak' },
  east:{ turn:0, shore:'snow', road:'boardwalk', deck:'ash', width:15, pier:'walnut' },
  south:{ turn:90, shore:'meadow', road:'brickroad', deck:'flagstone', width:18, pier:'brickroad' },
};
const length = 236, breadth = 112, mid = breadth / 2;
const piers = [40,66,92,118,144,170,196];

function shores(a, direction, design) {
  const { put, poly, line, oval, random } = a;
  for (const sign of [-1,1]) {
    const outward = sign > 0;
    const coast = [39,31,34,27,42,37,29,39,33,40,28,33,36,26,34];
    const shore = (style, shift) => {
      const edge = outward ? length : 0;
      const points = coast.map((base, i) => [edge-sign*(base + shift + (outward ? 4*Math.sin(i*3) : 0)),i*8]);
      poly(style, [[edge,0],...points,[edge,breadth]]);
    };
    shore('water', 12);
    shore(outward ? direction==='north' ? 'clay' : 'pebbles' : 'ice', 4);
    shore(outward ? design.shore : 'snow', 0);
    line(outward ? design.road : 'flagstone',design.width-3,
      outward ? [190,mid] : [0,mid], outward ? [length,mid] : [46,mid]);
    for (const s of [-1,1]) {
      for (let i=0;i<8;i++) {
        const x = (outward ? 218 : 17) + random()*15-7;
        const y = mid+s*(18+i*4.4);
        const tree = !outward ? 'snow-fir' : {north:'stump',west:'tree',east:'snow-fir',south:'tree'}[direction];
        put(i%3===0 ? 'boulder' : tree,x,y,0,1.55+random()*.95);
      }
      for (const x of [51,100,159,181]) {
        const y = mid+s*(27+random()*20);
        const points = regular(x,y,5+random()*4,7,20,3+random()*2);
        poly('ice',points);
        oval('snow',x-1,y-.5,3.8,1.7);
      }
      if (!outward) {
        put('sun-banner',24,mid+14*s,0,2.4);
        put('brazier',17,mid+11*s,0,2);
      }
    }
  }
}

function walkway(a, direction, design) {
  const {put, rect, poly, light} = a;
  const w = design.width;
  // The six clear spans are independently editable and can be damaged or
  // removed without deleting a whole crossing.
  for (const [i,x] of piers.entries()) {
    poly('night',regular(x,mid,10,8,22.5,w/2+9));
    poly(design.pier,regular(x,mid,9,8,22.5,w/2+7.5));
    for (const s of [-1,1]) {
      const y = mid + s*(w/2+3.1);
      if (direction==='west') {
        put('tree',x,y,i*37,3.7);
        put('mushrooms',x-4,y,0,1.5);
      } else {
        put('column',x,y,0,4.8);
        put({north:'brazier',east:'lantern',south:'clock-train'}[direction],x,y,0,
          direction==='south' ? 1.65 : 3.8);
      }
      for (const side of [-1,1]) light(x+5.5*side,mid+s*(w/2-.6),1.7);
    }
    if (i===6) continue;
    const deck = Object.assign(rect(design.deck,x+13,mid,26,w), {
      structure:'bridge', walkable:true, elevation:5, name:'Span '+(i+1), durability:{hp:120,max:120},
    });
    if (direction==='north' && i===4) {
      deck.durability.hp = 65;
      put('rubble',x+11,mid+7,15,2);
      put('rubble',x+13,mid+5,87,1.4);
    }
    for (const s of [-1,1]) {
      const edge = mid+s*(w/2-.25);
      const rail = put('railing',x+13,edge,0,1.4);
      Object.assign(rail,{w:15,h:1,cover:'half',blocksMove:true});
      if (direction==='east') for (let j=0;j<6;j++) {
        const lamp = put('lantern',x+7+j*2.35,edge+Math.sin(j*1.3)*.65,0,1.4+(j%3)*.3);
        lamp.name = 'Firefly roost';
      }
    }
  }
  for (const x of [31,205]) {
    rect(design.deck,x,mid,18,w);
    for (const s of [-1,1]) {
      const y = mid+s*(w/2+1);
      poly('night',regular(x,y,6,8,22.5));
      put('column',x,y,0,6);
      put('ice-prism',x,y,0,2.35);
    }
  }
}

function regionDetails(a, direction) {
  const {put, line, rect, oval, span} = a;
  if (direction==='north') {
    for (const s of [-1,1]) {
      for (const d of [-1,1]) rect('track',118,mid+5*s+d*1.7,188,1.4);
      for (const x of [75,105,182]) put('covered-wagon',x+s*4,mid+5*s,s*90,1.8);
      put('tent',221,mid+14*s,s*90,2);
      put('mine-cart',213,mid+12*s,90,1.6);
      put('campfire',227,mid+10*s,0,1.5);
      for (let i=0;i<7;i++) put(i%2 ? 'rubble' : 'stump',211+i*2,mid+s*(30+i*1.7),15*i,1.65);
    }
    for (const x of [43,118,193]) put('sun-banner',x,mid,90,1.8);
  } else if (direction==='west') {
    // Two outboard rope walks start halfway across the span.
    for (const s of [-1,1]) {
      const nodes = [[118,mid+s*10],[144,mid+s*24],[173,mid+s*25],[202,mid+s*19],[225,mid+s*32]];
      for (let i=1;i<nodes.length;i++) span(nodes[i-1],nodes[i],3.2,'boardwalk',15).name = 'Root walk';
      for (const [x,y] of nodes.slice(1)) {
        Object.assign(oval('oak',x,y,5.5),{structure:'platform',elevation:15,walkable:true});
        put('tree',x+1,y+s*3,0,2.45);
        put('ladder',x-2,y-s*2,28*s,1.5).structure = 'stairs';
      }
      for (let i=0;i<7;i++) put('tree',229-i*2.8,mid+s*(14+i*5),i*30,2.2);
    }
    for (const x of piers) put('stag-banner',x,mid+4,90,1.35);
  } else if (direction==='east') {
    for (const s of [-1,1]) {
      for (const x of piers) {
        const v=mid+s*10;
        line('ash',.65,[x-7,v],[x-4,v+s*5],[x,v+s*6],[x+4,v+s*5],[x+7,v]);
        for (const dx of [-5,-3,3,5]) put('lantern',x+dx,v+s*(6-.65*Math.abs(dx)),0,1.7);
      }
      for (let i=0;i<7;i++) put('snow-fir',228+Math.sin(i)*3,mid+s*(13+i*5.5),0,2.3);
      put('woodpile',222,mid+10*s,0,2);
      put('cart',214,mid+10*s,90,1.8);
    }
    for (const x of [53,105,157]) put('mosaic',x,mid,45,2.4);
  } else {
    for (const x of [55,88,121,154,187]) put('mine-cart',x,mid,90,1.85);
    for (let x=2;x<length;x+=2.5) rect('walnut',x,mid,.52,5.7);
    for (const s of [-1,1]) {
      rect('night',length/2,mid+s*2,length,.5);
      rect('ash',length/2,mid+s*2,length,.2);
      for (const y of [15,25,35]) { put('garden',219,mid+y*s,0,2.1);put('hay',228,mid+y*s,0,2); }
    }
    const floorBelow = floor('Sheltered pilgrim gallery');
    a.plan.floors.push(floorBelow);
    const below = drawing(floorBelow);
    Object.assign(below.rect('deepwater',length/2,mid,length,breadth),{layer:'ground',locked:true,name:'Map background'});
    below.room('Pilgrim gallery','night',118,mid,176,16);
    below.rect('marble',118,mid,175,8).layer = 'indoor';
    for (const x of piers) for (const s of [-1,1]) {
      below.put('column',x,mid+s*5,0,2.2);
      below.put('brazier',x,mid+s*5,0,1.2);
      below.window(x,mid+s*8,0,6);
      if (x<196) below.put('pew',x+13,mid+s*6,0,2);
    }
    for (const x of [34,202]) {
      Object.assign(put('stairs',x,mid+5,90,1.3),{ toFloor:floorBelow.id, name:'Down to the pilgrim gallery' });
      Object.assign(below.put('stairs',x,mid+5,90,1.3),{ toFloor:a.street.id, name:'Up to the railway' });
    }
  }
}

export function bridge(options) {
  const {direction, name} = options.site;
  const design = designs[direction];
  const a = exterior(options,length,breadth,'deepwater',name);
  shores(a,direction,design);
  walkway(a,direction,design);
  regionDetails(a,direction);
  const {plan} = a;
  if (design.turn%180) [plan.width, plan.height] = [breadth,length];
  for (const level of plan.floors) for (const o of level.objects) {
    if (o.layer === 'ground') {
      Object.assign(o, {x:plan.width/2,y:plan.height/2,w:plan.width,h:plan.height});
      continue;
    }
    if (design.turn === -90) [o.x,o.y] = [o.y,length-o.x];
    if (design.turn === 90) [o.x,o.y] = [breadth-o.y,o.x];
    if (design.turn === 180) [o.x,o.y] = [length-o.x,breadth-o.y];
    o.angle += design.turn;
  }
  return plan;
}
