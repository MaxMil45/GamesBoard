const {chromium}=require("./browser.cjs"), assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch({channel:"msedge",args:["--disable-webgl"]});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(require("url").pathToFileURL(process.cwd()+"/index.html").href);
  await p.evaluate(()=>GamesBoardLoader.all());
  const click=name=>p.getByRole("button",{name}).first().click();
  const setup=async i=>p.evaluate(i=>{home();intro(i)},i);
  const launch=async()=>{await p.evaluate(()=>start(2));assert.ok(await p.evaluate(()=>validSave(matchSnapshot())))};
  // Previewing a pack should leave the match uninitialised.
  await setup(7);
  await click(/Carnival Pack/);
  await p.locator(".preview-hand img").first().waitFor();
  assert.ok(await p.locator(".preview-hand img").evaluateAll(images=>images.every(image=>{
    const rect=image.getBoundingClientRect();
    return rect.left>innerWidth*.56 && rect.right<=innerWidth;
  })));
  assert.ok(await p.evaluate(()=>!s.match && s.randomState===undefined));
  assert.ok(await p.locator(".setup-start").evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
  await click(/See the new cards/);
  await p.locator(".yk-gallery").waitFor();
  assert.equal(await p.locator(".yk-gallery li").count(),2);
  await click(/Got it/);
  await launch();
  assert.ok(await p.evaluate(()=>s.match.rules.carnival));
  await p.evaluate(()=>{
    intro(7);
    start(2,true,[1]);
    const hands=[[124,128,2,3,4],[5,30,80]],used=[...hands.flat(),1];
    s={...s,match:{...s.match,hands,pile:[1],deck:GamesBoardKnow.pack(s.match.rules).filter(id=>!used.includes(id)),
      color:0,current:0,phase:"play",drawn:null,exposed:null,called:null,bluff:null,shown:null,result:null}};
    know();
  });
  const snapshot=()=>p.evaluate(()=>JSON.stringify(s.match));
  const before=await snapshot();
  const gust=p.getByRole("button",{name:"Wild Gust",exact:true});
  await gust.hover();
  assert.match(await p.locator(".yk-hand p").innerText(),/random card/);
  await p.mouse.move(0,0);
  await p.getByRole("button",{name:"Red Spotlight",exact:true}).focus();
  assert.match(await p.locator(".yk-hand p").innerText(),/fewest cards/);
  assert.equal(await snapshot(),before);
  await setup(4);
  await click(/The Lost Isles/);
  await p.locator(".preview-atlas").waitFor();
  await click(/Starfall/);
  await p.locator(".preview-atlas").waitFor();
  await launch();
  assert.equal(await p.evaluate(()=>s.match.map),"orbit");
  await setup(2);
  for (const key of [/Starting cash/,/Rest Stop/,/Land on Start/,/Ends after/,/Ends with/,/Ends after/]) await click(key);
  await launch();
  assert.deepEqual(await p.evaluate(()=>[s.match.startingCash,s.match.bonus,s.match.doubleStart,s.match.limit]),[2000,true,true,6]);
  await setup(0);
  await click(/Sci-Fi/);
  await p.locator(".preview-words").waitFor();
  assert.equal(await p.locator(".preview-words canvas").count(),9);
  await click(/Mix in classic/);
  for(const id of await p.evaluate(()=>CodewordsThemes.ids.filter(id=>id!=="classic"))){
   await p.evaluate(id=>{home();localStorage.setItem("gamesboard:cw-theme",id);intro(0)},id);
   await launch();
   assert.equal(await p.evaluate(()=>s.match.board.filter(w=>CodewordsThemes.of(s.match.theme).words.includes(w)).length),13,id);
  }
  assert.deepEqual(errors,[]);
  console.log("All expansion setup, mixed boards and save checks passed");
 }finally{await b.close()}
})();
