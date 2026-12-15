(function(){
  "use strict";
  const M=window.StepModel;
  const $=id=>document.getElementById(id);
  const make=(tag,text)=>{ const e=document.createElement(tag); if(text!==undefined)e.textContent=text;return e; };
  const vector=(tag,attrs,text)=>{
    const e=document.createElementNS("http://www.w3.org/2000/svg",tag);
    Object.entries(attrs).forEach(([key,value])=>e.setAttribute(key,value));
    if(text!==undefined)e.textContent=text;return e;
  };
  const by=new Map(M.nodes.map(n=>[n.id,n]));
  const closedInputs=[...document.querySelectorAll(".closures input")];
  const closed=()=>closedInputs.filter(input=>input.checked).map(input=>input.value);
  const profile=new Map(M.profiles.map(p=>[p.id,p]));
  const cards=new Map();
  let active="fastest";
  for(const item of M.nodes){
    for(const field of [$("start"),$("end")]){
      const opt=make("option",item.name);opt.value=item.id;field.append(opt);
    }
  }
  $("start").value="gate";$("end").value="studio";
  for(const p of M.profiles){
    const b=make("button");b.type="button";b.className="card";b.id="show-"+p.id;
    const name=make("strong",p.label),numeral=make("span"),facts=make("span");
    numeral.className="time";b.append(name,numeral,facts);
    b.addEventListener("click",()=>{active=p.id;draw();});
    $("cards").append(b);cards.set(p.id,{b,numeral,facts});
  }
  function labelTime(t){
    const seconds=Math.round(t/100);
    return seconds<60?seconds+" sec":Math.floor(seconds/60)+"m "+String(seconds%60).padStart(2,"0")+"s";
  }
  function labelTrip(route){
    return route.distance+" m · "+route.uncovered+" m exposed · "+
      (route.stairs===0?"no stairs":route.stairs===1?"1 stair segment":route.stairs+" stair segments");
  }
  function map(route,blocked){
    const svg=$("map-svg");
    const activeIds=new Set(route?route.segments.map(e=>e.id):[]);
    const top=vector("g",{"aria-hidden":"true"});
    top.append(vector("path",{class:"map-park",d:"M19 40Q184 2 320 41L448 20 486 136 376 164 199 146 72 153 19 103Z"}));
    top.append(vector("path",{class:"map-water",d:"M52 396Q138 369 174 399T311 431H39Z"}));
    for(let y=20;y<431;y+=40) top.append(vector("path",{class:"map-grid",d:"M0 "+y+"h680"}));
    for(let x=20;x<680;x+=40) top.append(vector("path",{class:"map-grid",d:"M"+x+" 0v431"}));
    top.append(vector("path",{class:"building",d:"M105 189l54-41 46 31-67 45Zm268 58 86-56 24 30-86 58ZM473 326l99-3v58h-99Z"}));
    top.append(vector("text",{x:32,y:417,class:"map-note"},"FICTIONAL PLAN · NOT TO SCALE"));
    const lines=vector("g",{"aria-hidden":"true"});
    for(const e of M.edges){
      const a=by.get(e.a),b=by.get(e.b);
      const positions={x1:a.x,y1:a.y,x2:b.x,y2:b.y};
      lines.append(vector("line",{...positions,class:"edge"+(e.steps?" stairs":"")+(e.cover?" cover":"")+(blocked.includes(e.id)?" closed":"")}));
      if(blocked.includes(e.id)) lines.append(vector("text",{class:"edge-cross",x:(a.x+b.x)/2,y:(a.y+b.y)/2+7,"text-anchor":"middle"},"×"));
    }
    for(const e of M.edges.filter(item=>activeIds.has(item.id))){
      const a=by.get(e.a),b=by.get(e.b);const positions={x1:a.x,y1:a.y,x2:b.x,y2:b.y};
      lines.append(vector("line",{...positions,class:"edge active-halo"}),vector("line",{...positions,class:"edge active"+(e.steps?" stairs":"")+(e.cover?" cover":"")}));
    }
    const landmarks=vector("g",{});
    for(const n of M.nodes){
      const isStart=n.id===$("start").value;
      const isEnd=n.id===$("end").value;
      const selected=isStart&&isEnd?"S/E":isStart?"S":isEnd?"E":"";
      const dot=vector("g",{id:"map-"+n.id,class:"landmark"+(isStart?" start":"")+(isEnd?" end":""),role:"button",tabindex:"0",
        "aria-label":"Set destination to "+n.name+(isEnd?" (current destination)":"")});
      dot.append(vector("circle",{cx:n.x,cy:n.y,r:selected?15:12}),
        vector("text",{x:n.x,y:n.y+(n.id==="lookout"||n.id==="cross"?29:-20),class:"node-name","text-anchor":"middle"},n.name));
      if(selected)dot.append(vector("text",{x:n.x,y:n.y+4,class:"node-initial","text-anchor":"middle"},selected));
      const choose=()=>{$("end").value=n.id;draw();$("map-"+n.id).focus({preventScroll:true});};
      dot.addEventListener("click",choose);
      dot.addEventListener("keydown",event=>{
        if(event.key==="Enter"||event.key===" "){event.preventDefault();choose();}
      });
      landmarks.append(dot);
    }
    svg.replaceChildren(
      vector("title",{id:"map-title"},"Interactive map of fictional Juniper Campus"),
      vector("desc",{id:"map-desc"},route?
        "Selected route: "+route.path.map(id=>by.get(id).name).join(" to ")+". Activate a landmark to change the destination. Text directions follow the map.":
        "There is no path matching the selected profile. Activate a landmark to change the destination. Text details follow the map."),
      top,lines,landmarks);
  }
  function draw(){
    const from=$("start").value,to=$("end").value,blocked=closed();
    const routes=new Map(M.profiles.map(p=>[p.id,M.solve(M,from,to,p.id,blocked)]));
    const route=routes.get(active);
    const p=profile.get(active);
    const obstacleText=blocked.length?"Closed: "+M.edges.filter(e=>blocked.includes(e.id)).map(e=>e.label).join(", ")+".":"No closures are active.";
    $("state-hint").textContent=obstacleText;
    for(const [id,{b,numeral,facts}] of cards){
      const r=routes.get(id);
      b.setAttribute("aria-pressed",String(id===active));
      numeral.textContent=r?labelTime(r.time):"No route";
      facts.textContent=r?labelTrip(r):"No path meets this profile.";
    }
    $("route-title").textContent=p.label+" · "+by.get(from).name+" to "+by.get(to).name;
    $("directions").replaceChildren();
    if(!route){
      $("reason").textContent=active==="stepfree"&&routes.get("fastest")?
        "No route without stairs connects these points under the current closures. The step-free option does not fall back to a staircase.":
        "No open path connects these points under the current closures.";
      $("route-detail").textContent="Choose another starting point, destination, or remove a simulated closure.";
    }else{
      $("reason").textContent=from===to?"You are already at the selected destination.":
        labelTime(route.time)+" estimated · "+labelTrip(route)+". "+p.rule;
      $("route-detail").textContent=active==="stepfree"?
        "Only stair presence is modeled. Ramps, surface conditions, doors, and slopes are not evaluated.":p.rule;
      route.segments.forEach((e,i)=>{
        const traits=[e.m+" m",e.cover?"covered":"uncovered"];
        if(e.steps)traits.push("contains stairs");
        const li=make("li");
        li.append(make("strong",by.get(route.path[i]).name+" → "+by.get(route.path[i+1]).name),
          document.createTextNode(": "+e.label+" ("+traits.join(", ")+")."));
        $("directions").append(li);
      });
    }
    map(route,blocked);
  }
  [$("start"),$("end"),...closedInputs].forEach(el=>el.addEventListener("change",draw));
  $("swap").addEventListener("click",()=>{
    const a=$("start").value;$("start").value=$("end").value;$("end").value=a;draw();
  });
  $("clear").addEventListener("click",()=>{closedInputs.forEach(input=>{input.checked=false;});draw();});
  draw();
})();
