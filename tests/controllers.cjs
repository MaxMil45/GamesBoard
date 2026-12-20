const {spawn} = require('node:child_process');
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const capture = async (page, name) => {
  if(process.env.GAMESBOARD_CAPTURES)
    await page.screenshot({path:require('node:path').join(process.env.GAMESBOARD_CAPTURES,name+'.png')});
};
const server = spawn('python',['-u','-c',`import server
http = server.ThreadingHTTPServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`],{windowsHide:true});
server.stderr.pipe(process.stderr);
(async()=>{
  let browser;
  try {
    const url=(await new Promise(resolve=>server.stdout.once('data',resolve))).toString().trim();
    const base=new URL('./',url).href;
    browser=await chromium.launch({channel:'msedge'});
    const tv=await browser.newPage({viewport:{width:1280,height:720}});
    tv.on('pageerror',console.error);
    await tv.goto(url);
    await tv.getByRole('button',{name:'Scan to join'}).click();
    assert.equal(await tv.locator('dialog b').textContent(),base);
    assert.equal(await tv.locator('dialog svg').count(),1);
    await tv.locator('dialog button').click();
    const count=Number(process.env.GAMESBOARD_PHONES || 6);
    const phones=await Promise.all(Array.from({length:count},async(_,i)=>{
      const viewport=[{width:360,height:800},{width:390,height:844},{width:430,height:932}][i%3];
      const page=await browser.newPage({viewport});
      page.setDefaultTimeout(6000);
      page.on('pageerror', console.error);
      await page.goto(base);
      await page.locator('select').selectOption(String(i+1));
      if(i===0) await capture(page,'lobby');
      await page.locator('#ready').click();
      await page.locator('#pad button').first().waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      return page;
    }));
    const getLobby=()=>tv.evaluate(()=>fetch('lobby').then(res=>res.json()));
    await tv.waitForFunction(async n=>(await (await fetch('lobby')).json()).ready===n,count);
    assert.equal((await getLobby()).ready,count);
    await tv.evaluate(()=>{intro(0);start(1)});
    await phones[0].locator('#private').getByText(/Secret targets/).waitFor();
    await capture(phones[0],'clues');
    await Promise.all(phones.slice(1).map(async p=>{
      await p.getByText('Word Orbit',{exact:true}).first().waitFor();
      assert.equal(await p.locator('#private').innerText(),'');
    }));
    await phones[0].reload();
    await phones[0].getByText(/Secret targets/).waitFor();
    await tv.evaluate(()=>{intro(6);start(1)});
    await phones[0].getByText('A1',{exact:true}).waitFor();
    await capture(phones[0],'sonar');
    assert(await phones[0].evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await phones[0].getByText('A1',{exact:true}).click();
    await tv.waitForFunction(()=>s.shots.length===1,null,{timeout:5000});
    console.log(count,'controllers, private clue recovery and shared shot passed');
  } finally {
    await browser?.close();
    server.kill();
  }
})();
