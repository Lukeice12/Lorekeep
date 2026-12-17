import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { check } from './input.mjs';

const INVITE_MS = 15 * 60 * 1000;
const SESSION_MS = 12 * 60 * 60 * 1000;
const digest = token => createHash('sha256').update(token).digest('hex');
const nowMs = () => Math.floor(performance.timeOrigin + performance.now());

function identity({ id, name, campaignId, role, characterId }) {
  return { id, name, campaignId, role, characterId };
}

function checkCampaign(campaign) {
  check(typeof campaign?.id === 'string' && campaign.id.length > 0 && Array.isArray(campaign.entries),
    'A current campaign is required.');
}

function checkRole(role) {
  check(['player','dm','spectator'].includes(role), 'Choose player, spectator or DM.');
}

// Only the trusted host calls manage(). Both credential types point to the same
// live membership; only one credential can be valid per membership at a time.
export function createAccess({ now = nowMs } = {}) {
  const members = new Map();
  const credentials = new Map();
  let version = 0;

  function invalidate(member, status) {
    credentials.delete(member.key);
    member.key = null;
    member.status = status;
    version++;
  }

  function expire(member, time) {
    if (member.key && member.expiresAt <= time) invalidate(member, 'expired');
  }

  function issue(member, status, duration, time) {
    const token = randomBytes(32).toString('base64url');
    const key = digest(token);
    check(!credentials.has(key), 'Unable to issue a credential. Try again.', 503);
    invalidate(member, status);
    member.key = key;
    member.expiresAt = time + duration;
    credentials.set(key, member);
    return token;
  }

  function lookup(token, status, time) {
    if (typeof token !== 'string' || token.length !== 43 || !/^[A-Za-z0-9_-]+$/.test(token)) return;
    const member = credentials.get(digest(token));
    if (member) {
      expire(member, time);
      if (member.status === status) return member;
    }
  }

  function memberFor(campaign, id) {
    const member = members.get(id);
    check(member && member.campaignId === campaign.id, 'Membership not found.', 404);
    return member;
  }

  function checkAssignment(campaign, characterId, memberId) {
    if (characterId === '') return;
    check(typeof characterId === 'string' &&
      campaign.entries.some(entry => entry.type === 'character' && entry.id === characterId),
      'Choose a character from this campaign.');
    for (const other of members.values()) {
      check(other.campaignId !== campaign.id || other.id === memberId || other.characterId !== characterId,
        'That character already has an assigned member.', 409);
    }
  }

  function remove(member) {
    invalidate(member, 'removed');
    members.delete(member.id);
  }

  function list(campaign, time) {
    const result = [];
    for (const member of members.values()) {
      if (member.campaignId !== campaign.id) continue;
      expire(member, time);
      const { id, name, role, characterId, status, expiresAt, lastSeen } = member;
      result.push({ id, name, role, characterId, status, expiresAt, lastSeen });
    }
    return { members: result, version };
  }

  return {
    // Keep an invite change atomic with the saved, credential-free roster.
    transaction(work) {
      const before = [...members.values()].map(m=>({...m})), original = version;
      try { return work(); }
      catch(error) {
        members.clear();
        credentials.clear();
        for (const m of before) {
          members.set(m.id,m);
          if (m.key) credentials.set(m.key,m);
        }
        version = original;
        throw error;
      }
    },
    // Persist only seat labels and assignments. A restored seat has no grant
    // until the host deliberately reissues a one-time invitation.
    restore(campaign) {
      checkCampaign(campaign);
      for (const { id, name, role, characterId } of campaign.sharing?.seats || []) {
        if (!['player','spectator'].includes(role) || members.has(id)) continue;
        const valid = role === 'player' && campaign.entries.some(e => e.id === characterId && e.type === 'character');
        members.set(id, { id, name, role, campaignId: campaign.id, characterId: valid ? characterId : '',
          status: 'remembered', key: null, lastSeen: null, expiresAt: null, remember: true });
        version++;
      }
    },
    remembered(campaign) {
      return [...members.values()].filter(m => m.campaignId === campaign.id && m.remember && m.role !== 'dm')
        .map(({id,name,role,characterId}) => ({id,name,role,characterId}));
    },
    manage(campaign, payload) {
      checkCampaign(campaign);
      check(payload && typeof payload === 'object' && !Array.isArray(payload), 'Send a membership action.');
      const time = now();
      let token;
      switch (payload.action) {
        case 'list':
          break;
        case 'invite': {
          const { name, role, characterId = '' } = payload;
          check(members.size < 128, 'Remove unused seats before inviting more people.');
          check(typeof name === 'string' && name.trim().length > 0 && name.length <= 100 &&
            !/[\x00-\x1f\x7f]/.test(name), 'Use a member name of 1–100 characters.');
          checkRole(role);
          check(role !== 'spectator' || !characterId, 'Spectators cannot control characters.');
          checkAssignment(campaign, characterId);
          const id = randomUUID();
          check(!members.has(id), 'Unable to create a membership. Try again.', 503);
          const member = { id, name: name.trim(), role, characterId, campaignId: campaign.id, lastSeen: null };
          member.remember = role !== 'dm' && payload.remember !== false;
          token = issue(member, 'invited', INVITE_MS, time);
          members.set(id, member);
          break;
        }
        case 'update': {
          const member = memberFor(campaign, payload.id);
          const { role, characterId } = payload;
          checkRole(role);
          check(role !== 'spectator' || !characterId, 'Spectators cannot control characters.');
          checkAssignment(campaign, characterId, member.id);
          const remember = role !== 'dm' && (payload.remember ?? member.remember) === true;
          if (member.role !== role || member.characterId !== characterId || member.remember !== remember) {
            member.remember = remember;
            member.role = role;
            member.characterId = characterId;
            version++;
          }
          break;
        }
        case 'remove':
          remove(memberFor(campaign, payload.id));
          break;
        case 'reissue':
          token = issue(memberFor(campaign, payload.id), 'invited', INVITE_MS, time);
          break;
        default:
          check(false, 'Unknown membership action.');
      }
      const result = list(campaign, time);
      if (token) result.token = token;
      return result;
    },
    expireInvite(invite) {
      // Only a still-unclaimed grant can be retired. A fresh invitation or
      // a live session on the same seat must survive late lobby cleanup.
      const member=lookup(invite,'invited',now());
      if (member) invalidate(member,'expired');
    },
    redeem(invite) {
      const time = now();
      const member = lookup(invite, 'invited', time);
      check(member, 'This invitation is invalid or has expired.', 401);
      const token = issue(member, 'active', SESSION_MS, time);
      member.lastSeen = time;
      return { token, member: identity(member), expiresAt: member.expiresAt };
    },
    authenticate(session) {
      const time = now();
      const member = lookup(session, 'active', time);
      check(member, 'Your session has ended. Ask the host for an invitation.', 401);
      member.lastSeen = time;
      return identity(member);
    },
    logout(session) {
      const member = lookup(session, 'active', now());
      if (member) {
        invalidate(member, 'signed-out');
        member.expiresAt = null;
      }
    },
    assign(campaign, memberId, characterId) {
      checkCampaign(campaign);
      const member = memberFor(campaign, memberId);
      check(member.role === 'player', 'Only players can claim a character.', 403);
      check(member.characterId === '' && characterId !== '', 'Character assignment has changed.', 409);
      checkAssignment(campaign, characterId, memberId);
      member.characterId = characterId;
      version++;
    },
    prune(campaigns) {
      const byId = new Map(campaigns.map(campaign => [campaign.id, campaign]));
      for (const member of members.values()) {
        const campaign = byId.get(member.campaignId);
        if (!campaign) {
          remove(member);
        } else if (member.characterId && !campaign.entries.some(
          entry => entry.type === 'character' && entry.id === member.characterId
        )) {
          member.characterId = '';
          version++;
        }
      }
    },
    clear() {
      if (members.size) version++;
      members.clear();
      credentials.clear();
    },
    version() {
      const time = now();
      for (const member of members.values()) expire(member, time);
      return version;
    }
  };
}
