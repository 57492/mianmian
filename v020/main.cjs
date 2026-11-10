// Roam rhythm adapted from Hermes roam-behavior.ts and use-pet-roam.ts.
// Copyright (c) 2025 Nous Research; see upstream/LICENSE.
const {app, BrowserWindow, Menu, Tray, nativeImage, screen, ipcMain} = require('electron');
const fs = require('fs');
const path = require('path');
const {isInstalledWindowsApp, createLoginStartup} = require('./login-startup.cjs');
const installedWindows = isInstalledWindowsApp(app);
// Determined only by the main-process build environment, never renderer input.
const developerActionsEnabled = !app.isPackaged;
app.setPath('userData', app.isPackaged ? path.join(app.getPath('appData'), 'mianmian-v020') : path.join(__dirname, 'user-data'));
if (installedWindows && !app.requestSingleInstanceLock()) app.exit(0);
const loginStartup = createLoginStartup(app, installedWindows);
const settingsPath = path.join(app.getPath('userData'), 'poc-settings.json');
const defaults = {width:160, visible:true, mode:'idle', gaze:true};
let settings = {...defaults};
try { const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); settings = {...defaults, ...saved}; if(!saved.mode && saved.roam===true) settings.mode='roam'; } catch {}
settings.width = Math.max(80, Math.min(300, Number(settings.width) || 160));
settings.visible = settings.visible !== false; if(!['idle','roam','follow'].includes(settings.mode)) settings.mode='idle'; delete settings.roam;
settings.gaze = settings.gaze !== false;
let win, tray, controls, tick, nextBeat = 0, target = null, last = 0, paused = false, resumeTimer;
let lastCursor=null, cursorChanged=0, following=false, followX=null, followY=null;
let lastGaze=-2;
let waveId = null, waveSequence = 0;
function gazeTick() {
  if(!win || win.isDestroyed() || !settings.visible || waveId !== null) return;
  let direction=-1;
  if(settings.gaze) {
    const p=screen.getCursorScreenPoint(), b=win.getBounds();
    const x=p.x-(b.x+b.width/2), y=p.y-(b.y+b.height/2), distance=Math.hypot(x,y);
    if(distance>35 && distance<1100) {
      const angle=(Math.atan2(x,-y)+2*Math.PI)%(2*Math.PI);
      direction=Math.round(angle/(Math.PI/8))%16;
      if(lastGaze>=0) {const delta=Math.abs(((angle-lastGaze*Math.PI/8+3*Math.PI)%(2*Math.PI))-Math.PI);if(delta<Math.PI/16+.06) direction=lastGaze;}
    }
  }
  if(direction!==lastGaze){lastGaze=direction;win.webContents.send('gaze',direction);}
}
function save() { try { fs.mkdirSync(path.dirname(settingsPath), {recursive:true}); fs.writeFileSync(settingsPath, JSON.stringify(settings)); } catch (e) { console.error('Could not save settings:',e.message); } }
function savePosition() { if (win && !win.isDestroyed()) { const {x,y}=win.getBounds(); settings.position={x,y}; save(); } }
function emitSettings(login = loginStartup.read()) { if (controls && !controls.isDestroyed()) controls.webContents.send('settings', {...settings, developerActions: developerActionsEnabled, loginStartup: login}); }
function row(n) { if(!developerActionsEnabled && ![0,1,2].includes(n)) return; waveId=null; if (win && !win.isDestroyed()) win.webContents.send('row', n); }
function waveOnce() {
  if (waveId !== null || !settings.visible || !win || win.isDestroyed()) return;
  clearTimeout(resumeTimer); paused=false;
  target=null; roamX=null; following=false;
  waveId=++waveSequence;
  win.webContents.send('wave-once', waveId);
}
function rest(delay=0) { target=null; roamX=null; row(0); nextBeat=Date.now()+delay; }
// Hermes exponential pause, rest chance, room bias, and minimum stroll distance.
function dwell() { return Math.min(13000, Math.max(1500, -Math.log(1-Math.random())*4200)); }
function workArea(b) { return screen.getDisplayMatching(b).workArea; }
function clampBounds(b) { const a=workArea(b); return {...b, x:Math.round(Math.max(a.x,Math.min(a.x+a.width-b.width,b.x))), y:Math.round(Math.max(a.y,Math.min(a.y+a.height-b.height,b.y)))}; }
function applyScale(width) {
  settings.width=Math.round(Math.max(80,Math.min(300,Number(width)||160)));
  const b=win.getBounds(); const h=Math.round(settings.width*208/192);
  win.setBounds(clampBounds({...b,width:settings.width,height:h}));
  win.webContents.send('size', settings.width); save(); emitSettings();
}
function setVisible(on) { settings.visible=Boolean(on); if(settings.visible) win.showInactive(); else {win.hide();rest();} save(); emitSettings(); }
function setMode(mode) { if(!['idle','roam','follow'].includes(mode)) return; settings.mode=mode; following=false; lastCursor=null; rest(mode==='roam'?500:0); save(); emitSettings(); }
function pause() { paused=true; following=false; clearTimeout(resumeTimer); rest(); }
function resume(delay=700) { clearTimeout(resumeTimer); resumeTimer=setTimeout(()=>{paused=false;if(waveId!==null)return;if(settings.mode==='roam')rest(400+Math.random()*800);if(settings.mode==='follow'){lastCursor=null;cursorChanged=Date.now();}},delay); }
function followTick(now,dt) {
  const area=screen.getPrimaryDisplay().workArea, p=screen.getCursorScreenPoint(), b=win.getBounds();
  if(p.x<area.x || p.x>=area.x+area.width || p.y<area.y || p.y>=area.y+area.height) {if(following){following=false;row(0);} return;}
  if(!lastCursor || p.x!==lastCursor.x || p.y!==lastCursor.y) {lastCursor=p;cursorChanged=now;following=false;followX=null;followY=null;row(0);return;}
  if(now-cursorChanged<350) return;
  const gap=50, left=p.x-b.width-gap, right=p.x+gap;
  const above=p.y-b.height-gap, below=p.y+gap;
  const tx=Math.max(area.x,Math.min(area.x+area.width-b.width,left>=area.x?left:right));
  const ty=Math.max(area.y,Math.min(area.y+area.height-b.height,above>=area.y?above:below));
  const dx=tx-b.x, dy=ty-b.y, distance=Math.hypot(dx,dy);
  if(distance<3) {if(following){following=false;row(0);} followX=null;followY=null;return;}
  const step=Math.min(distance,b.width*.8/1.1*dt);
  followX=(followX===null?b.x:followX)+dx/distance*step;
  followY=(followY===null?b.y:followY)+dy/distance*step;
  const x=Math.round(Math.max(area.x,Math.min(area.x+area.width-b.width,followX)));
  const y=Math.round(Math.max(area.y,Math.min(area.y+area.height-b.height,followY)));
  // Never move a window under the stationary cursor, including near screen edges.
  if(p.x>=x-18 && p.x<x+b.width+18 && p.y>=y-18 && p.y<y+b.height+18) {if(following){following=false;row(0);}return;}
  if(!following || Math.sign(dx)!==followDirection){followDirection=Math.sign(dx)||1;row(followDirection>0?1:2);following=true;}
  win.setBounds({...b,x,y});
}
let followDirection=0;
function roamTick() {
  const now=Date.now(); const dt=Math.min(.05, Math.max(0,(now-last)/1000)); last=now;
  gazeTick();
  if(!win || win.isDestroyed() || settings.mode==='idle' || !settings.visible || paused || waveId !== null) return;
  if(settings.mode==='follow') {followTick(now,dt);return;}
  const b=win.getBounds(), a=workArea(b), min=a.x, max=a.x+a.width-b.width;
  if(target===null) {
    if(now<nextBeat) return;
    if(Math.random()<.62 || max<=min) {rest(dwell());return;}
    const left=b.x-min, right=max-b.x, goRight=(Math.random()<.85)===(right>=left);
    const room=Math.max(0,goRight?right:left), minDist=Math.min(room,Math.max((max-min)*.45,110));
    target=b.x+(goRight?1:-1)*(minDist+Math.random()*Math.max(0,room-minDist));
    row(goRight?1:2); return;
  }
  const dx=target-b.x, speed=b.width*.8/1.1, step=Math.min(Math.abs(dx),speed*dt);
  if(Math.abs(dx)<1.5) {rest(dwell());return;}
  const next=clampBounds({...b,x:b.x+Math.sign(dx)*step});
  // Keep sub-pixel progress so short ticks never round to a stationary integer.
  roamX=(roamX===null?b.x:roamX)+Math.sign(dx)*step;
  next.x=Math.max(min,Math.min(max,Math.round(roamX))); win.setBounds(next);
}
let roamX=null;
function showMenu() {
  pause();
  Menu.buildFromTemplate([
    {label:'待机',click:()=>{setMode('idle');row(0);}},
    {label:'向左行走',click:()=>{setMode('idle');row(2);}},
    {label:'向右行走',click:()=>{setMode('idle');row(1);}},
    {type:'separator'}, {label:'原地待机',type:'radio',checked:settings.mode==='idle',click:()=>setMode('idle')},
    {label:'自由漫游',type:'radio',checked:settings.mode==='roam',click:()=>setMode('roam')},
    {label:'跟随鼠标移动',type:'radio',checked:settings.mode==='follow',click:()=>setMode('follow')},
    {label:'视线跟随光标',type:'checkbox',checked:settings.gaze,click:i=>{settings.gaze=i.checked;save();emitSettings();gazeTick();}},
    {label:'设置',click:openControls}, {label:'隐藏',click:()=>setVisible(false)},
    {type:'separator'}, {label:'退出',click:()=>app.quit()}
  ]).popup({window:win,callback:()=>resume()});
}
function openControls() {
  if(controls && !controls.isDestroyed()) {controls.show();return;}
  controls=new BrowserWindow({width:340,height:440,title:'绵绵设置',resizable:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  controls.setMenuBarVisibility(false); controls.loadFile(path.join(__dirname,'settings.html'));
  controls.webContents.on('did-finish-load',()=>emitSettings());
  controls.on('focus',()=>emitSettings());
  controls.on('closed',()=>{controls=null;});
}
ipcMain.on('control', (event, action, value)=>{
  if(!win || ![win.webContents.id,controls?.webContents.id].includes(event.sender.id)) return;
  if(action==='size') applyScale(value);
  if(action==='visible') setVisible(value);
  if(action==='mode') setMode(value);
  if(action==='gaze') {settings.gaze=Boolean(value);save();emitSettings();gazeTick();}
  if(action==='loginStartup' && event.sender.id===controls?.webContents.id && typeof value==='boolean') emitSettings(loginStartup.set(value));
  if(action==='animation-finished' && event.sender.id===win.webContents.id && waveId!==null && value===waveId) {
    rest(700); lastGaze=-2; lastCursor=null; cursorChanged=Date.now();
    win.webContents.send('gaze',-1);
  }
  if(action==='state' && value==='wave') waveOnce();
  if(action==='wave') waveOnce();
  if(action==='state' && value==='idle') {setMode('idle');row(0);}
  if(developerActionsEnabled && action==='state' && ['review','run','waiting','failed'].includes(value)) {setMode('idle');row(({review:8,run:7,waiting:6,failed:5})[value]);}
});
app.on('second-instance',()=>{if(installedWindows && win && !win.isDestroyed()){win.show();win.focus();}});
app.whenReady().then(()=>{
  const width=settings.width, height=Math.round(width*208/192), p=settings.position;
  const position=p && Number.isFinite(p.x) && Number.isFinite(p.y) ? clampBounds({x:p.x,y:p.y,width,height}) : {};
  win=new BrowserWindow({...position,width,height,transparent:true,frame:false,alwaysOnTop:true,resizable:false,skipTaskbar:false,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
  win.setMenuBarVisibility(false); win.webContents.setWindowOpenHandler(()=>({action:'deny'})); win.webContents.on('will-navigate',e=>e.preventDefault());
  win.loadFile(path.join(__dirname,'index.html')); win.webContents.on('did-finish-load',()=>{applyScale(settings.width);if(!settings.visible)win.hide();lastGaze=-2;gazeTick();});
  win.on('system-context-menu',event=>{event.preventDefault();showMenu();});
  win.on('will-move',()=>{roamX=null;pause();}); win.on('moved',()=>{roamX=null;savePosition();resume(700);});
  win.on('close',savePosition);
  const icon=nativeImage.createFromPath(path.join(__dirname,'assets','tray.png')); tray=new Tray(icon); tray.setToolTip('绵绵');
  tray.on('click',()=>setVisible(!settings.visible)); tray.on('right-click',()=>tray.popUpContextMenu(Menu.buildFromTemplate([{label:'显示',click:()=>setVisible(true)},{label:'隐藏',click:()=>setVisible(false)},{label:'设置',click:openControls},{type:'separator'},{label:'退出',click:()=>app.quit()}])));
  last=Date.now();tick=setInterval(roamTick,33); rest(400+Math.random()*800);
});
app.on('before-quit',()=>{row(0);savePosition();clearInterval(tick);clearTimeout(resumeTimer);});
app.on('window-all-closed',()=>app.quit());
