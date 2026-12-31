const RallyCloud=(()=>{
  function cfg(){return{token:localStorage.getItem('rally-auth-token')||'',accountId:localStorage.getItem('rally-account-id')||'',url:localStorage.getItem('rally-sync-url')||'/api/sync'}}
  function configure(token,accountId,url='/api/sync'){localStorage.setItem('rally-auth-token',token);localStorage.setItem('rally-account-id',accountId);localStorage.setItem('rally-sync-owner',accountId);localStorage.setItem('rally-sync-url',url.trim()||'/api/sync')}
  function clear(){['rally-auth-token','rally-account-id'].forEach(k=>localStorage.removeItem(k))}
  function cleanMeta(r){const m={...r};delete m.blob;delete m.data;return m}
  async function localRecords(owner){const [matches,tournaments]=await Promise.all([RallyDB.all('matches'),RallyDB.all('tournaments')]);return [...matches.map(r=>({kind:'matches',id:r.id,updatedAt:r.updatedAt||0,owner:r.owner||owner,meta:{...cleanMeta(r),owner:r.owner||owner},data:r.data})),...tournaments.map(r=>({kind:'tournaments',id:r.id,updatedAt:r.updatedAt||0,owner:r.owner||owner,meta:{...cleanMeta(r),owner:r.owner||owner},data:r.data}))].filter(r=>r.owner===owner)}
  let syncInFlight=null;
  async function sync(token,accountId,url='/api/sync'){
    if(!token||!accountId)throw new Error('Sign in to sync this account.');
    if(syncInFlight)return syncInFlight;
    syncInFlight=(async()=>{const headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},response=await fetch(url,{headers});if(!response.ok){const e=await response.json().catch(()=>({}));throw new Error(e.error||'Cloud sync could not read records ('+response.status+').')}const remote=await response.json(),byId=new Map(),local=await localRecords(accountId);for(const r of [...(remote.records||[]).map(r=>({...r,owner:accountId})),...local]){if(!r?.kind||!r?.id||!r?.data)continue;const k=r.kind+':'+r.id,prior=byId.get(k);if(!prior||(r.updatedAt||0)>=(prior.updatedAt||0))byId.set(k,r)}const records=[...byId.values()],put=await fetch(url,{method:'PUT',headers,body:JSON.stringify({records})});if(!put.ok){const e=await put.json().catch(()=>({}));throw new Error(e.error||'Cloud sync could not save records ('+put.status+').')}for(const r of records){const meta={...r.meta,id:r.id,updatedAt:r.updatedAt,owner:accountId};await RallyDB.put(r.kind,meta,r.data)}const updatedAt=new Date().toISOString();localStorage.setItem('rally-sync-last',updatedAt);return{count:records.length,updatedAt,accountId}})();
    try{return await syncInFlight}finally{syncInFlight=null}
  }
  let scheduleTimer,periodicTimer;
  function schedule(){const c=cfg();if(!c.token||!navigator.onLine)return;clearTimeout(scheduleTimer);scheduleTimer=setTimeout(()=>sync(c.token,c.accountId,c.url).catch(e=>console.warn('Background sync failed:',e.message)),1800)}
  async function auto(){const c=cfg();if(!c.token||!c.accountId||!navigator.onLine)return null;const last=+(localStorage.getItem('rally-sync-auto-time')||0);if(Date.now()-last<60000)return null;localStorage.setItem('rally-sync-auto-time',String(Date.now()));try{return await sync(c.token,c.accountId,c.url)}catch(e){console.warn('Background sync skipped:',e.message);return null}}
  function startPeriodic(){if(periodicTimer)return;periodicTimer=setInterval(()=>{const c=cfg();if(!c.token||!c.accountId||!navigator.onLine)return;sync(c.token,c.accountId,c.url).catch(e=>console.warn('10-second sync failed:',e.message))},10000)}
  startPeriodic();
  return{cfg,configure,clear,sync,auto,schedule}
})();
window.RallyCloud=RallyCloud;
