import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { load } from "js-yaml";
import { marked } from "marked";
import sanitize from "sanitize-html";

const root = ".diary-local/private";
const base = root + "/src/content/动态";
const index = "src/diary-index.json";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const types = { webp:"image/webp", jpg:"image/jpeg", jpeg:"image/jpeg", gif:"image/gif", png:"image/png", avif:"image/avif", mp4:"video/mp4", webm:"video/webm", mov:"video/quicktime" };
const entries = [], media = {}, rows = {};
for (const item of fs.readdirSync(base, {recursive:true}).sort()) {
  if (!/\.mdx?$/i.test(item)) continue;
  const id = item.replaceAll("\\","/").replace(/\.mdx?$/i,"");
  const raw = fs.readFileSync(path.join(base,item),"utf8");
  const match = /^\uFEFF?---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) throw Error("缺少日记头部 " + id);
  const data = load(match[1]);
  const links = new Set();
  const body = raw.slice(match[0].length).replace(/!\[[^\]]*\]\(\s*<?([^)\s]+)>?(?:\s+["'][^"']*["'])?\s*\)|<(?:img|video)\b[^>]*?\ssrc\s*=\s*["']([^"']+)["'][^>]*>/gi, (_,a,b) => {
    links.add(a || b);
    return "";
  }).trim();
  for (const link of Array.isArray(data.images) ? data.images : (data.images || "").split(/[,;]/).filter(Boolean)) links.add(link);
  const assets = [];
  for (const link of links) {
    const local = link.replace(/^https:\/\/jojocode\.cn\//,"/").replace(/^\.\//,"");
    const inPublic = local.startsWith("/assets/blog_moments/");
    if (!inPublic && !local.startsWith("assets/")) throw Error("请先归档外部媒体 " + id);
    const folder = inPublic ? root+"/public/assets/blog_moments" : base+"/assets";
    const file = fs.realpathSync(inPublic ? root+"/public"+local : base+"/"+local);
    if (!file.startsWith(fs.realpathSync(folder)+path.sep)) throw Error("媒体路径越界");
    const bytes = fs.readFileSync(file), key = sha(bytes);
    const mime = types[path.extname(file).slice(1).toLowerCase()];
    if (!mime || !bytes.length) throw Error("不支持的媒体 " + id);
    media[key] = { mime, bytes:bytes.toString("base64") };
    assets.push(key);
  }
  const {author, avatar, tags, location, pinned, published} = data;
  const html = sanitize(marked.parse(body,{breaks:true}),{
    allowedTags:["p","br","strong","em","del","a","code","pre","ul","ol","li","blockquote","h1","h2","h3","h4","hr"],
    allowedAttributes:{a:["href","title"]},allowedSchemes:["http","https","mailto"]
  });
  rows[id] = { title:data.title || "", html, assets };
  entries.push({ id, author, avatar, tags, location, pinned, published:new Date(String(published).replace(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/, "$1T$2Z")).toISOString(),
    lines:Math.max(1,Math.min(6,Math.ceil(body.length/42))),
    mediaKinds:assets.map(k=>media[k].mime.startsWith("video/")?"video":"image") });
}
if (!entries.length) throw Error("没有日记，停止打包");
if (fs.existsSync(index)) {
  const removed = JSON.parse(fs.readFileSync(index)).filter(row=>!Object.hasOwn(rows,row.id));
  if (removed.length && !process.argv.includes("--allow-removals")) throw Error("缺少 "+removed.length+" 篇，保留上次版本");
}
const keyPath = ".diary-local/diary.key";
if (!fs.existsSync(keyPath)) fs.writeFileSync(keyPath,randomBytes(32).toString("base64"),{flag:"wx",mode:0o600});
const key = Buffer.from(fs.readFileSync(keyPath,"utf8").trim(),"base64");
const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm",key,iv);
const plain = Buffer.from(JSON.stringify({rows,media}));
const blob = Buffer.concat([iv,cipher.update(plain),cipher.final(),cipher.getAuthTag()]);
if (blob.length > 24 * 1024 * 1024) throw Error("日记包过大，请分卷后再发布");
const version = sha(blob);
fs.mkdirSync(".diary-local/packages",{recursive:true});
const file = ".diary-local/packages/"+version;
fs.writeFileSync(file,blob,{flag:"wx"});
const saved = fs.readFileSync(file);
const dec = createDecipheriv("aes-256-gcm",key,saved.subarray(0,12));
dec.setAuthTag(saved.subarray(-16));
if (!Buffer.concat([dec.update(saved.subarray(12,-16)),dec.final()]).equals(plain)) throw Error("解密回读不一致");
const restored = JSON.parse(plain);
for (const [digest,asset] of Object.entries(restored.media))
  if (sha(Buffer.from(asset.bytes,"base64"))!==digest) throw Error("媒体校验失败");
const publicJson = JSON.stringify(entries.map(e=>({...e,version})));
const biome = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
const formatted = execFileSync(process.execPath,[biome,"format","--stdin-file-path="+index],{input:publicJson});
fs.writeFileSync(index+".tmp",formatted);
fs.renameSync(index+".tmp",index);
console.log("已加密回读",entries.length,"篇，原字节校验",Object.keys(media).length,"个媒体");
