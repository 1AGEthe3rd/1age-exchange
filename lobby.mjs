// Same lobby and versioned pack as the other shared entries, hosted on Exchange.
const base = 'https://1age.world/';
const status = document.querySelector('#status');
const phase = document.querySelector('#intro-phase');
const progress = document.querySelector('#status-progress');
const retry = document.querySelector('#intro-retry');
retry.onclick = () => location.reload();
const rendered = new Promise(resolve => addEventListener('oneage-player-rendered', resolve, {once:true}));
function stalled(){
  phase.textContent='Still starting… Wait or try again.';
  retry.hidden=false;
}
let timer=setTimeout(stalled,60000);
function onProgress(current,total){
  clearTimeout(timer);
  timer=setTimeout(stalled,60000);
  if(total>0){
    progress.max=total;
    progress.value=Math.min(current,total*.99);
    phase.textContent=Math.min(99,Math.floor(current*100/total))+'%';
  }else progress.removeAttribute('value');
}
try{
  const missing=Engine.getMissingFeatures({threads:false});
  if(missing.length)throw Error(missing.join(', '));
  const response=await fetch(base+'build.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Manifest unavailable');
  const {build_id,assets}=await response.json();
  if(!/^[a-f0-9]{16}$/.test(build_id))throw Error('Invalid release');
  const mainPack='index-'+build_id+'.pck';
  const fileSizes={};
  for(const [name,key] of [['index.wasm','index.wasm'],[mainPack,'index.pck']]){
    const bytes=assets[key].bytes;
    if(!Number.isSafeInteger(bytes)||bytes<=0)throw Error('Invalid release');
    fileSizes[base+name]=bytes;
  }
  const engine=new Engine({executable:'index',mainPack,fileSizes,canvasResizePolicy:2,onProgress,focusCanvas:true});
  await Promise.all([engine.init(base+'index'),engine.preloadFile(base+mainPack,mainPack)]);
  await engine.start({args:['--main-pack',mainPack]});
  await rendered;
  clearTimeout(timer);
  progress.value=progress.max;
  phase.textContent='100%';
  status.remove();
  document.title='1AGE Exchange';
  import('./pillar.mjs').catch(()=>console.error('Exchange tools unavailable'));
}catch{
  clearTimeout(timer);
  phase.textContent='Exchange could not load.';
  document.querySelector('#status-notice').textContent='Check your connection and WebGL 2 support.';
  retry.hidden=false;
}
