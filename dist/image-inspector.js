/* Opt-in image inspection. No background render loop or additional image requests. */
(() => {
  'use strict';
  document.querySelectorAll('[data-inspector]').forEach(root=>{
    const image=root.querySelector('img'),toggle=root.querySelector('[data-inspect-toggle]');
    image.draggable=false;
    const controls=root.querySelector('[data-inspect-controls]'),range=root.querySelector('input[type=range]'),output=root.querySelector('output'),help=root.querySelector('[data-inspect-help]');
    let zoom=1,x=0,y=0,width=1,height=1,drag=null,frame=0;
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    function measure(){const rect=root.getBoundingClientRect();width=rect.width||1;height=rect.height||1;paint();}
    function paint(){
      x=clamp(x,-width*(zoom-1)/2,width*(zoom-1)/2);y=clamp(y,-height*(zoom-1)/2,height*(zoom-1)/2);
      image.style.setProperty('--inspect-scale',zoom.toFixed(2));image.style.setProperty('--inspect-x',`${x.toFixed(1)}px`);image.style.setProperty('--inspect-y',`${y.toFixed(1)}px`);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});}
    function endDrag(){
      const held=drag;drag=null;root.removeAttribute('data-inspect-dragging');
      if(held&&root.hasPointerCapture(held.id))root.releasePointerCapture(held.id);
    }
    function setZoom(value,focus=false){
      zoom=clamp(Number(value)||1,1,3);if(zoom===1){x=y=0;endDrag();}
      const active=zoom>1;root.dataset.inspectActive=String(active);root.tabIndex=active?0:-1;
      toggle.setAttribute('aria-pressed',String(active));toggle.querySelector('[data-inspect-label]').textContent=active?'Exit close-up':'Inspect detail';
      controls.hidden=!active;help.hidden=!active;range.value=String(zoom);output.value=`${zoom.toFixed(1)}×`;range.setAttribute('aria-valuetext',`${zoom.toFixed(1)} times magnification`);
      paint();if(focus)(active?root:toggle).focus({preventScroll:true});
    }
    toggle.addEventListener('click',()=>{measure();setZoom(zoom>1?1:2,true);});
    range.addEventListener('input',()=>{setZoom(range.value);if(zoom===1)toggle.focus({preventScroll:true});});
    root.addEventListener('pointerdown',event=>{
      if(zoom<=1||event.button!==0||event.isPrimary===false||event.target.closest('button,input,label,[data-inspect-controls]'))return;
      measure();drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x,y};root.dataset.inspectDragging='true';root.setPointerCapture(event.pointerId);
    });
    root.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;x=drag.x+event.clientX-drag.startX;y=drag.y+event.clientY-drag.startY;schedule();});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,endDrag);
    root.addEventListener('keydown',event=>{
      if(event.target!==root||zoom<=1||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
      event.preventDefault();const distance=event.shiftKey?50:24;
      if(event.key==='Home')x=y=0;
      else if(event.key==='ArrowLeft')x+=distance;else if(event.key==='ArrowRight')x-=distance;else if(event.key==='ArrowUp')y+=distance;else y-=distance;
      paint();
    });
    root.closest('dialog')?.addEventListener('close',()=>{cancelAnimationFrame(frame);frame=0;setZoom(1);});
    new MutationObserver(()=>setZoom(1)).observe(image,{attributes:true,attributeFilter:['src']});
    new ResizeObserver(measure).observe(root);
    addEventListener('blur',endDrag);document.addEventListener('visibilitychange',()=>{if(document.hidden)endDrag();});
    setZoom(1);
  });
})();
