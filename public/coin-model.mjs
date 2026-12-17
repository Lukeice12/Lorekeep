// Character money only. All calculations, including change, use integer CP.
export const denominations={
  pp:{name:'Platinum',rate:1000,exchange:'1 pp = 10 gp'},
  gp:{name:'Gold',rate:100,exchange:'1 gp = 100 cp'},
  ep:{name:'Electrum',rate:50,exchange:'1 gp = 2 ep'},
  sp:{name:'Silver',rate:10,exchange:'1 gp = 10 sp'},
  cp:{name:'Copper',rate:1,exchange:'1 gp = 100 cp'},
};
export const units=Object.keys(denominations);
export const lifestyles={
  Wretched:[0,'Scrape by on what you can find. You have no reliable lodging or meals.'],
  Squalid:[10,'Share a rough shelter. Food is simple, and a locked door is a luxury.'],
  Poor:[20,'Pay for plain meals and a bed in shared quarters.'],
  Modest:[100,'Keep your gear in working order and rent a small, clean room.'],
  Comfortable:[200,'Enjoy good food, a private room and reliable care for your equipment.'],
  Wealthy:[400,'Stay in fine lodgings and pay for personal service and entertainment.'],
  Aristocratic:[1000,'Maintain a household and staff, dine lavishly and entertain influential guests.'],
};
const keys=(obj,allowed)=>!!obj&&typeof obj==='object'&&Object.getPrototypeOf(obj)===Object.prototype&&
  Object.keys(obj).every(k=>allowed.includes(k));
export const maxCoin=999999999;
export const validCoins=obj=>keys(obj,units)&&Object.values(obj).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=maxCoin);
export const copper=coins=>units.reduce((s,k)=>s+(coins?.[k]||0)*denominations[k].rate,0);
export const coinCount=coins=>units.reduce((s,k)=>s+(coins?.[k]||0),0);
export const goldText=cp=>(cp/100).toLocaleString('en-US',{maximumFractionDigits:2});
export const price=cp=>cp===0?'Free':cp%100===0?goldText(cp)+' gp':cp%10===0?(cp/10).toLocaleString('en-US')+' sp':cp.toLocaleString('en-US')+' cp';
export const coinBags=d=>(d?.inventory||[]).filter(r=>r.meta?.ref&&r.meta.isContainer);
export const coinSettings=e=>({ignoreWeight:e.details?.wallet?.ignoreWeight??e.build?.settings?.ignoreCoins??false,
  containers:!!e.details?.wallet?.containers});
export function addCoins(a,b,factor=1) {
  const next={...a};
  for (const k of units) if (b?.[k]) next[k]=(a?.[k]||0)+factor*b[k];
  return next;
}
// details.coins is always the total. A bag records the part stored in it.
// Moving money or removing a bag can never create or destroy money.
export function purse(d,ref='') {
  if (ref) return d?.wallet?.bags?.[ref]||{};
  return Object.values(d?.wallet?.bags||{}).reduce((a,b)=>addCoins(a,b,-1),d?.coins||{});
}
export function validWallet(d) {
  const w=d.wallet;
  if (!keys(w,['ignoreWeight','containers','bags'])||['ignoreWeight','containers'].some(k=>k in w&&typeof w[k]!=='boolean')) return false;
  if (!('bags' in w)) return true;
  const refs=coinBags(d).map(r=>r.meta.ref);
  return !!w.containers&&keys(w.bags,refs)&&Object.values(w.bags).every(validCoins)&&validCoins(purse(d));
}
// An edited inventory may have lost a container. Release its contents and
// keep any remaining allocations within the new total in inventory order.
export function reconcileBags(d) {
  if (!d) return;
  const refs=new Set(coinBags(d).map(r=>r.meta.ref));
  if (d.inventory?.some(item=>item.meta?.container&&!refs.has(item.meta.container))) d.inventory=d.inventory.map(item=>{
    if (!item.meta?.container||refs.has(item.meta.container)) return item;
    const meta={...item.meta};delete meta.container;return {...item,meta};
  });
  if (!d.wallet?.bags) return;
  const bags={};
  let left={...d.coins};
  if (d.wallet.containers) for (const ref of refs) {
    const prev=d.wallet.bags[ref];
    if (!prev) continue;
    const bag={};
    for (const k of units) if (prev[k]&&left[k]) bag[k]=Math.min(left[k],prev[k]);
    if (copper(bag)) bags[ref]=bag;
    left=addCoins(left,bag,-1);
  }
  d.wallet={...d.wallet,bags};
  if (!Object.keys(bags).length) delete d.wallet.bags;
}
export function payCoins(balance,cost) {
  if (!validCoins(balance)||!Number.isSafeInteger(cost)||cost<0||cost>copper(balance)) throw Error('There is not enough coin in this purse.');
  const result={...balance};
  // Spend exact combinations first. If necessary break one larger coin.
  for (const k of units) {
    const rate=denominations[k].rate;
    const used=Math.min(result[k]||0,Math.floor(cost/rate));
    if (used) {result[k]-=used;cost-=used*rate;}
  }
  if (cost) {
    const k=units.slice().reverse().find(k=>result[k]>0&&denominations[k].rate>cost);
    result[k]--;
    let change=denominations[k].rate-cost;
    for (const unit of units) {
      // Do not introduce electrum when making change in a gold economy.
      if (unit==='ep') continue;
      const n=Math.floor(change/denominations[unit].rate);
      if (n) {result[unit]=(result[unit]||0)+n;change-=n*denominations[unit].rate;}
    }
  }
  return result;
}
export function adjustWallet(entry,v) {
  const d=entry.details||{},settings=coinSettings(entry);
  const w={...settings,...d.wallet,bags:{...d.wallet?.bags}};
  const refs=['',...(w.containers?coinBags(d).map(r=>r.meta.ref):[])];
  const check=(test,why='Check the coin adjustment.')=>{if (!test) throw Error(why);};
  const expect=allowed=>check(keys(v,['op',...allowed]));
  let coins={...d.coins},lifestyle=d.lifestyle??entry.build?.lifestyle;
  if (v?.op==='settings') {
    expect(['ignoreWeight','containers']);
    check(typeof v.ignoreWeight==='boolean'&&typeof v.containers==='boolean');
    w.ignoreWeight=v.ignoreWeight;w.containers=v.containers;
    if (!w.containers) w.bags={};
  } else if (v?.op==='lifestyle') {
    expect(['name']);
    check(typeof v.name==='string'&&(v.name===''||Object.hasOwn(lifestyles,v.name)));
    lifestyle=v.name;
  } else {
    check(refs.includes(v?.from),'Choose an available purse.');
    const before=purse(d,v.from);
    let after;
    if (v.op==='expense') {
      expect(['from','days']);
      check(!!lifestyles[lifestyle]&&Object.hasOwn(lifestyles,lifestyle)&&Number.isSafeInteger(v.days)&&v.days>0&&v.days<=365);
      after=payCoins(before,lifestyles[lifestyle][0]*v.days);
    } else {
      expect(['from','amount',...(v.op==='move'?['to']:[])]);
      check(['add','remove','pay','move'].includes(v.op));
      check(validCoins(v.amount)&&copper(v.amount)>0,'Enter a positive whole number of coins.');
      after=v.op==='pay'?payCoins(before,copper(v.amount)):addCoins(before,v.amount,v.op==='add'?1:-1);
      check(validCoins(after),v.op==='add'?'That purse would be too full.':'There are not enough of those coins. Use Make change to spend the same value.');
      if (v.op==='move') {
        check(refs.includes(v.to)&&v.to!==v.from,'Choose another purse.');
        if (v.to) w.bags[v.to]=addCoins(purse(d,v.to),v.amount);
      }
    }
    if (v.op!=='move') coins=addCoins(addCoins(coins,before,-1),after);
    if (v.from) {
      if (copper(after)) w.bags[v.from]=after;
      else delete w.bags[v.from];
    }
  }
  if (!Object.keys(w.bags).length) delete w.bags;
  const next={...d,coins,wallet:w};
  if (lifestyle!=null) next.lifestyle=lifestyle;
  check(validCoins(coins)&&validWallet(next),'Use up to 999,999,999 coins of each type.');
  entry.details=next;
  if (entry.build) {
    entry.build.settings.ignoreCoins=w.ignoreWeight;
    if (lifestyle!=null) entry.build.lifestyle=lifestyle;
  }
}
