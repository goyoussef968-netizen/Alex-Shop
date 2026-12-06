let _aiBusy=false;let _aiHist=[];
function aiOpen(){document.getElementById('aiSheet').classList.add('open');setTimeout(()=>{const i=document.getElementById('aiIn');if(i)i.focus()},150)}
function aiClose(){document.getElementById('aiSheet').classList.remove('open')}
function aiAsk(t){document.getElementById('aiIn').value=t;aiSend()}
function aiBubble(cls,html){const m=document.getElementById('aiMsgs');const d=document.createElement('div');d.className='aib '+cls;d.innerHTML=html;m.appendChild(d);m.scrollTop=m.scrollHeight;return d}
async function aiSend(){
 if(_aiBusy)return;const inp=document.getElementById('aiIn');const q=(inp.value||'').trim();if(q.length<2)return;
 inp.value='';aiBubble('u',esc(q));_aiBusy=true;document.getElementById('aiBtn').disabled=true;
 const w=aiBubble('a','...');
 try{
  const r=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q,history:_aiHist.slice(-6),token:getToken()||null})});
  const d=await r.json().catch(()=>null);
  _aiHist.push({r:'u',t:q});if(d&&d.ok&&d.reply)_aiHist.push({r:'b',t:String(d.reply).slice(0,240)});if(_aiHist.length>12)_aiHist=_aiHist.slice(-12);
  if(r.status===429){w.textContent='استنى شوية وجرّب تاني.';}
  else if(!d||!d.ok){w.textContent='المساعد مش متاح دلوقتي. تقدر تدوّر من البحث.';}
  else{
   const real=(d.items||[]).map(i=>({i,p:findProd(i.pid)})).filter(x=>x.p&&!x.p.oos);
   w.innerHTML=esc(d.reply)+real.map(({i,p})=>`<div class="aicard"><div><div class="n" data-c="aiOpenProduct" data-a1="${p.storeId}/${String(i.pid).split('/')[1]}">${esc(p.name)}</div><div class="m">${esc(p.unit||'')} · ${esc(p.storeName)}</div></div><div style="text-align:end"><div class="p">${fmtM(p.price)} ج</div><button class="addbtn" style="padding:4px 12px;min-height:34px" data-c="aiAdd" data-a1="${p.storeId}/${String(i.pid).split('/')[1]}">ضيف</button></div></div>`).join('');
  }
 }catch(e){w.textContent='المساعد مش متاح دلوقتي. جرّب تاني بعد شوية.'}
 _aiBusy=false;document.getElementById('aiBtn').disabled=false;
 const m=document.getElementById('aiMsgs');m.scrollTop=m.scrollHeight;
}
