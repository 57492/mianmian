const endpoint = process.argv[2];
if (!endpoint) throw new Error('Missing DevTools WebSocket endpoint');
const ws = new WebSocket(endpoint);
let id = 0;
const pending = new Map();
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  const handler = pending.get(message.id);
  if (handler) { pending.delete(message.id); handler(message); }
};
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
function evaluate(expression) {
  return new Promise((resolve, reject) => {
    const callId = ++id;
    pending.set(callId, message => message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result.result.value));
    ws.send(JSON.stringify({id: callId, method: 'Runtime.evaluate', params: {expression, returnByValue: true, awaitPromise: true}}));
  });
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const snapshot = `JSON.stringify((()=>{const c=document.getElementById('pet'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let visible=0;for(let i=3;i<d.length;i+=4)if(d[i])visible++;return{screenX,screenY,outerWidth,outerHeight,cssWidth:c.clientWidth,cssHeight:c.clientHeight,canvasWidth:c.width,canvasHeight:c.height,visiblePixels:visible};})())`;
const results = [];
for (const width of [160, 199, 200, 300, 160]) {
  await evaluate(`window.pet.control('size',${width})`);
  await sleep(700);
  results.push({width, ...(JSON.parse(await evaluate(snapshot)))});
}
console.log(JSON.stringify(results, null, 2));
ws.close();
