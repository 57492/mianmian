const {EventEmitter}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const main=fs.readFileSync(path.join(__dirname,'main.cjs'),'utf8');
for(const packaged of [false,true]) {
 const app=new EventEmitter();app.isPackaged=packaged;app.setPath=()=>{};app.getPath=()=>__dirname;
 app.requestSingleInstanceLock=()=>true;app.exit=()=>{throw Error('Unexpected exit');};app.quit=()=>{};
 app.whenReady=()=>({then:f=>app.ready=f});
 let id=1,writes=0;const menus=[];
 class Window extends EventEmitter {
  constructor(){super();this.webContents=new EventEmitter();this.webContents.id=id++;this.messages=[];this.webContents.send=(...x)=>this.messages.push(x);this.webContents.setWindowOpenHandler=()=>{};}
  isDestroyed(){return false;}getBounds(){return{x:100,y:100,width:160,height:173};}
  setBounds(){}setMenuBarVisibility(){}loadFile(){}show(){}hide(){}showInactive(){}focus(){}
 }
 class Tray extends EventEmitter {setToolTip(){}}
 const ipc=new EventEmitter(),area={x:0,y:0,width:1920,height:1080};
 const ctx=vm.createContext({__dirname,console,require:n=>n==='electron'?{app,BrowserWindow:Window,Tray,ipcMain:ipc,Menu:{buildFromTemplate:t=>{menus.push(t);return{popup(){}};}},nativeImage:{createFromPath(){}},screen:{getDisplayMatching:()=>({workArea:area}),getPrimaryDisplay:()=>({workArea:area}),getCursorScreenPoint:()=>({x:500,y:500})}}:n==='fs'?{readFileSync:()=>JSON.stringify({mode:'roam',developerActions:true}),mkdirSync(){},writeFileSync(){writes++;}}:n==='./login-startup.cjs'?{isInstalledWindowsApp:()=>packaged,createLoginStartup:()=>({read:()=>({supported:packaged,enabled:false})})}:require(n),setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}});
 vm.runInContext(main,ctx);app.ready();vm.runInContext('openControls()',ctx);
 const win=vm.runInContext('win',ctx),controls=vm.runInContext('controls',ctx);
 const send=(action,value,sender=controls.webContents)=>ipc.emit('control',{sender},action,value);
 const current=()=>vm.runInContext('({mode:settings.mode,waveId})',ctx);
 const shot=()=>{send('wave');assert.notEqual(current().waveId,null);return current().waveId;};
 const noChange=f=>{const before=win.messages.length,saved=writes,state=current();f();assert.equal(win.messages.length,before);assert.equal(writes,saved);assert.deepEqual(current(),state);};
 vm.runInContext('emitSettings()',ctx);
 assert.equal(controls.messages.at(-1)[1].developerActions,!packaged,'Main flag overrides saved settings');
 const shotId=shot();assert.equal(current().mode,'roam');send('wave');assert.equal(current().waveId,shotId);
 send('animation-finished',shotId,win.webContents);assert.equal(current().waveId,null);
 for(const action of ['review','run','waiting','failed']) {
  if(packaged) {
   noChange(()=>send('state',action));
   noChange(()=>send('state',action,win.webContents));
  } else {
   send('state',action);assert.equal(win.messages.at(-1)[0],'row');
   assert.equal(win.messages.at(-1)[1],{review:8,run:7,waiting:6,failed:5}[action]);
  }
 }
 for(const action of ['jump',4,5,6,7,8,'constructor','__proto__'])noChange(()=>send('state',action));
 noChange(()=>send('row',8));noChange(()=>send('developerActions',true));
 noChange(()=>send('wave',undefined,{id:9999}));
 // A rejected legacy command cannot interrupt an approved action already playing.
 const active=shot();if(packaged)noChange(()=>send('state','failed'));assert.equal(current().waveId,active);
 send('animation-finished',active,win.webContents);send('state','wave');assert.notEqual(current().waveId,null);
 send('state','idle');assert.equal(current().waveId,null);assert.equal(win.messages.at(-1)[1],0);
 vm.runInContext('showMenu()',ctx);
 for(const [label,row] of [['向左行走',2],['向右行走',1]]){menus.at(-1).find(x=>x.label===label).click();assert.equal(win.messages.at(-1)[1],row);}
 if(packaged){for(const row of [3,4,5,6,7,8])noChange(()=>vm.runInContext(`row(${row})`,ctx));}
 console.log('PASS main:',packaged?'packaged':'development','IPC permissions, saved-flag spoof, unknown sender, stale/blocked actions, approved wave and walk');
}

const html=fs.readFileSync(path.join(__dirname,'settings.html'),'utf8');
assert.match(html,/<div id="developerState" hidden>/);assert.match(html,/<select id="state" disabled>/);assert(!html.includes('完成'));
for(const development of [false,true]) {
 const elements={};for(const id of ['visible','size','mode','gaze','sizeLabel','loginStartup','loginStatus','state','developerState','wave'])elements[id]={events:{},addEventListener(k,f){this.events[k]=f;}};
 let settings;const sent=[];
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'settings.js'),'utf8'),{document:{getElementById:id=>elements[id]},window:{pet:{onSettings:f=>settings=f,control:(...x)=>sent.push(x)}}});
 settings({width:160,visible:true,mode:'idle',gaze:true,developerActions:development});
 assert.equal(elements.developerState.hidden,!development);assert.equal(elements.state.disabled,!development);
 elements.state.events.change({target:{value:'failed'}});assert.equal(sent.length,development?1:0);
 elements.wave.events.click();assert.deepEqual(sent.at(-1),['wave']);
 console.log('PASS UI:',development?'development':'packaged','test visibility and wave button');
}
