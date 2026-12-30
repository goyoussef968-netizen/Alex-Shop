/* Alex Shop — New Year temporary theme. Self-removes after 2 Jan 2027 (Cairo). */
(function(){
  try{
    if(Date.now() > Date.UTC(2027,0,2,22,0,0)) return; /* 3 Jan 2027 00:00 Cairo */
    var garland=document.createElement('div');garland.className='ny-garland';garland.setAttribute('aria-hidden','true');
    for(var i=0;i<28;i++)garland.appendChild(document.createElement('i'));
    document.body.appendChild(garland);
    var banner=document.createElement('section');banner.className='ny-banner';
    banner.innerHTML='<h2>كل سنة وانتوا طيبين 🎆</h2><p>جهّز احتياجات ليلة رأس السنة من Alex Shop وانت في البيت — اطلب كضيف وادفع كاش أو إنستاباي، وبعد طلبك كارت خدش يكسبك كود خصم 🎁</p><span class="ny-year">2027</span>';
    var header=document.querySelector('header');
    if(header&&header.parentNode)header.parentNode.insertBefore(banner,header.nextSibling);
    else document.body.insertBefore(banner,document.body.firstChild);
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var c=document.createElement('canvas');c.id='nyCanvas';c.setAttribute('aria-hidden','true');
    document.body.appendChild(c);
    var x=c.getContext('2d'),W,H,flakes=[];
    function size(){W=c.width=innerWidth;H=c.height=innerHeight;}
    size();addEventListener('resize',size);
    var colors=['255,215,94','255,255,255','255,160,190','150,210,255'];
    for(var j=0;j<70;j++)flakes.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1+Math.random()*2.2,s:.35+Math.random()*.9,ph:Math.random()*6.28,col:colors[j%4]});
    var bursts=[];
    function burst(){bursts.push({x:innerWidth*(.15+Math.random()*.7),y:innerHeight*(.08+Math.random()*.3),t:0,col:colors[Math.floor(Math.random()*4)]});}
    burst();setInterval(burst,2600);
    (function tick(){
      x.clearRect(0,0,W,H);
      flakes.forEach(function(f){
        f.y+=f.s;f.ph+=.01;f.x+=Math.sin(f.ph)*.4;
        if(f.y>H+4){f.y=-4;f.x=Math.random()*W;}
        x.beginPath();x.arc(f.x,f.y,f.r,0,6.29);
        x.fillStyle='rgba('+f.col+',.85)';x.fill();
      });
      bursts=bursts.filter(function(b){return b.t<46;});
      bursts.forEach(function(b){
        b.t++;
        for(var k=0;k<26;k++){
          var a=k/26*6.283,d=b.t*2.6;
          x.beginPath();x.arc(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d+b.t*b.t*.03,1.7,0,6.29);
          x.fillStyle='rgba('+b.col+','+(1-b.t/46)+')';x.fill();
        }
      });
      requestAnimationFrame(tick);
    })();
  }catch(e){}
})();
