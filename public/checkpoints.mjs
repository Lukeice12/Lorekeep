import {btn, h, input} from './shared.mjs';
import {request} from './store.mjs';
import {dateText,timeText} from './world-clock.mjs';

export function checkpointActions({campaign, revision, dialog, notify, confirmAction, remote, restored}) {
  const call = (action, params={}) => {
    if (remote) throw Error('Only the host can manage checkpoints.');
    return request('/api/checkpoints','POST',{action,campaignId: campaign().id,revision: revision(), ...params});
  };
  const time = row => new Date(row.saved).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const describe = row => {
    const d = row.details;
    return h(time(row))+' · '+d.entries+' records · '+d.maps+' local maps'+
      (d.fighters?' · '+d.fighters+' in combat, round '+d.round:'')+
      (d.clock!=null ? '<br>'+h(dateText(d.clock))+' · '+h(timeText(d.clock)) : '')+
      ' · '+Math.max(1,Math.round(row.bytes/1024))+' KB';
  };
  async function checkpoints() {
    const {checkpoints:rows} = await call('list');
    dialog('Campaign checkpoints',
      '<p class="muted">Save a point to return to in '+h(campaign().name)+'. These local snapshots share artwork with this library. Use a backup to move to another computer.</p>'+
      btn('newCheckpoint','Plus','Save checkpoint','','gold')+
      (rows.map(row=>`<div class="line row wrap"><div class="grow"><b>${h(row.label)}</b><small>${describe(row)}</small></div>
        ${btn('restoreCheckpoint','RefreshCw','Review',row.id)}${btn('removeCheckpoint','Trash2','',row.id,'subtle danger','Remove checkpoint')}</div>`).join('') || '<p>Your first checkpoint will appear here.</p>'));
  }
  async function find(id) {
    const row=(await call('list')).checkpoints.find(r=>r.id===id);
    if (!row) throw Error('Checkpoint missing.');
    return row;
  }
  return {
    checkpoints,
    newCheckpoint: () => dialog('Save checkpoint',input('label','Name','', 'required autofocus maxlength="120" placeholder="Before the audience with the queen"'),
      async ({label})=>{await call('save',{label}); await checkpoints(); notify('Checkpoint saved');},'Save checkpoint'),
    async restoreCheckpoint(id) {
      const row = await find(id);
      dialog('Restore '+row.label+'?',`<p>${describe(row)}</p><p>Replace only <strong>${h(campaign().name)}</strong> with this version, including private records, maps, characters and combat. Your current version will be saved as a new checkpoint first.</p>`,
        async()=>{await call('restore',{id});await restored();},'Restore campaign',{danger:true});
    },
    async removeCheckpoint(id) {
      const row = await find(id);
      confirmAction('Remove checkpoint?', 'Remove “'+row.label+'” from '+time(row)+'? The current campaign will stay intact.',
        async()=>{await call('remove',{id});await checkpoints();},'Remove checkpoint');
    },
  };
}
