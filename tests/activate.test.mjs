import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activate,touchDevice,openRuler} from '../src/activate.mjs';
const locations=Object.fromEntries(['FloatingWidget','RightSidebar','Popup','DocumentBelowTitle'].map(x=>[x,x]));
function mock(os,failFloat=false){
 const calls=[];
 return {calls,app:{getOperatingSystem:async()=>os,registerWidget:async(...a)=>calls.push(['widget',...a]),registerCommand:async(a)=>calls.push(['command',a]),registerMenuItem:async(a)=>calls.push(['menu',a])},window:{openFloatingWidget:async(...a)=>{calls.push(['float',...a]);if(failFloat)throw Error('unsupported')},openWidgetInRightSidebar:async()=>{}},widget:{openPopup:async(...a)=>calls.push(['popup',...a])}}
}
test('iPad app registers touch launcher and no sidebar dependency',async()=>{
 const p=mock('ios');await activate(p,locations,'DocumentMenu',{});
 assert.ok(p.calls.some(c=>c[1]==='ruler_launcher'));assert.ok(!p.calls.some(c=>c[1]==='ruler_sidebar'));
 const floating=p.calls.find(c=>c[1]==='ruler_floating');assert.equal(floating[3].dimensions.width,56);assert.equal(floating[3].dimensions.height,420);
 await p.calls.find(c=>c[0]==='command'&&c[1].id==='legal-ruler-float')[1].action();
 assert.deepEqual(p.calls.at(-1),['float','ruler_floating',{right:8,top:64},undefined,false]);
});
test('iPad web detection and desktop behavior',async()=>{
 assert.equal(touchDevice('mac',{platform:'MacIntel',maxTouchPoints:5}),true);
 const p=mock('mac');await activate(p,locations,'DocumentMenu',{platform:'MacIntel',maxTouchPoints:0});
 assert.ok(p.calls.some(c=>c[1]==='ruler_sidebar'));assert.ok(!p.calls.some(c=>c[1]==='ruler_launcher'));
});
test('rejected floating call falls back to popup and explicit backup exists',async()=>{
 const p=mock('ios',true);await activate(p,locations,'DocumentMenu',{});
 await openRuler(p,true);assert.deepEqual(p.calls.at(-1),['popup','ruler_popup']);
 await p.calls.find(c=>c[0]==='command'&&c[1].id==='legal-ruler-popup')[1].action();assert.deepEqual(p.calls.at(-1),['popup','ruler_popup']);
});
