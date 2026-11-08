const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),sharp=require('sharp');
const {Library}=require('../app/library.cjs');
const {installFirstRun}=require('../app/mianmian-bootstrap.cjs');
test('first run imports bundled pet and preserves an existing selection on later launches',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'mianmian-first-run-'));
  try{
    const pet=path.join(root,'bundled'),data=path.join(root,'data');await fs.mkdir(pet);
    await sharp({create:{width:1536,height:2288,channels:4,background:{r:10,g:20,b:30,alpha:0}}}).webp().toFile(path.join(pet,'spritesheet.webp'));
    await fs.writeFile(path.join(pet,'pet.json'),JSON.stringify({id:'xingxun',displayName:'绵绵',spriteVersionNumber:2,spritesheetPath:'spritesheet.webp'}));
    const library=new Library(data);await library.init();
    const first=await installFirstRun(library,pet);assert.equal(first.installed,true);
    const settings=await library.settings();assert.equal(settings.petId,first.id);
    const imported=(await library.list()).find(p=>p.id===first.id);assert.equal(imported.displayName,'绵绵');
    settings.petId='miso';await library.saveSettings(settings);
    const second=await installFirstRun(library,path.join(root,'missing'));
    assert.equal(second.reason,'existing-settings');assert.equal((await library.settings()).petId,'miso');
    assert.equal((await library.list()).filter(p=>!p.builtin).length,1);
  }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('first run fails clearly when the bundled character is missing',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'mianmian-missing-'));
  try{const lib=new Library(root);await lib.init();await assert.rejects(installFirstRun(lib,path.join(root,'missing')));await assert.rejects(fs.access(path.join(root,'settings.json')));}
  finally{await fs.rm(root,{recursive:true,force:true});}
});
