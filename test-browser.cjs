const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const entry=process.argv[2]||"steplight.html";
const screenshots=process.env.STEPLIGHT_SHOTS;
async function verify(browser,tag,viewport,mobile){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,offline:true,deviceScaleFactor:mobile?2:1});
  try{
    const p=await ctx.newPage();
    const errors=[], external=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
    const get=id=>p.locator("#"+id),text=id=>get(id).innerText(),tap=el=>mobile?el.tap():el.click();
    const screenshot=async (name,loc)=>{
      if(!screenshots)return;
      fs.mkdirSync(screenshots,{recursive:true});
      const out=path.join(screenshots,tag+"-"+name+".png");
      if(loc)await loc.screenshot({path:out,animations:"disabled"});
      else await p.screenshot({path:out,animations:"disabled"});
    };
    await p.goto(pathToFileURL(path.resolve(__dirname,entry)).href);
    await p.getByRole("heading",{name:"StepLight."}).waitFor();
    assert.match(await p.getByText("Fictional campus.",{exact:true}).innerText(),/Fictional/);
    const layout=await p.evaluate(()=>{
      const a=document.querySelector(".controls").getBoundingClientRect(),b=document.querySelector(".map").getBoundingClientRect();
      return {noOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,top:a.top,below:b.top,
        mapWidth:document.querySelector("#map-svg").getBoundingClientRect().width};
    });
    assert.ok(layout.noOverflow && layout.mapWidth>250);
    assert.equal(layout.top!==layout.below,mobile,"mobile stacks, desktop uses columns");
    assert.match(await text("show-fastest"),/2m 11s[\s\S]*145 m exposed[\s\S]*1 stair/);
    assert.match(await text("show-stepfree"),/3m 34s[\s\S]*267 m[\s\S]*no stairs/);
    assert.match(await text("show-sheltered"),/4m 23s[\s\S]*0 m exposed/);
    assert.ok(await get("map-svg").locator("line.edge.active").count()===2);
    await screenshot("overview");
    await tap(get("show-stepfree"));
    assert.equal(await get("show-stepfree").getAttribute("aria-pressed"),"true");
    assert.match(await text("directions"),/North Ramp/);
    assert.doesNotMatch(await text("directions"),/contains stairs/);
    await tap(p.getByRole("checkbox",{name:"North Ramp",exact:true}));
    assert.match(await text("directions"),/Arcade Walk/);
    assert.doesNotMatch(await text("directions"),/North Ramp/);
    assert.equal(await get("map-svg").locator(".edge.closed").count(),1);
    await tap(p.getByRole("checkbox",{name:"Arcade Walk",exact:true}));
    assert.match(await text("reason"),/does not fall back to a staircase/);
    assert.equal(await get("directions").locator("li").count(),0);
    assert.equal(await get("map-svg").locator("line.edge.active").count(),0);
    await screenshot("no-route",p.locator(".result-block"));
    await tap(get("clear"));
    await tap(get("show-sheltered"));
    assert.match(await text("directions"),/Studio canopy/);
    assert.equal(await get("map-svg").locator("line.edge.active").count(),3);
    assert.match(await text("reason"),/0 m exposed/);
    await tap(get("swap"));
    assert.equal(await get("start").inputValue(),"studio");
    assert.equal(await get("end").inputValue(),"gate");
    await get("start").selectOption("gate");
    await get("end").selectOption("studio");
    const lookout=p.getByRole("button",{name:/Set destination to Lookout/});
    if(mobile) await tap(lookout.locator("circle"));
    else{await lookout.focus(); await lookout.press("Enter");}
    assert.equal(await get("end").inputValue(),"lookout");
    assert.match(await text("directions"),/contains stairs/);
    await tap(get("show-stepfree"));
    assert.match(await text("reason"),/No route without stairs/);
    await get("end").selectOption("gate");
    assert.match(await text("reason"),/already at the selected destination/);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log("PASS: "+tag+" "+entry+" real Chromium responsive layout, map & keyboard/touch, objective switches, closures, blocked stairs, text route and no external requests");
  }finally{await ctx.close();}
}
(async()=>{
  const launch={headless:true};
  if(process.env.CHROMIUM_PATH)launch.executablePath=process.env.CHROMIUM_PATH;
  const browser=await chromium.launch(launch);
  try{
    console.log("Chromium "+browser.version());
    await verify(browser,"desktop",{width:1440,height:960},false);
    await verify(browser,"mobile",{width:390,height:844},true);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
