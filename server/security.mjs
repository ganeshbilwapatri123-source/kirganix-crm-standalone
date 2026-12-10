import {createHash,timingSafeEqual} from 'node:crypto';
export function sameSecret(a,b){return timingSafeEqual(createHash('sha256').update(String(a||'')).digest(),createHash('sha256').update(String(b||'')).digest())}
export function validPassword(p){return typeof p==='string'&&p.length>=12&&p.length<=128}
export function limiter({limit=10,windowMs=900000}={}){const attempts=new Map();return key=>{const t=Date.now();if(attempts.size>10000)for(const [k,v]of attempts)if(v.until<t)attempts.delete(k);const entry=attempts.get(key);if(!entry||entry.until<t){attempts.set(key,{n:1,until:t+windowMs});return true}return ++entry.n<=limit}}
export function safeEmail(x){return typeof x==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim())&&x.length<=200?x.trim().toLowerCase():null}
