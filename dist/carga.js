'use strict';

{
  const loader=document.querySelector('#mapLoader');
  const message=document.querySelector('#mapLoadStatus');
  const retry=document.querySelector('#mapReload');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const start=performance.now();
  let ready=false;

  function showRetry(){
    if(ready)return;
    message.textContent='El mapa no ha podido abrirse todavía.';
    retry.hidden=false;
  }

  const timeout=setTimeout(showRetry,18000);
  retry.addEventListener('click',()=>location.reload());
  window.addEventListener('error',event=>{
    if(event.target instanceof HTMLScriptElement || event instanceof ErrorEvent)showRetry();
  },true);

  window.addEventListener('tajin:map-ready',()=>{
    ready=true;
    clearTimeout(timeout);
    const introTime=reducedMotion.matches?0:850;
    setTimeout(()=>{
      loader.classList.add('map-ready');
      message.textContent='Mapa listo';
      retry.hidden=true;
      setTimeout(()=>{
        loader.hidden=true;
        document.querySelector('.app').inert=false;
      },reducedMotion.matches?0:220);
    },Math.max(0,introTime-(performance.now()-start)));
  },{once:true});
}
