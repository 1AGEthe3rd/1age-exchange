import test from 'node:test';
import assert from 'node:assert/strict';
import {format,quantity,networks} from './chain.mjs';
import {createWalletView} from './wallets.mjs';
test('exact two-decimal balance and validation',()=>{
 assert.equal(format(100000n,2),'1000.00');
 assert.equal(quantity('0.01',2),1n);
 for(const input of ['-1','1.001','0','2e2',''])assert.throws(()=>quantity(input,2));
 assert.notEqual(networks.Devnet.usdc,networks.Mainnet.usdc);
});
test('wallet cancellation cannot retain account',async()=>{
 const w=createWalletView({solana:{connect(){throw {code:4001};}}});
 await assert.rejects(w.connect('solana'),/declined/);
 assert.equal(w.current(),null);
});
test('discard stale provider connection after clearing',async()=>{
 let finish;
 const w=createWalletView({solana:{connect:()=>new Promise(done=>finish=done)}});
 const task=w.connect('solana');w.clear();finish({});await task;
 assert.equal(w.current(),null);
});
