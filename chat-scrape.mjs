// Keyless live-chat reader (YouTube's own web chat endpoint, "innertube"). Zero API quota, ~1-5 s latency.
// Unofficial: YouTube may change the format or block some IPs. events.mjs falls back to the official API when this fails.
// Usage (test):  node chat-scrape.mjs VIDEO_ID
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const HEAD = { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'SOCS=CAI; CONSENT=YES+1' };

const textOf = m => (m?.runs || []).map(r => r.text ?? r.emoji?.emojiId ?? '').join('');

async function init(vid) {
  const r = await fetch(`https://www.youtube.com/live_chat?is_popout=1&v=${vid}`, { headers: HEAD, signal: AbortSignal.timeout(15000) });
  const html = await r.text();
  const key = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
  const ver = html.match(/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/)?.[1];
  const raw = html.match(/(?:window\["ytInitialData"\]|var ytInitialData)\s*=\s*(\{.*?\});\s*<\/script>/s)?.[1];
  if (!key || !ver || !raw) throw new Error('chat page not recognised (status ' + r.status + ', ' + html.length + ' bytes)');
  const lc = JSON.parse(raw).contents?.liveChatRenderer;
  if (!lc) throw new Error('no live chat on this video (stream not live / chat off)');
  const live = lc.header?.liveChatHeaderRenderer?.viewSelector?.sortFilterSubMenuRenderer?.subMenuItems?.find(i => /live chat/i.test(i.title))?.continuation?.reloadContinuationData?.continuation;
  const c0 = lc.continuations?.[0] || {};
  const cont = live || Object.values(c0)[0]?.continuation;
  if (!cont) throw new Error('no continuation token');
  return { key, ver, cont };
}

// onMsg({ id, name, channelId, owner, text, at }) is called for NEW messages only (history at connect time is skipped).
export async function scrapeChat(vid, onMsg, log = () => {}, stop = { stop: false }, onDelete = () => {}) {
  const seen = new Set();
  let first = true;
  while (!stop.stop) {
    try {
      let { key, ver, cont } = await init(vid);
      log('connected');
      while (!stop.stop) {
        const r = await fetch(`https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${key}`, {
          method: 'POST', headers: { ...HEAD, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: ver, hl: 'en' } }, continuation: cont }),
        });
        if (!r.ok) throw new Error('get_live_chat HTTP ' + r.status);
        const lc = (await r.json()).continuationContents?.liveChatContinuation;
        if (!lc) throw new Error('chat ended or token expired');
        for (const a of lc.actions || []) {
          const del = a.markChatItemAsDeletedAction?.targetItemId || a.removeChatItemAction?.targetItemId;
          const ban = a.markChatItemsByAuthorAsDeletedAction?.externalChannelId || a.removeChatItemByAuthorAction?.externalChannelId;
          if (del || ban) onDelete({ id: del, author: ban });
          const m = a.addChatItemAction?.item?.liveChatTextMessageRenderer;
          if (!m || seen.has(m.id)) continue;
          seen.add(m.id);
          if (first) continue;
          onMsg({ id: m.id, name: m.authorName?.simpleText || '', channelId: m.authorExternalChannelId || '', text: textOf(m.message),
            owner: (m.authorBadges || []).some(b => b.liveChatAuthorBadgeRenderer?.icon?.iconType === 'OWNER'),
            at: Math.round(Number(m.timestampUsec) / 1000) || Date.now() });
        }
        first = false;
        if (seen.size > 5000) { const a = [...seen].slice(-2000); seen.clear(); a.forEach(x => seen.add(x)); }
        const nx = Object.values(lc.continuations?.[0] || {})[0];
        if (!nx?.continuation) throw new Error('no next continuation');
        cont = nx.continuation;
        await new Promise(res => setTimeout(res, Math.min(5000, Math.max(1500, Number(nx.timeoutMs) || 3000))));
      }
    } catch (e) { log('error: ' + String(e.message).split('\n')[0]); await new Promise(res => setTimeout(res, 10000)); }
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const vid = process.argv[2] || 'Q-_LlDZ6pMg';
  console.log('listening to', vid, '(type in the chat; history is skipped)');
  scrapeChat(vid, m => console.log(new Date().toISOString(), m.owner ? '[owner]' : '', m.name, ':', m.text), s => console.log('•', s));
}
