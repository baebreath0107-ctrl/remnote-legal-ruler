import {build} from 'esbuild';import {JSDOM,VirtualConsole} from 'jsdom';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
await build({entryPoints:['tests/harness.jsx'],bundle:true,outfile:'tests/harness.js',alias:{'@remnote/plugin-sdk':process.cwd()+'/tests/mock-sdk.jsx'},define:{'process.env.NODE_ENV':'"production"'}});
const dom=new JSDOM('<html><body><div id="root"></div></body></html>',{runScripts:'outside-only',url:'https://example.invalid',pretendToBeVisual:true});
const w=dom.window;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn)=>{for(let i=0;i<100;i++){if(fn())return;await wait(20)}throw Error('Timed out')};
w.ResizeObserver=class{constructor(cb){this.cb=cb}observe(){this.cb()}disconnect(){}};
w.HTMLElement.prototype.getBoundingClientRect=function(){return {top:0,bottom:490,left:0,right:44,width:44,height:490,x:0,y:0}};
w.HTMLElement.prototype.setPointerCapture=function(){};
try{
 w.eval(await readFile('tests/harness.js','utf8'));
 await until(()=>w.document.querySelector('[role=slider]'));
 const rail=w.document.querySelector('[role=slider]');
 const pointer=(type,y,touch='mouse')=>{const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientY:y,button:0});Object.defineProperties(e,{pointerId:{value:1},pointerType:{value:touch}});rail.dispatchEvent(e)};
 pointer('pointerdown',250);pointer('pointerup',250);await until(()=>w.jumps.length===1);assert.equal(w.jumps[0].root,'root');
 pointer('pointerdown',10);for(let i=20;i<490;i+=10)pointer('pointermove',i);assert.equal(w.jumps.length,1);pointer('pointerup',489);await until(()=>w.jumps.length===2);assert.equal(w.jumps[1].id,'d');
 rail.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Home',bubbles:true}));await wait(20);rail.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await until(()=>w.jumps.length===3);assert.equal(w.jumps[2].id,'a');
 pointer('pointerdown',10,'touch');pointer('pointermove',480,'touch');assert.equal(w.jumps.length,3);pointer('pointerup',480,'touch');await until(()=>w.jumps.length===4);assert.equal(w.jumps[3].id,'d');
 pointer('pointerdown',100,'touch');pointer('pointercancel',200,'touch');pointer('pointerup',200,'touch');await wait(50);assert.equal(w.jumps.length,4);
 w.mockPlugin.window.getLastFocusedPane=async()=>undefined;w.mockPlugin.window.getFocusedPaneId=async()=>undefined;w.mockPlugin.window.getOpenPaneRemIds=async()=>[w.docId];
 w.docId='root2';await until(()=>w.document.querySelector('.lr-heading')?.textContent==='下一份文件');assert.ok(w.document.querySelector('.lr-track').textContent.includes('249'));
 w.document.querySelector('button[aria-label="關閉定位尺"]').click();await until(()=>w.closed);
 console.log('PASS DOM simulation: click, drag preview + one jump, keyboard, touch drag/cancel, mobile single-document fallback, document switch, close');
}finally{dom.window.close()}
const vc=new VirtualConsole();const errors=[];vc.on('jsdomError',e=>errors.push(String(e)));
const host=new JSDOM('<html><body></body></html>',{runScripts:'outside-only',url:'https://example.invalid/?widgetName=index',pretendToBeVisual:true,virtualConsole:vc});
try{host.window.eval(await readFile('dist/index-sandbox.js','utf8'));await wait(200);assert.deepEqual(errors,[]);console.log('PASS built SDK bundle evaluates in simulated browser (not real host handshake)')}finally{host.window.close()}
