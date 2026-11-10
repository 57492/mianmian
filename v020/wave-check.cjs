const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');

const handlers={}, draws=[], done=[];
const canvas={style:{},get clientWidth(){return parseInt(this.style.width)||160;},getContext(){return {clearRect(){},drawImage(...a){draws.push(a.slice(1,5));}};}};
const c=vm.createContext({document:{visibilityState:'visible',hidden:false,getElementById:()=>canvas,addEventListener(){}},
  window:{pet:{onRow:f=>handlers.row=f,onOneShot:f=>handlers.wave=f,onGaze:f=>handlers.gaze=f,onSize(){},control:(...a)=>done.push(a)}},
  Image:class{complete=true;naturalWidth=1280;addEventListener(){}},performance:{now:()=>0},devicePixelRatio:1,
  requestAnimationFrame:()=>1,setTimeout:()=>1,clearTimeout(){}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'sprite.js'),'utf8'),c);
const render=t=>vm.runInContext(`render(${t})`,c);
handlers.gaze(5);handlers.wave(10);render(0);render(224);render(225);render(450);render(675);
assert.equal(done.length,0);assert.deepEqual(draws.map(x=>x.slice(0,2)),[[0,519],[160,519],[320,519],[480,519]]);
render(899);assert.equal(done.length,0);render(900);assert.deepEqual(done,[['animation-finished',10]]);
assert.deepEqual(draws.at(-1).slice(0,2),[0,0]);
handlers.gaze(5);render(901);assert.deepEqual(draws.at(-1).slice(0,2),[800,1557],'Gaze resumes after the fixed idle return');
handlers.wave(11);render(1000);handlers.wave(12);render(5000);render(5225);render(5450);render(5675);
assert.deepEqual(done.at(-1),['animation-finished',11],'Repeated requests cannot queue or restart a wave');
handlers.wave(13);render(6000);handlers.row(1);
for(let t=6200;t<8500;t+=150)render(t);
assert.equal(done.length,2,'Cancelled wave must not complete');
assert(draws.slice(-8).every(x=>x[1]===173),'Right-walk loop remains active');
handlers.row(2);for(let t=8600;t<11000;t+=150)render(t);
assert(draws.slice(-8).every(x=>x[1]===346),'Left-walk loop remains active');

// Run the actual main process in a mocked Electron environment, with no real
// settings or startup writes. Exercise its IPC and native move event handlers.
const app=new EventEmitter();app.isPackaged=false;app.setPath=()=>{};app.getPath=()=>__dirname;
app.whenReady=()=>({then:f=>{app.ready=f;}});app.quit=()=>{};
let nextId=1;
class Window extends EventEmitter {
  constructor(){super();this.webContents=new EventEmitter();this.webContents.id=nextId++;this.messages=[];this.webContents.send=(...a)=>this.messages.push(a);this.webContents.setWindowOpenHandler=()=>{};}
  isDestroyed(){return false;}getBounds(){return{x:100,y:100,width:160,height:173};}
  setBounds(){}setMenuBarVisibility(){}loadFile(){}show(){}hide(){}showInactive(){}focus(){}
}
class Tray extends EventEmitter{setToolTip(){}}
const ipc=new EventEmitter();
const area={x:0,y:0,width:1920,height:1080};
const m=vm.createContext({require:n=>n==='electron'?{app,BrowserWindow:Window,Tray,ipcMain:ipc,nativeImage:{createFromPath(){}},screen:{getDisplayMatching:()=>({workArea:area}),getPrimaryDisplay:()=>({workArea:area}),getCursorScreenPoint:()=>({x:500,y:500})}}:n==='fs'?{readFileSync(){throw Error('no saved settings');},mkdirSync(){},writeFileSync(){}}:n==='./login-startup.cjs'?{isInstalledWindowsApp:()=>false,createLoginStartup:()=>({read:()=>({supported:false}),set(){throw Error('startup must not be touched');}})}:require(n),
  __dirname,console,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'main.cjs'),'utf8'),m);app.ready();
const win=vm.runInContext('win',m);const event={sender:win.webContents};
const state=()=>vm.runInContext('({mode:settings.mode,waveId})',m);
const control=(a,v)=>ipc.emit('control',event,a,v);
control('mode','roam');control('state','wave');const id=state().waveId;
assert.equal(state().mode,'roam');control('state','wave');assert.equal(state().waveId,id);
control('animation-finished',id);assert.equal(state().waveId,null);assert.equal(state().mode,'roam');
control('state','wave');const cancelled=state().waveId;win.emit('will-move');assert.equal(state().waveId,null);
control('mode','follow');control('animation-finished',cancelled);assert.equal(state().mode,'follow');
assert.equal(win.messages.at(-1)[0],'row');
control('state','wave');const active=state().waveId;control('animation-finished',cancelled);assert.equal(state().waveId,active);
control('visible',false);assert.equal(state().waveId,null);control('visible',true);
control('state','wave');app.emit('before-quit');assert.equal(state().waveId,null);
console.log('PASS: 4 ordered frames, 225ms last-frame hold, 900ms total, fixed idle return, delayed render, no queue, both walk loops');
console.log('PASS: real main handlers preserve mode; native drag, mode change, hide, quit cancel; stale completion rejected');
