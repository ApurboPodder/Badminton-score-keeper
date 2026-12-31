import { json, readPrivateJson, readSession, recordsPath, writePrivateJson } from '../lib/account-auth.js';
export async function GET(request){
  const session=readSession(request);if(!session)return json({error:'Please sign in again.'},401);
  try{const data=await readPrivateJson(recordsPath(session.id));return json(data||{version:1,records:[],updatedAt:null})}
  catch(error){console.error('Blob sync read failed:',error);return json({error:'Could not read this account record.'},500)}
}
export async function PUT(request){
  const session=readSession(request);if(!session)return json({error:'Please sign in again.'},401);
  try{
    const body=await request.json();
    if(!Array.isArray(body.records)||body.records.length>5000)return json({error:'Invalid record bundle.'},400);
    const records=body.records.map(record=>({...record,owner:session.id,meta:{...(record.meta||{}),owner:session.id}}));
    const updatedAt=new Date().toISOString();
    await writePrivateJson(recordsPath(session.id),{version:1,updatedAt,records},{allowOverwrite:true});
    return json({ok:true,count:records.length,updatedAt});
  }catch(error){console.error('Blob sync write failed:',error);return json({error:'Could not save this account record.'},500)}
}
