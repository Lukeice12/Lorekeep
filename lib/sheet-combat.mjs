import {activeActor,keepResources} from '../public/adventure.mjs';
import {noteBattle} from '../public/battle.mjs';
import {playerView} from './players.mjs';

// A sheet can change while its owner is on the tracker. Apply just the
// unmodified sheet values. Respect temporary encounter overrides and the
// same per-seat visibility as a live HP control. Never move a duplicate token.
export function followSheet(before,work,entry,target,member,settings){
  if(!entry||!target)return;
  const actor=activeActor(work.combat,entry.id);
  if(!actor)return;
  const ac=Number.isInteger(target.ac)&&actor.ac===entry.ac&&entry.ac!==target.ac;
  const max=Number.isInteger(target.maxHp)&&actor.maxHp===entry.maxHp&&entry.maxHp!==target.maxHp;
  if(!ac&&!max)return;
  if(member?.role==='player'&&(!settings?.combat||!playerView(before,member,settings).combat?.own))return;
  if(ac)actor.ac=target.ac;
  if(max){
    const increase=target.maxHp-actor.maxHp;
    actor.maxHp=target.maxHp;
    if(actor.hp>0)actor.hp=Math.min(actor.maxHp,Math.max(1,actor.hp+increase));
    keepResources(work,actor);
  }
  // An equipment change belongs to the character, not the turn log. A
  // combat-only undo must not restore AC without also removing the item.
  noteBattle(work,false);
}
