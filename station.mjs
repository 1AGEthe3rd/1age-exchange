import {readWallet,format,quantity,cashMint,networks} from './chain.mjs';
export const tools=['Swap','Convert','Trade','Collateral','Assets','Transactions'];
const dp={SOL:9,USDC:6,'1AC':2};
const pairs=['SOL → 1AC','1AC → SOL','USDC → 1AC','1AC → USDC'];
export function station(host,{cash=false,connect,clear,quick=false,onSelect}){
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;font:15px/1.5 system-ui;color:#e2fff7;overflow-wrap:anywhere;text-align:left}
 *{box-sizing:border-box}button,a,select,input{display:inline-block;font:inherit;color:#effffa;background:#091915;border:1px solid #376659;border-radius:12px;padding:10px 12px;min-height:44px;cursor:pointer;max-width:100%;margin:3px;text-decoration:none}
 button[aria-pressed=true],.primary{background:var(--accent,#20dccb);color:black;font-weight:700}button:disabled{opacity:.62;cursor:default}strong,summary{color:var(--accent,#20dccb)}p{margin:9px 0}small{color:#afccc4}h3{font-size:21px;margin:14px 0 6px}section,article{padding:10px 0;border-top:1px solid #214a3c;margin-top:10px}summary{cursor:pointer}nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}nav small{grid-column:1/-1;margin:5px 3px 0}nav button{padding:6px;font-size:13px}input{width:100%}:focus-visible{outline:2px solid white}
 </style><nav aria-label="Exchange options"></nav><div id="bar"></div><div id="account" role="status"></div><section></section><div id="links"></div>`;
 const nav=root.querySelector('nav'),bar=root.querySelector('#bar'),box=root.querySelector('section'),status=root.querySelector('#account'),links=root.querySelector('#links');
 let network='Devnet',wallet=null,view=null,abort,revision=0,page='Assets',pair=pairs[0],amount='',loading=false,message='';
 function el(parent,tag,text){const elem=document.createElement(tag);elem.textContent=text;parent.append(elem);return elem;}
 const note=(p,text)=>el(p,'p',text);
 function link(parent,text,url){const a=el(parent,'a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function button(p,text,fn){const b=el(p,'button',text);b.type='button';b.onclick=fn;return b;}
 function select(p,label,values,initial,change){
  const s=el(p,'select','');s.setAttribute('aria-label',label);
  for(const value of values)s.add(new Option(value,value));
  s.value=initial;s.onchange=()=>change(s.value);return s;
 }
 if(quick){
  const css=el(root,'link','');css.rel='stylesheet';css.href='./tools.css?v=quick1';
  const wallet=el(root,'div','');wallet.id='connection';wallet.append(bar,status);
  root.append(box,nav,wallet);
  document.querySelector('#wallet').append(links);
 }
 const icons=[
  'M3 7h18l-4-4M21 17H3l4 4',
  'M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 3l-2-3m0 5v-5h5',
  'M3 19V5m0 14h18M6 14l5-5 4 3 6-7m-5 0h5v5',
  'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM9 12l2 2 4-5',
  'M3 6h18v14H3zM3 6l13-4v4M21 11h-6v4h6',
  'M3 12a9 9 0 1 0 3-6L3 9M3 4v5h5M12 7v5l3 2'
 ];
 for(const name of tools){
  if(cash && !['Assets','Transactions'].includes(name))continue;
  if(!cash && name==='Swap')el(nav,'small','Market tools');
  if(!cash && name==='Assets')el(nav,'small','Wallet activity');
  const tab=button(nav,name,()=>open(name));
  if(quick){
   const i=tools.indexOf(name);
   tab.style.setProperty('--tone',['#1bfd9c','#69baff','#ff986b','#c5a2ff','#ffda69','#63e7ee'][i]);
   tab.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>');
  }
 }
 if(!cash){
  link(links,'1AGE Cash','https://1age.cash/');
  link(links,'Send','https://1age.cash/?station=send');
  link(links,'Receive','https://1age.cash/?station=receive');
 }
 else link(links,'Exchange','https://1age.exchange/');
 link(links,'Page account','https://1age.page/identity/plus.html?surface=page');
 link(links,'Buy in 1AGE Cash','https://1age.cash/?station=add');
 el(links,'p','1AGE Cash manages your wallet. Real payments are disabled. Internal credits, experimental Devnet 1AC and the separate $1AGE project are distinct.');
 function open(name){page=tools.includes(name)?name:'Assets';render();onSelect?.(page);}
 function render(){
  const rev=++revision;
  for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===page));
  bar.replaceChildren();box.replaceChildren();status.replaceChildren();
  select(bar,'Read network',Object.keys(networks),network,n=>{network=n;load(wallet);});
  if(!wallet){
   button(bar,'Connect Solana',connect).className='primary';
   note(status,quick?'Read-only. Your public address is shared with the selected Solana RPC.':'Read-only. Connecting shares your public address with the selected Solana RPC. No signature requested.');
  }else{
   button(bar,'Refresh',()=>load(wallet)).disabled=loading;
   button(bar,'Clear',clear);
   el(status,'small',wallet);
  }
  if(message)note(status,message);
  if(network==='Devnet')el(status,'strong','Experimental Devnet · Test assets only');
  else el(status,'strong','Mainnet · No verified 1AC mint');
  if(view)for(const [asset,value] of Object.entries(view.balances))note(status,format(value,dp[asset])+' '+asset);
  el(box,'h3',page);
  if(page==='Swap'){
   select(box,'Swap direction',pairs,pair,v=>{pair=v;amount='';render();});
   const [from,to]=pair.split(' → ');
   const input=el(box,'input','');input.inputMode='decimal';input.placeholder='Amount in '+from;input.setAttribute('aria-label',input.placeholder);input.value=amount;input.maxLength=22;
   const feedback=note(box,'');
   input.oninput=()=>{
    amount=input.value.trim();feedback.textContent='';
    if(!amount)return;
    try{const x=quantity(amount,dp[from]);if(view&&from in view.balances&&x>view.balances[from])feedback.textContent='Insufficient available balance.';}
    catch(e){feedback.textContent=e.message;}
   };input.oninput();
   note(box,quick?'Receive '+to+' · Pricing and fees unavailable.':'Receive — '+to+' · Rate, network fee, slippage and price impact unavailable.');
   note(box,quick?(network==='Devnet'?'No verified Devnet liquidity.':'Mainnet 1AC is unavailable.'):network==='Devnet'?'No verified 1AC liquidity pool or executable route.':'No approved Mainnet 1AC. Devnet assets cannot be used here.');
   button(box,'Swap unavailable').disabled=true;
  }else if(page==='Assets'){
   note(box,'Available balances use finalized Solana records. Refresh after wallet activity.');
   if(network==='Devnet')link(box,'1AC mint ↗','https://explorer.solana.com/address/'+cashMint+'?cluster=devnet');
   if(view?.other.length){
    const d=el(box,'details','');el(d,'summary','Other SPL holdings · unverified or restricted');
    for(const t of view.other)note(d,format(t.tokenAmount.amount,t.tokenAmount.decimals)+' · '+t.mint+' · '+t.state);
   }
   note(box,'NFT classification and real-world asset verification are unavailable.');
  }else if(page==='Transactions'){
   if(!view){note(box,'Load a wallet to view finalized activity.');return;}
   const hint=note(box,'Checking finalized records…');
   view.history().then(rows=>{
    if(rev!==revision)return;
    hint.textContent=rows.length?'Latest wallet activity, including active 1AC token accounts.':'No recent finalized activity found.';
    for(const row of rows){
     const a=el(box,'article','');
     el(a,'strong',row.err?'Failed · finalized':'Finalized');
     note(a,row.blockTime?new Date(row.blockTime*1000).toLocaleString():'Slot '+row.slot);
     link(a,row.signature.slice(0,14)+'… ↗','https://explorer.solana.com/tx/'+row.signature+(network==='Devnet'?'?cluster=devnet':''));
     const b=button(a,'Receipt',async()=>{
      b.disabled=true;
      try{
       const r=await view.receipt(row.signature);
       if(rev!==revision)return;
       note(a,'Network fee '+r.fee+' SOL');
       for(const [name,x] of Object.entries(r.delta))note(a,format(x,dp[name])+' '+name);
       el(a,'small',row.signature);
      }catch{b.textContent='Retry receipt';b.disabled=false;}
     });
    }
   }).catch(()=>{hint.textContent='History unavailable. Refresh to retry.';});
  }else if(page==='Convert'){
   note(box,'Mainnet price reference only. No fiat provider or settlement is enabled.');
   const asset=select(box,'Reference asset',['SOL','USDC'],'SOL',()=>{output.textContent='';});
   const input=el(box,'input','');input.inputMode='decimal';input.placeholder='Amount';input.setAttribute('aria-label','Conversion amount');
   const output=note(box,'');
   input.oninput=()=>{output.textContent='';};
   button(box,'Estimate USD',async()=>{
    const name=asset.value,v=input.value.trim();
    try{
     const scale=dp[name],units=quantity(v,scale);
     const r=await fetch('https://api.coinbase.com/v2/prices/'+name+'-USD/spot',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)});
     const {data}=await r.json();
     if(!r.ok||data.base!==name||data.currency!=='USD')throw Error();
     const cents=units*quantity(data.amount,12)*100n/(10n**BigInt(scale+12));
     if(name===asset.value&&v===input.value.trim())output.textContent='≈ $'+format(cents,2)+' USD · Coinbase spot · excludes fees';
    }catch{output.textContent='Check the amount or retry the price feed.';}
   });
  }else if(page==='Trade'){
   note(box,'No approved trading venue is connected. Review available pairs under Swap.');
   button(box,'View swap pairs',()=>open('Swap'));
  }else note(box,'No approved digital collateral, valuation feed or lending provider. Borrowing, repayment and release are disabled.');
 }
 async function load(address){
  abort?.abort();const controller=new AbortController();abort=controller;
  wallet=address;view=null;loading=!!address;message=loading?'Verifying finalized balances…':'';
  render();if(!address)return;
  try{
   const data=await readWallet(network,address,controller.signal);
   if(abort!==controller)return;
   view=data;message=data.tokensAvailable?'Finalized balances':'SOL only. Token balances and token account history unavailable. Retry later.';
  }catch{if(abort!==controller)return;message='Balance unavailable. Check the network and retry.';}
  finally{if(abort===controller){loading=false;render();}}
 }
 function fail(text){message=text;render();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wallet)load(wallet);});
 render();
 return {load,open,fail};
}
