// 仅限本机。私有目录从不作为静态目录，账号登录不连接线上。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import worker from "../cloudflare-worker/index.js";

const port = 4322;
const host = "127.0.0.1:" + port;
const site = "http://" + host;
const root = fs.realpathSync("dist") + path.sep;
const version = JSON.parse(fs.readFileSync("src/diary-index.json"))[0].version;
if (!/^[a-f0-9]{64}$/.test(version) || !fs.readFileSync("dist/moments/index.html","utf8").includes(version)) throw Error("请先构建当前日记版本");
const bytes = fs.readFileSync(".diary-local/packages/" + version);
const attempts = [];
const env = {
  GITHUB_CLIENT_ID:"local", GITHUB_CLIENT_SECRET:randomBytes(32).toString("hex"),
  SITE_ORIGIN:site,
  DIARY_PIN:parseEnv(fs.readFileSync(".diary-local/preview.env","utf8")).DIARY_PIN,
  DIARY_KEY:fs.readFileSync(".diary-local/diary.key","utf8").trim(),
  DIARY_VERSION:version,
  DIARY_STORE:{get:async key=>key===version ? Uint8Array.from(bytes).buffer:null},
  DIARY_LIMIT:{limit:async()=>{
    const now=Date.now();
    while(attempts.length && attempts[0]<now-60000) attempts.shift();
    if(attempts.length>=6) return {success:false};
    attempts.push(now);
    return {success:true};
  }}
};
const mime={html:"text/html",js:"text/javascript",mjs:"text/javascript",css:"text/css",json:"application/json",svg:"image/svg+xml",webp:"image/webp",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",gif:"image/gif",avif:"image/avif",woff2:"font/woff2",woff:"font/woff",wasm:"application/wasm",mp3:"audio/mpeg",mp4:"video/mp4"};
http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  try {
    if(req.headers.host!==host) return res.writeHead(403).end();
    const url=new URL(req.url,site);
    if(url.pathname==="/api/private/diary" && req.method==="POST"){
      let body="";
      for await(const chunk of req){body+=chunk;if(body.length>1024)return res.writeHead(413).end()}
      const response=await worker.fetch(new Request(site+url.pathname,{
        method:"POST",headers:{origin:req.headers.origin||"","Content-Type":req.headers["content-type"]||"","CF-Connecting-IP":"127.0.0.1"},body
      }),env);
      return res.writeHead(response.status,Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
    }
    if(url.pathname.startsWith("/api/auth/")) return res.writeHead(401,{"Content-Type":"application/json"}).end("{}");
    if(!["GET","HEAD"].includes(req.method)) return res.writeHead(405).end();
    let name=path.resolve(root,"."+decodeURIComponent(url.pathname));
    if(!name.startsWith(root)) return res.writeHead(403).end();
    if(fs.statSync(name).isDirectory()) name=path.join(name,"index.html");
    if(!fs.realpathSync(name).startsWith(root)) return res.writeHead(403).end();
    res.setHeader("Content-Type",mime[path.extname(name).slice(1)]||"application/octet-stream");
    fs.createReadStream(name).on("error",()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404).end()}
}).listen(port,"127.0.0.1",()=>console.log(site+"/moments/"));
