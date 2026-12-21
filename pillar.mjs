// Installed only for direct Exchange and Cash arrivals, after player render.
import {createWalletView} from './wallets.mjs';
import {station} from './station.mjs';
const entry=location.hostname==='1age.exchange'?'exchange':new URLSearchParams(location.search).get('entry');
if(['exchange','cash'].includes(entry)&&!document.getElementById('oneage-wallet-station')){
 const cash=entry==='cash';
 const trigger=document.createElement('button');
 trigger.id='oneage-wallet-station';
 trigger.textContent=cash?'On-chain assets':'Exchange tools';
 trigger.style.cssText='position:fixed;right:max(14px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));z-index:2147483646;margin:0;left:auto;bottom:auto;border-radius:24px;border:1px solid currentColor;background:#020806eb;font:600 14px system-ui;min-height:44px;padding:10px 16px;color:'+(cash?'#00e88f':'#20dccb');
 const dialog=document.createElement('dialog');
 dialog.style.cssText='background:#020c09;color:white;margin:auto;box-sizing:border-box;max-height:88dvh;overflow:auto;width:min(440px,94vw);border:1px solid #295c52;border-radius:20px;padding:18px;overscroll-behavior:contain';
 dialog.style.setProperty('--accent',cash?'#00e88f':'#20dccb');
 dialog.setAttribute('aria-label',trigger.textContent);
 const close=trigger.cloneNode(false);close.removeAttribute('id');close.textContent='Close';close.style.position='static';close.style.marginBottom='10px';
 const host=document.createElement('div');
 dialog.append(close,host);document.body.append(trigger,dialog);
 // Godot can promote its canvas above the document stacking context.
 if(trigger.showPopover){
  trigger.popover='manual';
  const raise=()=>{
   if(trigger.matches(':popover-open'))trigger.hidePopover();
   trigger.showPopover();
  };
  raise();
  document.addEventListener('fullscreenchange',raise);
 }
 // Some browsers make every sibling of a fullscreen canvas inert.
 // Leave automatic canvas-only fullscreen once. Keep manual fullscreen available.
 requestAnimationFrame(()=>{
  const r=trigger.getBoundingClientRect();
  if(document.fullscreenElement===document.querySelector('#canvas')&&document.fullscreenElement&&
     document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==trigger)
   document.exitFullscreen().catch(()=>{});
 });
 const wallet=createWalletView({get solana(){return window.phantom?.solana||window.solana;}},v=>panel.load(v?.address));
 let connecting=false;
 const panel=station(host,{cash,clear:()=>wallet.clear(),async connect(){
  if(connecting)return;
  connecting=true;
  try{await wallet.connect('solana');}catch(e){panel.fail(e.message);}finally{connecting=false;}
 }});
 trigger.onclick=()=>{dialog.showModal();if(wallet.current())panel.load(wallet.current().address);};
 close.onclick=()=>dialog.close();
 dialog.onclose=()=>document.querySelector('#canvas')?.focus();
 window.addEventListener('pagehide',()=>wallet.clear());
}
