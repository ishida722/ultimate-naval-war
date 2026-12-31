// 公開用ビルドを同じ画面サイズで開き、最初の描画と出撃を測る。
const L=require('./lib.js'), path=require('node:path');
(async()=>{
 const {b,p,errs}=await L.page({viewport:{width:844,height:390}});
 try{
  const {preview}=await import('vite');
  const server=await preview({root:path.join(__dirname,'..'),build:{outDir:'dist/multi'},preview:{port:0},logLevel:'error'});
  try{
   await p.addInitScript(()=>{
    const frame=window.requestAnimationFrame.bind(window);
    const draw=()=>new Promise(resolve=>frame(()=>frame(()=>{
     const gl=document.querySelector('#view').getContext('webgl2');
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
     resolve(performance.now());
    })));
    const observer=new MutationObserver(async()=>{
     if(!document.querySelector('#go') || document.querySelector('#load') || document.querySelector('#menu').hidden)return;
     observer.disconnect();
     const menu=performance.now(), ready=await draw();
     document.querySelector('#go').click();
     const launch=performance.now(),play=await draw();
     window.times={menu,ready,launch:launch-ready,play:play-ready};
    });
    observer.observe(document,{childList:true,subtree:true});
   });
   await p.goto(server.resolvedUrls.local[0],{waitUntil:'commit'});
   await p.waitForFunction(()=>window.times,null,{timeout:180000});
   console.log(await p.evaluate(()=>window.times));
   if(errs.length || await p.locator('#game #hud').isHidden())throw Error('起動失敗 '+errs);
  }finally{server.httpServer.close()}
 }finally{await b.close()}
})();
