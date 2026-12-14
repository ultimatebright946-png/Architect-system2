import assert from 'node:assert/strict';
import {aiReply,clearAIHistory,resetAI,candidates,localReply} from './src/ai.js';

process.env.AI_ENABLED='true';
process.env.AI_TIMEOUT_MS='1000';
process.env.AI_HEDGE_MS='150';
process.env.AI_TOTAL_MS='3000';
process.env.OPENROUTER_MODEL='openai/gpt-4o-mini';
process.env.OPENROUTER_FALLBACK_MODELS='';
const keys=(r,o,g,m)=>{process.env.OPENROUTER_API_KEY=r;process.env.OPENAI_API_KEY=o;process.env.GROQ_API_KEY=g;process.env.GEMINI_API_KEY=m;};
const ok=text=>new Response(JSON.stringify({choices:[{message:{content:text}}]}),{status:200});
const fail=(status,msg)=>new Response(JSON.stringify({error:{message:msg}}),{status});
const calls=[];

// 1. OpenRouter rate-limited -> falls straight through to OpenAI.
resetAI();keys('router-test','openai-test','','');
globalThis.fetch=async url=>{calls.push(String(url));return String(url).includes('openrouter')?fail(429,'rate limited'):ok('Hello from OpenAI fallback.');};
assert.equal(await aiReply('t1','Hunter','Hello Architect'),'Hello from OpenAI fallback.');
assert.equal(calls.length,2);assert.match(calls[0],/openrouter/);assert.match(calls[1],/api\.openai\.com/);

// 2. The rate-limited provider is skipped on the next message (no wasted wait).
calls.length=0;
assert.equal(await aiReply('t1','Hunter','Again'),'Hello from OpenAI fallback.');
assert.equal(calls.length,1);assert.match(calls[0],/api\.openai\.com/);

// 3. Gemini alone.
resetAI();keys('','','','gemini-test');calls.length=0;
globalThis.fetch=async url=>{calls.push(String(url));return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Hello from Gemini.'}]}}]}),{status:200});};
assert.equal(await aiReply('t3','Hunter','Hi'),'Hello from Gemini.');
assert.match(calls[0],/generativelanguage\.googleapis\.com/);

// 4. Chain: OpenRouter 503 -> OpenAI 503 -> Groq answers.
resetAI();keys('router-test','openai-test','groq-test','gemini-test');calls.length=0;
globalThis.fetch=async url=>{calls.push(String(url));return String(url).includes('groq.com')?ok('Hello from Groq fallback.'):fail(503,'provider unavailable');};
assert.equal(await aiReply('t4','Hunter','Test Groq fallback'),'Hello from Groq fallback.');
assert.deepEqual(calls.map(u=>/openrouter/.test(u)?'or':/groq/.test(u)?'groq':/api\.openai\.com/.test(u)?'oa':'x'),['or','oa','groq']);

// 5. A slow first provider does not block: the next one is started after the hedge delay and wins.
resetAI();keys('router-test','openai-test','','');calls.length=0;
globalThis.fetch=(url,o)=>{calls.push(String(url));
  if(String(url).includes('openrouter'))return new Promise((_,rej)=>o.signal.addEventListener('abort',()=>rej(new Error('aborted'))));
  return Promise.resolve(ok('Fast answer.'));};
const t0=Date.now();assert.equal(await aiReply('t5','Hunter','slow test'),'Fast answer.');
assert.ok(Date.now()-t0<900,'hedge should answer well before the per-provider timeout');

// 6. Every provider down -> a local reply, never an error.
resetAI();keys('router-test','openai-test','groq-test','gemini-test');
globalThis.fetch=async()=>fail(500,'boom');
const down=await aiReply('t6','Hunter','hello there');
assert.ok(down.length>5&&!/providers are unavailable/i.test(down));
keys('','','','');assert.ok((await aiReply('t7','Hunter','hi')).length>5);

// 7. Misconfigured env: a real OpenAI key pointed at OpenRouter is repaired.
keys('','sk-proj-abc','','');process.env.OPENAI_BASE_URL='https://openrouter.ai/api/v1';process.env.OPENAI_MODEL='deepseek/deepseek-chat-v3.1:free';
const c=candidates().find(x=>x.name==='OpenAI');
assert.match(c.url,/api\.openai\.com/);assert.equal(c.model,'gpt-4o-mini');
delete process.env.OPENAI_BASE_URL;delete process.env.OPENAI_MODEL;

// 8. The creator is recognised in the prompt and in local replies.
resetAI();keys('router-test','','','');let sent;
globalThis.fetch=async(u,o)=>{sent=JSON.parse(o.body);return ok('ok');};
await aiReply('t8','Benjamin','hey',{owner:true});
assert.match(sent.messages[0].content,/verified creator/);
await aiReply('t9','Someone','hey');
assert.doesNotMatch(sent.messages[0].content,/verified creator/);
assert.match(localReply('who made you'),/Benjamin/);
clearAIHistory('t8');
console.log('AI provider fallback tests passed');
