'use strict';
// Render build-only rewrite. The normal QA branch's index remains disabled by default.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),file=path.join(root,'index.html');
const api=process.env.QA_API_URL||'';
if(!/^https:\/\/astoria-session-qa-server(?:-[a-z0-9]+)?\.onrender\.com$/.test(api))throw Error('QA_API_URL must be the dedicated QA backend');
let h=fs.readFileSync(file,'utf8');
if(!h.includes('activeSessionPilot: false')||!h.includes('https://magic-battle-server.onrender.com'))throw Error('unexpected source index');
h=h.replaceAll('https://magic-battle-server.onrender.com',api).replaceAll('wss://magic-battle-server.onrender.com/ws',api.replace(/^https/,'wss')+'/ws')
  .replace('activeSessionPilot: false // enable only on the isolated QA build/server','activeSessionPilot: true, sessionQa: true');
const a=h.indexOf('<!-- VK Games:'),b=h.indexOf('<script src="js/sprites.js',a);
if(a<0||b<a)throw Error('SDK boundary changed');
// Do not initialize any real platform SDK, checkout or ad on this standalone QA surface.
h=h.slice(0,a)+'<script src="staging/session-qa.js?v=1"></script>\n'+h.slice(b);
// Remove production origin preconnect / URLs and prevent external provider script bootstrap.
if(h.includes('magic-battle-server.onrender.com')||/games\.pikabu\.ru|vkplay\.ru\/app\//.test(h)||!h.includes('activeSessionPilot: true'))throw Error('QA build isolation check failed');
h=h.replace('<title>Heroes of Astoria — Magic Battle</title>','<title>Heroes of Astoria — тест сессий (QA)</title>');
fs.writeFileSync(file,h);
console.log('Isolated active session QA build prepared; production endpoints and SDK initialization removed.');
