const STUBS = {
  '@whiskeysockets/baileys': `export default function makeWASocket(){return {ev:{on(){}},sendMessage:async()=>({})}};
export const useMultiFileAuthState=async()=>({state:{},saveCreds(){}});export const DisconnectReason={loggedOut:401};export const downloadMediaMessage=async()=>Buffer.alloc(0);
export const jidNormalizedUser=j=>String(j||'').replace(/:\\d+@/,'@');export const BufferJSON={};export const initAuthCreds=()=>({});export const proto={};export const makeCacheableSignalKeyStore=k=>k;`,
  pino: `export default function pino(){return {}}`,
  sharp: `export default function sharp(){return {resize(){return this},webp(){return this},toBuffer:async()=>Buffer.alloc(0)}}`,
  pg: `export default {Pool:class{async query(){return {rows:[]}}}}`,
  express: `const app={set(){},use(){},get(){},post(){},listen(){}};export default Object.assign(()=>app,{json:()=>0,static:()=>0})`,
  qrcode: `export default {toDataURL:async()=>''}`
};
export async function resolve(spec, ctx, next) {
  if (STUBS[spec]) { try { return await next(spec, ctx); } catch { return { url: 'stub:' + spec, shortCircuit: true }; } }
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  if (url.startsWith('stub:')) return { format: 'module', source: STUBS[url.slice(5)], shortCircuit: true };
  return next(url, ctx);
}
