// Resize the existing Canvas backing store; the sprite draw and scheduler remain unchanged.
const petCanvas = document.getElementById('pet');
window.pet.onSize(width => {
  const height=Math.round(width*208/192), ratio=Number.isFinite(devicePixelRatio)&&devicePixelRatio>0?devicePixelRatio:1;
  if(petCanvas.width!==Math.round(width*ratio)) petCanvas.width=Math.round(width*ratio);
  if(petCanvas.height!==Math.round(height*ratio)) petCanvas.height=Math.round(height*ratio);
  petCanvas.style.width=`${width}px`; petCanvas.style.height=`${height}px`;
});
window.addEventListener('wheel', e=>{if(e.altKey){e.preventDefault();window.pet.control('wheel',e.deltaY);}},{passive:false});
