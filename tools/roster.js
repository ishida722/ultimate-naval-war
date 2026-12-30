// ゲームのデータから、兵器の一覧 docs/roster.md を作成する。使い方: node tools/roster.js
const L=require('../tests/lib.js'),fs=require('fs'),path=require('path');
(async()=>{const{b,p}=await L.open({viewport:{width:1100,height:620}},{});
const md=await p.evaluate(async()=>{const d=G.data,o=[],J=n=>d.NATS[d.natOf(n)]||'';
 // メニューの見出しと、その下にあるボタンから分類を読み取る
 const sec=[];let h='';for(const e of document.getElementById('opts').children){if(e.tagName==='H2')h=e.textContent;else if(e.classList.contains('pick'))sec.push([h,[...e.querySelectorAll('button')].map(b=>[b.dataset.v,b.textContent])])}
 const kind={ship:d.SHIPS,cv:{...d.CARRIERS,...d.OWN},plane:d.PLANES,tank:d.TANKS,lc:d.LCS},n={};
 const row={ship:(k,s)=>[k,J(k),s.hp??'',s.speed??''],cv:(k,s)=>[k,J(k),s.hp??'',s.speed??''],plane:(k,s)=>[k,J(k),s.hp??'',s.speed??''],tank:(k,s)=>[k,J(k),s.hp??'',s.speed??''],lc:(k,s)=>[k,'',s.hp??'',s.speed??'']};
 for(const[t,l]of sec){const g=Object.keys(kind).find(g=>l.length&&l.every(([v])=>kind[g][v]));if(!g){o.push(`## ${t}`,'',...l.map(([,x])=>'- '+x),'');continue}
  n[g]=(n[g]||0)+l.length;o.push(`## ${t}（${l.length}）`,'','| 名前 | 国 | 耐久力 | 速力 |','| --- | --- | --- | --- |',...l.map(([v])=>'| '+row[g](v,kind[g][v]).join(' | ')+' |'),'')}
 const rules=[];for(const[v,x]of sec.find(([,l])=>l.some(([v])=>v==='escort'))[1]){document.querySelector(`.pick button[data-v="${v}"]`).click();rules.push(`- ${x}（\`${v}\`）: ${document.getElementById('rule').textContent}`)}
 o.push('## 遊び方の説明文','',...rules,'');
 return['# 選択項目と兵器の一覧','','`node tools/roster.js` でゲームのデータから自動で作成したファイルです。直接編集せず、ゲームを更新した後に作成し直してください。','',`船 ${n.ship}、空母 ${n.cv}、航空機 ${n.plane}、車両 ${n.tank}、上陸船 ${n.lc}（自分で設計する船を含み、ロボットは含まない）`,'',...o].join('\n')});
fs.writeFileSync(path.join(__dirname,'../docs/roster.md'),md);console.log(md.split('\n').slice(4,5)[0]);await b.close()})()
