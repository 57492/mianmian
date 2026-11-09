const visible=document.getElementById('visible'), size=document.getElementById('size'), mode=document.getElementById('mode'), gaze=document.getElementById('gaze');
window.pet.onSettings(s=>{visible.checked=s.visible;mode.value=s.mode;gaze.checked=s.gaze;size.value=s.width;document.getElementById('sizeLabel').textContent=`${s.width} px`;});
visible.addEventListener('change',()=>window.pet.control('visible',visible.checked));
size.addEventListener('input',()=>window.pet.control('size',Number(size.value)));
mode.addEventListener('change',()=>window.pet.control('mode',mode.value));
gaze.addEventListener('change',()=>window.pet.control('gaze',gaze.checked));
document.getElementById('state').addEventListener('change',e=>window.pet.control('state',e.target.value));
