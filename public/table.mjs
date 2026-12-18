import { id, mapOf } from './shared.mjs';
import { mapPresenter } from './interiors/map-preview.mjs';

export { playerAtlas as projectTable } from './exploration.mjs';
import { playerAtlas as projectTable } from './exploration.mjs';
export function present(campaign, mapId, onClose, projector = null) {
  const project = (c) => (projector ? projector(c) : projectTable(c, mapId));
  const campaignId = campaign.id;
  const key = id();
  const channel = new BroadcastChannel('lorekeep-' + key);
  const tab = window.open('/#table/' + key, '_blank', 'popup,width=1200,height=800');
  if (!tab) {
    channel.close();
    throw Error('Allow popups for Lorekeep to open the table window.');
  }
  tab.opener = null;
  let last = project(campaign),
    revision = 0;
  const presenter=mapPresenter((campaign,revision)=>channel.postMessage({campaign,revision}));
  function send() {return presenter.publish(last,revision);}
  channel.onmessage = ({ data }) => {
    if (data === 'ready') send();
  };
  const timer = setInterval(() => {
    if (tab.closed) stop();
  }, 1000);
  function stop() {
    presenter.stop();
    clearInterval(timer);
    window.removeEventListener('pagehide', stop);
    channel.postMessage({ end: true });
    channel.close();
    onClose();
  }
  window.addEventListener('pagehide', stop);
  return {
    stop,
    refresh(c, rev) {
      if (c.id !== campaignId || (!projector && mapOf(c, mapId).id !== mapId)) return stop();
      if (revision === rev) return;
      revision = rev;
      last = project(c);
      if (!last) return stop();
      send();
    },
  };
}
export function receive(key, update, end) {
  const channel = new BroadcastChannel('lorekeep-' + key);
  channel.onmessage = ({ data }) => {
    if (data.end) {
      end();
      channel.close();
    } else update(data.campaign, data.revision);
  };
  channel.postMessage('ready');
  return channel;
}
