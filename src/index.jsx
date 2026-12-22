import { declareIndexPlugin, WidgetLocation } from '@remnote/plugin-sdk';
async function onActivate(plugin) {
  await plugin.app.registerWidget('ruler_sidebar', WidgetLocation.RightSidebar, {
    dimensions:{width:44,height:560},widgetTabTitle:'定位尺',dontOpenByDefaultInTabLocation:true
  });
  await plugin.app.registerWidget('ruler_floating', WidgetLocation.FloatingWidget, {
    dimensions:{width:44,height:560}
  });
  await plugin.app.registerCommand({
    id:'legal-ruler-open',name:'開啟法律筆記定位尺',keywords:'定位尺 法條 目錄 法律 ruler',description:'在右側打開唯讀文件定位尺',
    action:async()=>{await plugin.window.openWidgetInRightSidebar('ruler_sidebar')}
  });
  await plugin.app.registerCommand({
    id:'legal-ruler-float',name:'開啟窄版浮動定位尺',keywords:'定位尺 浮動 法條 ruler',description:'在右側開啟獨立小型定位尺（實驗）',
    action:async()=>{await plugin.window.openFloatingWidget('ruler_floating',{right:12,top:100},undefined,false)}
  });
}
async function onDeactivate(){}
declareIndexPlugin(onActivate,onDeactivate);
