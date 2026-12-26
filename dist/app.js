(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  const motionButton = document.querySelector('.motion-button');
  const menuMotion = document.querySelector('.menu-motion');
  const hero = document.querySelector('.hero');
  const heroMedia = document.querySelector('.hero-media');
  const heroPhoto = heroMedia.querySelector('.hero-photo');
  const cursorDial = heroMedia.querySelector('.cursor-dial');
  const secondsHand = cursorDial.querySelector('.cursor-seconds-hand');
  heroPhoto.draggable=false;
  const fineCursor = matchMedia('(hover: hover) and (pointer: fine)');
  const restingAngle = 218;
  let secondsAngle=restingAngle, secondsTarget=restingAngle, secondsPointer=null;
  let heroVisible = true, heroFrame = 0, lastTime = 0, heroX = 0, heroY = 0, targetX = 0, targetY = 0;
  const canMove = () => !paused && !reduced.matches && !document.hidden;
  const scrollBehavior = () => canMove() ? 'smooth' : 'instant';

  // Inverse of the dial's affine plane. Tracking happens in dial coordinates,
  // so the needle remains inside the photographed ellipse at every angle.
  const angleDistance = (target,current) => ((target-current)%360+540)%360-180;
  function pointSeconds(){
    if(!secondsPointer)return;
    const {x,y,box,mediaX,mediaY}=secondsPointer;
    const dx=(x-box.left-(heroX-mediaX))*1536/box.width-1004;
    const dy=(y-box.top-(heroY-mediaY))*1024/box.height-412;
    if(Math.hypot(dx,dy)<14)return;
    const planeX=(256*dx+94*dy)/84320,planeY=(-80*dx+300*dy)/84320;
    secondsTarget=(Math.atan2(planeX,-planeY)*180/Math.PI+360)%360;
  }
  function paintSeconds(){secondsHand.style.transform=`rotate(${secondsAngle.toFixed(3)}deg)`;}
  function layoutDial(){
    const width=heroPhoto.clientWidth,height=heroPhoto.clientHeight;
    if(!width||!height)return;
    const scale=Math.max(width/1536,height/1024),drawWidth=1536*scale,drawHeight=1024*scale;
    const [x,y]=getComputedStyle(heroPhoto).objectPosition.split(' ').map(value=>parseFloat(value)/100);
    Object.assign(cursorDial.style,{width:`${drawWidth}px`,height:`${drawHeight}px`,left:`${heroPhoto.offsetLeft+(width-drawWidth)*x}px`,top:`${heroPhoto.offsetTop+(height-drawHeight)*y}px`});
    secondsPointer=null;secondsTarget=restingAngle;wakeHero();
  }

  function renderHero(now) {
    heroFrame = 0;
    if (!canMove() || !heroVisible) return;
    const dt = lastTime ? Math.min((now-lastTime)/1000,.05) : 1/60;
    lastTime = now;
    const blend = 1-Math.exp(-dt*3.5);
    heroX += (targetX-heroX)*blend; heroY += (targetY-heroY)*blend;
    heroMedia.style.setProperty('--hero-x',heroX.toFixed(2)+'px');
    heroMedia.style.setProperty('--hero-y',heroY.toFixed(2)+'px');
    pointSeconds();
    const turn=angleDistance(secondsTarget,secondsAngle);
    secondsAngle=(secondsAngle+turn*(1-Math.exp(-dt*15))+360)%360;
    if(Math.abs(turn)<.025)secondsAngle=secondsTarget;
    paintSeconds();
    if (Math.abs(targetX-heroX)+Math.abs(targetY-heroY)>.025||Math.abs(angleDistance(secondsTarget,secondsAngle))>.025) heroFrame=requestAnimationFrame(renderHero);
    else cursorDial.dataset.moving='false';
  }
  function wakeHero() { if(canMove()&&heroVisible&&!heroFrame){cursorDial.dataset.moving='true';lastTime=0;heroFrame=requestAnimationFrame(renderHero);} }
  window.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!fineCursor.matches||!canMove()||!heroVisible)return;
    const rect=hero.getBoundingClientRect();
    if(event.clientY<rect.top||event.clientY>rect.bottom){releaseCursor();return;}
    secondsPointer={x:event.clientX,y:event.clientY,box:cursorDial.getBoundingClientRect(),mediaX:heroX,mediaY:heroY};
    targetX=((event.clientX-rect.left)/rect.width-.5)*10;targetY=((event.clientY-rect.top)/rect.height-.5)*8;wakeHero();
  },{passive:true});
  function releaseCursor(){secondsPointer=null;secondsTarget=restingAngle;targetX=targetY=0;wakeHero();}
  document.documentElement.addEventListener('pointerleave',releaseCursor);
  window.addEventListener('blur',releaseCursor);
  window.addEventListener('scroll',releaseCursor,{passive:true});
  fineCursor.addEventListener('change',releaseCursor);
  new ResizeObserver(layoutDial).observe(heroPhoto);
  heroPhoto.addEventListener('load',layoutDial);
  layoutDial();
  new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;if(heroVisible)wakeHero();else{cancelAnimationFrame(heroFrame);heroFrame=0;cursorDial.dataset.moving='false';secondsPointer=null;secondsAngle=secondsTarget=restingAngle;paintSeconds();}},{threshold:0}).observe(hero);

  function syncMotion() {
    cancelAnimationFrame(heroFrame); heroFrame=0;
    document.body.dataset.motion=paused||reduced.matches?'paused':'playing';
    document.documentElement.style.scrollBehavior=paused||reduced.matches?'auto':'smooth';
    motionButton.setAttribute('aria-pressed',String(paused||reduced.matches));
    motionButton.setAttribute('aria-label',paused||reduced.matches?'Play motion':'Pause motion');
    motionButton.querySelector('.motion-label').textContent=paused||reduced.matches?'Motion off':'Motion on';
    motionButton.querySelector('.motion-icon').textContent=paused||reduced.matches?'▷':'Ⅱ';
    motionButton.disabled=reduced.matches;
    menuMotion.disabled=reduced.matches;
    motionButton.title=reduced.matches?'Reduced motion is enabled in your device settings':'';
    if(reduced.matches)motionButton.setAttribute('aria-label','Motion reduced by device settings');
    menuMotion.firstChild.textContent=paused||reduced.matches?'Play motion ':'Pause motion ';
    if(reduced.matches)menuMotion.firstChild.textContent='Motion reduced by device settings ';
    menuMotion.querySelector('span').textContent=paused||reduced.matches?'▷':'Ⅱ';
    if(!canMove()){cursorDial.dataset.moving='false';secondsPointer=null;secondsAngle=secondsTarget=restingAngle;paintSeconds();heroX=heroY=targetX=targetY=0;heroMedia.style.setProperty('--hero-x','0px');heroMedia.style.setProperty('--hero-y','0px');}
    else wakeHero();
  }
  function toggleMotion(){if(reduced.matches){paused=true;return;}paused=!paused;syncMotion();}
  motionButton.addEventListener('click',toggleMotion);menuMotion.addEventListener('click',toggleMotion);
  reduced.addEventListener('change',()=>{paused=reduced.matches;syncMotion();});
  document.addEventListener('visibilitychange',syncMotion);
  if(!reduced.matches)document.documentElement.classList.add('js-motion');
  const revealObserver = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target);}}),{threshold:.12});
  document.querySelectorAll('.reveal').forEach(node=>revealObserver.observe(node));

  const watches = {
    noir:{name:'Noir',image:'assets/hero.webp',alt:'Graphite dial and a brushed steel bracelet on the Noir watch',material:'Graphite dial · steel bracelet',summary:'Strong lines. A quiet dial. An unmistakable presence.',tagline:'The modern signature.',description:'Light follows the radial grain of a dark dial. Polished markers bring just enough contrast, while an integrated bracelet continues the clean geometry of the case.',specs:[['Dial character','Graphite sunburst'],['Case expression','Brushed & polished steel'],['Finishing touch','Integrated link bracelet']]},
    opaline:{name:'Opaline',image:'assets/opaline.webp',alt:'Ivory dial, polished silver case and black leather strap on the Opaline watch',material:'Ivory dial · black leather',summary:'A quieter presence. A different kind of statement.',tagline:'The art of understatement.',description:'An ivory dial sets a softer pace. Slender indices, a small seconds subdial and a polished silver case give this study its pared-back character. Black leather brings texture to the restraint.',specs:[['Dial character','Ivory opaline'],['Case expression','Polished silver tone'],['Finishing touch','Fine-grain black leather']]},
    aureate:{name:'Aureate',image:'assets/aureate.webp',alt:'Champagne gold case, chocolate sunburst dial and brown leather strap on the Aureate watch',material:'Champagne case · espresso leather',summary:'Warm light. Rich texture. Quiet confidence.',tagline:'Warmth, in every detail.',description:'A chocolate dial meets the warmth of champagne-toned metal. Fine sunburst grain catches the light, while an espresso leather strap creates a considered, tonal whole.',specs:[['Dial character','Chocolate sunburst'],['Case expression','Brushed champagne tone'],['Finishing touch','Espresso leather']]},
    squelette:{name:'Squelette',image:'assets/openwork.webp',alt:'An openworked watch dial revealing champagne gears within a dark sculpted case',material:'Openwork dial · dark titanium',summary:'An invitation to look beneath the surface.',tagline:'The beauty of what lies within.',description:'The movement becomes the dial. A network of bridges and warm metallic wheels gives this openwork study its rhythm, framed by a dark case and a quiet black strap.',specs:[['Dial character','Fully openworked'],['Case expression','Dark titanium tone'],['Finishing touch','Sculpted black strap']]}
  };
  const keys=Object.keys(watches),strip=document.querySelector('.collection-strip'),tabs=[...strip.querySelectorAll('[role=tab]')];
  const panel=document.querySelector('#collection-story'),openWatchButton=document.querySelector('.detail-open');
  let selected=0;
  function selectWatch(index,{focus=false,scroll=false,announce=false}={}){
    selected=(index+keys.length)%keys.length;
    const key=keys[selected],watch=watches[key];
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===selected));tab.tabIndex=i===selected?0:-1;});
    panel.setAttribute('aria-labelledby',tabs[selected].id);
    document.querySelector('#watch-material').textContent=watch.material;
    document.querySelector('#watch-description').textContent=watch.summary;
    openWatchButton.dataset.openWatch=key;openWatchButton.querySelector('span').textContent='Explore '+watch.name;
    if(focus)tabs[selected].focus({preventScroll:true});
    if(scroll&&matchMedia('(max-width:760px)').matches)strip.scrollTo({left:tabs[selected].offsetLeft-strip.offsetLeft,behavior:scrollBehavior()});
    if(announce)document.querySelector('#collection-status').textContent=watch.name+' selected. '+watch.summary;
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&matchMedia('(min-width:761px)').matches){strip.dataset.expanded='true';selectWatch(index);}});
    tab.addEventListener('focus',()=>{strip.dataset.expanded='true';selectWatch(index);});
    tab.addEventListener('click',()=>{strip.dataset.expanded='true';selectWatch(index,{scroll:true,announce:true});});
    tab.addEventListener('keydown',event=>{
      let target;
      if(event.key==='ArrowRight')target=selected+1;
      else if(event.key==='ArrowLeft')target=selected-1;
      else if(event.key==='Home')target=0;
      else if(event.key==='End')target=keys.length-1;
      if(target===undefined)return;event.preventDefault();strip.dataset.expanded='true';selectWatch(target,{focus:true,scroll:true,announce:true});
    });
  });
  strip.addEventListener('pointerleave',()=>{strip.dataset.expanded='false';});
  strip.addEventListener('focusout',event=>{if(!strip.contains(event.relatedTarget))strip.dataset.expanded='false';});
  let scrollTimer=0;
  strip.addEventListener('scroll',()=>{
    clearTimeout(scrollTimer);
    if(!matchMedia('(max-width:760px)').matches)return;
    scrollTimer=setTimeout(()=>{
      const left=strip.getBoundingClientRect().left;
      const nearest=tabs.reduce((best,tab,index)=>Math.abs(tab.getBoundingClientRect().left-left)<Math.abs(tabs[best].getBoundingClientRect().left-left)?index:best,0);
      selectWatch(nearest);
    },140);
  },{passive:true});
  document.querySelectorAll('[data-gallery-step]').forEach(button=>button.addEventListener('click',()=>{strip.dataset.expanded='true';selectWatch(selected+Number(button.dataset.galleryStep),{scroll:true,announce:true});}));

  const dialogOpeners=new Map();
  function openDialog(dialog,opener){
    if(dialog.open)return;dialogOpeners.set(dialog,opener||document.activeElement);dialog.showModal();document.body.classList.add('modal-open');dialog.querySelector('.dialog-close').focus({preventScroll:true});
  }
  function closeDialog(dialog){dialog.close();}
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('.dialog-close').addEventListener('click',()=>closeDialog(dialog));
    let backdropDown=false;
    dialog.addEventListener('pointerdown',event=>{const r=dialog.getBoundingClientRect();backdropDown=event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;});
    dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(backdropDown&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))closeDialog(dialog);backdropDown=false;});
    dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('modal-open');const opener=dialogOpeners.get(dialog);opener?.focus({preventScroll:true});dialogOpeners.delete(dialog);if(dialog.id==='navigation-dialog')document.querySelector('.menu-button').setAttribute('aria-expanded','false');});
  });
  const watchDialog=document.querySelector('#watch-dialog');let detailIndex=0;
  function updateDetail(index){
    detailIndex=(index+keys.length)%keys.length;const key=keys[detailIndex],watch=watches[key];
    const image=document.querySelector('#detail-image');image.src=watch.image;image.alt=watch.alt;image.dataset.model=key;
    document.querySelector('#detail-title').textContent=watch.name;document.querySelector('#detail-tagline').textContent=watch.tagline;document.querySelector('#detail-description').textContent=watch.description;
    const list=document.querySelector('#detail-specs');list.replaceChildren();
    watch.specs.forEach(([label,value])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;row.append(dt,dd);list.append(row);});
  }
  openWatchButton.addEventListener('click',()=>{updateDetail(selected);openDialog(watchDialog,openWatchButton);});
  document.querySelectorAll('[data-detail-step]').forEach(button=>button.addEventListener('click',()=>{updateDetail(detailIndex+Number(button.dataset.detailStep));document.querySelector('#detail-title').setAttribute('tabindex','-1');document.querySelector('#detail-title').focus({preventScroll:true});}));
  document.querySelector('[data-open-project]').addEventListener('click',event=>openDialog(document.querySelector('#project-dialog'),event.currentTarget));
  const menu=document.querySelector('#navigation-dialog'),menuButton=document.querySelector('.menu-button');
  menuButton.addEventListener('click',()=>{menuButton.setAttribute('aria-expanded','true');openDialog(menu,menuButton);});
  menu.querySelectorAll('nav a').forEach(link=>link.addEventListener('click',()=>closeDialog(menu)));
  window.addEventListener('resize',()=>{if(innerWidth>760&&menu.open)closeDialog(menu);});

  document.querySelectorAll('.craft-item button').forEach(button=>button.addEventListener('click',()=>{
    const wasOpen=button.getAttribute('aria-expanded')==='true';
    document.querySelectorAll('.craft-item button').forEach(other=>{const active=other===button&&!wasOpen;other.setAttribute('aria-expanded',String(active));other.querySelector('span').textContent=active?'−':'+';document.getElementById(other.getAttribute('aria-controls')).hidden=!active;});
  }));
  document.querySelector('#year').textContent=new Date().getFullYear();
  selectWatch(0);syncMotion();
})();
