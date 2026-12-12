(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const $$=s=>[...document.querySelectorAll(s)];
  const header=$('#header'), menu=$('.menu');
  function expand(open){
    header.classList.toggle('expanded',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  }
  menu.addEventListener('click',()=>{
    const open=!header.classList.contains('expanded');
    expand(open);
    if(open)header.querySelector('nav a').focus({preventScroll:true});
  });
  header.addEventListener('click',e=>{if(e.target.closest('a'))expand(false)});
  matchMedia('(max-width:980px)').addEventListener('change',()=>expand(false));
  document.addEventListener('pointerdown',e=>{if(!header.contains(e.target))expand(false)});
  header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))expand(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&header.classList.contains('expanded')){expand(false);menu.focus()}
  });
  const scrollNav=()=>header.classList.toggle('scrolled',scrollY>24);
  window.addEventListener('scroll',scrollNav,{passive:true});
  scrollNav();
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const paused=()=>document.documentElement.classList.contains('paused');
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target)}
  }),{rootMargin:'0px 0px -4% 0px'});
  $$('.reveal').forEach(el=>reveal.observe(el));
  document.documentElement.classList.add('enhanced');

  // Animate only the illustrations in view.
  const drawings=[];
  let raf=0, clock=0, last=0;
  const resume=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(update)};
  function update(now){
    raf=0;
    if(document.hidden)return;
    const running=!paused();
    if(running&&last)clock+=Math.min(65,now-last)*.001;
    last=now;
    let any=false;
    for(const d of drawings){
      if(d.active&&!$('#lead').open&&(!$('#walk').open||d.el===$('#story'))){
        d.draw(clock);
        any=true;
      }
    }
    if(any&&running)resume();
  }
  function register(el,draw){
    const item={el,draw,active:false};drawings.push(item);
    new IntersectionObserver(([e])=>{item.active=e.isIntersecting;resume()}).observe(el);
  }
  new MutationObserver(resume).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',resume);
  function registerCanvas(el,draw){
    const ctx=el.getContext('2d');
    if(!ctx)return;
    let w=0,h=0;
    new ResizeObserver(()=>{
      const density=Math.min(devicePixelRatio,2);
      w=el.clientWidth; h=el.clientHeight;
      el.width=w*density; el.height=h*density;
      ctx.setTransform(density,0,0,density,0,0);
      resume();
    }).observe(el);
    register(el,t=>{if(w&&h){ctx.clearRect(0,0,w,h);draw(ctx,t,w,h)}});
  }
  const sats=[];
  for(let i=0;i<9;i++){
    const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
    dot.setAttribute('r',[17,8,11,14,9,7,13,8,7][i]);
    $('#sparkles').append(dot);
    sats.push(dot);
  }
  register($('.hero'),t=>{
    sats.forEach((el,i)=>{
      const a=[-24,36,-44][i%3]*Math.PI/180, phase=[3.75,2.8,4.45,.25,.82,2.4,5.97,4.3,5.79][i];
      const b=phase+t*[.10,-.066,.074][i%3];
      const x=[475,435,367][i%3]*Math.cos(b),y=[176,226,301][i%3]*Math.sin(b);
      el.setAttribute('cx',500+x*Math.cos(a)-y*Math.sin(a));
      el.setAttribute('cy',(i%3?400:404)+y*Math.cos(a)+x*Math.sin(a));
    });
  });

  // Static, illustrative samples. No user data is sent to a solver or recorded.
  const scenarios=[
    {
      title:'Can we cool the outlet to 65°C?',topic:'Thermal design',path:'thermal-design-and-cooling',
      input:'Coolant flow',set:n=>(2+n)+' L/min',start:2,
      metric:'Outlet temperature',unit:'°C',data:[82,76,72,68,65,62,60,59,58],goal:65,
      explain:(n,y)=>y>65?'The outlet is still too warm. Increase the flow to find the first setting that reaches the target.':y===65?'This is the lowest flow tested that meets the target. Compare the next setting to see what extra cooling buys you.':'The target is met. In this example, smaller gains at higher flow make 6 L/min worth testing first.'
    },{
      title:'How long does 90% conversion take?',topic:'Reactor performance',path:'reaction-and-cooling',
      input:'Time in reactor',set:n=>5*(n+1)+' min',start:3,
      metric:'Conversion',unit:'%',data:[36,59,74,83,89,93,96,97,98],goal:90,
      note:(n,y)=>{
        const gap=Math.abs(90-y);
        if(!gap) return 'Target reached';
        return gap+(gap===1?' point ':' points ')+(y<90?'below':'above')+' target';
      },
      explain:(n,y)=>y<90?'Conversion is below the goal. Try a longer time and see where the curve starts to flatten.':n===5?'This is the shortest tested time that clears 90%. The true threshold could lie between 25 and 30 minutes.':'Conversion improves slowly here. Compare with 30 minutes to see how little the extra time adds.'
    },{
      title:'When will the liquid reach the sensor?',topic:'Liquid flow',path:'free-surface-liquid-motion',
      input:'Time since release',set:n=>n+' s',start:4,
      metric:'Distance traveled',unit:' cm',data:[0,9,23,41,63,84,103,118,131],goal:100,
      note:(n,y)=>Math.abs(100-y)+' cm '+(y<100?'to the sensor':'past the sensor'),
      explain:(n,y)=>y<100?'The sensor is 100 cm from the start. Move forward in time to see when the liquid reaches it.':'The liquid crossed the sensor between 5 and 6 seconds. A reading inside that interval would narrow the arrival time.'
    },{
      title:'How hot is the wall behind the lining?',topic:'Indirect temperature measurement',path:'hidden-conditions-from-measurements',
      input:'Sensor reading',set:n=>(30+n*5)+'°C',start:4,
      metric:'Estimated wall temp.',unit:'°C',data:[40,46,52,59,66,73,80,88,96],goal:80,
      note:(n,y)=>y===80?'At the 80°C limit':Math.abs(y-80)+'°C '+(y<80?'below':'above')+' limit',
      explain:(n,y)=>y<80?'The wall can be warmer than the sensor suggests. Raise the reading to find the estimated 80°C limit.':'The estimate reaches 80°C with a sensor reading of 60°C. Check the assumptions about the lining before relying on that estimate.'
    },{
      title:'Did the process change, or just the sensor?',topic:'Batch variation',path:'process-records-and-performance',
      input:'Batch number',set:n=>'Batch '+(n+1),start:5,
      metric:'Sensor reading',unit:'°C',data:[50,51,49,50,51,54,55,56,57],goal:50,
      note:()=> 'Reference stays at 50°C',
      explain:n=>n<5?'The first five batches are within 1°C of the reference. Check later batches for a change in the pattern.':'From batch 6, the sensor drifts away from a steady reference. Check calibration before changing the process.'
    },{
      title:'How many tests will narrow the uncertainty?',topic:'Experiment design',path:'chemistry-and-experiment-design',
      input:'Repeat tests',set:n=>(n+1)+(n?' tests':' test'),start:3,
      metric:'Uncertainty in mean',unit:' g',prefix:'±',data:[12,8.5,6.9,6,5.4,4.9,4.5,4.2,4],goal:5,
      note:(n,y)=>y>5?'Goal is ±5 g':'Within ±5 g goal',
      explain:n=>n<5?'With independent repeats and the same variability, extra tests narrow the uncertainty. Find the first count below ±5 g.':'Six repeats meet the goal in this example. Three more improve the estimate by less than a gram.'
    }
  ];
  const product=$('#product');
  const choices=$$('.app-choices button'), slider=$('#case-setting'), plot=$('#plot');
  const settings=scenarios.map(s=>s.start),caseContact=$('#case-contact');
  let selected=0, points=[],plotDrag=null;
  const signal=n=>Math.max(0,Math.min(8,Math.round(n)));
  function plotSample(announce){
    const s=scenarios[selected],n=signal(Number(slider.value)),value=s.data[n];
    settings[selected]=n;
    const metric=(s.prefix||'')+value+s.unit;
    const note=s.note?s.note(n,value):value===s.goal?'Target reached':Math.abs(value-s.goal)+s.unit+(value>s.goal?' above':' below')+' target';
    $('#metric').textContent=metric;
    $('#metric-note').textContent=note;
    $('#setting-value').textContent=s.set(n);
    slider.setAttribute('aria-valuetext',s.set(n));
    slider.style.setProperty('--fill',n*12.5+'%');
    $('#case-feedback').textContent=s.explain(n,value);
    $('#measured').setAttribute('d','M'+points.slice(0,n+1).join(' L'));
    $('#area').setAttribute('d','M0,130 L'+points.slice(0,n+1).join(' L')+' L'+(n*60)+',130 Z');
    $('#indicator').style.left=(n*12.5)+'%';
    $('#indicator').style.top=(points[n][1]/1.3)+'%';
    $('.device').style.setProperty('--period',(5.5-.38*n)+'s');
    if(announce)$('#app-status').textContent=s.title+' '+s.input+' '+s.set(n)+'. '+s.metric+' '+metric+'. '+note+'.';
  }
  function choose(i,announce=true){
    selected=i;
    const row=choices[i],s=scenarios[i],low=Math.min(...s.data),high=Math.max(...s.data);
    choices.forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
    const image='assets/'+row.dataset.product+'.webp';
    if(product.getAttribute('src')!==image)product.src=image;
    if(announce&&!reduced.matches&&!paused()){
      $('.device').animate([{opacity:.1,transform:'translateY(10px) scale(.92)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});
      $('.readout').animate([{opacity:.24},{opacity:1}],{duration:290});
    }
    const Y=y=>112-98*(y-low)/(high-low);
    points=s.data.map((v,k)=>[k*60,Y(v)]);
    $('#curve').setAttribute('d','M'+points.join(' L'));
    $('#limit').setAttribute('d','M0,'+Y(s.goal)+'h480');
    $('.point-grid').innerHTML=points.map(([x,y])=>'<i style="left:'+x/4.8+'%;top:'+y/1.3+'%"></i>').join('');
    $('#case-question').textContent=s.title;
    $('#case-link').href='https://reset-ai.com/insights/'+s.path+'/';
    $('#metric-label').textContent=s.metric;
    $('#setting-label').textContent=$('#x-name').textContent=s.input;
    $('#left-end').textContent=$('#x-min').textContent=s.set(0);
    $('#right-end').textContent=$('#x-max').textContent=s.set(8);
    slider.value=settings[i];
    plotSample(announce);
  }
  choices.forEach((button,k)=>{
    button.addEventListener('click',()=>choose(k));
    button.addEventListener('keydown',e=>{
      const i=({ArrowLeft:(k+5)%6,ArrowRight:(k+1)%6,Home:0,End:5})[e.key];
      if(typeof i!=='number')return;
      e.preventDefault();choices[i].focus();choose(i);
    });
  });
  slider.addEventListener('input',()=>plotSample(true));
  $('#reset-app').addEventListener('click',()=>{slider.value=scenarios[selected].start;plotSample(true)});
  function scrub(e){
    const rect=plot.getBoundingClientRect();
    slider.value=signal(8*(e.clientX-rect.left)/rect.width);
    plotSample(true);
  }
  plot.addEventListener('pointerdown',e=>{
    if(e.button!==0||plotDrag!==null)return;
    plotDrag={id:e.pointerId,x:e.clientX,y:e.clientY,active:e.pointerType!=='touch'};
    plot.setPointerCapture(e.pointerId);
    if(plotDrag.active)scrub(e);
  });
  plot.addEventListener('pointermove',e=>{
    if(e.pointerId!==plotDrag?.id)return;
    if(!plotDrag.active){
      // Keep a vertical page swipe from selecting a different data point.
      const dx=Math.abs(e.clientX-plotDrag.x),dy=Math.abs(e.clientY-plotDrag.y);
      if(Math.max(dx,dy)<7)return;
      if(dy>=dx){plotDrag=null;return}
      plotDrag.active=true;
    }
    scrub(e);
  });
  ['lostpointercapture','pointerup','pointercancel'].forEach(type=>plot.addEventListener(type,e=>{
    if(e.pointerId!==plotDrag?.id)return;
    if(type==='pointerup'&&!plotDrag.active)scrub(e);
    plotDrag=null;
  }));
  choose(0,false);

  const lead=$('#lead'),walk=$('#walk'),question=$('#question'),email=$('#email-team');
  function compose(){
    const title=lead.dataset.application?'ResEt AI project | '+lead.dataset.application:lead.dataset.topic==='deployment'?'On-premises SIA deployment':'Discuss a project with ResEt AI';
    const summary=question.value.trim();
    email.href='mailto:contact@reset-ai.com?subject='+encodeURIComponent(title)+(summary?'&body='+encodeURIComponent(summary):'');
  }
  question.addEventListener('input',compose);
  $$('[data-contact]').forEach(link=>link.addEventListener('click',event=>{
    if(!lead.showModal||event.metaKey||event.ctrlKey||event.shiftKey)return;
    event.preventDefault();
    if(walk.open)walk.close();
    const application=link===caseContact?scenarios[selected]:null;
    lead.dataset.application=application?application.topic:'';
    $('#lead .eyebrow').lastChild.textContent=application?application.topic:'Contact ResEt AI';
    lead.dataset.topic=link.closest('.security')?'deployment':'project';
    compose();
    lead.showModal();
  }));
  $$('dialog').forEach(dialog=>{
    dialog.addEventListener('close',resume);
    dialog.querySelector('.dismiss').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    }});
  });
  const steps=[
    ['Start with your goal.','Can we cool a reactor without slowing production? Give SIA the temperature limit, flow rates and any measurements you have.','Compare options'],
    ['Compare cooling options.','SIA models the heat released by the reaction and the heat removed by cooling. It compares designs under the same operating conditions.','See the decision'],
    ['Decide what to test.','Review which designs could meet the target and where the model is uncertain. Your engineers choose the change to test in the plant.','Replay example']
  ];
  let step=0;
  const stepButtons=$$('.walk-steps button');
  function showStep(i){
    step=i;
    $('#walk-title').textContent=steps[i][0];
    $('.walk-text p').textContent=steps[i][1];
    $('#advance').textContent=steps[i][2];
    stepButtons.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
    resume();
  }
  $('[data-walk]').addEventListener('click',event=>{
    if(!walk.showModal||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();showStep(0);walk.showModal();
  });
  stepButtons.forEach((btn,i)=>btn.addEventListener('click',()=>showStep(i)));
  $('#advance').addEventListener('click',()=>showStep((step+1)%3));

  // A schematic of a jacketed reactor, then a side-by-side design comparison.
  registerCanvas($('#story'),(g,t,w,h)=>{
    g.save();
    g.translate(w/2,h/2+3);
    const scale=Math.min((h-12)/195,w/490);
    g.scale(scale,scale);g.lineWidth=1.45;
    const line=(pts,c)=>{
      g.strokeStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
    };
    const arc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
    for(let i=-17;i<=17;i++)for(let j=-5;j<=5;j++)arc(i*17,j*17,.74,'#dbffc53b');
    for(let j=0;j<(step===1?2:1);j++){
      g.save();g.translate(step===1?(j?102:-102):0,0);
      const rings=step===0?0:step===1&&!j?3:6;
      g.strokeStyle='#a6d7b5';g.fillStyle='#01432e';
      g.beginPath();g.roundRect(-48,-62,96,129,25);g.fill();g.stroke();
      line([[-16,-58],[-16,-75],[16,-75],[16,-58]],'#a6d7b5');
      line([[0,-60],[0,42]],'#a6d7b5');
      line([[-59,-47],[59,-47]],'#d9efdc');
      line([[-30,61],[-30,77]],'#a6d7b5');line([[30,61],[30,77]],'#a6d7b5');
      for(let i=0;i<280;i++){
        const a=i*55.4+t*1.65, y=((i*7.39-t*14)%86+86)%86-30;
        arc((17+19*Math.sin(i*5))*Math.cos(a),y+6*Math.sin(a),1.25+(i%4)*.18,i%6?'#78e99b90':'#dfff68');
      }
      line([[-29*Math.cos(t*3),32],[29*Math.cos(t*3),32]],'#efffed');
      for(let i=0;i<rings;i++){
        const y=-29+78*(i/(rings-1));
        line([[-49,y],[-54,y-2],[-54,y-7],[54,y-7],[54,y-2],[49,y]],'#bce4829c');
        arc(-54+((t*36+i*37)%108),y-7,2.7,'#ecffac');
      }
      if(step!==1){
        line([[25,-12],[80,-45],[153,-45]],'#e8ffae90');
        arc(25,-12,4,'#defe65');
        g.font='600 15px Manrope,sans-serif';g.fillStyle='#dfff68';g.textAlign='left';
        g.fillText(step?'Test this design':'Heat limit',82,-54);
        line([[-44,28],[-88,42],[-171,42]],'#e8ffae90');
        arc(-44,28,4,'#defe65');g.textAlign='right';g.fillText(step?'Cooling jacket':'Flow rate',-89,33);
      }
      g.restore();
    }
    g.restore();
  });

  // Streamlines frame the contact invitation without crossing the text.
  registerCanvas($('#stream'),(g,t,w,h)=>{
    const n=w<700?94:180;
    for(let j=0;j<45;j++){
      const v=j/44;
      g.beginPath();
      for(let i=0;i<n;i++){
        const u=(i+.28*Math.sin(t*.6+v*7))/n, x=w*u, edge=Math.abs(2*u-1);
        if(edge<(w<700?.6:.33))continue;
        const a=3.8*u+v*.85+.15*Math.sin(t*.45+5*u);
        const y=h*(.52+.30*Math.sin(a*2.5+t*.32)+.32*(v-.5)*Math.cos(12*u+t*.47));
        g.moveTo(x,y);g.arc(x,y,.55+1.0*Math.pow(edge,4),0,Math.PI*2);
      }
      g.fillStyle=j%5===0?'#dcff68':'#6cef91';g.fill();
    }
    const mask=g.createLinearGradient(0,0,w,0);
    mask.addColorStop(0,'#000b');mask.addColorStop(w<700?.17:.31,'#0000');mask.addColorStop(w<700?.83:.69,'#0000');mask.addColorStop(1,'#000b');
    g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
  });
})();

