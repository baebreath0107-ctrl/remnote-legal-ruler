import React,{useState,useEffect,useRef,useMemo} from 'react';
import {usePlugin} from '@remnote/plugin-sdk';
import {plainText,orderedTree,makeIndex,atFraction,chooseTicks} from './model.mjs';
import './style.css';
const empty={rootId:null,title:'',nodes:[],total:0};
async function attempt(fn){try{return await fn()}catch{return undefined}}
export async function activeDocument(plugin){
  const w=plugin.window;
  let pane=await attempt(()=>w.getLastFocusedPane())||await attempt(()=>w.getFocusedPaneId());
  let root=pane?await attempt(()=>w.getOpenPaneRemId(pane)):undefined;
  if(!root){
    const panes=await attempt(()=>w.getOpenPaneIds());
    if(panes?.length===1){pane=panes[0];root=await attempt(()=>w.getOpenPaneRemId(pane))}
  }
  if(!root){
    const roots=await attempt(()=>w.getOpenPaneRemIds());
    if(roots?.length===1){root=roots[0];pane=null}
  }
  return {pane,root}
}
export function Ruler({floating=false,popup=false,pluginOverride}) {
  // Test harness passes a mock through the same widget component.
  const nativePlugin=usePlugin(), plugin=pluginOverride||nativePlugin;
  const [index,setIndex]=useState(empty),[state,setState]=useState('讀取中…'),[focus,setFocus]=useState(null),[last,setLast]=useState(null),[preview,setPreview]=useState(null),[dragging,setDragging]=useState(false),[height,setHeight]=useState(480),[refresh,setRefresh]=useState(0),[navError,setNavError]=useState('');
  const track=useRef(null),pointer=useRef(null),busy=useRef(false),lastPane=useRef(null),loadEpoch=useRef(0);
  useEffect(()=>{
    let cancelled=false, running=false, rootId=null, paneId=null;
    async function poll(){
      if(cancelled||running||busy.current)return;running=true;
      try {
        const {pane:p,root:r}=await activeDocument(plugin);
        const f=await attempt(()=>plugin.focus.getFocusedRem());
        if(cancelled)return;
        setFocus(f?._id||null);
        if(!r){
          rootId=null;setIndex(empty);setState('請先開啟一份筆記');return;
        }
        if(r===rootId&&p===paneId)return;
        rootId=r;paneId=p;lastPane.current=p;const epoch=++loadEpoch.current;
        setIndex(empty);setLast(null);setPreview(null);setState('讀取中…');setNavError('');
        const root=await plugin.rem.findOne(r);
        if(!root)throw Error('無法取得目前文件');
        const descendants=await root.getDescendants();
        if(cancelled||epoch!==loadEpoch.current)return;
        const ordered=orderedTree(root,descendants);
        const headings=new Map();
        // Render fast from data first; actual SDK heading metadata is added in the background.
        setIndex(makeIndex(root,ordered,headings));
        setState(ordered.length?'':'文件沒有可定位的子項目');
        const candidates=ordered.filter(x=>{const t=plainText(x.rem.text);return t.length>0&&t.length<=100}).slice(0,800);
        void (async()=>{for(let i=0;i<candidates.length;i+=16){
          if(cancelled||epoch!==loadEpoch.current)return;
          await Promise.all(candidates.slice(i,i+16).map(async ({rem})=>{try{const h=await rem.getFontSize();if(h)headings.set(rem._id,h)}catch{}}));
          if(cancelled||epoch!==loadEpoch.current)return;
          if(i%128===0||i+16>=candidates.length)setIndex(makeIndex(root,ordered,headings));
        }})().catch(()=>{});
      }catch(e){if(!cancelled){setState('讀取失敗，請按 ↻ 重試');rootId=null;}}
      finally{running=false;}
    }
    poll();const timer=setInterval(poll,1200);
    return()=>{cancelled=true;clearInterval(timer);++loadEpoch.current};
  },[plugin,refresh]);
  useEffect(()=>{
    if(!track.current)return;const el=track.current;
    const update=()=>setHeight(Math.max(60,el.getBoundingClientRect().height));
    update();if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)}const o=new ResizeObserver(update);o.observe(el);return()=>o.disconnect();
  },[index.rootId]);
  const nodes=index.nodes;
  const nodeById=useMemo(()=>new Map(nodes.map(n=>[n.id,n])),[nodes]);
  const current=nodeById.get(focus)||nodeById.get(last)||null;
  const shown=preview||current;
  const ticks=useMemo(()=>chooseTicks(nodes,height),[nodes,height]);
  function nearest(e){const rect=track.current.getBoundingClientRect();return atFraction(nodes,(e.clientY-rect.top)/Math.max(1,rect.height))}
  async function jump(n){
    if(!n||busy.current||!index.rootId)return;
    busy.current=true;setNavError('');
    try{
      const pane=lastPane.current;
      const active=await activeDocument(plugin);
      if(active.root!==index.rootId||(pane&&active.pane&&pane!==active.pane))throw Error('文件已切換，請重新整理');
      const rem=await plugin.rem.findOne(n.id);if(!rem)throw Error('目標已不存在');
      if(pane)await attempt(()=>plugin.window.setFocusedPaneId(pane));
      // In-context navigation, with the document as portal context; no content writes.
      await rem.openRemInContext(index.rootId);
      setLast(n.id);if(popup)await attempt(()=>plugin.widget.closePopup(false));
    }catch(e){setNavError(e?.message||'定位失敗，請重試')}
    finally{busy.current=false;}
  }
  function key(e){
    if(!nodes.length)return;
    const i=Math.max(0,nodes.findIndex(n=>n.id===shown?.id));
    const next={ArrowUp:i-1,ArrowDown:i+1,PageUp:i-10,PageDown:i+10,Home:0,End:nodes.length-1}[e.key];
    if(next!==undefined){e.preventDefault();setPreview(nodes[Math.max(0,Math.min(nodes.length-1,next))]);}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();jump(shown||nodes[0]);setPreview(null);}
  }
  async function close(){
    try{if(popup){await plugin.widget.closePopup();return}const c=await plugin.widget.getWidgetContext();if(c.floatingWidgetId)await plugin.window.closeFloatingWidget(c.floatingWidgetId)}catch{}
  }
  return <main className={'lr '+(popup?'popup':floating?'floating':'sidebar')}>
    <div className="lr-top">
      <button title="重新讀取目前文件" aria-label="重新讀取目前文件" onClick={()=>{if(!busy.current)setRefresh(x=>x+1)}}>↻</button>
      {(floating||popup)&&<button title="關閉定位尺" aria-label="關閉定位尺" onClick={close}>×</button>}
    </div>
    <div className="lr-heading" title={index.title||state}>{index.title||state}</div>
    {nodes.length>0?<div className="lr-main">
      <div className="lr-track" ref={track} tabIndex={0} role="slider" title={shown?.text||'點按或拖曳，放開跳轉'} aria-label="文件定位尺，方向鍵預覽，Enter 跳轉" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((shown?.p||0)*100)} aria-valuetext={shown?.text||'尚未定位'}
        onKeyDown={key} onBlur={()=>{if(!dragging)setPreview(null)}}
        onPointerDown={e=>{if(pointer.current!==null||(e.button!==0&&e.pointerType==='mouse'))return;pointer.current=e.pointerId;setDragging(true);try{e.currentTarget.setPointerCapture(e.pointerId)}catch{};setPreview(nearest(e));e.preventDefault()}}
        onPointerMove={e=>{if(pointer.current===e.pointerId||e.pointerType==='mouse')setPreview(nearest(e))}}
        onPointerLeave={()=>{if(pointer.current==null)setPreview(null)}}
        onPointerUp={e=>{if(pointer.current!==e.pointerId)return;const n=nearest(e);pointer.current=null;setDragging(false);setPreview(null);jump(n)}}
        onPointerCancel={()=>{pointer.current=null;setDragging(false);setPreview(null)}}
        onLostPointerCapture={()=>{pointer.current=null;setDragging(false);setPreview(null)}}>
        <div className="lr-line"/>
        {ticks.map(n=><div key={n.id} className={'lr-tick '+n.marker.kind} style={{top:Math.max(7,Math.min(height-7,n.p*height))+'px'}} title={n.text}>
          <span>{n.marker.short}</span><i/>
        </div>)}
        {current&&<div className="lr-current" style={{top:Math.max(6,Math.min(height-6,current.p*height))+'px'}} title={'最近焦點／跳轉：'+current.text}/>}
        {preview&&<div className="lr-preview" style={{top:Math.max(2,Math.min(height-2,preview.p*height))+'px'}} title={preview.text}/>}
      </div>
      <div className="lr-info" role="status" title={navError||shown?.text||'閱讀位置為估算；高亮是最近焦點或跳轉'}>
        <span className="lr-percent">{shown?Math.round(shown.p*100)+'%':'—'}</span>
        <span className="lr-label">{navError?'定位失敗':shown?(shown.marker?.short||shown.text):'點按定位'}</span>
      </div>
    </div>:<div className="lr-empty" role="status">{state}</div>}
  </main>
}
