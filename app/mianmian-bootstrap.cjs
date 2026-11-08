const fs=require('node:fs/promises');
const path=require('node:path');

// First-run installation only. Existing selections and UUIDs are preserved.
async function installFirstRun(library,petFolder){
  const settingsFile=path.join(library.root,'settings.json');
  try { await fs.access(settingsFile); return {installed:false,reason:'existing-settings'}; }
  catch(error){if(error.code!=='ENOENT')throw error;}
  const result=await library.import(petFolder);
  const settings=await library.settings();
  settings.petId=result.pet.id;settings.visible=true;settings.shortcut=false;
  await library.saveSettings(settings);
  return {installed:true,id:result.pet.id,duplicate:result.duplicate};
}
module.exports={installFirstRun};
