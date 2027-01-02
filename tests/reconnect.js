// 実際のWebRTCデータチャネルを閉じて、再接続後に次の通信が届くか調べる。
exports.watch = page => page.addInitScript(()=>{
  const create=RTCPeerConnection.prototype.createDataChannel;
  window.channels=[];
  RTCPeerConnection.prototype.createDataChannel=function(...args){
    const channel=create.apply(this,args);
    window.channels.push(channel);
    channel.addEventListener('message',()=>channel.received=true);
    return channel;
  };
});
exports.interrupt=async page=>{
  const count=await page.evaluate(()=>{
    window.channels.at(-1).close();
    return window.channels.length;
  });
  await page.waitForFunction(n=>window.channels.length>n&&window.channels.at(-1).received&&!document.querySelector('.connectionNotice'),count,{timeout:40000});
  console.log('reconnected');
};
