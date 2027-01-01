import {createHash} from 'node:crypto';

const requests = new Map();
const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 12;

// Vercel supplies this header; local servers use the socket address.
function clientId(req) {
  const address = process.env.VERCEL
    ? req.headers?.['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown'
    : req.socket?.remoteAddress || 'local';
  return createHash('sha256').update(String(address).slice(0,256)).digest('hex');
}

export async function rateLimit(req) {
  const key = clientId(req);
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url || token) {
    if (!url || !token || !/^https:\/\/[^/]+\/?$/.test(url)) throw new Error('Quota unavailable');
    const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
    const response = await fetch(url, {
      method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(['EVAL',script,'1','copilote:quota:'+key,String(WINDOW_SECONDS)]),
      signal:AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error('Quota unavailable');
    const data = await response.json();
    if (!Number.isInteger(data.result) || data.result < 1) throw new Error('Quota unavailable');
    return data.result > MAX_REQUESTS;
  }
  const now = Date.now();
  for (const [id,entry] of requests) if (entry.until <= now) requests.delete(id);
  if (!requests.has(key)) {
    if (requests.size >= 5000) return true;
    requests.set(key,{count:0,until:now+WINDOW_SECONDS*1000});
  }
  return ++requests.get(key).count > MAX_REQUESTS;
}
