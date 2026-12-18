import {h} from '../shared.mjs';
import {revealRules} from './rules.mjs';

// Keep the preview modal and its event handlers local to the rules library.
// In particular, Enter and Escape must never submit the underlying builder.
export function proposalPreview(parent,action,inbox,entry,record,body){
  const [title,caption,explanation]={
    propose:['Send to the DMs?','Send this entry',
      'The DMs of '+inbox.campaign+' will see your seat name ('+inbox.sender+') and this one saved entry, including its description. They can save it privately or share it with everyone in this campaign. No other saved entries or character data are sent.'],
    withdraw:['Withdraw this proposal?','Withdraw proposal',
      'This removes the pending copy from DM review. Your saved entry stays unchanged.'],
    decline:['Decline this proposal?','Decline proposal',
      'This removes the proposal for all DMs. The player keeps their saved entry.'],
    saveProposal:['Save a private copy?','Save to my library',
      'Only you will have this copy in Saved. This closes the proposal for all DMs.'],
    shareProposal:['Share with the campaign?','Share at table',
      'Everyone in '+inbox.campaign+' can read this entry and keep copies. The sender’s seat name stays off the shared entry. This closes the proposal for all DMs.']
  }[action];
  const modal=document.createElement('dialog');
  modal.className='character-builder lk-intake lk-review';
  modal.setAttribute('aria-label',title);
  modal.innerHTML=`<header><div><small>${h(inbox.campaign)}</small><h3>${h(title)}</h3></div></header>
    <div class="li-content">
      <p class="lk-consent">${h(explanation)}</p>
      <div class="lk-review-source">${entry.proposal?'From '+h(entry.proposal.name)+' · ':''}${h(entry.kind)}${entry.year?' · 20'+h(entry.year):''}</div>
      <h3>${h(entry.name)}</h3><p>${h(entry.detail)}${entry.source?' · '+h(entry.source):''}</p>
      ${body}
      <details class="lk-raw"><summary>Exact entry data</summary><pre>${h(JSON.stringify(record,null,2))}</pre></details>
    </div>
    <footer><button type="button" value="cancel" autofocus>Cancel</button>
      <button type="button" value="confirm" class="cb-primary">${h(caption)}</button></footer>`;
  parent.append(modal);
  modal.onkeydown=e=>e.stopPropagation();
  modal.onclick=e=>{
    e.stopPropagation();
    if(e.target.matches('footer button'))modal.close(e.target.value);
  };
  const cancel=()=>modal.close('cancel');
  parent.addEventListener('close',cancel,{once:true});
  return new Promise(resolve=>{
    modal.onclose=()=>{
      parent.removeEventListener('close',cancel);
      modal.remove();
      resolve(modal.returnValue==='confirm');
    };
    modal.showModal();
    revealRules(modal);
  });
}
