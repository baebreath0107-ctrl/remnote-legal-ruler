import test from 'node:test';import assert from 'node:assert/strict';
import {plainText,marker,orderedTree,makeIndex,atFraction,chooseTicks} from '../src/model.mjs';
const rem=(id,text,children=[])=>({_id:id,text:[text],children});
test('Chinese legal notation and headings',()=>{
  for(const [s,w] of [['§184','184'],['§ 1059-1','1059-1'],['民法第184條','184'],['第1059條之1','1059-1'],['§ １００－２','100-2']])assert.equal(marker(s)?.short,w,s);
  assert.equal(marker('第一編 總則').kind,'chapter');assert.equal(marker('抗辯權','H2').kind,'heading');assert.equal(marker('普通文字'),null)
});
test('rich text preserves formatted content',()=>assert.equal(plainText(['§',{i:'m',text:' 184'},' 侵權行為']), '§ 184 侵權行為'));
test('tree pre-order, excludes unrelated or duplicate',()=>{const root=rem('root','民法',['a','b','a']),a=rem('a','甲',['c']),b=rem('b','乙'),c=rem('c','丙',['root']);const o=orderedTree(root,[b,c,a,rem('outside','範圍外')]);assert.deepEqual(o.map(x=>x.rem._id),['a','c','b']);assert.deepEqual(o.map(x=>x.depth),[0,1,0])});
test('every document fraction navigates even without headings',()=>{const root=rem('r','Test',['a','b','c']);const o=orderedTree(root,[rem('a','第一段'),rem('b','第二段'.repeat(100)),rem('c','第三段')]);const i=makeIndex(root,o);assert.equal(atFraction(i.nodes,0).id,'a');assert.equal(atFraction(i.nodes,0.5).id,'b');assert.equal(atFraction(i.nodes,1).id,'c');assert.equal(atFraction([],0.5),null);assert.ok(i.nodes[1].weight>i.nodes[0].weight)});
test('tick labels avoid overlaps',()=>{const list=Array.from({length:500},(_,i)=>({p:i/500,marker:{priority:2}}));const t=chooseTicks(list,500);const y=n=>Math.max(7,Math.min(493,n.p*500));assert.ok(t.length<35);for(let i=1;i<t.length;i++)assert.ok(y(t[i])-y(t[i-1])>=15)});
