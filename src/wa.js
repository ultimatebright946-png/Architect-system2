// WhatsApp rejects stale Web versions with HTTP 405 (no QR at all), so ask WhatsApp for the live one.
import fs from 'node:fs';
import * as baileys from '@whiskeysockets/baileys';
import {pool} from './storage.js';

export async function waVersion(){
  const pinned=(process.env.WA_VERSION||'').split('.').map(Number);
  if(pinned.length===3&&pinned.every(Number.isInteger))return pinned;
  try{
    const r=await baileys.fetchLatestWaWebVersion?.({signal:AbortSignal.timeout(10000)});
    if(r?.isLatest!==false&&r?.version)return r.version;
  }catch{}
  try{
    const js=await (await fetch('https://web.whatsapp.com/sw.js',{headers:{'sec-fetch-site':'none','user-agent':'Mozilla/5.0'},signal:AbortSignal.timeout(10000)})).text();
    const rev=js.match(/client_revision\\?":\s*(\d+)/)?.[1];
    if(rev)return [2,3000,Number(rev)];
  }catch{}
  console.warn('[whatsapp] Live version lookup failed; using the bundled one (may cause 405). Set WA_VERSION=2.3000.x to override.');
}

// Delete the linked session so WhatsApp will issue a new QR / pairing code.
export async function wipeSession(){
  if(pool)await pool.query('DELETE FROM architect_whatsapp_auth');
  else if(fs.existsSync('auth'))for(const f of fs.readdirSync('auth'))fs.rmSync('auth/'+f,{recursive:true,force:true});
}
