// Synthesize a single short mono loop per listening tab. No streams or timers.
const rate = 22050, duration = 16, tau = Math.PI*2;
export function samples(track) {
  const b = new Float32Array(rate*duration);
  const noise = () => Math.random()*2-1;
  let low = 0, bass = 0, last = 0;
  for (let i=0;i<b.length;i++) {
    const t=i/rate, n=noise();
    low+=.115*(n-low);
    bass+=.022*(low-bass);
    const swell=Math.sin(t*tau/8)+.4*Math.cos(t*tau*5/16);
    const breeze=(.26+.1*swell)*bass + .015*low;
    let v=breeze;
    switch(track) {
      case 'wind': v=(.72+.3*swell)*bass + low*.023;break;
      case 'waves':v=(.5+.23*swell)*(low*.4+bass*.55+n*.048);break;
      case 'rain':v=n*.041+low*.13+bass*.22;break;
      case 'hearth':
        last=last*.88+(Math.random()<.0012?noise()*.29:0);
        v=last+n*.013+low*.059+bass*.36;break;
      case 'cavern': v=bass*.26+.016*Math.sin(t*tau*55);break;
      case 'ether':
        v=breeze*.4+.021*Math.sin(t*tau*110)+.015*Math.sin(t*tau*165)+
          .019*Math.sin(t*tau*220.25)+.013*Math.sin(t*tau*329.875);break;
      case 'drums':v=bass*.33;break;
    }
    b[i]=v;
  }
  function note(t,f,len,level,glide=0,attack=.005) {
    for(let i=0;i<len*rate;i++){
      const s=i/rate;
      b[(Math.floor(t*rate)+i)%b.length]+=level*Math.sin(tau*s*(f+s*glide))*
        Math.min(s/attack,1)*Math.exp(-5*s/len)*(1-s/len);
    }
  }
  if(track==='bells') for (const [t,f] of [[.25,392],[2.25,293.66],[9,440],[10.75,392]]) {
    for(const [ratio,amp] of [[1,.09],[2.01,.035],[2.6,.02],[4.2,.007]]) note(t,f*ratio,5,amp,0,.01);
  }
  if(track==='crickets') for(let t=0;t<duration;t+=.67+Math.random()*.28) {
    const f=3100+Math.random()*180;
    for(let i=0;i<4;i++) note(t+i*.062,f,.08,.019,930,.011);
  }
  if(track==='birds') for(const start of [.4,3.8,4.6,9,13.4]) {
    const f=1120+Math.random()*700;
    note(start,f,.33,.041,1320,.06);
    note(start+.23,f*1.35,.27,.03,-1050,.04);
    note(start+.47,f,.22,.022,560,.037);
  }
  if(track==='rain'||track==='cavern') for(let t=.2;t<duration;t+=Math.random()*(track==='rain'?.08:3.1)+.04){
    const freq=460+Math.random()*510;
    note(t,freq,.18,.038,900);
    if(track==='cavern') for(let j=1;j<=4;j++) note(t+j*.19,freq,.65,.025/j,310);
  }
  if(track==='dunes'||track==='ether') {
    [220,329.63,440,493.88,523.25,440,392,293.66,220,329.63,440,659.25,587.33,493.88,392,329.63].forEach((f,i)=>{
      const soft=track==='ether';
      note(i,f,soft?4:1.75,soft?.052:.075,0,soft?.43:.018);
      note(i+.02,f/2,2.4,.047,0,.04);
      note(i+.11,f*2,1.3,.014);
    });
  }
  if(track==='drums') for(let i=0;i<32;i++) {
    const t=i*.5;
    note(t,92,.53,i%4?.16:.26,-74);
    note(t,54,.63,.104,-18);
    if(i%4===2||i%8===7) note(t+.25,153,.22,.115,-123);
  }
  for(let i=0;i<rate/50;i++) {
    const a=i/(rate/50);
    b[i]*=a; b[b.length-1-i]*=a;
  }
  return b;
}

export function soundBed(key,volume) {
  const ctx=new AudioContext();
  const source=ctx.createBufferSource(), gain=ctx.createGain();
  const stream=ctx.createBuffer(1,rate*duration,rate);
  stream.copyToChannel(samples(key),0);
  source.buffer=stream;
  source.loop=true;
  source.connect(gain);gain.connect(ctx.destination);
  gain.gain.value=0;
  const level=v=>gain.gain.setTargetAtTime(v,ctx.currentTime,.06);
  level(volume);
  source.start();
  return {ready:ctx.resume(),level,stop() {
    level(0);
    source.onended=()=>ctx.close().catch(()=>{});
    if(ctx.state==='suspended') ctx.close().catch(()=>{});
    else source.stop(ctx.currentTime+.18);
  }};
}
