// Actual Chromium renderer test, separate user data, no installation/startup changes.
const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=process.argv.find(x=>x.startsWith('--evidence='))?.slice(11);
if(!output)throw Error('Pass --evidence=<independent directory>');
app.setPath('userData',path.join(output,'user-data'));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:true,width:340,height:400,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  const completions=[];
  ipcMain.on('control',(e,a,v)=>{if(e.sender===win.webContents && a==='animation-finished')completions.push(v);});
  const report={electron:process.versions.electron,sizes:[]};
  try {
    await win.loadFile(path.join(__dirname,'index.html'));
    await win.webContents.executeJavaScript(`window.waveDraws=[];const original=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){window.waveDraws.push({time:performance.now(),sx:a[1],sy:a[2],sw:a[3],sh:a[4]});return original.apply(this,a);};void 0;`);
    for(const width of [160,199,200,300]){
      win.webContents.send('size',width);await delay(70);
      await win.webContents.executeJavaScript('window.waveDraws=[]');
      win.webContents.send('gaze',5);win.webContents.send('wave-once',width);
      const deadline=Date.now()+3000;
      while(!completions.includes(width) && Date.now()<deadline) await delay(30);
      const data=await win.webContents.executeJavaScript('window.waveDraws');
      const cell=width>=200?300:160,h=width>=200?325:173;
      const frames=data.filter(x=>x.sy===3*h);
      assert.deepEqual(frames.map(x=>x.sx),[0,cell,2*cell,3*cell]);
      const idle=data.find(x=>x.sy===0&&x.sx===0);assert(idle);
      assert(idle.time-frames[3].time>=220,'Last frame held for a full interval');
      assert.equal(completions.filter(id=>id===width).length,1);
      report.sizes.push({width,frames:frames.map(x=>x.sx/cell),durationMs:idle.time-frames[0].time,lastFrameMs:idle.time-frames[3].time});
    }
    report.passed=true;
  }catch(e){report.error=e.stack;}
  fs.writeFileSync(path.join(output,'wave-result.json'),JSON.stringify(report,null,2));
  win.destroy();app.exit(report.passed?0:1);
});
