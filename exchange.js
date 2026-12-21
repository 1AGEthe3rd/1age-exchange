import {station,tools} from './station.mjs?v=quick1';
import {createWalletView} from './wallets.mjs';
const $=id=>document.getElementById(id);let busy=false;
const wallets=createWalletView({evm:window.ethereum,get solana(){return window.phantom?.solana||window.solana}},value=>{utilities.load(value?.kind==='solana'?value.address:null);$('wallet-details').hidden=!value;if(!value)$('status').textContent='No public account is displayed. Reconnect to refresh the view.';for(const [id,key] of [['wallet-family','kind'],['wallet-address','address'],['wallet-chain','chain']])$(id).textContent=value?.[key]||'';});
for(const [id,kind] of [['connect-evm','evm'],['connect-solana','solana']])$(id).addEventListener('click',async()=>{if(busy)return;busy=true;$('connect-evm').disabled=true;$('connect-solana').disabled=true;try{const result=await wallets.connect(kind);$('status').textContent=result?'Public account view connected. No transaction was requested.':'Connection result discarded after clearing the view.';}catch(e){utilities.fail(e.message);$('status').textContent=e.message;}finally{busy=false;$('connect-evm').disabled=false;$('connect-solana').disabled=false;}});
$('clear-wallet').addEventListener('click',()=>{wallets.clear();$('status').textContent='Local view cleared. Wallet permissions may remain; manage them in your wallet.';});addEventListener('pagehide',()=>wallets.clear());
const utilities=station($('services-panel'),{
 quick:true,connect:()=>$('connect-solana').click(),clear:()=>wallets.clear(),
 onSelect(name){
  const url=new URL(location.href);
  url.searchParams.set('tool',name);
  history.replaceState(null,'',url);
  document.title=name+' · 1AGE Exchange';
 }
});
const tool=new URLSearchParams(location.search).get('tool');
utilities.open(tools.includes(tool)?tool:'Assets');
