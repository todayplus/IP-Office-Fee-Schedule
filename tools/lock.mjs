#!/usr/bin/env node
/* 지식재산처 수수료정보안내 — 비밀번호 잠금 빌드
 *
 *   BIZ_PW=비밀번호 node tools/lock.mjs <원본 폴더> index.html
 *   예) BIZ_PW=비밀번호 node tools/lock.mjs ../fee-src index.html
 *
 * 원본 폴더 = index.plain.html + js/main.js · js/annuity.js · js/pwa.js (저장소에 올리지 않음)
 * index.plain.html의 <!--LOCK-START--> ~ <!--LOCK-END--> 사이(본문 전체: 머리말·수수료 표·바닥글)와
 * 그 안에서 불러오는 js 파일들을 한 묶음으로 gzip 압축 → AES-256-GCM 암호화(키: PBKDF2-SHA256)해서
 * index.html에 넣고, 비밀번호 입력 화면과 '잠그기' 버튼을 붙입니다.
 *
 * · 비밀번호는 환경 변수 BIZ_PW로만 받습니다(파일·저장소에 남기지 않음).
 * · 결과 파일이 이미 있으면 그 salt를 다시 써서, 비밀번호를 바꾸지 않는 한
 *   '이 기기에서 기억하기'로 저장된 키가 계속 맞습니다. 새 salt: --new-salt
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { webcrypto as crypto } from "node:crypto";

const args = process.argv.slice(2).filter(a => !a.startsWith("--"));
const NEW_SALT = process.argv.includes("--new-salt");
const [srcDir, out] = args;
const pw = process.env.BIZ_PW;
if (!srcDir || !out || !pw) {
  console.error("사용법: BIZ_PW=비밀번호 node tools/lock.mjs <원본 폴더> index.html [--new-salt]");
  process.exit(1);
}
const ITER = 600000;
const b64 = u => Buffer.from(u).toString("base64");

let html = fs.readFileSync(path.join(srcDir, "index.plain.html"), "utf8");
const A = "<!--LOCK-START-->", Z = "<!--LOCK-END-->";
const ia = html.indexOf(A), iz = html.indexOf(Z);
if (ia < 0 || iz < ia) throw new Error("원본에 <!--LOCK-START--> ~ <!--LOCK-END--> 표시가 없습니다");

const BTN = `<button type="button" id="bLock" class="tool-btn" title="저장된 비밀번호를 지우고 잠급니다">
                <i class="fa-solid fa-lock" aria-hidden="true"></i>
                <span class="tool-label">잠그기</span>
            </button>`;
let region = html.slice(ia + A.length, iz).replace("<!--LOCK-BUTTON-->", BTN);
// 본문 안의 <script src="js/…"> → 파일 내용을 꺼내 순서대로 묶음에 넣고, 본문에서는 뺌
const scripts = [];
region = region.replace(/<script src="([^"]+)"><\/script>\n?/g, (_, src) => {
  if (/^https?:/.test(src)) throw new Error("외부 스크립트는 잠금 영역에 둘 수 없습니다: " + src);
  scripts.push(fs.readFileSync(path.join(srcDir, src), "utf8"));
  return "";
});
if (/<script/i.test(region)) throw new Error("잠금 영역에 처리하지 못한 <script>가 남아 있습니다");
const payload = JSON.stringify({ html: region, scripts });

let salt = crypto.getRandomValues(new Uint8Array(16));
if (!NEW_SALT && fs.existsSync(out)) {
  const m = fs.readFileSync(out, "utf8").match(/<script id="enc" type="application\/json">(.*?)<\/script>/s);
  if (m) { salt = Buffer.from(JSON.parse(m[1]).salt, "base64"); console.log("기존 salt 재사용 — 저장된 키 유지"); }
}
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
  base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const gz = zlib.gzipSync(Buffer.from(payload, "utf8"), { level: 9 });
const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, gz);
const ENC = JSON.stringify({ v: 1, alg: "PBKDF2-SHA256/AES-256-GCM/gzip", iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) });

const GATE = `<div id="gate" role="dialog" aria-modal="true" aria-labelledby="gt">
<form id="gf" class="gcard" autocomplete="on">
<img src="icons/icon-192.png" alt="" width="64" height="64">
<h1 id="gt">지식재산처 수수료정보안내</h1>
<p class="gsub">비밀번호를 입력해 주세요.</p>
<input type="text" name="username" value="fee-schedule" autocomplete="username" hidden>
<input type="password" id="gpw" name="password" autocomplete="current-password" aria-label="비밀번호" placeholder="비밀번호" required>
<label class="grem"><input type="checkbox" id="grem" checked> 이 기기에서 기억하기</label>
<button id="gb" type="submit">열기</button>
<p id="gerr" role="alert"></p>
</form>
</div>
<script id="enc" type="application/json">${ENC}</script>
<script>/* 잠금 해제: 비밀번호 → PBKDF2 → AES-GCM 복호화 → gzip 풀기 → 본문 넣고 스크립트를 순서대로 실행 */
(()=>{
const E=JSON.parse(document.getElementById("enc").textContent),g=id=>document.getElementById(id);
const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const tob64=u=>{const a=new Uint8Array(u);let s="";for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)};
const KS="fee.key";
const getK=()=>{try{return localStorage.getItem(KS)||sessionStorage.getItem(KS)}catch(e){return null}};
const forgetK=()=>{try{localStorage.removeItem(KS);sessionStorage.removeItem(KS)}catch(e){}};
async function derive(pw){const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt:b64(E.salt),iterations:E.iter,hash:"SHA-256"},base,{name:"AES-GCM",length:256},true,["decrypt"])}
const dec=async k=>crypto.subtle.decrypt({name:"AES-GCM",iv:b64(E.iv)},k,b64(E.ct));   // 키가 틀리면 여기서 실패
async function openWith(key){
 const pt=await dec(key);
 const P=JSON.parse(await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
 g("gate").remove();document.documentElement.classList.remove("locked");
 document.body.insertAdjacentHTML("afterbegin",P.html);
 for(const code of P.scripts){const s=document.createElement("script");s.textContent=code;document.body.appendChild(s)}
 const lk=g("bLock");if(lk)lk.onclick=()=>{forgetK();location.reload()};
 if(location.hash){const t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView()}
}
const busy=(on,t)=>{const b=g("gb");b.disabled=on;b.textContent=t||(on?"여는 중…":"열기")};
const old=!(window.crypto&&crypto.subtle&&window.DecompressionStream);
if(old){g("gerr").textContent="이 브라우저는 너무 오래되어 열 수 없습니다. 최신 Chrome·Edge·Safari·웨일에서 열어 주세요.";busy(true,"열 수 없음")}
g("gf").addEventListener("submit",async e=>{e.preventDefault();if(old)return;busy(true);g("gerr").textContent="";
 const keep=g("grem").checked;let k;   // 화면을 지우기 전에 체크 상태를 읽어 둠
 try{k=await derive(g("gpw").value);await dec(k)}
 catch(err){g("gerr").textContent="비밀번호가 맞지 않습니다.";busy(false);g("gpw").select();return}
 try{const raw=tob64(await crypto.subtle.exportKey("raw",k));forgetK();(keep?localStorage:sessionStorage).setItem(KS,raw)}catch(e){}
 try{await openWith(k)}catch(e){console.error(e)}});
(async()=>{const r=getK();if(!r||old){if(!old)g("gpw").focus();return}
 busy(true);try{await openWith(await crypto.subtle.importKey("raw",b64(r),"AES-GCM",false,["decrypt"]))}
 catch(e){forgetK();busy(false);g("gpw").focus()}})();
})();
</script>`;

const CSS = `<meta name="robots" content="noindex,nofollow">
<style>
html.locked body{overflow:hidden}
#gate{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;
 padding-top:calc(20px + env(safe-area-inset-top));background:linear-gradient(135deg,#123a7c,#1c4fa0 55%,#3a6fc4)}
.gcard{width:min(380px,100%);background:#fff;color:#1b232b;border-radius:18px;padding:30px 26px 24px;
 box-shadow:0 20px 50px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:12px;text-align:center;
 font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}
.gcard img{align-self:center;border-radius:15px}
.gcard h1{font-size:19px;margin:4px 0 0;letter-spacing:-.3px}
.gsub{margin:0 0 4px;font-size:14px;color:#5f6b78}
#gpw{font:inherit;font-size:17px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:10px;text-align:center;letter-spacing:2px}
#gpw:focus{outline:none;border-color:#1c4fa0;box-shadow:0 0 0 3px rgba(28,79,160,.18)}
.grem{display:flex;gap:7px;align-items:center;justify-content:center;font-size:13.5px;color:#5f6b78;cursor:pointer}
#gb{font:inherit;font-size:16px;font-weight:800;padding:12px;border:0;border-radius:10px;background:#1c4fa0;color:#fff;cursor:pointer}
#gb:disabled{opacity:.6;cursor:default}
#gerr{min-height:1.4em;margin:0;font-size:13.5px;color:#c62828;font-weight:600}
</style>`;

const rep = (h, a, b) => { if (h.split(a).length !== 2) throw new Error("자리를 찾지 못함: " + a); return h.replace(a, () => b); };
html = html.slice(0, ia) + GATE + "\n" + html.slice(iz + Z.length);
html = rep(html, "<html lang=\"ko\">", "<html lang=\"ko\" class=\"locked\">");
html = rep(html, "</head>", CSS + "\n</head>");
if (html.includes(pw)) throw new Error("결과 파일에 비밀번호 문자열이 들어 있습니다 — 중단");
fs.writeFileSync(out, html);
console.log(`잠금 완료: ${out} (${(html.length / 1024).toFixed(0)}KB · 본문 ${(region.length / 1024).toFixed(0)}KB + 스크립트 ${scripts.length}개 → 압축 ${(gz.length / 1024).toFixed(0)}KB)`);
