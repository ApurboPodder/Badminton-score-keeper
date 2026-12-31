import { timingSafeEqual } from 'node:crypto';
import { accountPath, hashPassword, issueSession, json, newPasswordHash, normalizeId, readPrivateJson, readSession, validId, writePrivateJson } from '../lib/account-auth.js';
export async function POST(request){
  try{
    const body=await request.json(),id=normalizeId(body.id),password=String(body.password||''),action=body.action;
    if(!validId(id))return json({error:'Account ID must be 3–32 characters: letters, numbers, underscore, or hyphen.'},400);
    if(password.length<10||password.length>128)return json({error:'Password must be 10–128 characters.'},400);
    const path=accountPath(id);
    if(action==='register'){
      if(await readPrivateJson(path))return json({error:'That account ID is already taken.'},409);
      const saved=await newPasswordHash(password);
      try{await writePrivateJson(path,{id,...saved,createdAt:new Date().toISOString()})}catch(error){if(String(error?.name||'').includes('Blob'))return json({error:'That account ID is already taken.'},409);throw error}
    }else if(action==='login'){
      const account=await readPrivateJson(path);
      if(!account)return json({error:'Account ID or password is incorrect.'},401);
      const actual=await hashPassword(password,Buffer.from(account.salt,'base64')),expected=Buffer.from(account.hash,'base64');
      if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return json({error:'Account ID or password is incorrect.'},401);
    }else return json({error:'Choose register or login.'},400);
    return json({token:issueSession(id),account:{id}});
  }catch(error){console.error('Account request failed:',error);return json({error:'Account service is not ready. Check the Vercel Blob connection and server secret.'},500)}
}
export async function GET(request){const session=readSession(request);return session?json({account:session}):json({error:'Please sign in again.'},401)}
