import {build} from 'esbuild';
import {mkdir,copyFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const name of ['index','ruler_sidebar','ruler_floating','ruler_popup','ruler_launcher']){
  for(const sandbox of [true,false]){
    const suffix=sandbox?'-sandbox':'';
    await build({entryPoints:['src/'+name+'.jsx'],bundle:true,format:'iife',target:'es2020',minify:true,outfile:'dist/'+name+suffix+'.js',define:{'process.env.NODE_ENV':'"production"'},banner:sandbox?{}:{js:'const IMPORT_META=import.meta;'},legalComments:'eof'});
  }
}
await writeFile('dist/App.css','/* Widget styles are loaded by index.html. */\n');
await copyFile('manifest.json','dist/manifest.json');
await copyFile('README.md','dist/README.md');
await writeFile('dist/index.html',`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script>
const name=new URLSearchParams(location.search).get('widgetName');
if(['index','ruler_sidebar','ruler_floating','ruler_popup','ruler_launcher'].includes(name)){
const link=document.createElement('link');link.rel='stylesheet';link.href=name+'-sandbox.css';if(name!=='index')document.head.append(link);
const s=document.createElement('script');s.type='module';s.src=name+'-sandbox.js';document.body.append(s);
}else{document.body.textContent='定位尺：無效的元件名稱';}
</script></body></html>`);
