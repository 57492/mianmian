const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function check(){
  const root=path.join(__dirname,'..','assets','pets','xingxun');
  const manifest=path.join(root,'pet.json'),sprite=path.join(root,'spritesheet.webp');
  if(!fs.existsSync(manifest)||!fs.existsSync(sprite))throw Error('Bundled Mianmian character assets are missing. Add the authorized local character package before building.');
  const pet=JSON.parse(fs.readFileSync(manifest,'utf8'));
  if(pet.id!=='xingxun'||pet.displayName!=='绵绵'||pet.spriteVersionNumber!==2||pet.spritesheetPath!=='spritesheet.webp')throw Error('Bundled character manifest does not match the expected package.');
  const hash=crypto.createHash('sha256').update(fs.readFileSync(sprite)).digest('hex');
  if(hash!=='4e3081930637b04a48a6051d079f3feffa8f324e24bc5a6e8b8958e47f06dc4d')throw Error('Bundled sprite does not match the protected original.');
  console.log('Bundled character verified:',hash);
}
if(require.main===module){try{check()}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={check};
