// The first part locates the guest listener. The second part only permits a
// request for a seat. A host must approve it before any campaign data is sent.
export const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const tunnel = /^https:\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.trycloudflare\.com$/;
const privateIP = /^(?:127\.0\.0\.1$|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;
const dns = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/;
const pinPattern = new RegExp('^['+codeAlphabet+']{6}$');
export function tableOrigin(value) {
  if (typeof value !== 'string' || value.length > 275 || !/^https?:\/\/[a-z0-9.-]+(?::[1-9]\d{0,4})?$/i.test(value)) return '';
  try {
    const url = new URL(value);
    if (url.origin !== value.toLowerCase()) return '';
    if (url.protocol==='https:' && url.hostname.length<=253 && dns.test(url.hostname) &&
        !url.hostname.endsWith('-')) return url.origin;
    if (url.protocol==='http:' && url.port && privateIP.test(url.hostname) &&
        /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)) return url.origin;
  } catch { /* Invalid addresses are handled by the join form. */ }
  return '';
}
export function tableAddress(origin) {
  return tunnel.exec(origin)?.[1] || origin.replace(/^http:\/\//,'');
}
export function joinCode(origin, pin) {
  if (!tableOrigin(origin) || !pinPattern.test(pin)) return '';
  return tableAddress(origin) + ' ' + pin.slice(0,3) + '-' + pin.slice(3);
}
export function parseJoin(input) {
  if (typeof input!=='string' || input.length>430) return null;
  let value=input.trim();
  if (value.startsWith('<') && value.endsWith('>')) value=value.slice(1,-1).trim();
  if (/[\x00-\x1f\x7f]/.test(value)) return null;
  const invitation = /^(https?:\/\/[^/#?]+)\/#join=([A-Za-z0-9_-]{43})$/.exec(value);
  if (invitation) {
    const origin=tableOrigin(invitation[1]);
    return origin ? {origin,token:invitation[2]} : null;
  }
  const match=/^(.+?)\s+([a-z2-9]{3})[ -]?([a-z2-9]{3})$/i.exec(value);
  if (!match) return null;
  const address=match[1].toLowerCase(), pin=(match[2]+match[3]).toUpperCase();
  if (!pinPattern.test(pin)) return null;
  const origin=tableOrigin(/^[a-z0-9 -]+$/.test(address)
    ? 'https://'+address.replace(/ +/g,'-')+'.trycloudflare.com'
    : /^\d+\.\d+\.\d+\.\d+:\d+$/.test(address) ? 'http://'+address : address);
  return origin ? {origin,pin} : null;
}
export function guestName(value) {
  return typeof value==='string' && value.trim().length>0 && value.length<=48 &&
    !/[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/.test(value);
}
