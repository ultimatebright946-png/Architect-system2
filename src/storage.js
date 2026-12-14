import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

export const pool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false }, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000, query_timeout: 20000 })
  : null;

export async function initialiseDatabase(db) {
  if (pool) {
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_state (id SMALLINT PRIMARY KEY CHECK (id = 1), data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_whatsapp_auth (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_payments (id TEXT PRIMARY KEY, username TEXT NOT NULL, phone TEXT NOT NULL, amount BIGINT NOT NULL CHECK(amount > 0), reference TEXT NOT NULL UNIQUE, package TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','verified','rejected')), created_at TIMESTAMPTZ NOT NULL, verified_at TIMESTAMPTZ, verified_by TEXT, credited_btg BIGINT NOT NULL DEFAULT 0)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_payment_audit (id BIGSERIAL PRIMARY KEY, payment_id TEXT NOT NULL, reference TEXT NOT NULL, action TEXT NOT NULL, actor TEXT NOT NULL, amount BIGINT NOT NULL, credited_btg BIGINT NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query(`INSERT INTO architect_migrations(name) VALUES('001_state_auth_payments') ON CONFLICT DO NOTHING`);
    // 002: authority titles + append-only permission log (safe, additive migration).
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_titles (jid TEXT NOT NULL, system TEXT NOT NULL, entity TEXT NOT NULL DEFAULT '', granted_by TEXT NOT NULL, granted_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (jid, system))`);
    await pool.query(`CREATE TABLE IF NOT EXISTS architect_permission_log (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT, system TEXT, note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query(`INSERT INTO architect_migrations(name) VALUES('002_authority_titles_permission_log') ON CONFLICT DO NOTHING`);
    let { rows } = await pool.query('SELECT data FROM architect_state WHERE id=1');
    if(!rows[0]){
      // Migrate the previous release's singleton `state` table without discarding existing player data.
      try{const legacy=await pool.query('SELECT data FROM state WHERE id=1');if(legacy.rows[0]?.data){await pool.query('INSERT INTO architect_state(id,data) VALUES(1,$1::jsonb) ON CONFLICT(id) DO NOTHING',[JSON.stringify(legacy.rows[0].data)]);rows=[{data:legacy.rows[0].data}];}}catch(e){if(e.code!=='42P01')throw e;}
    }
    if (rows[0]?.data) Object.assign(db, rows[0].data);
    db.payments ||= {};db.paymentAudit ||= [];
    const paymentRows=await pool.query('SELECT * FROM architect_payments ORDER BY created_at');
    for(const r of paymentRows.rows)db.payments[r.id]={id:r.id,username:r.username,phone:r.phone,amount:Number(r.amount),reference:r.reference,package:r.package,status:r.status,createdAt:new Date(r.created_at).getTime(),verifiedAt:r.verified_at?new Date(r.verified_at).getTime():null,verifiedBy:r.verified_by,creditedBTG:Number(r.credited_btg||0)};
    const auditRows=await pool.query('SELECT payment_id,reference,action,actor,amount,credited_btg,created_at FROM architect_payment_audit ORDER BY id');
    db.paymentAudit=auditRows.rows.map(r=>({paymentId:r.payment_id,reference:r.reference,action:r.action,owner:r.actor,amount:Number(r.amount),creditedBTG:Number(r.credited_btg||0),at:new Date(r.created_at).getTime()}));
    // Recover a verified payment credit if the process stopped after the SQL commit but before the JSON state snapshot.
    for(const payment of Object.values(db.payments)){if(payment.status!=='verified'||!payment.creditedBTG)continue;const hunter=Object.values(db.players||{}).find(p=>p.id&&p.id.split('@')[0]===payment.phone);if(!hunter)continue;hunter.paymentCredits ||= {};if(!hunter.paymentCredits[payment.id]){hunter.btg=(hunter.btg||0)+payment.creditedBTG;hunter.paymentCredits[payment.id]=true;hunter.tx=[...(hunter.tx||[]),`+${payment.creditedBTG} BTG payment ${payment.reference}`].slice(-50);}}
    // Recover titles that were committed to SQL but missed the last JSON snapshot.
    db.players ||= {};
    const titleRows=await pool.query('SELECT jid,system,entity FROM architect_titles');
    for(const r of titleRows.rows){const p=db.players[r.jid];if(!p)continue;p.authority ||= {};
      if(r.system==='honoured'){p.authority.honoured ||= true;}
      else if(r.system==='messenger'){p.authority.messenger ||= {};if(r.entity&&!p.authority.messenger.identity)p.authority.messenger.identity=r.entity;if(!p.title)p.title='messenger';}
      else if(!p.authority[r.system]&&r.entity)p.authority[r.system]=r.entity;}
    return;
  }
  const file=process.env.DB_FILE||'data/db.json';
  fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
  if(fs.existsSync(file))Object.assign(db,JSON.parse(fs.readFileSync(file,'utf8')));
}

export async function persistDatabase(db) {
  const serialised=JSON.stringify(db);
  if(pool) await pool.query('INSERT INTO architect_state(id,data,updated_at) VALUES(1,$1::jsonb,now()) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,updated_at=now()',[serialised]);
  else {
    const file=process.env.DB_FILE||'data/db.json';
    fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
    fs.writeFileSync(file+'.tmp',serialised);
    fs.renameSync(file+'.tmp',file);
  }
}

export async function usePostgresAuthState(baileys) {
  if(!pool) throw new Error('PostgreSQL is required for database-backed WhatsApp authentication.');
  const {BufferJSON,initAuthCreds,proto}=baileys;
  const decode=value=>value===null||value===undefined?value:JSON.parse(JSON.stringify(value),BufferJSON.reviver);
  const read=async key=>{const {rows}=await pool.query('SELECT value FROM architect_whatsapp_auth WHERE key=$1',[key]);return decode(rows[0]?.value);};
  let creds=await read('creds');
  if(!creds)creds=initAuthCreds();
  const state={creds,keys:{
    get:async(type,ids)=>{const result={};if(!ids.length)return result;const names=ids.map(id=>`${type}-${id}`);const {rows}=await pool.query('SELECT key,value FROM architect_whatsapp_auth WHERE key=ANY($1::text[])',[names]);for(const row of rows){const id=row.key.slice(type.length+1);let value=decode(row.value);if(type==='app-state-sync-key'&&value)value=proto.Message.AppStateSyncKeyData.fromObject(value);result[id]=value??null;}return result;},
    set:async(data)=>{const client=await pool.connect();try{await client.query('BEGIN');for(const [type,entries] of Object.entries(data)){for(const [id,value] of Object.entries(entries||{})){const key=`${type}-${id}`;if(value===null||value===undefined)await client.query('DELETE FROM architect_whatsapp_auth WHERE key=$1',[key]);else await client.query('INSERT INTO architect_whatsapp_auth(key,value,updated_at) VALUES($1,$2::jsonb,now()) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()',[key,JSON.stringify(value,BufferJSON.replacer)]);}}await client.query('COMMIT');}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}
  }};
  return {state,saveCreds:async()=>pool.query('INSERT INTO architect_whatsapp_auth(key,value,updated_at) VALUES(\'creds\',$1::jsonb,now()) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()',[JSON.stringify(state.creds,BufferJSON.replacer)])};
}

// Sink for authority.js: append to the permission log and mirror the current titles table.
export async function recordPermissionEvent(e) {
  if (!pool) return;
  await pool.query('INSERT INTO architect_permission_log(id,actor,action,target,system,note,created_at) VALUES($1,$2,$3,$4,$5,$6,to_timestamp($7/1000.0)) ON CONFLICT DO NOTHING', [e.id, e.actor, e.action, e.target, e.system, e.note || '', e.at]);
  if (e.action === 'grant' && e.target && e.system) await pool.query("INSERT INTO architect_titles(jid,system,entity,granted_by) VALUES($1,$2,$3,$4) ON CONFLICT(jid,system) DO UPDATE SET entity=EXCLUDED.entity,granted_by=EXCLUDED.granted_by,granted_at=now()", [e.target, e.system, e.note || '', e.actor]);
  if (e.action === 'revoke' && e.target && e.system) await pool.query('DELETE FROM architect_titles WHERE jid=$1 AND system=$2', [e.target, e.system]);
}
