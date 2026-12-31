import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scryptAsync=promisify(scrypt);
export function secret(){const value=process.env.RALLY_SYNC_KEY||'';if(value.length<32)throw new Error('RALLY_SYNC_KEY must be a server-side secret with at least 32 characters.');return value}
export function normalizeId(value){return String(value||'').trim().toLowerCase()}
export function validId(value){return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(value)}
export function userRef(id){return createHmac('sha256',secret()).update('user:'+id).digest('hex').slice(0,32)}
export function accountPath(id){return 'rally-accounts/'+userRef(id)+'/account.json'}
export function recordsPath(id){return 'rally-accounts/'+userRef(id)+'/records.json'}
export async function hashPassword(password,salt){return Buffer.from(await scryptAsync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}))}
export async function newPasswordHash(password){const salt=randomBytes(16);const hash=await hashPassword(password,salt);return{salt:salt.toString('base64'),hash:hash.toString('base64')}}
export function issueSession(id){const payload=Buffer.from(JSON.stringify({sub:id,exp:Date.now()+30*24*60*60*1000})).toString('base64url');const sig=createHmac('sha256',secret()).update(payload).digest('base64url');return payload+'.'+sig}
export function readSession(request){const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');const [payload,sig]=token.split('.');if(!payload||!sig)return null;try{const expected=createHmac('sha256',secret()).update(payload).digest();const got=Buffer.from(sig,'base64url');if(got.length!==expected.length||!timingSafeEqual(got,expected))return null;const data=JSON.parse(Buffer.from(payload,'base64url').toString());if(!validId(data.sub)||data.exp<Date.now())return null;return{id:data.sub}}catch{return null}}
export async function readPrivateJson(pathname){const {get}=await import('@vercel/blob');const blob=await get(pathname,{access:'private',useCache:false});if(!blob||blob.statusCode!==200)return null;return JSON.parse(await new Response(blob.stream).text())}
export async function writePrivateJson(pathname,data,options={}){const {put}=await import('@vercel/blob');return put(pathname,JSON.stringify(data),{access:'private',contentType:'application/json',...options})}
export function json(body,status=200){return Response.json(body,{status})}
