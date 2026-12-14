import {db} from './game.js';
import {start,state} from './bot.js';
import {serve} from './web.js';
import {initialiseDatabase,persistDatabase,pool,recordPermissionEvent} from './storage.js';
import {setSink} from './authority.js';

console.log('[startup] Initialising database...');
await initialiseDatabase(db);
db.config ||= {};
db.authority ||= {log:[]};
setSink(recordPermissionEvent);

let saving=false;
async function save(){
  if(saving)return;
  saving=true;
  try{await persistDatabase(db);}
  finally{saving=false;}
}
const timer=setInterval(()=>save().catch(e=>console.error('[storage] Save failed:',e.message)),5000);
timer.unref?.();

for(const sig of ['SIGINT','SIGTERM']){
  process.on(sig,async()=>{
    clearInterval(timer);
    try{await save();await pool?.end();}
    finally{process.exit(0);}
  });
}

// Start the HTTP server before WhatsApp so the status page remains available
// even when WhatsApp authentication or its network handshake fails.
serve();
// Free Render services sleep without traffic; a self-ping keeps the bot online.
const self=(process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL||'').replace(/\/$/,'');
if(self&&process.env.KEEP_AWAKE!=='0')setInterval(()=>fetch(self+'/health').catch(()=>{}),600000).unref();

let retryTimer=null;
async function bootWhatsApp(){
  if(retryTimer)clearTimeout(retryTimer);
  try{
    console.log('[whatsapp] Starting WhatsApp client...');
    await start();
    console.log('[whatsapp] Socket created; waiting for WhatsApp connection events.');
  }catch(error){
    state.status='startup_error';
    state.error=error?.message||String(error);
    console.error('[whatsapp] Startup failed:',state.error);
    retryTimer=setTimeout(bootWhatsApp,15000);
    retryTimer.unref?.();
  }
}
void bootWhatsApp();
