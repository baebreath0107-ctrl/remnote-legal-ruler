import React,{useState} from 'react';
import {renderWidget,usePlugin} from '@remnote/plugin-sdk';
import {openRuler} from './activate.mjs';
import './style.css';
function Launcher(){
 const plugin=usePlugin(),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 async function open(backup=false){
   if(busy)return;setBusy(true);setError(false);
   try{if(backup)await plugin.widget.openPopup('ruler_popup');else await openRuler(plugin,true)}
   catch{setError(true)}finally{setBusy(false)}
 }
 return <div className="lr-launcher">
   <button disabled={busy} onClick={()=>open()}>定位尺</button>
   <button disabled={busy} onClick={()=>open(true)} aria-label="開啟備用定位尺">備用</button>
   {error&&<span role="status">無法開啟</span>}
 </div>
}
renderWidget(Launcher);
