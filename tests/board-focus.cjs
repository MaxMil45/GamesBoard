// Run with node tests/board-focus.cjs. Check focus and pointer previews in both renderers.
const {chromium}=require("./browser.cjs");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader"]});
 try {
  for(const flat of [false,true]) for(const game of [4,0]) {
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
   await page.evaluate(()=>GamesBoardLoader.all());
   await page.evaluate(([game,flat])=>{
    if(flat) {
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==="webgl2"?null:original.call(this,type,...args);
      };
    }
    intro(game);
    start(game===4?3:2);
   },[game,flat]);
   if(game===0){
     const clue = await page.evaluate(() => ["Moonbeam","Sunbeam","Starlight","Daybreak"].find(word =>
       GamesBoardOrbit.validateClue(s.match,word,2).ok));
     await page.locator(".cw-action input").fill("blorptastic");
     await page.getByRole("button",{name:"Give clue",exact:true}).click();
     await page.getByText(/"blorptastic" is not in the dictionary/).waitFor({timeout:5000});
     await page.locator(".cw-action input").fill(clue);
     await page.getByRole("button",{name:"Give clue",exact:true}).click();
   }
   const list=page.locator(game===4?".ri-list button":".cw-card-picker button");
   await list.first().waitFor();
   const board=page.locator(game===4?".ri-stage canvas":".cw-stage canvas");
   assert.equal(await board.evaluate(el=>!!el.getContext("2d")),flat);
   const match=()=>page.evaluate(()=>JSON.stringify(s.match));
   const before=await match();
   await list.nth(1).focus();
   await page.waitForTimeout(1000);
   const first=await board.screenshot();
   await list.nth(3).hover();
   await page.waitForTimeout(350);
   assert.ok(!first.equals(await board.screenshot()),"The marker should follow the picker");

   assert.equal(await match(),before);
   assert.deepEqual(errors,[]);
   console.log({game,flat,passed:true});
   await page.close();
  }
 } finally {await browser.close()}
})();
