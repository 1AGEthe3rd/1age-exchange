export const cashMint='AxeQYaHzza6f8ionp4uTbQsEPw3vQrFQUTSWRTTVUXJS';
const spl='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const options={commitment:'finalized'};
export const networks={
 Devnet:{url:'https://api.devnet.solana.com',genesis:'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',usdc:'4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'},
 Mainnet:{url:'https://solana-rpc.publicnode.com',genesis:'5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',usdc:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'}
};
export function format(raw,dp){
 const value=BigInt(raw),digits=String(value<0n?-value:value).padStart(dp+1,'0');
 return (value<0n?'-':'')+(dp?digits.slice(0,-dp)+'.'+digits.slice(-dp):digits);
}
export function quantity(text,dp){
 if(!/^\d{1,12}(\.\d+)?$/.test(text))throw Error('Enter a positive amount.');
 const [whole,f='']=text.split('.');
 if(f.length>dp)throw Error('Use at most '+dp+' decimal places.');
 const n=BigInt(whole+f.padEnd(dp,'0'));
 if(n<=0n)throw Error('Enter a positive amount.');
 return n;
}
export async function readWallet(network,address,signal){
 const n=networks[network],dev=network==='Devnet';
 if(!n||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address))throw Error('Invalid wallet or network.');
 async function rpc(method,params=[]){
  const r=await fetch(n.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
  if(!r.ok)throw Error(r.status===429?'RPC rate limit. Retry shortly.':'RPC unavailable.');
  const data=await r.json();
  if(data.error||data.id!==1||data.result==null)throw Error('Finalized records unavailable.');
  return data.result;
 }
 if(await rpc('getGenesisHash')!==n.genesis)throw Error('Wrong Solana network.');
 const mints=dev?[n.usdc,cashMint]:[n.usdc];
 const {value}=await rpc('getMultipleAccounts',[mints,{...options,encoding:'jsonParsed'}]);
 mints.forEach((mint,i)=>{
  const account=value[i],p=account?.data?.parsed;
  if(account?.owner!==spl||p?.type!=='mint'||!p.info.isInitialized||p.info.decimals!==(mint===cashMint?2:6))throw Error('Mint verification failed.');
 });
 const [sol,tokens]=await Promise.all([rpc('getBalance',[address,options]),rpc('getTokenAccountsByOwner',[address,dev?{programId:spl}:{mint:n.usdc},{...options,encoding:'jsonParsed'}]).catch(()=>null)]);
 if(!Number.isSafeInteger(sol.value))throw Error('Cannot display exact SOL balance.');
 const balances={SOL:BigInt(sol.value)},other=[],accounts=[];
 if(tokens)balances.USDC=0n;
 if(dev&&tokens)balances['1AC']=0n;
 for(const {account,pubkey} of tokens?.value||[]){
  const info=account.data.parsed.info;
  if(info.owner!==address||account.owner!==spl)throw Error('Token account mismatch.');
  const symbol=info.mint===n.usdc?'USDC':dev&&info.mint===cashMint?'1AC':null;
  if(!symbol){if(info.tokenAmount.amount!=='0')other.push(info);continue;}
  if(info.tokenAmount.decimals!==(symbol==='USDC'?6:2))throw Error('Unexpected precision.');
  if(info.state==='initialized')balances[symbol]+=BigInt(info.tokenAmount.amount);
  else other.push(info);
  if(symbol==='1AC')accounts.push(pubkey);
 }
 async function history(){
  const indexed=new Map();
  for(const key of [address,...accounts]){
   const list=await rpc('getSignaturesForAddress',[key,{...options,limit:8}]);
   for(const record of list)if(record.confirmationStatus==='finalized')indexed.set(record.signature,record);
  }
  return [...indexed.values()].sort((a,b)=>b.slot-a.slot).slice(0,8);
 }
 async function receipt(sig){
  const tx=await rpc('getTransaction',[sig,{...options,encoding:'json',maxSupportedTransactionVersion:0}]);
  if(tx.transaction.signatures[0]!==sig||!tx.meta||!Number.isSafeInteger(tx.meta.fee))throw Error('Receipt unavailable.');
  const delta={};
  for(const [list,sign] of [[tx.meta.preTokenBalances,-1n],[tx.meta.postTokenBalances,1n]]){
   for(const t of list||[]){
    if(t.owner!==address)continue;
    const asset=dev&&t.mint===cashMint?'1AC':t.mint===n.usdc?'USDC':null;
    if(asset)delta[asset]=(delta[asset]||0n)+sign*BigInt(t.uiTokenAmount.amount);
   }
  }
  return {fee:format(tx.meta.fee,9),failed:tx.meta.err!==null,delta};
 }
 return {balances,accounts,other,history,receipt,tokensAvailable:!!tokens};
}
