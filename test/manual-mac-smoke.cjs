// Local developer smoke test; dependencies must already be available.
const {_electron:electron}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'mianmian-smoke-'));
  let application;
  try{
    application=await electron.launch({executablePath:require('electron'),args:[path.resolve(__dirname,'..'),'--hidden'],env:{...process.env,PEDEX_DATA_DIR:root,PEDEX_CODEX_HOME:path.join(root,'empty-codex')}});
    application.process().stderr?.on('data',data=>process.stderr.write(data));
    let page;
    for(let i=0;i<60;i++){page=application.windows().find(w=>w.url().endsWith('/pet.html'));if(page)break;await new Promise(r=>setTimeout(r,200));}
    if(!page)throw Error(`Pet window did not appear; pages: ${application.windows().map(w=>w.url()).join(', ')}`);
    const state=await page.evaluate(()=>window.pedex.getState());
    const selected=state.pets.find(p=>p.id===state.settings.petId);
    if(selected?.displayName!=='绵绵'||selected.spriteVersionNumber!==2)throw Error('Bundled pet was not selected');
    const hash=crypto.createHash('sha256').update(await fs.readFile(path.join(root,'pets',selected.id,'spritesheet.webp'))).digest('hex');
    if(hash!=='4e3081930637b04a48a6051d079f3feffa8f324e24bc5a6e8b8958e47f06dc4d')throw Error('Imported sprite hash mismatch');
    const paths=await application.evaluate(({app})=>({userData:app.getPath('userData'),version:app.getVersion()}));
    console.log(JSON.stringify({ok:true,name:selected.displayName,version:paths.version,spriteVersion:selected.spriteVersionNumber,hash,isolated:paths.userData===root,shortcut:state.settings.shortcut,login:state.settings.launchAtLogin}));
  }finally{
    if(application){
      const proc=application.process();
      await Promise.race([application.close().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,3000))]);
      if(proc.exitCode===null&&!proc.killed)proc.kill('SIGTERM');
    }
    await fs.rm(root,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
