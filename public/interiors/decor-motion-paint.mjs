// Local coordinates span a centred 100 x 100 box. Use a continuous time
// parameter and deterministic particle phases so a pan never respawns a
// cloud, advances campaign time, or creates one timer per decoration.
const tau=Math.PI*2;
const {sin,cos}=Math;
const wrap=t=>t-Math.floor(t);
const noise=(i,j=0)=>wrap(sin(i*47.754+j*13.651+1.66)*38713.528);
const dark='#281f29', gold='#e4ad55', ivory='#fff3c7', ice='#bff7ff';
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
const both=fn=>{fn(-1);fn(1);};
function local(g,x,y,angle,fn) {
  g.save(); g.translate(x,y); if (angle) g.rotate(angle); fn(); g.restore();
}
function alpha(g,a,fn) {
  const prior=g.globalAlpha;
  g.globalAlpha=prior*Math.max(0,Math.min(1,a));
  fn();
  g.globalAlpha=prior;
}
function finish(g,paint,border,width) {
  if (paint) {g.fillStyle=paint;g.fill();}
  if (border) {g.strokeStyle=border;g.lineWidth=width;g.stroke();}
}
function oval(g,x,y,w,h,paint,edge,width=1,angle=0) {
  g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);finish(g,paint,edge,width);
}
function box(g,x,y,w,h,paint,edge,width=1,r=1) {
  g.beginPath();g.roundRect(x,y,w,h,r);finish(g,paint,edge,width);
}
function stroke(g,paint,width,...points) {
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  finish(g,null,paint,width);
}
function halo(g,x,y,r,tint) {
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,tint+'c4');grad.addColorStop(.38,tint+'52');grad.addColorStop(1,tint+'00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
}
function glint(g,x,y,r,color) {
  g.beginPath();g.moveTo(x,y-r);
  for(const [a,b] of [[1,-1],[1,1],[-1,1],[-1,-1]])
    g.quadraticCurveTo(x,y,x+(a===b?0:a*r*.81),y+(a===b?b*r:0));
  finish(g,color);
}
function cycle(count,t,period,fn) {
  each(count,i=>{
    const f=wrap(t/period+noise(i,5));
    fn(i,f,sin(f*Math.PI));
  });
}
function embers(g,t,{anchor,wind}) {
  cycle(anchor?19:8,t,1.76,(i,f,a)=>{
    const x=(noise(i)-.5)*37+f*(wind?26:6)+5*sin(t*3+i*f), y=29-72*f;
    alpha(g,a,()=>{
      halo(g,x,y,3.8,'#ff8536');
      stroke(g,i%3?'#ffc653':ivory,1.05+noise(i,8)*.9,x-.6,y+2.6,x,y);
    });
  });
}
function flame(g,t,env) {
  const {anchor,wind}=env;
  const size=anchor?.92:.56;
  local(g,0,anchor?26:17,0,()=>{
    g.scale(size,size);
    halo(g,0,-12,38+sin(7*t)*3,'#ff9637');
    each(5,i=>{
      const x=(i-2)*9, bend=5*sin(6*t+i*1.6)+4*cos(11*t-i)+(wind?14:0);
      const h=57-11*Math.abs(i-2)+6*sin(8*t+i*4);
      local(g,x,0,0,()=>{
        g.beginPath();g.moveTo(-8,0);
        g.bezierCurveTo(-17,-h*.54,9,-h*.66,bend,-h);
        g.bezierCurveTo(bend+4,-h*.56,18,-h*.39,9,-3);
        g.quadraticCurveTo(3,10,-8,0);
        finish(g,i%2?'#ff8b25e3':'#ffb537db','#ff6a219b',1.1);
        g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(-3,-8,bend*.47,-h*.68);
        g.quadraticCurveTo(16,6,-6,0); finish(g,i%2?'#ffe798':'#fff4bf');
      });
    });
  });
  embers(g,t,env);
}
function smoke(g,t,{wind},steam=false) {
  cycle(13,t,steam?3.5:5.7,(i,f,a)=>{
    const x=(noise(i)-.5)*14+(wind?26:11)*f+sin(t*1.7+i+f*10)*6;
    const y=42-88*f, r=4+f*(steam?11:21);
    alpha(g,a*(steam?.49:.43),()=>{
      halo(g,x,y,r,steam?'#ecf9ff':i%3?'#777680':'#acaaac');
      if(steam && i%3===0) {
        g.beginPath();g.moveTo(x,y+14);
        g.bezierCurveTo(x-15,y+4,x+14,y+3,x,y-15);
        finish(g,null,'#efffffad',1.2);
      }
    });
  });
}
function gear(g,x,y,r,teeth,angle,paint) {
  local(g,x,y,angle,()=>{
    g.beginPath();
    each(teeth*4,i=>{
      const a=i*tau/(teeth*4),d=(i%4<2?1:.86)*r;
      g.lineTo(cos(a)*d,sin(a)*d);
    });
    g.closePath(); finish(g,paint,dark,1.4);
    oval(g,0,0,r*.68,r*.68,'#332834','#ffe0a6',1);
    each(5,i=>local(g,0,0,i*tau/5,()=>box(g,-1.7,-r*.74,3.4,r*.75,paint,dark,.7)));
    oval(g,0,0,r*.29,r*.29,paint,dark,1.3);
    oval(g,0,0,2.4,2.4,ivory,dark,.82);
  });
}
function cogs(g,t) {
  gear(g,-14,-8,28,14,t*.66,'#ce9142');
  gear(g,20,20,20,10,-t*.924+.11,'#94a9b5');
  gear(g,23,-25,16,8,-t*1.155-.09,'#e0ad5d');
}
function clock(g,t,{anchor}) {
  if(anchor) {
    oval(g,0,0,45,45,'#ebd9b2',dark,2);
    oval(g,0,0,42,42,null,'#9b6236',2);
    each(12,i=>local(g,0,0,i*tau/12,()=>stroke(g,dark,i%3?1.6:3,0,-39,0,-33)));
  }
  for(const [turn,length,width,color] of [[t/180,23,4,dark],[t/15,33,2.6,'#5d3830'],[t,38,1.4,'#c24c2f']])
    local(g,0,0,turn,()=>stroke(g,color,width,0,6,0,-length));
  oval(g,0,0,4.2,4.2,gold,dark,1.5);
}
function pendulum(g,t) {
  local(g,0,-39,sin(t*Math.PI)*.44,()=>{
    stroke(g,dark,5,0,0,0,64);stroke(g,gold,2.9,0,1,0,65);
    oval(g,0,64,15,13,'#cb8c38',dark,2);
    oval(g,0,64,11,9,gold,ivory,.9); glint(g,-2,62,7,ivory);
  });
  oval(g,0,-39,5,5,gold,dark,1.7);
}
function sign(g,t,{wind}) {
  const theta=(wind?.31:.16)*sin(t*2.7)+.035*sin(t*5.2);
  box(g,-42,-37,84,6,'#976141',dark,2.4);
  both(s=>{
    const x=s*24;
    stroke(g,dark,3,x,-32,x-29*sin(theta),-32+29*cos(theta));
    stroke(g,gold,1.2,x,-32,x-29*sin(theta),-32+29*cos(theta));
  });
  local(g,-29*sin(theta),-32+29*cos(theta)+16,theta*.24,()=>{
    box(g,-36,-18,72,36,'#7e4126',dark,2.6,4);
    box(g,-32,-14,64,28,'#284944',gold,1.8,3);
    glint(g,0,0,12,ivory);both(s=>oval(g,23*s,0,2,2,gold));
  });
}
function flag(g,t,{wind}) {
  t*=wind?5.7:3.2;
  stroke(g,dark,5,-39,-41,-39,42);stroke(g,gold,2.4,-39,-42,-39,42);
  oval(g,-39,-42,4,4,gold,dark,1.6);
  const height=d=>d*(8*sin(t-8*d)+4*cos(t*1.33-d*14))+5*d;
  each(16,i=>{
    const a=i/16,b=(i+1)/16,x=-38+81*a,z=-38+81*b;
    const y=height(a),q=height(b);
    g.beginPath();g.moveTo(x,y-35);g.lineTo(z+.6,q-35);g.lineTo(z+.6,q+12);g.lineTo(x,y+12);g.closePath();
    finish(g,cos(8*a-t)>.12?'#b6343e':'#8c2134');
    stroke(g,'#f3bf62',1.8,x,y+7,z,q+7);
    stroke(g,'#ffdf89',1.5,x,y-31,z,q-31);
  });
  glint(g,-9,height(.36)-11,15,ivory);
}
function curtain(g,t,{wind}) {
  box(g,-46,-46,92,6,gold,dark,2);
  both(s=>local(g,0,0,0,()=>{
    g.scale(s,1);
    const bend=(wind?11:6)*sin(t*2.2+s*.3);
    each(5,i=>{
      const x=1+i*9,u=34+i*2.5;
      g.beginPath();g.moveTo(x,-41);
      g.bezierCurveTo(x+2+bend,-15,u-bend,1,u,13);
      g.quadraticCurveTo(u-4,31,x+5+bend,43);
      g.lineTo(x+14+bend,43);
      g.quadraticCurveTo(u+3,28,u+4,11);
      g.bezierCurveTo(u+4-bend,0,x+10+bend,-15,x+9,-41);
      g.closePath();finish(g,i%2?'#9b263c':'#d55253','#542035',1.1);
    });
    box(g,32,8,16,5,gold,dark,1);
  }));
}
function falling(g,t,env,kind) {
  const snow=kind==='snow',leaf=kind==='leaves';
  cycle(snow?32:leaf?10:17,t*(env.wind?1.36:1),snow?5:6.4,(i,f,a)=>{
    const x=(noise(i)-.5)*78+sin(f*9+i)*8+(env.wind?17*(f-.5):0),y=-48+96*f;
    alpha(g,a,()=>{
      if(snow) return oval(g,x,y,.6+noise(i,4),.6+noise(i,4),'#ffffffda');
      local(g,x,y,i+t*(1+noise(i,4)),()=>{
        g.scale(.37+.62*Math.abs(cos(t*1.7+i)),1);
        const paint=leaf?['#ec9a42','#ae5733','#cac863'][i%3]:i%2?'#ffc7ca':'#f3aabb';
        oval(g,0,0,leaf?2.8:1.75,leaf?5.7:3.1,paint,leaf?'#79442d':'#ee98ac',.5);
        if(leaf)stroke(g,'#fadc83',.55,0,-4,0,7);
      });
    });
  });
}
function splash(g,t,{dark}) {
  cycle(15,t,1.2,(i,f,a)=>{
    const x=noise(i)*84-42,y=noise(i,1)*88-44;
    alpha(g,a*.8,()=>{
      oval(g,x,y,1+f*8,.6+f*3.1,null,dark?'#83c3ef':ice,.55);
      both(s=>oval(g,x+s*4*f,y-Math.sin(f*Math.PI)*4,.65,.76,ice));
    });
  });
}
function rain(g,t,env) {
  cycle(42,t,.88,(i,f,a)=>{
    const x=47-95*noise(i)-f*(env.wind?24:8),y=f*100-50;
    alpha(g,a*.7,()=>stroke(g,'#c5edfa',.5+noise(i,2)*.34,x,y,x+(env.wind?3.8:1),y-6-noise(i,1)*8));
  });
  splash(g,t,env);
}
function lightning(g,t) {
  const event=Math.floor(t/5.6),f=wrap(t/5.6);
  // One soft-edged local discharge, no screen-wide flashes.
  const a=f<.19 ? sin(f/.19*Math.PI)**.56 : 0;
  if (!a) return;
  const arc=[];
  each(13,i=>{
    const x=(noise(i,event)-.5)*26+12*sin(i*.68);
    arc.push(x,i*7.5-45);
  });
  alpha(g,a,()=>{
    stroke(g,'#9377fc4b',11,...arc);
    stroke(g,'#7acaff',3.3,...arc);stroke(g,'#edffff',1.4,...arc);
    for(const i of [6,14])stroke(g,'#bdecff',1.1,arc[i],arc[i+1],arc[i]+17,arc[i+1]+7,arc[i]+8,arc[i+1]+13,arc[i]+23,arc[i+1]+22);
    halo(g,arc.at(-2),arc.at(-1),17,'#b9d1ff');
  });
}
function mist(g,t,{dark,wind}) {
  cycle(16,t,wind?7:16,(i,f,a)=>{
    const x=f*146-73,y=noise(i)*83-41+sin(t+i)*4;
    alpha(g,a*.36,()=>local(g,x,y,.14*cos(i),()=>{
      g.scale(1.75,.65);halo(g,0,0,22+10*noise(i,3),dark?'#96bad3':'#f0f3db');
    }));
  });
}
function dust(g,t,{dark}) {
  cycle(21,t,6,(i,f,a)=>{
    const x=noise(i)*74-37+sin(i+5*f)*8,y=48-f*96;
    alpha(g,a*.76,()=>oval(g,x,y,.36+noise(i,2)*.7,.64,dark?'#ccdfff':'#fff3b9'));
  });
}
function sunbeam(g,t,env) {
  each(3,i=>{
    const x=-34+17*i+sin(t*.72+i)*3;
    const grad=g.createLinearGradient(x,-46,x+38,50);
    grad.addColorStop(0,'#fff2b445');grad.addColorStop(1,'#ffeb9c00');
    g.beginPath();g.moveTo(x,-50);g.lineTo(x+9,-50);g.lineTo(x+52,50);g.lineTo(x+27,50);g.closePath();finish(g,grad);
  });
  dust(g,t,env);
}
function current(g,t,{dark}) {
  cycle(18,t,4.3,(i,f,a)=>{
    const x=f*120-60,y=noise(i)*87-43+sin(f*tau*2+i)*3;
    alpha(g,a*.72,()=>{
      g.beginPath();g.moveTo(x-7,y);
      g.quadraticCurveTo(x,y+3,x+11,y-1);
      finish(g,null,dark?'#70b3d4':ice,1.15);
      stroke(g,'#fffef1',.72,x+4,y-4,x+9,y-4.5);
    });
  });
}
function ripple(g,t,{dark}) {
  each(4,i=>{
    const f=wrap(t*.36+i*.25);
    alpha(g,sin(f*Math.PI)*.74,()=>{
      oval(g,0,0,45*f+1,36*f+1,null,dark?'#8ccef7':'#cefffc',1.1);
      oval(g,0,1,42*f+1,33*f+1,null,'#25628188',.8);
    });
  });
}
function falls(g,t,env) {
  const base=g.createLinearGradient(0,-50,0,37);
  base.addColorStop(0,'#448388ad');base.addColorStop(.7,'#77c3d6bc');base.addColorStop(1,'#ace4ed3d');
  box(g,-36,-50,72,86,base);
  cycle(27,t,.91,(i,f,a)=>{
    const x=(noise(i)-.5)*(64+f*14),y=f*f*100-50;
    alpha(g,a,()=>stroke(g,i%3?'#def5f8bf':'#2f87a4',.7+noise(i,2)*2,x,y,x+sin(t+i)*2,y-14));
  });
  each(17,i=>alpha(g,.68,()=>halo(g,4.8*i-38,35+4*sin(4*t+i),8+noise(i)*8,ice)));
  local(g,0,35,0,()=>{g.scale(.97,.3); splash(g,t,env);});
}
function drip(g,t) {
  const f=wrap(t*.52);
  if (f<.53) {
    const y=-37+59*(f/.53)**2;
    oval(g,0,y,4.2,6,'#93d9ed',ice,.86); oval(g,-1.5,y-2,1.28,1.9,'#fff');
  } else {
    const q=(f-.53)/.47;
    alpha(g,1-q,()=>{
      oval(g,0,28,q*33+1,q*8+.4,null,ice,1.37);
      both(s=>oval(g,s*q*20,24-13*sin(q*Math.PI),1.6,1.8,ice));
    });
  }
}
function bubbles(g,t) {
  cycle(15,t,4.7,(i,f,a)=>{
    const x=(noise(i)-.5)*70+5*sin(f*10+i),y=45-92*f,r=1+noise(i,3)*5;
    alpha(g,a,()=>{
      oval(g,x,y,r,r,'#48a8d144','#b7efff',.73);
      oval(g,x-r*.37,y-r*.42,r*.32,r*.22,'#fff');
    });
  });
}
export const painters = {
  flame,embers,smoke,steam:(g,t,env)=>smoke(g,t,env,true),cogs,clock,pendulum,sign,flag,curtain,
  leaves:(g,t,e)=>falling(g,t,e,'leaves'),petals:(g,t,e)=>falling(g,t,e,'petals'),
  snow:(g,t,e)=>falling(g,t,e,'snow'),rain,splash,lightning,mist,dust,sunbeam,current,ripple,falls,drip,bubbles,
  fireflies,fairies:(g,t,e)=>fireflies(g,t,e,true),crystal,runes,portal,arcana,spin,birds,
  bats:(g,t,e)=>birds(g,t,e,true),locomotive,
};
function fireflies(g,t,{dark},fairy=false) {
  each(fairy?4:14,i=>{
    const f=t*(.61+noise(i)*.45)+i*2.6;
    const x=cos(f)*29+cos(f*2+i)*8,y=sin(f*.76)*24+sin(f*3.1)*9;
    const c=fairy?['#d7aaff','#b5ffff','#ffc1dc','#b5ffbd'][i]:'#cdff78';
    const a=sin(f*3.6)**2;
    alpha(g,(dark?1:.8)*(.44+.56*a),()=>{
      halo(g,x,y,(fairy?12:6)+5*a,c);
      if (fairy) {
        const flutter=Math.abs(cos(t*13+i));
        both(s=>{
          oval(g,x+3.1*s,y-1.6,1.9+1.15*flutter,4+2*flutter,c,ivory,.52,s*.71);
          oval(g,x+2.7*s,y+1.5,1.55,3.8,c,ivory,.38,s*1.9);
        });
        glint(g,x,y,6,ivory);
      } else oval(g,x,y,1.36,1.42,ivory);
    });
  });
}
function crystal(g,t,{anchor}) {
  const high=sin(t*3)*.5+.5;
  halo(g,0,0,31+high*17,'#77c4fe');
  if (anchor) local(g,0,-high*6+3,0,()=>{
    g.beginPath();g.moveTo(-17,-8);g.lineTo(0,-34);g.lineTo(17,-8);g.lineTo(12,16);
    g.lineTo(0,34);g.lineTo(-12,16);g.closePath();finish(g,'#7362ce',ice,1.7);
    g.beginPath();g.moveTo(-17,-8);g.lineTo(0,-34);g.lineTo(-5,-5);g.lineTo(0,34);
    g.closePath();finish(g,'#95dfff');
    g.beginPath();g.moveTo(-5,-5);g.lineTo(17,-8);g.lineTo(5,11);g.closePath();finish(g,'#cdedff');
    stroke(g,ice,1.1,0,34,5,11,-5,-5,0,-34);
  });
  alpha(g,.32+.68*high,()=>{
    halo(g,2,-5,19+high*7,'#cef4ff');glint(g,3,-8,4+high*9,'#feffff');
    both(s=>glint(g,s*(19+high*4),s*13,3.1+3.5*(1-high),ice));
  });
}
function runes(g,t) {
  for(const r of [25,31,45])oval(g,0,0,r,r,null,'#8decd573',1.2);
  local(g,0,0,t*.41,()=>{
    each(12,i=>local(g,0,0,i*tau/12,()=>{
      const c=i%3?'#acffdb':'#fff1c1';
      stroke(g,c,1.64,-3,-34,-3,-40,3,-36,3,-42);
      if(i%2)stroke(g,c,1.29,-6,-37,-2,-42,2,-40);
      if(i%3===0)glint(g,0,-29,5.4,ivory);
    }));
  });
  each(6,i=>local(g,0,0,i*tau/6-.36*t,()=>stroke(g,'#caf3d8',1,0,-24,20.78,12)));
  halo(g,0,0,13+5*sin(t*2.2),'#19e4b7');glint(g,0,0,6+3*sin(t*2.2),ice);
}
function portal(g,t,{anchor}) {
  if(anchor)oval(g,0,0,39,39,'#23163cd4');
  const q=sin(t*2.1);
  oval(g,0,0,37+q,37+q,null,'#7d60d385',9);
  oval(g,0,0,38+q,38+q,null,'#b5caffb0',2.4);
  each(7,i=>local(g,0,0,i*tau/7+t*.85,()=>{
    g.beginPath();g.moveTo(0,-38-q);
    g.bezierCurveTo(32,-34,29,18,4,19);
    g.bezierCurveTo(16,12,25,-20,0,-38-q);
    finish(g,i%2?'#a1f2ffa1':'#c37bf3c4');
    oval(g,-2,-39,1.5,1.5,ice);
  }));
  cycle(17,t,1.87,(i,f,a)=>{
    const angle=i*3.65+3*f, r=47-45*f;
    alpha(g,a,()=>glint(g,cos(angle)*r,sin(angle)*r,i%3?2.3:4.7,ice));
  });
}
function arcana(g,t) {
  cycle(18,t,2.38,(i,f,a)=>{
    const angle=t*.89+i*2.4+sin(i+f*2), r=f*44;
    const x=cos(angle)*r, y=sin(angle)*r;
    alpha(g,a,()=>{
      halo(g,x,y,5+a*3,i%2?'#bc81ff':'#55d8ff');
      glint(g,x,y,1+noise(i)*4.7,i%3?'#f4dbff':'#ffffde');
    });
  });
}
function spin(g,t) {
  halo(g,0,0,36+4*sin(t*2),'#ffc36d');
  each(18,i=>local(g,0,0,i*tau/18+t*.35,()=>{
    g.beginPath();g.moveTo(-2.7,-23);g.lineTo(0,i%2?-44:-32);g.lineTo(2.7,-23);
    finish(g,i%2?ivory:gold);
  }));
  oval(g,0,0,19,19,null,'#fef4bd',2);
  oval(g,0,0,16,16,null,gold,1);
  glint(g,0,0,9+4*sin(t*1.6),ivory);
}
function birds(g,t,env,bat=false) {
  each(bat?7:5,i=>{
    const phase=i*2.9+t*(1.15+.25*noise(i)), flap=sin(t*(bat?12:7.5)+i*2.8);
    const x=bat?34*cos(phase):wrap(t*(env.wind?.169:.117)+i*.191)*124-62;
    const y=bat?27*sin(phase)+sin(i+t*2)*9:(noise(i)-.5)*63+4*cos(phase);
    local(g,x,y,bat?phase+Math.PI*.5:.08*cos(phase),()=>{
      const scale=.53+noise(i,5)*.49;
      g.scale(scale,scale);
      const fill=bat?'#211d36':env.dark?'#8891a1':'#392f36';
      if (bat) {
        both(s=>{
          g.beginPath();g.moveTo(0,-2);g.lineTo(5*s,-4-flap*3);g.lineTo(10*s,3-flap*6);
          g.quadraticCurveTo(7*s,-1,6*s,5);g.quadraticCurveTo(3*s,0,0,6);
          finish(g,fill,'#b3a5c1',.48);
        });
        oval(g,0,0,1.64,4,fill);
      } else {
        g.beginPath();g.moveTo(3,0);g.quadraticCurveTo(-3,-8*flap,-11,-9*flap-1);
        g.quadraticCurveTo(-6,-6*flap,-2,2);g.closePath();finish(g,fill,'#e5dbc9',.62);
        stroke(g,'#f8eaca',2.4,-7,3,3,0,6,-2,10,-1);
        stroke(g,fill,1.5,-7,3,3,0,6,-2,10,-1);
        g.beginPath();g.moveTo(2,1);g.quadraticCurveTo(-2,7*flap,-9,9*flap+1);
        g.quadraticCurveTo(-4,7*flap,-3,1);g.closePath();finish(g,fill,'#e5dbc9',.62);
      }
    });
  });
}
function locomotive(g,t) {
  // Track runs left to right. The default twelve-by-three footprint makes
  // a four-to-one landscape, so these details use square local units.
  g.save();g.scale(.25,1);
  const x=wrap(t/10.2)*722-279;
  local(g,x,0,0,()=>{
    each(10,i=>{
      const f=wrap(t*.9+i/10);
      alpha(g,(1-f)*.62,()=>halo(g,35-94*f,-21-30*f+4*sin(t*3+i),9+18*f,'#d7d4ce'));
    });
    box(g,-191,8,257,8,'#2d2730',dark,2);
    for(const a of [-184,-112]) {
      box(g,a,-15,66,29,'#844938',dark,2.5);
      box(g,a-2,-19,70,6,'#465056',dark,1.8);
      each(5,j=>box(g,a+5+j*11.7,-9,9,13,'#ffde8d',dark,1.4));
      for(const d of [10,55])oval(g,a+d,21,8,8,'#45414d',dark,2);
      stroke(g,gold,1,a+3,8,a+63,8);
    }
    box(g,-38,-20,39,34,'#194346',dark,2);
    box(g,-42,-23,48,7,'#602d2b',dark,2,2);
    box(g,-31,-14,22,17,'#ffc471',gold,1.3);
    box(g,-2,-12,58,27,'#43525a',dark,2.2,6);
    for(const d of [9,20,45])box(g,d,-13,4,28,gold,dark,1);
    box(g,30,-24,12,14,'#41323c',dark,2);
    box(g,27,-29,18,7,gold,dark,1.6);
    box(g,55,-7,10,19,'#9b4533',dark,1.8);
    halo(g,65,-3,15,'#ffbe63');oval(g,65,-3,4,4,ivory);
    stroke(g,'#c95f3c',4,60,14,73,28,58,28);
    const theta=(x+200)/11;
    for(const d of [-22,5,32])local(g,d,19,theta,()=>{
      oval(g,0,0,11,11,'#626570',dark,2);
      each(6,j=>local(g,0,0,j*tau/6,()=>stroke(g,'#c1c6bd',1.15,0,0,9,0)));
      oval(g,0,0,4,4,gold,dark,1);
    });
    stroke(g,ivory,2.6,-22+cos(theta)*5,19+sin(theta)*5,32+cos(theta)*5,19+sin(theta)*5);
  });
  g.restore();
}
