// 参加の最初の応答だけを止め、同じ部屋に再接続できることを確認する。
exports.stallFirstAnswer=page=>page.addInitScript(()=>{
  const rtc=RTCPeerConnection.prototype;
  const accept=rtc.setRemoteDescription;
  window.answers=0;
  rtc.setRemoteDescription=function(sdp,...args){
    if(sdp?.type==='answer' && ++window.answers===1) return new Promise(()=>{});
    return accept.call(this,sdp,...args);
  };
});
exports.wrongRoom=async page=>{
  await page.fill('#code','00000000');
  await page.click('#join');
  await page.waitForFunction(()=>document.querySelector('#connection')?.textContent.includes('見つかりません')&&!document.querySelector('#join').disabled);
  console.log('wrong code editable');
};
