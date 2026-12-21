import assert from "node:assert/strict";
import test from "node:test";
import {createCipheriv,createHash,randomBytes} from "node:crypto";
import worker from "./index.js";
import diary from "./diary.js";
const origin="https://diary.test";
test("日记旧链接先升级为安全页面，保留定位参数且不转发明文口令", async () => {
 for(const path of ["/moments", "/moments/", "/moments/pinned/", "/moments/?diary=2026%2F12%2F01"]){
  const response=await diary.fetch(new Request("http://jojocode.cn"+path),{});
  assert.equal(response.status,308);
  assert.equal(response.headers.get("location"),"https://jojocode.cn"+path);
 }
 for(const path of ["/moments/","/api/private/diary"]){
  const response=await diary.fetch(new Request("http://jojocode.cn"+path,{method:"POST"}),{});
  assert.equal(response.headers.has("location"),false);
  assert.ok(response.status>=400);
 }
});
const secret=randomBytes(32).toString("hex");
const hash=b=>createHash("sha256").update(b).digest();
function seal(key,data){
 const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key,iv);
 return Buffer.concat([iv,c.update(JSON.stringify(data)),c.final(),c.getAuthTag()]);
}
const key=randomBytes(32),pin=randomBytes(6).toString("hex");
const content={rows:{test:{title:"仅供测试"}}};
const packed=seal(key,content);
const version=hash(packed).toString("hex");
const env={GITHUB_CLIENT_ID:"local",GITHUB_CLIENT_SECRET:secret,OWNER_LOGIN:"test-owner",
 DIARY_VERSION:version, DIARY_KEY:key.toString("base64"), DIARY_PIN:pin,
 DIARY_STORE:{get:async()=>Uint8Array.from(packed).buffer},DIARY_LIMIT:{limit:async()=>({success:true})}};
const call=(login,password,patch={},route="/api/private/diary",body={version,password},from=origin)=>{
 const headers={Origin:from,"Content-Type":"application/json","CF-Connecting-IP":"127.0.0.1"};
 if(login) headers.Cookie="jojo_editor="+seal(hash(secret+":"),{login,token:"test"}).toString("base64url");
 return worker.fetch(new Request(origin+route,{method:route.endsWith("/file")?"PUT":"POST",headers,body:JSON.stringify(body)}),{...env,...patch});
};
test("仅站长免密，访客必须验证，响应不可缓存",async()=>{
 for(const who of [null,"visitor"]){
  assert.equal((await call(who)).status,401);
  assert.equal((await call(who,"wrong")).status,401);
  assert.deepEqual(await (await call(who,pin)).json(),content);
 }
 const owner=await call("test-owner");
 assert.match(owner.headers.get("cache-control"),/no-store/);
 assert.deepEqual(await owner.json(),content);
});
test("拒绝越站、限流、旧版本、缺失密钥及损坏密文",async()=>{
 assert.equal((await call("test-owner",null,{},undefined,undefined,"https://other.test")).status,403);
 assert.equal((await call(null,pin,{DIARY_LIMIT:{limit:async()=>({success:false})}})).status,429);
 assert.equal((await call(null,pin,{DIARY_VERSION:"old"})).status,409);
 for(const patch of [{DIARY_KEY:""},{DIARY_KEY:randomBytes(32).toString("base64")},{DIARY_STORE:{get:async()=>new ArrayBuffer(8)}},{DIARY_LIMIT:null}]){
  assert.equal((await call(null,pin,patch)).status,503);
 }
});
test("公开写入接口拒绝日记单篇和批量操作",async()=>{
 const item={path:"src/content/动态/test.md",text:"test",content:"test"};
 assert.equal((await call("test-owner",null,{},"/api/github/file",item)).status,403);
 assert.equal((await call("test-owner",null,{},"/api/github/batch",{items:[item]})).status,400);
});
test("独立日记服务只信任登录服务核实的站长和正确口令",async()=>{
 const base="https://jojocode.cn";
 const password=String(randomBytes(2).readUInt16BE()%10000).padStart(4,"0");
 const req=(login,pass)=>diary.fetch(new Request(base+"/api/private/diary",{
  method:"POST",headers:{Origin:base,"Content-Type":"application/json","CF-Connecting-IP":"127.0.0.1",Cookie:"jojo_editor=test"},
  body:JSON.stringify({version,password:pass})
 }),{...env,DIARY_PIN:undefined,DIARY_TOTAL:env.DIARY_LIMIT,
  DIARY_VERIFIER:"local:"+hash("local:"+password).toString("base64"),
  DIARY_AUTH:{fetch:async(url,init)=>{
   assert.equal(url,base+"/api/auth/me");
   assert.equal(init.headers.Cookie,"jojo_editor=test");
   return Response.json({ok:true,login,isOwner:login==="test-owner"});
  }}});
 assert.equal((await req("visitor")).status,401);
 assert.equal((await req("visitor","invalid")).status,401);
 assert.deepEqual(await (await req("visitor",password)).json(),content);
 assert.deepEqual(await (await req("test-owner")).json(),content);
});
