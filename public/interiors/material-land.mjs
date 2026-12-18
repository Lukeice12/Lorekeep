import { materials } from './materials.mjs';
const tau = Math.PI * 2;
const times = (count, draw) => { for (let i=0; i<count; i++) draw(i); };
const pale = '#ffeccb8c', shade = '#1e142885';

// Natural ground is built on a seamless five-octave wash. Scatter by the
// local terrain value so clumps, mineral deposits and pools follow the land.
export function landTile(key, ink) {
  const {g, canvas, n, rand, pick, tone, at, dot, line, wash, scatter, weather} = ink;
  const {palette, group} = materials.get(key);
  const [inked, base, sun, accent] = palette.map(c => '#' + c);
  const brush = (count, extent, angle, draw, min = -1) => times(count, i => {
    const x = rand()*n, y = rand()*n, slope = tone(x,y);
    if (slope >= min) at(x,y,extent,(rand()-.5)*angle,()=>draw(i,slope));
  });
  const rows = (cols, lines, offset, draw, disorder = 0) => {
    const w=n/cols,h=n/lines;
    times(lines,j => times(cols,i => {
      const x = (i+.5+(j%2)*offset)*w + (rand()-.5)*disorder;
      const y = (j+.5)*h + (rand()-.5)*disorder;
      at(x,y,Math.hypot(w,h),0,()=>draw(w,h,i,j));
    }));
  };
  const path = (points, paint, outline = inked, thickness=1.5) => {
    g.beginPath();
    for(let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.closePath(); g.fillStyle=paint; g.fill();
    if (outline) {g.strokeStyle=outline; g.lineWidth=thickness; g.stroke();}
  };
  const arc = (x,y,r,a,b,color,width) => {
    g.beginPath(); g.arc(x,y,r,a,b); g.strokeStyle=color; g.lineWidth=width; g.stroke();
  };
  const rock = (w,h,paint,highlight,rough=.14,stroke=inked) => {
    const sides=6+Math.floor(rand()*3);
    const points=[];
    times(sides,i=>{
      const a=i*tau/sides, r=1-rand()*rough;
      points.push(w*r*Math.cos(a),h*r*Math.sin(a));
    });
    path(points,wash(-w*.4,-h,w*.2,h,highlight,paint,paint,inked),stroke,Math.min(w*.09,1.9));
    line('#fff0c467',.88,...points.slice(-6));
  };
  const petals = (points,r,color,core=inked) => {
    dot(.9,1.6,r,r,shade);
    times(points,i=>{
      const a=tau*i/points;
      dot(r*.56*Math.cos(a),r*.56*Math.sin(a),r*.54,r*.31,color,a);
    });
    dot(0,0,r*.31,r*.31,core);
    dot(-r*.08,-r*.14,r*.15,r*.1,pale);
  };
  const shoot = (r, color, pairs) => {
    line(inked,2.1,0,r*.84,0,-r);
    line(sun,.8,-.4,r*.8,-.4,-r);
    for(const s of [-1,1]) times(pairs,i=>{
      const y = r*(i*1.52/pairs-.7), w = (1-Math.abs(y/r)*.63)*r*.34;
      dot(s*w,y,1.1*w,Math.min(w*.5,r*.84/pairs),i%2?color:sun,s*-.58);
      line(pale,.67,0,y+w*.39,s*w*1.68,y-w*.39);
    });
  };
  const ripples = (count,color) => brush(count,25,.63,()=>{
    const r=rand()*18+3;
    line(shade,1.4,-r,0,-.32*r,2,r,1);
    line(color,.9,-r,-2,-.33*r,0,r,-.5);
    line(color,.58,-r*.41,-5,r*.37,-5.7);
  });
  const split = (r, color, thickness) => {
    const scar = [0,0, r*.28,r*.041, r*.47,-r*.117,r*.67,r*.02,r*.74,-r*.079,r,.12*r];
    line(inked,thickness+1.6,...scar);
    line(color,thickness,...scar);
    line(color,thickness*.64,r*.47,-r*.117,r*.52,-r*.31,r*.61,-r*.29,r*.72,-r*.46);
  };
  const stony = (count, size, flat) => brush(count,size*1.1,tau,() => {
    const r=2+rand()**2*size;
    rock(r,r*(flat?.5:.84),pick([base,base,sun,accent]),sun,.33);
  });
  const botany = () => {
    brush(550,15,tau,()=>{
      const r=rand()*8+4;
      for(const s of [-1,1]) {
        line(inked+'93',1.8,0,2,2*s,-r);
        line(sun+'bc',1,0,1,4*s,-r-2);
      }
    });
    if (['cornfield','ricepaddy','lavender','cottonfield'].includes(key)) {
      const rice = key==='ricepaddy', lavender = key==='lavender';
      rows(rice ? 18:12,18,.1,(w,h,i,j)=>{
        g.rotate(.22*Math.sin(i+j));
        if (key==='cottonfield') {
          shoot(12,base,3);
          times(3,k=>dot(k*4-4,k%2?-6:-3,3.8,3.8,accent));
          dot(-2,-6,2.1,3,'#fffadd');
        } else if (rice) {
          line(inked,3,0,7,0,-7);
          for (const x of [-7,-2,3,8]) line(sun,2,0,7,x*.66,-5,x,-10);
          line('#e1f0be80',1.6,-7,11,8,11.4);
        } else {
          shoot(15,sun,lavender?6:3);
          if (lavender) times(6,k => dot(k%2?-3:3,-12+k*2,3,3,k%3?accent:'#714e95'));
          else dot(0,-8,3.1,7,accent,-.25);
        }
      },8);
    } else if (key==='fernbank') brush(520,25,tau,()=>shoot(8+rand()*14,accent,7));
    else if (key==='briar') brush(170,42,tau,()=>{
      line(inked,4,-27,8,-11,-3,6,3,27,-4);
      line(accent,1,-27,7,-11,-4,6,2,27,-5);
      times(6,i=>{
        const x=i*9-24,y=i%2?-1:4;
        path([x,y,x+4,y+(i%2?-10:11),x+6,y],sun,null);
        if (!i) dot(x,y,3,3,accent);
      });
    });
    else if (key==='fungal') brush(178,21,tau,()=>{
      times(3,k=>{
        const x=k*7-7,y=(rand()-.5)*11,r=rand()*4+3;
        dot(x+1,y+2,r,r,shade); dot(x,y,r,r,k%2?accent:sun);
        arc(x,y,r*.54,2.6,4.6,pale,1);
        dot(x,y,r*.24,r*.25,inked);
      });
    },-.09);
    else if (key==='blossom') brush(410,16,tau,()=>{
      if (rand()<.25) petals(5,5,accent,sun);
      else { dot(0,1,5,3,shade); dot(0,0,5,3,accent); line('#b3486e',.6,-3,0,1,0); }
    },-.1);
    else if (key==='orchardgrass') brush(110,15,tau,()=>{
      dot(1,2,7,7,shade); dot(0,0,6,6,accent);
      dot(-1,-2,3,2,pale); dot(4,-6,2,5,sun,.65); line(inked,1.5,0,0,1,-7);
    });
    else brush(330,11,tau,()=>petals(5,3+rand()*5,accent),-.1);
  };
  const waste = () => {
    if (key==='saltflat'||key==='crackedmud'||key==='caldera') {
      const salt = key==='saltflat', hot=key==='caldera';
      if (hot) {g.fillStyle=accent; g.fillRect(0,0,n,n);}
      rows(salt?7:10,salt?8:12,.5,(w,h)=>{
        const gap = salt ? 1 : hot ? 2 : 1.5;
        const x=w/2-gap, y=h*.666-gap;
        path([0,-y,x,-y*.5,x,y*.5,0,y,-x,y*.5,-x,-y*.5],
          wash(-x,-y,x,y,salt?sun:base,pick([base,sun,base]),hot?inked:base),hot?inked:salt?sun:inked,1.8);
        if (!salt) split(x*.96,hot?'#ff8b3344':inked,.6);
        else line('#fffefaaa',1.9,-x,-y*.5,0,-y,x,-y*.5);
      });
      weather();
    } else if (key==='rustmesa'||key==='snowdunes') {
      brush(140,46,.42,()=>{
        const r=rand()*31+7;
        path([-r,1,-r*.4,-4,r*.32,-3,r,0,r*.28,3,-r*.36,4],inked+'59',null);
        line(accent,1.7,-r,0,-r*.4,-4,r*.32,-3,r,0);
        if (key==='rustmesa') line(base,2,-r,7,0,10,r,7);
      });
    } else if (key==='scree') stony(870,13,true);
    else if (key==='coalfield') {
      stony(460,15,false); brush(34,66,.85,()=>split(55,accent+'bd',1.6));
    } else if (key==='sulfurfield') {
      stony(290,9,false);
      brush(92,24,tau,()=>{
        const r=6+rand()*13;
        dot(0,0,r,r*.79,accent+'96'); dot(0,0,r*.65,r*.51,inked+'94');
        dot(-.8,-1,r*.48,r*.36,sun+'a8');
      },-.06);
    } else if (key==='dragonbone') {
      stony(260,5,true);
      brush(39,29,tau,()=>{
        line(inked,4,-18,0,17,0); line(accent,2.4,-18,0,17,0);
        for (const s of [-1,1]) times(6,k=>{
          const x=k*5-15,y=s*(9+Math.sin(k*.7)*7);
          line(inked,3.1,x,0,x+2,y*.5,x+6,y);
          line(accent,1.87,x,0,x+2,y*.5,x+6,y);
        });
      });
    } else {
      stony(480,6,true); brush(245,10,tau,()=>{
        dot(0,0,7,3,'#f3491550'); dot(0,0,3.1,1.6,accent); dot(-1,0,1.7,.58,'#ffec8b');
      },-.1);
    }
  };
  const roads = () => {
    if (key==='oysterpath') brush(1100,12,tau,()=>{
      const r=rand()*5+2;
      dot(0,1,r,r*.76,inked); dot(0,0,r,r*.75,accent);
      for (const x of [-.5,0,.5]) line(base,.73,0,r*.72,r*x,-r*.61);
    });
    else if (key==='leafpath') brush(510,15,tau,()=>{
      const r=rand()*8+3;
      dot(0,0,r,r*.43,pick([base,sun,accent])+'cc'); line(inked,1.1,-r*1.25,0,r*.87,0);
    });
    else if (key==='horsetrack') {
      stony(210,5,true);
      rows(8,6,.45,(w,h,i,j)=>{
        g.rotate((i%2?.2:-.2)+j*.17);
        for(const y of [-12,12]) {
          arc(0,y,8,.35,5.97,accent,4);
          arc(0,y-1,6,.44,5.88,inked,1.4);
        }
      },23);
    } else if (key==='dustroad') {
      stony(85,7,false);
      brush(312,27,.56,()=>line(accent+'8a',1+rand()*2.2,-19,0,-3,1,17,0));
    } else if (key==='marshstones') {
      ripples(145,pale);
      rows(7,8,.5,(w,h)=>rock(w*.46,h*.42,accent,'#bbad8a',.19),16);
    } else if (key==='redsetts') {
      rows(4,6,.5,(w,h)=>{
        for(const r of [22,44,66]) {
          const count = r/22*3;
          times(count,k=>{
            const a=(k/count-.5)*1.95,b=((k+1)/count-.5)*1.95;
            const p = (t,s) => [s*Math.sin(t),h*.5-s*Math.cos(t)];
            path([...p(a,r-19),...p(a,r),...p(b,r),...p(b,r-19)],pick([base,base,sun,accent]));
            line(pale,.8,...p(a,r-1),...p(b,r-1));
          });
        }
      });
      weather();
    } else {
      const wood = key==='tramwood' || key==='corduroy', grate = key==='canalgrate';
      const [cols,lines] = ({
        milestone:[4,7],tramwood:[13,3],corduroy:[3,20],blackpavers:[7,7],shellbrick:[6,14],canalgrate:[5,5],
      })[key];
      rows(cols,lines,.5,(w,h,i,j)=>{
        const x=w*.5-1,y=h*.5-1, cut=key==='blackpavers'?8:2.5;
        path([-x,-y+cut,-x+cut,-y,x-cut,-y,x,-y+cut,x,y-cut,x-cut,y,-x+cut,y,-x,y-cut],
          wash(-x,-y,x*.5,y,sun,base,base,inked));
        line(pale,1,-x+1,y-cut,-x+1,-y+cut,-x+cut,-y+1,x-cut,-y+1);
        if (wood) {
          if (key==='tramwood') {g.rotate(Math.PI/2); [w,h]=[h,w];}
          times(7,k=>{
            const yy=(k-3)*h*.11;
            line(k%2?shade:pale,.79,-w*.46,yy,-7,yy+1,7,yy-.5,w*.46,yy);
          });
          if (key==='tramwood') for (const s of [-1,1]) dot(s*w*.33,0,4.5,4.5,inked);
        } else if (grate) {
          times(7,k=>line(accent,5,-x+11,-y+11+k*11,x-11,-y+11+k*11));
        } else if (key==='milestone') {
          line(shade,2.1,-x+16,-y,-x+22,-y+12,-x+31,-y+18);
          if ((i+j)%3===0) line(accent,2.5,-11,0,0,-11,11,0,0,11,-11,0);
        } else if (key==='shellbrick') times(15,()=>dot((rand()-.5)*w*.88,(rand()-.5)*h*.7,2.4,1,pale));
        else dot(0,0,2.75,2.75,accent);
      });
      weather();
    }
  };
  const waters = () => {
    ripples(126,'#d7f3ff78');
    if (key==='oceanfoam') brush(58,48,.67,()=>{
      const r=19+rand()*22;
      line(accent+'82',3,-r,3,-r*.32,-1,7,1,r,-3);
      times(17,()=>dot((rand()-.5)*r*1.9,rand()*8-5,rand()*2.8+.41,rand()*1.5+.2,accent+'b1'));
    });
    else if (key==='coralbed') brush(116,28,tau,()=>{
      times(6,k=>{
        const a=tau*k/6, x=Math.cos(a), y=Math.sin(a);
        line(inked,5,0,0,x*8,y*8,x*17+2,y*18);
        line(accent,3.5,0,0,x*8,y*8,x*17+2,y*18);
        line(accent,2.6,x*9,y*9,x*12-5,y*15);
        dot(x*17+2,y*18,2,2,'#ffd9a6');
      });
    },-.15);
    else if (key==='kelpforest') brush(234,39,1.2,()=>{
      const r=10+rand()*19;
      line(inked,3.8,0,r,3,0,-2,-r);
      times(6,k=>dot(k%2?5:-5,k*r*.28-r,3,r*.28,pick([base,accent]),k%2?.69:-.71));
    });
    else if (key==='lotuspool') brush(144,26,tau,()=>{
      const r = 8+rand()*11;
      dot(0,1,r,r,inked);
      dot(0,0,r*.94,r*.94,'#799444');
      path([0,0,r,-4,r,4],inked,null);
      if (rand()<.34) petals(9,9,accent,'#ffdc62');
    },-.11);
    else if (key==='floatice') {
      stony(67,9,true); brush(82,38,tau,()=>rock(11+rand()*22,8+rand()*17,accent,'#f2ffff',.32,sun));
    } else if (key==='glacialrift') brush(65,61,1.55,()=>split(58,accent,2.2));
    else if (key==='luminoussea') brush(172,15,tau,()=>{
      dot(0,0,12,8,accent+'28'); dot(0,0,6,4,accent+'76'); dot(0,0,2.7,1.6,'#a2fff5');
      times(5,()=>dot(rand()*15-7,rand()*15-7,1.2,.9,accent));
    },-.12);
    else if (key==='bloodtide') {
      ripples(210,accent+'9f'); brush(95,21,1,()=>dot(0,0,15,4,inked+'7e'));
    } else {
      const tar = key==='tarbog';
      brush(tar?106:57,36,.37,()=>{
        const r=6+rand()*24;
        dot(0,0,r,r*.56,tar?inked:accent); dot(0,-1,r*.8,r*.41,tar?'#171621':base);
        dot(-r*.23,-r*.19,r*.31,r*.062,accent+'a9');
        if(!tar) dot(1,1,r*.44,r*.24,sun);
      },-.06);
    }
  };
  const other = () => {
    if (key==='stardust') {
      scatter(2100,1.2,[pale,sun,'#fffbdeb1']); brush(54,13,tau,()=>{
        const r=rand()*6+3;
        line(accent,1,-r,0,r,0); line(accent,1,0,-r,0,r); dot(0,0,2,2,'#fffbf0');
      });
    } else if (key==='sporecloud') brush(208,23,tau,()=>{
      const r=rand()*10+6;
      dot(0,0,r,r,sun+'77'); arc(0,0,r*.85,0,5,accent+'bd',1.6);
      times(4,()=>dot(rand()*r-r*.5,rand()*r-r*.5,2,2,accent));
    });
    else if (key==='graveearth') {
      stony(238,7,true);
      brush(70,23,tau,()=>{line(inked,3,-12,0,12,0); line(accent,1.7,-12,-1,12,-1);
        for(const x of [-12,12]) dot(x,0,3,5,accent);});
    } else if (key==='voidrifts') {
      brush(64,68,tau,()=>{split(55,accent,4); split(55, '#f4d0ff',.82);});
    } else if (key==='emberstream') brush(224,29,tau,()=>rock(26,18,accent,inked,.39,base));
    else brush(1870,12,tau,()=>{
      const r=5+rand()*4;
      dot(0,1,r,r*.91,inked); dot(0,-.6,r*.92,r*.8,pick([sun,accent,'#b3b8ad','#d78646']));
      arc(0,0,r*.58,.7,5.7,base,.9);
      line(pale,1.3,-r*.49,-r*.5,r*.34,-r*.55);
    });
  };
  scatter(690,2.2,[pale,shade,base,inked+'90']);
  if (group.startsWith('Orchards')) botany();
  else if (group.startsWith('Wastes')) waste();
  else if (group.startsWith('Trails')) roads();
  else if (group.startsWith('Water')) waters();
  else other();
  return canvas;
}
