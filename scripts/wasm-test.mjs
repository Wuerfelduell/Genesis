import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const bytes=readFileSync("target/wasm32-unknown-unknown/release/genesis.wasm");
const {instance,module}=await WebAssembly.instantiate(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const k=instance.exports, enc=new TextEncoder(),dec=new TextDecoder();
function invoke(data,raw=false){
 const binary=data instanceof Uint8Array;
 const input=binary?data:enc.encode(JSON.stringify(data));
 const ptr=k.reserve(input.length);
 new Uint8Array(k.memory.buffer,ptr,input.length).set(input);
 const code=k.execute(binary?1:0);
 const out=new Uint8Array(k.memory.buffer,k.result_ptr(),k.result_size());
 if(code)throw new Error(dec.decode(out));
 return raw?out.slice():JSON.parse(dec.decode(out));
}
const initial=invoke({op:"init",config:{seed:"42"}});
assert.equal(initial.summary.alive,100);
assert.equal(invoke({op:"raster"},true).length,512*512*8);
const end=()=>invoke({op:"export",format:"json"});
const proof=[];
function step(n){
 while(n>0){const count=Math.min(64,n);invoke({op:"step",n:count});n-=count}
 const s=end();proof.push([s.summary.tick,s.summary.alive,s.state_hash]);
}
step(0);step(1);step(23);
// Independently recorded native checkpoints of E01, model genesis-0.1.0.
assert.equal(end().state_hash,"7219e4a2626b8fdab4b5372c69863975557615dde50a7a145b7e9120f00b5f9a");
const checkpoint=invoke({op:"pack"},true);
step(64);step(80);
const before=end().state_hash;
assert.equal(before,"ea50f92a12c009344540f4829a192590ebebde4df2a9645cfee90745b334c32b");
invoke(checkpoint);step(144);
assert.equal(before,end().state_hash);
checkpoint[68]^=1;assert.throws(()=>invoke(checkpoint));
assert.throws(()=>invoke({op:"init",config:{size:2}}));
console.log(proof);
