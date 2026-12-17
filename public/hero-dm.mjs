import {h, btn, empty} from './shared.mjs';
import {request} from './store.mjs';
import {activeActor} from './adventure.mjs';
import {beyondLink, quickSummary} from './characters.mjs';
import {beyondStatus} from './beyond-ui.mjs';
import {mountHero} from './hero-runtime.mjs';
import {closeDice} from './dice-tray.mjs';

// The independent DM window keeps just one authorized sheet. Only a full edit
// requests the ordinary, versioned library and uses the existing editor.
export function dmSheets(host) {
  const {route,modal,page}=host;
  let controller, standalone, serial=0;
  const active=()=>!!controller?.current();
  function missing() {
    controller=null;
    closeDice(true);
    document.querySelector('.hc-dialog')?.close();
    document.querySelector('.character-builder')?.close();
    document.querySelector('.rest-review')?.close();
    if (!route) {host.dismiss();return;}
    standalone=null;
    document.title='Character unavailable · Lorekeep';
    page.innerHTML=empty('BookUser','Character unavailable','This sheet has been removed or your access has changed. You can close this window.');
  }
  function model(id) {
    const sheet=route ? standalone?.entry : host.entry(id);
    if (!sheet || sheet.type!=='character') return;
    const actor=route ? standalone.actor : activeActor(host.campaign().combat,id);
    const combatLabel=actor?'Combatant':'Add to combat';
    const combatAction=route ? '' : btn('combatFrom','Swords',combatLabel,id,'hs-tool',combatLabel);
    const extra='<div class="hero-extras">'+
      '<div class="row">'+beyondLink(sheet)+btn(route?'windowPdf':'pdf','FileUp','Refresh from PDF',id)+
      (route ? '' : btn('heroRecord','BookUser','DM notes & relationships',id))+'</div>'+
      (sheet.beyondSync?.issue ? beyondStatus(sheet) : '')+
      (sheet.summary?'<p>'+h(sheet.summary)+'</p>':'')+quickSummary(sheet)+'</div>';
    return {sheet,actor,combatAction,extra};
  }
  function show(id,initialTab) {
    const target=route?page:modal;
    if (!route) {
      host.dismiss();
      modal.className='character-panel';
      modal.setAttribute('aria-label',host.entry(id).name+' character sheet');
      modal.showModal();
    }
    const campaignId=route?.campaignId || host.campaign().id;
    controller=mountHero(target,{
      campaignId,popped:!!route,initialTab,request,
      read:()=>model(id),close:host.dismiss,missing,
      edit:(mode)=>host.edit(id,mode,controller.tab),
      dice:host.dice,refresh:route?()=>load(true):host.refresh,
    });
  }
  async function load(force=false) {
    if (!route || (modal.open && !force)) return;
    const token=++serial;
    try {
      if (!force && standalone) {
        const {revision}=await request('/api/health');
        if (token!==serial || revision===standalone?.revision) return;
      }
      const result=await request('/api/sheet/window','POST',route);
      if (token!==serial) return;
      standalone=result;
      if (!active()) show(route.characterId);
      else controller.paint();
    } catch (error) {
      if (token!==serial) return;
      if ([401,403,404,410].includes(error.status)) return missing();
      if (active()) controller.tell('Connection lost. Waiting for the host…',true);
      else page.innerHTML=empty('Database','Unable to open the character',error.message,btn('reload','RefreshCw','Try again'));
      if (force && active()) throw error;
    }
  }
  return {show,load,active,edit:host.edit,paint(){if(active()) controller.paint();},
    tell(message,bad){if (active()) controller.tell(message,bad);}};
}
