export function touchDevice(os, nav = globalThis.navigator) {
  return os === 'ios' || os === 'android' ||
    /iPad|iPhone|Android/i.test(nav?.userAgent || '') ||
    (/Mac/i.test(nav?.platform || nav?.userAgent || '') && (nav?.maxTouchPoints || 0) > 1);
}
export async function openRuler(plugin, mobile) {
  try {
    await plugin.window.openFloatingWidget('ruler_floating', {right:8,top:mobile?64:100}, undefined, false);
  } catch {
    await plugin.widget.openPopup('ruler_popup');
  }
}
export async function activate(plugin, locations, documentMenu, nav) {
  let os;
  try{os=await plugin.app.getOperatingSystem()}catch{}
  const mobile=touchDevice(os, nav);
  await plugin.app.registerWidget('ruler_floating', locations.FloatingWidget, {
    dimensions:{width:mobile?56:44,height:mobile?420:560}
  });
  await plugin.app.registerWidget('ruler_popup', locations.Popup, {dimensions:{width:116,height:420}});
  const open=()=>openRuler(plugin,mobile);
  await plugin.app.registerCommand({
    id:'legal-ruler-float',name:'開啟窄版浮動定位尺',keywords:'定位尺 法條 目錄 法律 ruler',description:'開啟可點按及拖曳的定位尺',
    action:open
  });
  await plugin.app.registerCommand({
    id:'legal-ruler-popup',name:'開啟備用定位尺',keywords:'定位尺 法條 目錄 法律 ruler',description:'當浮動尺無法顯示時使用彈出式定位尺',
    action:()=>plugin.widget.openPopup('ruler_popup')
  });
  // Menu and the small touch launcher are independent entry points.
  // Failure of a host-specific optional location must not block the other methods.
  try{await plugin.app.registerMenuItem({id:'legal-ruler-menu',name:'法律筆記定位尺',location:documentMenu,action:open})}catch{}
  if(mobile) {
    try{await plugin.app.registerWidget('ruler_launcher', locations.DocumentBelowTitle, {dimensions:{width:'auto',height:44}})}catch{}
  } else {
    try{
      await plugin.app.registerWidget('ruler_sidebar', locations.RightSidebar, {dimensions:{width:44,height:560},widgetTabTitle:'定位尺',dontOpenByDefaultInTabLocation:true});
      await plugin.app.registerCommand({
        id:'legal-ruler-open',name:'開啟法律筆記定位尺',keywords:'定位尺 法條 目錄 法律 ruler',description:'在右側打開唯讀文件定位尺',
        action:async()=>{await plugin.window.openWidgetInRightSidebar('ruler_sidebar')}
      });
    }catch{}
  }
}
