import {build} from 'esbuild';import {writeFile} from 'node:fs/promises';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');import assert from 'node:assert/strict';
await build({entryPoints:['tests/harness.jsx'],bundle:true,outfile:'tests/harness.js',alias:{'@remnote/plugin-sdk':process.cwd()+'/tests/mock-sdk.jsx'},define:{'process.env.NODE_ENV':'"production"'}});
await writeFile('tests/harness.html','<html><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/tests/harness.css"></head><body><div id="root"></div><script src="/tests/harness.js"></script></body></html>');
const server=createServer(async(req,res)=>{try{const name=req.url.split('?')[0];const b=await readFile('.'+name);res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(b)}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:96,height:600},colorScheme:'dark'});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url+'/tests/harness.html');const rail=page.getByRole('slider');await rail.waitFor();
 const rect=await rail.boundingBox();assert.ok(rect.width<=44&&rect.height>300);
 await page.mouse.click(rect.x+20,rect.y+rect.height*.50);await page.waitForFunction(()=>window.jumps.length===1);assert.equal(await page.evaluate(()=>window.jumps[0].root),'root');
 await page.mouse.move(rect.x+20,rect.y+10);await page.mouse.down();await page.mouse.move(rect.x+20,rect.y+rect.height-2,{steps:20});assert.equal(await page.evaluate(()=>window.jumps.length),1);await page.mouse.up();await page.waitForFunction(()=>window.jumps.length===2);assert.equal(await page.evaluate(()=>window.jumps[1].id),'d');
 await rail.focus();await page.keyboard.press('Home');await page.keyboard.press('Enter');await page.waitForFunction(()=>window.jumps.length===3);assert.equal(await page.evaluate(()=>window.jumps[2].id),'a');
 await page.screenshot({path:'tests/widget-preview.png'});
 await page.evaluate(()=>window.docId='root2');await page.waitForFunction(()=>document.querySelector('.lr-heading')?.textContent==='下一份文件');await page.getByText('249',{exact:true}).waitFor();
 await page.getByRole('button',{name:'關閉定位尺'}).click();await page.waitForFunction(()=>window.closed);assert.deepEqual(errors,[]);
 console.log('PASS UI: narrow width, click, drag preview + one jump, keyboard, pane switch, close; no page errors');
 // Actual built bundle should execute in a simulated host without syntax/module failures.
 const host=await browser.newPage();const runtimeErrors=[];host.on('pageerror',e=>runtimeErrors.push(String(e)));
 await host.goto(url+'/dist/index.html?widgetName=index');await host.waitForTimeout(500);assert.deepEqual(runtimeErrors,[]);console.log('PASS actual SDK index bundle loads (no real RemNote host handshake tested)');
}finally{await browser?.close();server.close();}
