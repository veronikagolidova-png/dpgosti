const test = require('node:test');
const assert = require('node:assert/strict');
const { submit, DeliveryError } = require('../lib/automatic-booking');
const { trustedWebhook, webhookSecret, signature, appendWebsiteSubscribers, websiteSubscribers } = require('../lib/website-bridge');
const input = { token: 'A'.repeat(32), updateId: 123, groupId: '-100456', user: { id: 777, first_name: 'Тест', username: 'test_guest' } };
const booking = { venueId: 'severnaya', venueName: 'Северная', address: 'ул. Северная, 299А', date: '2026-12-05', time: '20:15', guests: 6, format: 'Кинозал', occasion: 'День рождения', comment: 'Тихий стол' };
const ready = { status: 'ready', attemptId: 'attempt-test', booking, reference: 'ABC12345' };

test('Start sends every detail to the existing group, records delivery, then confirms to guest', async () => {
  const calls = [];
  const result = await submit({ botToken: 'test', input, request: async (_token, path, body) => { calls.push({ path, body }); return path === '/prepare' ? ready : { ok: true }; }, send: async (_token, body) => { calls.push({ path: '/send', body }); return 1234; } });
  assert.equal(result.status, 'sent');
  assert.deepEqual(calls.map(c => c.path), ['/prepare','/send','/finish','/send','/ack']);
  const group = calls[1].body;
  assert.equal(group.chat_id, input.groupId);
  for (const value of ['Северная','299А','05.12.2026','20:15','Гостей: 6','Кинозал','День рождения','Тихий стол','Тест','777']) assert.ok(group.text.includes(value),value);
  assert.equal(group.reply_markup.inline_keyboard[1][0].callback_data, 'booking_done');
  assert.equal(calls[3].body.chat_id, 777); assert.match(calls[3].body.text, /Заявка передана/);
});

test('website contact name and phone reach both messages without replacing the Telegram identity', async () => {
  const messages=[];
  await submit({botToken:'test',input,request:async (_token,path)=>path==='/prepare'?{...ready,booking:{...booking,name:'Анна Иванова',phone:'+79991234567'}}:{ok:true},send:async (_token,body)=>{messages.push(body);return 1234;}});
  assert.equal(messages.length,2);
  for(const message of messages){assert.match(message.text,/Имя: Анна Иванова/);assert.match(message.text,/Телефон: \+79991234567/);}
  assert.match(messages[0].text,/Профиль Telegram: Тест/);
  assert.equal(messages[0].reply_markup.inline_keyboard[0][0].url,'https://t.me/test_guest');
});

test('repeated Start acknowledges only; replay of acknowledged update sends nothing', async () => {
  for (const acknowledged of [false,true]) {
    const sent = [];
    await submit({ botToken: 'test', input, request: async (_token,path) => path === '/prepare' ? { ...ready,status:'sent',acknowledged } : {ok:true}, send: async (_token,message) => {sent.push(message);return 1;} });
    assert.equal(sent.length, acknowledged ? 0 : 1);
    assert.ok(sent.every(m => m.chat_id === input.user.id));
  }
});

test('failed finish is retried without resending the group message', async () => {
  let attempts = 0, groupSends = 0;
  await submit({ botToken:'test',input,request:async (_token,path)=>{
    if(path==='/prepare')return ready;
    if(path==='/finish' && ++attempts < 3)throw new Error('network');
    return {ok:true};
  },send:async (_token,message)=>{if(message.chat_id===input.groupId)groupSends++;return 1;} });
  assert.equal(attempts,3); assert.equal(groupSends,1);
});

test('unknown delivery never claims success or automatically resends; definite rejection can retry', async () => {
  for(const uncertain of [false,true]) {
    const outcomes=[];let sends=0;
    const task=submit({botToken:'test',input,request:async (_token,path,body)=>{if(path==='/prepare')return ready;outcomes.push(body.outcome);return {ok:true};},send:async()=>{sends++;throw new DeliveryError(uncertain);} });
    if(uncertain) assert.equal((await task).status,'uncertain'); else await assert.rejects(task);
    assert.equal(sends,1);assert.deepEqual(outcomes,[uncertain?'uncertain':'pending']);
  }
  for(const status of ['expired','sending','uncertain']) {
    const result=await submit({botToken:'test',input,request:async()=>({status}),send:async()=>{throw new Error('must not send');}});
    assert.equal(result.status,status);
  }
});

test('webhook requires Telegram secret header and bridge signature binds action, time and content',()=>{
  const token='fake-secret';
  assert.equal(trustedWebhook({headers:{'x-telegram-bot-api-secret-token':webhookSecret(token)}},token),true);
  assert.equal(trustedWebhook({headers:{}},token),false);
  assert.equal(trustedWebhook({headers:{'x-telegram-bot-api-secret-token':'a'.repeat(64)}},token),false);
  assert.notEqual(signature(token,'/prepare','1796060000',input),signature(token,'/ack','1796060000',input));
  assert.notEqual(signature(token,'/prepare','1796060000',input),signature(token,'/prepare','1796060000',{...input,groupId:'another'}));
});

test('mailing keeps existing order and appends website subscribers only once, including paginated recipients',async t=>{
  const existing=[{id:10,telegram_id:777,phone:'+7'},{id:11,telegram_id:888,phone:'+8'}];
  const merged=appendWebsiteSubscribers(existing,['777','999','999','1000']);
  assert.deepEqual(merged.map(x=>String(x.telegram_id)),['777','888','999','1000']);
  assert.deepEqual(merged.slice(0,2),existing);
  const pages=[{ok:true,ids:['999'],hasMore:true},{ok:true,ids:['1000'],hasMore:false}];
  let calls=0;
  t.mock.method(globalThis,'fetch',async (_url,options)=>{assert.equal(JSON.parse(options.body).offset,calls*1000);calls++;return {ok:true,json:async()=>pages.shift()};});
  assert.deepEqual(await websiteSubscribers('fake'),['999','1000']);
});

test('authenticated real webhook performs automatic transfer without Mini App, and asks Telegram to retry outages',async t=>{
  const original={...process.env};
  Object.assign(process.env,{BOT_TOKEN:'fake',BOOKING_CHAT_ID:'-100456',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake'});
  t.after(()=>{process.env=original;});
  let outage=false;const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,body:JSON.parse(options.body)});
    if(outage)throw new Error('network');
    return {ok:true,json:async()=>url.endsWith('/prepare')?{ok:true,...ready}:url.endsWith('/sendMessage')?{ok:true,result:{message_id:1234}}:{ok:true}};
  });
  const handler=require('../api/webhook');
  const req={method:'POST',headers:{'x-telegram-bot-api-secret-token':webhookSecret('fake')},body:{update_id:input.updateId,message:{text:'/start site_'+input.token,chat:{id:777,type:'private'},from:input.user}}};
  const res={status(code){this.code=code;return this;},json(body){this.body=body;}};
  await handler(req,res);
  assert.equal(res.code,200);assert.equal(calls.filter(c=>c.url.endsWith('/sendMessage')).length,2);
  assert.ok(calls.every(c=>!c.body.reply_markup?.inline_keyboard?.some(row=>row.some(button=>button.web_app))));
  outage=true;
  t.mock.method(console,'error',()=>{});
  await handler(req,res);assert.equal(res.code,503);
});

test('configuration requires a signed request, preserves webhook settings and sends no messages',async t=>{
  const original={...process.env};
  Object.assign(process.env,{BOT_TOKEN:'fake',BOOKING_CHAT_ID:'-100456',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake'});
  t.after(()=>{process.env=original;});
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,body:JSON.parse(options.body)});
    const result=url.endsWith('/getMe')?{username:'DPgosti_bot'}:url.endsWith('/getWebhookInfo')?{url:'https://dpgosti.vercel.app/api/webhook',max_connections:20,allowed_updates:['message','callback_query']}:true;
    return {ok:true,json:async()=>({ok:true,result})};
  });
  const handler=require('../api/webhook');
  const body={operation:'configure_website_bridge'};
  const timestamp=String(Math.floor(Date.now()/1000));
  const req={method:'POST',headers:{},body};
  const res={status(code){this.code=code;return this;},json(body){this.body=body;}};
  await handler(req,res);assert.equal(res.code,403);assert.equal(calls.length,0);
  req.headers={'x-davai-time':timestamp,'x-davai-signature':signature('fake','/configure',timestamp,body)};
  await handler(req,res);assert.equal(res.code,200);assert.equal(res.body.status,'configured');
  const setup=calls.find(c=>c.url.endsWith('/setWebhook')).body;
  assert.equal(setup.url,'https://dpgosti.vercel.app/api/webhook');
  assert.equal(setup.secret_token,webhookSecret('fake'));assert.equal(setup.drop_pending_updates,false);
  assert.equal(setup.max_connections,20);assert.deepEqual(setup.allowed_updates,['message','callback_query']);
  assert.ok(calls.every(c=>!c.url.endsWith('/sendMessage')));
  calls.length=0;req.body={operation:'configure_website_bridge',changed:true};
  await handler(req,res);assert.equal(res.code,403);assert.equal(calls.length,0);
});
