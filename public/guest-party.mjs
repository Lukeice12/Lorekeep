import { $, h, btn, icon, input, field, opt, select } from './shared.mjs';
import { coins } from './economy.mjs';

export const readyCard = ({ready}) => ready ? `<section class="live-order">
  <small class="caps">Ready check</small><b>${h(ready.prompt)}</b>
  <div class="row wrap">${btn('ready','Check','Ready','yes',ready.answer===true?'gold':'')}
  ${btn('ready','Clock','Need time','no',ready.answer===false?'gold':'')}</div></section>`:'';
const time = at=>h(new Date(at).toLocaleString());
export const objectives = e=>e.objectives?.length ? `<section class="stack"><h3>Objectives</h3>
  ${e.objectives.map(o=>`<div class="row">${icon(o.done?'SquareCheck':'Square')}<span>${h(o.text)}</span></div>`).join('')}</section>`:'';
const terms=(n,s,amount)=>[n && n+' × '+s,amount && coins(amount)].filter(Boolean).join(' + ') || 'Nothing';
const offerSide=t=>terms(t.quantity,t.label,t.pay);
const returnSide=t=>terms(t.wanted,t.want,t.ask);
function receipt(t) {
  return `<article class="shared-post stack"><small>${h(t.status)} · ${time(t.at)}</small>
    <b>${t.mine?'To':'From'} ${h(t.other)}</b>
    <p>${t.mine?'You offer':'You get'} ${h(offerSide(t))}</p>
    <p>${t.mine?'You get':'You give'} ${h(returnSide(t))}</p>
    ${t.status==='Pending' ? `<div class="row wrap">${t.mine?btn('partyCancel','X','Cancel offer',t.id):
      btn('partyAccept','Handshake','Review trade',t.id,'gold')+btn('partyDecline','X','Decline',t.id)}</div>`:''}</article>`;
}
export function partyPage(data) {
  const {market,handouts,messages,trades}=data;
  const peers=market?.recipients?.length;
  return `<article class="wide narrow guest-party">
  <div class="player-overline"><small class="caps">${h(data.campaign)}</small><h1>Party</h1></div>
  ${readyCard(data)}
  <section class="panel stack"><h2>${icon('ScrollText')} Handouts</h2>
  ${handouts.map(r=>`<article class="stack shared-post"><small>${time(r.at)}</small><h3>${h(r.title)}</h3>
    ${r.image?`<a href="${h(r.image)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${h(r.image)}" alt="${h(r.title)}"></a>`:''}
    ${r.body?`<p class="prose">${h(r.body)}</p>`:''}</article>`).join('') || '<small>Your DM can send you letters, pictures and private clues.</small>'}
  </section>
  <section class="panel stack"><div class="row wrap spread"><h2>Shared notes</h2>${btn('partyNote','Pencil','Add note')}</div>
  ${messages.map(r=>`<article class="shared-post stack"><div class="row wrap spread"><b>${h(r.name)}</b><small>${time(r.at)}</small></div>
    <p class="prose">${h(r.body)}</p>${r.mine?btn('partyDelete','Trash2','Remove',r.id,'subtle'):''}</article>`).join('')||
    '<small>Remember leads and decisions together. Players and DMs can read these notes.</small>'}</section>
  <section class="panel stack"><div class="row spread wrap"><h2>Player trades</h2>${peers?btn('partyOffer','ArrowRightLeft','Make offer','','gold'):''}</div>
    <small>${peers?'Both players must agree. Items and coins move the moment the recipient accepts.':'Ask your DM to share both characters to enable trading.'}</small>
    ${trades.filter((r,i)=>i<16 || r.status==='Pending').map(receipt).join('')}</section>
  </article>`;
}

const quantity=(key,label,max=9999)=>input(key,label,1,`required type="number" min="1" max="${max}" inputmode="numeric"`);
const money=(key,label)=>input(key,label,0,'required type="number" min="0" max="9999999999" step="0.01" inputmode="decimal"');
const itemOption=i=>opt(i.id,i.name+' × '+i.quantity);
export function partyDialog(action,id,data,open,send) {
  const market=data.market, characterId=data.sheet?.id;
  if (action==='partyNote') return open('Share a note',
    field('Note for the party','<textarea name="body" maxlength="2000" rows="5" required autofocus></textarea>'),
    'Share with party',v=>send({action:'note',body:v.body}));
  if (action==='partyDelete') return send({action:'removeNote',id});
  if (action==='ready') return send({action:'ready',id:data.ready?.id,answer:id==='yes'});
  if (action==='partyOffer' && market) {
    const {recipients,purse}=market;
    return open('Make an offer',
      select('to','Trade with',recipients.map(e=>opt(e.id.slice(5),e.name)).join(''))+
      `<small>My purse · ${h(coins(purse.balance))}</small><h3>What you offer</h3>`+
      select('itemId','Item',opt('','Coins only')+purse.items.map(itemOption).join(''))+
      `<div class="split">${quantity('quantity','Item count')}${money('pay','Gold to give')}</div>
       <h3>What you ask for</h3><small>For a gift, leave these fields empty or at zero. For an item swap, enter its exact public name.</small>`+
      input('want','Item name','','maxlength="300"')+
      `<div class="split">${quantity('wanted','Item count')}${money('ask','Gold to receive')}</div>`,
      'Send offer',v=>send({action:'offer',characterId,to:v.to,itemId:v.itemId,quantity:v.itemId?+v.quantity:0,
        pay:Math.round(+v.pay*100),ask:Math.round(+v.ask*100),want:v.want.trim(),wanted:v.want.trim()?+v.wanted:0}));
  }
  if (action==='partyDecline' || action==='partyCancel')
    return send({action:action==='partyDecline'?'decline':'cancel',characterId,id});
  if (action==='partyAccept') {
    const trade=data.trades.find(t=>t.id===id && !t.mine && t.status==='Pending');
    if (!trade || !market) throw Error('This trade has ended.');
    const matches=market.purse.items.filter(i=>i.name.trim().toLowerCase()===trade.want.toLowerCase() && i.quantity>=trade.wanted);
    if (trade.wanted && !matches.length) throw Error('You do not have a matching stack in your pack.');
    return open('Trade with '+trade.other, `<p>You get <b>${h(offerSide(trade))}</b></p>
      <p>You give <b>${h(returnSide(trade))}</b></p>
      ${trade.wanted?select('returnId','Choose your stack',matches.map(itemOption).join('')):''}
      <small>Accepting transfers these items and coins immediately.</small>`,'Accept trade',
      v=>send({action:'accept',characterId,id,returnId:v.returnId||''}));
  }
}

export function paintMarks(root,data,cam) {
  if (!root || !data.scene) return;
  const plan=data.scene.interiors?.[0], parent=$(plan?'.stage':'.sheet',root);
  if (!parent || plan && !cam) return;
  let overlay=$('.personal-marks',parent);
  if (!overlay) {
    if (!data.marks.length) return;
    overlay=document.createElement('div');
    overlay.className='personal-marks';
    parent.append(overlay);
  }
  const stamp=JSON.stringify(data.marks);
  if (overlay.dataset.stamp!==stamp) {
    overlay.dataset.stamp=stamp;
    overlay.innerHTML=data.marks.map(m=>btn('markDetail','MapPin','',m.id,'my-mark',m.body)).join('');
  }
  for(const [i,m] of data.marks.entries()) {
    const b=overlay.children[i];
    b.style.left=plan?'calc(50% + '+(m.x*plan.width-cam.cx)*cam.px+'px)':m.x*100+'%';
    b.style.top=plan?'calc(50% + '+(m.y*plan.height-cam.cy)*cam.px+'px)':m.y*100+'%';
  }
}
export function mapDialog(action,id,data,cam,open,panel,send,close) {
  if (action==='removeMark') { close(); return send({action:'removeMark',id}); }
  if (action==='markDetail') {
    const m=data.marks.find(m=>m.id===id);
    if (m) panel('Personal map note', `<p class="prose">${h(m.body)}</p>${btn('removeMark','Trash2','Remove pin',id)}`);
    return;
  }
  if (action==='mapNote' && cam && data.scene) {
    const plan=data.scene.interiors?.[0];
    const x=cam.cx/(plan?.width||1), y=cam.cy/(plan?.height||1);
    if ([x,y].some(n=>n<0 || n>1)) throw Error('Pan to a point on the map first.');
    const scene=data.sceneRef;
    return open('Personal map note',`<small>The pin goes at the center of your current view. Other players cannot see it. DMs can preview your screen.</small>
      ${field('Note','<textarea rows="3" maxlength="300" required name="body" autofocus></textarea>')}`,
      'Pin here',v=>send({action:'mark',scene,x,y,body:v.body}));
  }
}
