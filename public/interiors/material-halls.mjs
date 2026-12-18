import { materials } from './materials.mjs';

const turn = Math.PI * 2;
const pale = '#fff1cb85', shadow = '#1f132572';
function repeat(n, draw) { for (let i=0; i<n; i++) draw(i); }

// Each joint and bit of grain belongs to a physical board, tile or panel.
// The same face is redrawn across the boundary of the repeating canvas.
export function hallTile(key, ink) {
  const {canvas, g, n, rand, pick, at, dot, line, wash, weather} = ink;
  const [inked, base, sun, accent] = materials.get(key).palette.map(c => '#' + c);
  const rotate = (angle, draw) => {g.save(); g.rotate(angle); draw(); g.restore();};
  const cells = (cols, rows, shift, draw) => {
    const w = n / cols, h = n / rows;
    repeat(rows, row => repeat(cols, col => at(w * (col + .5 + (row%2)*shift), h * (row + .5),
      Math.hypot(w,h) * .81, 0, () => {
        g.scale(w/100, h/100);
        draw(col, row);
      })));
  };
  const rect = (x,y,w,h,fill,border=inked,weight=1.5) => {
    if (fill) {g.fillStyle = fill; g.fillRect(x,y,w,h);}
    if (border) {g.strokeStyle = border; g.lineWidth = weight; g.strokeRect(x,y,w,h);}
  };
  const ring = (x,y,r,stroke,width=1.4) => {
    g.beginPath(); g.arc(x,y,r,0,turn); g.strokeStyle = stroke; g.lineWidth = width; g.stroke();
  };
  const tile = (points, fill, width=1.7) => {
    g.beginPath();
    for (let i=0; i<points.length; i+=2) g.lineTo(points[i],points[i+1]);
    g.closePath();
    g.fillStyle = fill; g.fill();
    g.strokeStyle = inked; g.lineWidth = width; g.stroke();
  };
  const radial = (teeth, radius, inside = radius, offset = 0) =>
    Array.from({length:teeth*2}, (_, i) => {
      const t = i * Math.PI / teeth + offset, r = i%2 ? inside : radius;
      return [r*Math.cos(t), r*Math.sin(t)];
    }).flat();
  const pin = (x,y,r) => {
    dot(x,y+.9,r+1,r+1,inked);
    dot(x,y,r,r,wash(x-r,y-r,x+r,y+r,sun,accent,base));
    dot(x-.26*r,y-.38*r,r*.43,r*.34,'#fff5d4cb');
  };
  const face = (tone=base, gloss=false) => {
    const texture = gloss ? [sun, tone, accent, tone, sun] : [tone, tone, tone, inked];
    rect(-50,-50,100,100,wash(-45,-55,19,84,...texture),inked,2.4);
    line(pale,1.8,-47,47,-47,-47,47,-47);
    line(shadow,2.1,47,-48,47,47,-47,47);
    if (!gloss) rect(-45,-45,90,90,pick(['#ffffff0d','#ffffff15','#27161512','#38192309']),null);
  };
  const grain = (x,y,w,h,paint,grainLines=9) => {
    rect(x,y,w,h,wash(x,y,x,y+h,sun,paint,paint,inked),inked,1);
    g.save();
    g.beginPath(); g.rect(x+1,y+1,w-2,h-2); g.clip();
    const cx = x + w*(.22 + rand()*.59), cy = y+h*(.25+rand()*.5), k = Math.min(7,h*.18);
    repeat(grainLines, i => {
      const ty = y + rand()*h;
      const bend = Math.sign(ty-cy)*(.5+2.7*rand());
      g.beginPath(); g.moveTo(x,ty);
      g.bezierCurveTo(cx-k*3,ty-1,cx-k*2,ty+bend,cx,ty+bend);
      g.bezierCurveTo(cx+k*3,ty+bend,cx+k*4,ty+1,x+w,ty-1.6);
      g.lineWidth = .55 + rand()*.61;
      g.strokeStyle = i%3 ? '#311c1780' : '#ffebbd77'; g.stroke();
    });
    if (rand()<.52) {
      dot(cx,cy,k*1.35,k*.38,inked+'a0');
      dot(cx,cy,k*.96,k*.19,sun+'9b');
    }
    g.restore();
  };
  const vein = (paint, weight=1.8, points=8) => {
    let v = -31+rand()*53;
    const coords=[];
    for (let i=0; i<=points; i++) {
      v += rand()*14-6;
      coords.push(i*100/points-50, Math.max(-48,Math.min(48,v)));
    }
    line(paint,weight,...coords);
    line('#fff0d758',weight*.56,...coords.map((val,i) => i%2 ? val+1.4 : val));
  };
  const petals = (count, distance, long, wide, color, angle=0) => {
    repeat(count, i => rotate(i*turn/count + angle, () => {
      dot(0,-distance,wide,long,inked);
      dot(-.8,-distance-1,wide*.85,long*.9,color);
      line(pale,1.3,0,-distance-long*.67,0,-distance+long*.71);
    }));
  };
  const octagon = [-21,-50,21,-50,50,-21,50,21,21,50,-21,50,-50,21,-50,-21];
  const hexagon = (cols,rows,draw) => cells(cols,rows,.5,(col,row) => {
    tile([0,-66,50,-33,50,33,0,66,-50,33,-50,-33],wash(-42,-47,39,62,sun,base,base,inked),3);
    line(pale,1.8,-47,29,-47,-31,0,-62,47,-31);
    draw(col,row);
  });
  const facets = (count, spokes, primary, alt) => {
    const pts = [];
    repeat(count,i => {
      const a = i*turn/count, length = 50 / Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
      pts.push([length*Math.cos(a),length*Math.sin(a)]);
    });
    const x = rand()*23-12, y = rand()*29-13;
    repeat(count,i => tile([x,y,...pts[i],...pts[(i+1)%count]],
      wash(x,y,...pts[i],i%spokes ? primary : alt,i%3 ? base : sun),.93));
    dot(x,y,3,3,pale);
  };
  const timber = () => {
    if (key === 'sawnlogs') {
      cells(7,8,.5,() => {
        const r = 43+rand()*6;
        dot(0,0,r,r*1.11,inked);
        dot(-1,-1,r*.88,r*.96,wash(-38,-40,42,38,sun,base));
        g.scale(1,1.1);
        repeat(7,i => ring(-4,1,3+i*5+rand()*2,'#49271792',1.8));
        rotate(rand()*turn,() => line(inked,1.9,6,-5,18,-2,31,-5,42,-3));
      });
    } else if (key === 'bamboo' || key === 'teakdeck' || key === 'driftplank') {
      const bamboo = key==='bamboo', salvage = key==='driftplank';
      cells(bamboo ? 14 : salvage ? 9 : 12, 3,.5,(i,j) => {
        g.rotate(Math.PI/2);
        grain(-50,-50,100,100,salvage&&!(i%3) ? accent : base,16);
        if (bamboo) {
          const join = -30 + rand()*60;
          rect(join,-49,3,98,accent);
          line(pale,2,join-2,-44,join-2,46);
        } else {
          for (const side of [-1,1]) {
            if (salvage) line(inked,2,50*side,-30,37*side,-11,28*side,-21);
            g.save(); g.scale(.29,1); pin(147*side,j%2 ? 18:-18,6); g.restore();
          }
        }
      });
    } else if (key === 'herringbone') {
      // Alternating three-to-one runs make interlocking right-angle elbows.
      const u=n/18;
      repeat(18,y => repeat(3,i => {
        const x=(i*6+y)%18;
        for (const [cx,cy,a] of [[x+1.5,y+.5,0],[x-.5,y+1.5,Math.PI/2]])
          at(cx*u,cy*u,2*u,a,()=>grain(-1.5*u,-u/2,3*u,u,pick([base,base,accent]),7));
      }));
    } else if (key === 'chevronwood') {
      cells(6,12,0,(i) => {
        g.transform(1,i%2 ? -1 : 1,0,1,0,0);
        grain(-50,-50,100,100,i%2?base:accent,13);
      });
    } else if (key === 'latticewood') {
      cells(6,6,0,() => {
        rect(-50,-50,100,100,inked);
        for (const a of [-1,1]) rotate(a*Math.PI/4,() => grain(-70,-9,140,18,base,4));
        rect(-50,-50,100,100,null,accent,8); pin(0,0,6);
      });
    } else cells(key==='basketparquet'?6:3,key==='basketparquet'?6:3,0,(col,row) => {
      if ((col+row)%2) g.rotate(Math.PI/2);
      repeat(4,i => grain(-50,i*25-50,100,25,i%3 ? base : accent));
      if (key === 'basketparquet') return;
      rect(-48,-48,96,96,null,inked,4);
      if (key === 'blackwood') {
        rect(-44,-44,88,88,null,accent,1.5);
        rotate(Math.PI / 4, () => rect(-31,-31,62,62,null,accent,2));
        for (const a of [-37,37]) for (const b of [-37,37]) pin(a,b,3);
      } else if (key === 'marquetry') {
        tile(radial(8,45,24),accent);
        tile(radial(8,34,11),sun);
        tile(radial(4,17,7,Math.PI/4),inked);
      } else if (key === 'crossbrace') {
        for (const a of [-1,1]) {
          rotate(a*Math.PI/4,() => grain(-62,-6,124,12,base,4));
          for (const b of [-1,1]) pin(a*39,b*39,2.7);
        }
      } else {
        rect(-42,-42,84,84,null,sun,3);
        rotate(Math.PI/4,() => {
          rect(-30,-30,60,60,null,inked,8);
          rect(-30,-30,60,60,null,sun,4);
          repeat(3,i => grain(-23,i*16-24,46,16,i===1 ? accent:base,4));
        });
      }
    });
  };
  const masonry = () => {
    if (key==='hexbasalt') return hexagon(7,8,() => {
      tile(radial(3,43,43,Math.PI/6),pick([base,accent]),2.4);
      vein(shadow,1.8,5);
    });
    const [cols,rows,offset]=({
      limestone:[4,7,.5], granite:[4,4,0], rustica:[6,8,.5], pavonazzo:[3,3,0],
      travertine:[3,6,.45], opus:[4,4,0], onyxhall:[3,3,0], vaultstone:[5,5,0],
      chessmarble:[6,6,0], rosebrick:[5,12,.5], blueclinker:[7,7,0],
    })[key];
    cells(cols,rows,offset,(i,j) => {
      const dark = key==='chessmarble' && (i+j)%2;
      if (key==='opus') {
        if ((i+j)%2) g.rotate(Math.PI/2);
        rect(-49,-49,62,98,base,inked,2);
        rect(14,-49,35,48,sun,inked,2);
        rect(14,0,35,49,accent,inked,2);
        line(pale,1,-46,46,-46,-46,10,-46);
      } else if (key==='blueclinker') {
        if ((i+j)%2) g.rotate(Math.PI/2);
        repeat(2,k=>rect(-50,-50+k*50,100,50,wash(0,-50+k*50,0,k*50,sun,base,accent)));
      } else if (key==='rustica') {
        const c = () => 4+rand()*11;
        tile([-50,-50+c(),-50+c(),-50,50-c(),-50,50,-50+c(),50,50-c(),50-c(),50,-50+c(),50,-50,50-c()],
          wash(-40,-45,26,63,sun,base,accent),3);
      } else face(dark ? accent:base);
      if (key==='vaultstone') {
        tile(octagon, base,2.5);
        rect(-35,-35,70,70,null,accent,3);
        for (const x of [-30,30]) for (const y of [-30,30]) pin(x,y,2.5);
      }
      if (key==='onyxhall') {
        rect(-44,-44,88,88,null,accent,1.4);
        rect(-39,-39,78,78,null,sun,.7);
        for (const a of [-1,1]) for (const b of [-1,1])
          tile([a*48,b*48,a*31,b*48,a*48,b*31],accent);
      }
      if (key==='pavonazzo' || key==='chessmarble' || key==='onyxhall') {
        g.rotate((i+j)%2 ? Math.PI/2 : 0);
        repeat(key==='pavonazzo'?5:2,() => vein(dark||key==='onyxhall'?pale:accent+'a4',.36+rand()*1.25,12));
      } else {
        if (key==='travertine') repeat(6,() => vein(accent+'72',1.2));
        const count = key==='granite'?94:24;
        repeat(count, () => dot(rand()*94-47,rand()*94-47,rand()*(key==='travertine'?4:1.75)+.35,rand()*1.54+.3,
          pick([pale,shadow,accent+'82']),rand()*.63));
        if (key==='limestone' || key==='rosebrick') {
          const x = rand()*50-25;
          line(shadow,2,x,-48,x+6,-30,x+2,-25,x+17,-14);
          if (key==='rosebrick') line(pale,3,-47,-43,43,-43);
        }
      }
    });
  };
  const ceramic = () => {
    if (key==='waveceramic') return cells(6,12,.5, () => {
      const facet = pick([base,base,accent]);
      g.scale(1,2);
      dot(0,0,50,50,inked);
      dot(0,0,48,48,facet);
      repeat(4,i => ring(0,0,8+i*10,i%2?sun:inked,2));
    });
    if (key==='cubicmosaic') return hexagon(6,8,() => {
      tile([0,0,-50,-33,0,-66,50,-33],sun);
      tile([0,0,-50,-33,-50,33,0,66],accent);
    });
    const amount = ['sunmosaic','windrose'].includes(key) ? 3 : key==='kilntile'?8:5;
    cells(amount,amount,0,(i,j)=>{
      face((i+j)%2 && key==='kilntile'?accent:base);
      if (key==='blackoctagon') {
        tile(octagon,sun,2.6);
        for(const x of [-50,50]) for(const y of [-50,50]) {
          g.save(); g.translate(x,y); tile(radial(2,25,25),accent); g.restore();
        }
      } else if (key==='kilntile') {
        rect(-42,-42,84,84,null,'#ffb04eab',4);
        rect(-33,-33,66,66,null,shadow,1.3);
        line('#fffac08f',3,-25,-29,26,-29);
      } else if (key==='bluefret') {
        const points=[-50,-39,35,-39,35,29,-15,29,-15,1,7,1,7,13,-1,13];
        line(accent,8,...points); line(accent,8,-39,-39,-39,47,50,47);
      } else if (key==='moonceramic') {
        g.rotate((i%2)*Math.PI);
        dot(0,0,32,32,accent); dot(10,-6,29,29,base);
        tile(radial(4,13,4),sun); repeat(4,k=>rotate(k*turn/4,()=>pin(35,35,2.8)));
      } else if (key==='claylozenge') {
        tile(radial(2,49),sun); tile(radial(2,37),base); tile(radial(2,14),accent);
      } else if (key==='windrose') {
        for (const r of [30,39,44]) ring(0,0,r,inked);
        tile(radial(8,45,12),accent);
        tile(radial(4,47,9),sun);
        pin(0,0,5);
      } else if (key==='azulejo') {
        rect(-47,-47,94,94,null,accent,2);
        petals(4,25,22,10,accent); petals(4,15,12,5,accent,Math.PI/4);
        for (const a of [-50,50]) for (const b of [-50,50]) ring(a,b,23,accent,4);
        pin(0,0,6);
      } else if (key==='lotusporcelain') {
        petals(7,25,19,11,accent); petals(7,14,13,6,sun,.42); pin(0,0,6.2);
      } else if (key==='sunmosaic') {
        ring(0,0,44,accent,3); tile(radial(16,43,16),sun); dot(0,0,16,16,inked); pin(0,0,13);
        repeat(9,k => line(shadow,.7,-50,k*10-40,50,k*10-40));
        repeat(9,k => line(shadow,.7,k*10-40,-50,k*10-40,50));
      } else {
        ring(0,0,31,inked,2);
        repeat(13,k => rotate(k*turn/13, () => {
          dot(1,-34,5,10,accent,.74); dot(-1,-27,4,9,sun,-.63);
        }));
        pin(0,0,4);
      }
    });
  };
  const metal = () => {
    if (key==='chainmail') return cells(13,16,.5, () => {
      ring(0,0,56,inked,17); ring(0,0,56,sun,8); ring(0,0,38,accent,5);
    });
    if (key==='copperhex') return hexagon(7,8,(i,j) => {
      if ((i+j)%3===0) tile(radial(3,42,42,Math.PI/6),accent+'c7');
      pin(0,0,6);
    });
    const grid = key==='diamondplate'?10:key==='ironmesh'?7:4;
    cells(grid,grid,0,(i,j)=>{
      const brass = key==='brassgear';
      if (key==='ironmesh') {
        rect(-50,-50,100,100,inked);
        for (const a of [-1,1]) rotate(a*Math.PI/4,()=>rect(-69,-9,138,18,wash(0,-9,0,9,sun,base,accent)));
        pin(0,0,6);
        return;
      }
      if (key==='diamondplate') {
        g.rotate((i+j)%2 ? Math.PI/4 : -Math.PI/4);
        tile([-44,0,0,-11,44,0,0,11],sun);
        tile([-44,0,44,0,0,11],accent);
        return;
      }
      face(base,true);
      if (brass) {
        tile(radial(16,44,35),inked);
        tile(radial(16,41,33),sun);
        ring(0,0,23,base,9);
        repeat(7,k=>rotate(k*turn/7,()=>dot(23,0,6.4,6.4,inked)));
        pin(0,0,11);
      } else if (key==='copperpipe') {
        rect(-50,-50,100,100,accent);
        for (const x of [-32,0,32]) {
          rect(x-11,-51,22,102,wash(x-11,0,x+11,0,inked,sun,base,inked),null);
          rect(x-14,6,28,12,base);
          line(pale,2,x-12,8,x+13,8);
        }
      } else if (key==='steelgrill') {
        if ((i+j)%2) g.rotate(Math.PI/2);
        repeat(6,k => {
          rect(-37,k*12-36,74,7,inked);
          line(pale,2,-36,k*12-28,36,k*12-28);
        });
      } else if (key==='goldleaf') {
        rect(-40,-40,80,80,null,sun,3);
        petals(4,18,18,9,sun,Math.PI/4); pin(0,0,10);
      } else if (key==='yardsteel') {
        rect(-47,-47,94,94,base);
        repeat(6,k=>line(accent,6,-46+k*15,-44,-38+k*15,-30));
        for (const x of [-32,32]) rect(x,-15,6,42,inked);
      } else {
        rect(-34,-34,68,68,null,shadow,2.7);
        repeat(5,()=>vein('#d9f3ff36',.65,5));
      }
      if (key!=='copperpipe') for (const x of [-42,42]) for(const y of [-42,42]) pin(x,y,3.8);
    });
  };
  const glass = () => {
    const grid = key==='prismglass'?6:key==='crystalgarden'?4:3;
    if (key==='amberfloor') return hexagon(6,8,()=> {
      tile(radial(3,41,41,Math.PI/6),wash(-37,11,42,0,base,sun,accent));
      line(pale,4,-35,-16,0,-38,30,-21);
      dot(9,-1,10,6,inked+'96',.75);
    });
    cells(grid,key==='iceblock'?6:grid,key==='iceblock'?.5:0,(i,j) => {
      if (key==='prismglass' || key==='obsidian' || key==='seaglass') {
        facets(key==='prismglass'?8:key==='obsidian'?12:16,key==='seaglass'?3:2,accent,inked);
        if (key==='obsidian') repeat(3,()=>vein('#bd9cea69',.55));
        if (key==='seaglass') ring(0,0,35,'#d7f0bc88',4);
        return;
      }
      face(base,key==='iceblock');
      if (key==='cathedralglass') {
        tile(octagon,inked);
        petals(8,29,19,10,accent);
        petals(8,17,13,6,sun,.43);
        ring(0,0,43,inked,2);
        pin(0,0,8);
      } else if (key==='runicfloor' || key==='aetherglass') {
        for (const r of [29,36,43]) ring(0,0,r,accent,1.3);
        if (key==='runicfloor') {
          repeat(16,k=>rotate(k*turn/16,()=>line(accent,1.5,1,37,-3,40,2,42)));
          tile(radial(6,28,13),accent); tile(radial(6,20,11),inked);
        } else {
          ring(0,0,21,accent,.7);
          repeat(10,k=>rotate(k*turn/10,()=>dot(0,35,k%3+1,k%3+1,sun)));
          dot(0,0,14,14,wash(-10,-10,10,10,sun,accent,base)); pin(-3,-4,4);
        }
      } else if (key==='malachite') {
        g.scale(1,.7);
        const x=rand()*22-11;
        repeat(15,k=>ring(x,0,k*3.1,pick([inked,accent,sun]),rand()*2.2+.65));
      } else if (key==='iceblock') {
        repeat(3,()=>vein('#efffffaf',1.7,6));
        line('#efffffe8',2,-44,12,-44,-42,21,-42);
      } else {
        repeat(7,k => rotate(k*turn/7,()=>{
          const d = 13+rand()*31;
          tile([-7,0,-11,-d*.7,0,-d,10,-d*.6,5,3],k%2?sun:accent);
          tile([0,-d,10,-d*.6,5,3,1,0],base);
        }));
      }
    });
  };
  const fabric = () => {
    if (key==='tartan') {
      repeat(2,i => {
        g.save(); if (i) {g.translate(n,0); g.rotate(Math.PI/2);}
        repeat(4,k=>{
          const x=k*n/4;
          rect(x,0,n/7,n,inked+'96',null);
          rect(x+10,0,8,n,accent+'b7',null);
          rect(x+24,0,2,n,'#ffdc9999',null);
        });
        g.restore();
      });
    } else {
      const grid = key==='houndstooth'?9:key==='tatami'?4:key==='fleece'?3:5;
      cells(grid,grid,0,(i,j)=>{
        if (key==='tatami' || key==='reedmat') {
          if ((i+j)%2) g.rotate(Math.PI/2);
          repeat(2,k=>{
            const x = k*50-50;
            rect(x,-50,50,100,base);
            repeat(33,t=>line(t%2 ? sun:shadow,1,x+1,t*3-47,x+49,t*3-47));
            rect(x,-50,key==='tatami'?6:2,100,accent);
          });
        } else if (key==='kilim') {
          for (const [r,color] of [[50,inked],[42,accent],[32,base],[22,sun],[13,inked]]) tile(radial(2,r),color);
        } else if (key==='houndstooth') {
          tile([-50,-50,-22,-22,4,-50,4,0,49,0,24,25,49,49,4,49,-49,0,-25,0],sun);
        } else if (key==='royalbrocade') {
          petals(4,22,19,7,accent,Math.PI/4);
          tile(radial(4,45,7),sun); pin(0,0,7);
        } else if (key==='patchrug') {
          tile([-50,-50,50,-50,50,50],pick([sun,base]));
          tile([-50,-50,50,50,-50,50],pick([inked,accent]));
          repeat(10,k=>line(pale,1.5,k*10-46,k*10-40,k*10-40,k*10-46));
        } else {
          repeat(190,()=> {
            const x = rand()*90-45,y = rand()*90-45;
            dot(x,y,rand()*4+2,rand()*3+2,pick([base,sun,accent])+'a6');
            line(pale,1,x-2,y-2,x+1,y-3,x+3,y-1);
          });
        }
      });
    }
    repeat(n/2,k=>line(k%2?pale:shadow,.44,0,k*2,n,k*2));
  };
  const group = materials.get(key).group;
  if (group.startsWith('Timber')) timber();
  else if (group.startsWith('Stone')) masonry();
  else if (group.startsWith('Ceramics')) ceramic();
  else if (group.startsWith('Foundry')) metal();
  else if (group.startsWith('Glass')) glass();
  else fabric();
  weather();
  return canvas;
}
