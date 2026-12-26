(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),effects=new Set();
  const canMove=()=>!reduced.matches&&!document.hidden&&document.body.dataset.motion!=='paused';
  function animate(node,frames,options){if(!canMove())return;const effect=node.animate(frames,options);effects.add(effect);effect.finished.then(()=>effects.delete(effect),()=>effects.delete(effect));return effect;}
  function stop(){if(!canMove()){effects.forEach(effect=>effect.cancel());effects.clear();}}
  new MutationObserver(stop).observe(document.body,{attributes:true,attributeFilter:['data-motion']});
  reduced.addEventListener('change',stop);document.addEventListener('visibilitychange',stop);
  const lines=[...document.querySelectorAll('.hero h1>span')];
  lines.forEach(line=>{const inner=document.createElement('span');inner.className='hero-line-inner';inner.append(...line.childNodes);line.append(inner);});
  document.fonts.ready.then(()=>{
    if(!canMove()||location.hash&&location.hash!=='#'||scrollY>48)return;
    lines.forEach((line,index)=>animate(line.firstElementChild,[{transform:'translateY(105%)',opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:950,delay:100+index*140,easing:'cubic-bezier(.16,1,.3,1)'}));
    document.querySelectorAll('.hero-enter').forEach((node,index)=>animate(node,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:700,delay:180+index*150,easing:'cubic-bezier(.16,1,.3,1)'}));
  });
  const tabs=[...document.querySelectorAll('.watch-card')],counter=document.querySelector('[data-collection-count]'),line=document.querySelector('.collection-fine-line');
  let last=-1;
  function syncSelection(){
    const index=tabs.findIndex(tab=>tab.getAttribute('aria-selected')==='true');if(index<0||index===last)return;last=index;
    counter.textContent=`0${index+1} / 04`;line.style.setProperty('--collection-part',(index+1)/4);
    animate(document.querySelector('.collection-summary'),[{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:400,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  tabs.forEach(tab=>new MutationObserver(syncSelection).observe(tab,{attributes:true,attributeFilter:['aria-selected']}));syncSelection();
  const plate=document.querySelector('.atelier-image'),photo=plate.querySelector('img'),caption=plate.querySelector('.image-caption'),indexMark=plate.querySelector('.atelier-study-index');
  const craft={
    'craft-dial-button':{key:'dial',src:'assets/opaline.webp',alt:'The ivory dial and polished silver-tone case of the Opaline watch concept',caption:'The dial / Opaline',index:'01 / 03'},
    'craft-finish-button':{key:'finish',src:'assets/aureate.webp',alt:'Champagne-toned case and espresso leather of the Aureate watch concept',caption:'The finish / Aureate',index:'02 / 03'},
    'craft-movement-button':{key:'movement',src:'assets/atelier.webp',alt:'Silver bridges, warm metallic wheels and ruby bearings in the movement study',caption:'The unseen / a movement study',index:'03 / 03'}
  };
  let photoEffect;
  function showCraft(button){
    const data=craft[button.id];if(!data||button.getAttribute('aria-expanded')!=='true')return;
    plate.dataset.craft=data.key;photo.src=data.src;photo.alt=data.alt;caption.textContent=data.caption;indexMark.textContent=data.index;
    photoEffect?.cancel();photoEffect=animate(photo,[{opacity:.25},{opacity:1}],{duration:500,easing:'ease-out'});
  }
  document.querySelector('.craft-list').addEventListener('click',event=>{const button=event.target.closest('button');if(button)showCraft(button);});
  showCraft(document.querySelector('#craft-dial-button'));
})();
