/* Cookie session client (VULN-05 stage 1).
   When the Worker has issued an HttpOnly session cookie the page keeps working
   without a readable token: session RPCs are rerouted to /api/rpc/<fn> and the
   Worker adds the token server-side. When no cookie session exists nothing
   changes: the old localStorage-token path runs exactly as before. */
(function(){
  var KEY='alexshop_sess';
  function cookieMode(){try{return localStorage.getItem(KEY)==='cookie'}catch(e){return false}}
  function save(phone,name){try{localStorage.setItem(KEY,'cookie');localStorage.removeItem('alexshop_token');if(phone)localStorage.setItem('alexshop_phone',phone);if(name)localStorage.setItem('alexshop_name',name)}catch(e){}}
  function clear(){try{localStorage.removeItem(KEY)}catch(e){}}
  function logout(){
    clear();
    try{return fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})}).catch(function(){})}catch(e){}
  }
  window.cookieMode=cookieMode;
  window.cookieSessionSave=save;
  window.cookieSessionClear=clear;
  window.cookieLogout=logout;
  if(window.__rpcShim)return;
  window.__rpcShim=1;
  var of=window.fetch.bind(window);
  window.fetch=function(url,opts){
    try{
      if(cookieMode()&&typeof url==='string'&&url.indexOf('/rest/v1/rpc/')>-1&&opts&&typeof opts.body==='string'){
        var b=JSON.parse(opts.body);
        if(b&&b.p_token==='cookie'){
          delete b.p_token;
          var fn=url.split('/rest/v1/rpc/')[1].split('?')[0];
          return of('/api/rpc/'+encodeURIComponent(fn),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
        }
      }
    }catch(e){}
    return of(url,opts);
  };
})();
