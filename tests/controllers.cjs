const {spawn} = require('node:child_process');
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const capture = async (page, name) => {
  if(process.env.GAMESBOARD_CAPTURES)
    await page.screenshot({path:require('node:path').join(process.env.GAMESBOARD_CAPTURES,name+'.png')});
};
const server = spawn('python',['-u','-c',`import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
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
    await tv.getByRole('button',{name:'Back to board'}).click();
    const count=Number(process.env.GAMESBOARD_PHONES || 6);
    const phones=await Promise.all(Array.from({length:count},async(_,i)=>{
      const viewport=[{width:360,height:800},{width:390,height:844},{width:430,height:932}][i%3];
      const page=await browser.newPage({viewport});
      page.setDefaultTimeout(20000);
      page.on('pageerror', console.error);
      await page.goto(base);
      await page.waitForFunction(() => document.querySelector('#connection').textContent.includes('Connected'));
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
    // A 3 + 1 reaches the first hub. Check the phone seat follows bids and offers.
    await tv.evaluate(()=>{intro(2);start(2);s.randomState=27;});
    const hub = await tv.evaluate(()=>GamesBoardHarbour.board[4].name);
    const press = (i,name) => phones[i].locator('#pad').getByRole('button',{name,exact:true}).click();
    await press(0,'Roll dice');
    await press(0,'Auction');
    await press(0,'Bid £50');
    await phones[1].locator('#private').filter({hasText:'Team 1 leads at £50'}).waitFor();
    await press(1,'Pass');
    await press(0,'Trade');
    // With one possible partner the trade table opens straight away.
    await press(0,hub);
    await phones[0].locator('#private').filter({hasText:'Team 1 gives '+hub}).waitFor();
    await press(0,'−£100');
    await phones[0].locator('#private').filter({hasText:'Team 2 gives £100'}).waitFor();
    await press(0,'Send offer');
    await phones[1].locator('#private').filter({hasText:'Team 2 gives £100'}).waitFor();
    await press(1,'Accept');
    await press(0,'End turn');
    await phones[1].getByText('Roll dice',{exact:true}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.deeds[4].owner,...s.match.players.map(p=>p.cash)]),[1,1550,1400]);
    console.log('Oligopoly controller auction and trade passed');
    // A border battle hands control to the defender, then back to the attacker.
    await tv.evaluate(() => {
      intro(4);
      teams=2;
      const match=GamesBoardIsles.create(2);
      match.reserve.fill(0);
      match.phase='attack';
      match.armies[0]=6;
      match.armies[1]=3;
      s={match,settings:strategyPreferences(4),step:4,randomState:27};
      isles();
    });
    await press(0,'Yukon · 6');
    await press(0,'Prairies · 3');
    await press(0,'Attack with 3 dice');
    await phones[1].locator('#private').filter({hasText:'Yukon → Prairies'}).waitFor();
    await press(1,'Defend with 2 dice');
    await phones[0].getByText('Attack with 3 dice',{exact:true}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[turn,s.match.last.attack.length,s.match.last.defence.length]),[0,3,2]);
    console.log('Risky Isles controller attack and defence passed');
    // The Road of Life: start choice, a spin and the hand-over to the next seat.
    await tv.evaluate(()=>{
      document.body.classList.add('reduced-motion');
      intro(3);
      start(2);
      // Pin the spin so it lands on a plain space before graduation.
      s.randomState=2;
    });
    await press(0,'College · borrow £60,000');
    await press(0,'Spin the wheel');
    await press(0,'End turn');
    await phones[1].locator('#pad').getByRole('button',{name:'College · borrow £60,000',exact:true}).waitFor();
    await phones[0].locator('#private').filter({hasText:'3 loans'}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.players[0].loans,s.match.current,s.match.players[0].pos>0]),[3,1,true]);
    console.log('Road of Life controller start, spin and turn handoff passed');
    await tv.evaluate(()=>{
      document.body.classList.add('reduced-motion');
      localStorage.setItem('gamesboard:codewords-starter','0');
      intro(0);
      start(2);
    });
    await phones[0].locator('#private').getByText(/Secret targets/).waitFor();
    const avoid = await tv.evaluate(()=>'Avoid · '+s.match.board[s.match.key.indexOf('loss')]);
    assert.equal(await phones[0].locator('#private strong').innerText(),avoid);
    await capture(phones[0],'clues');
    await phones[0].getByRole('button',{name:'Hide clues'}).click();
    assert(await phones[0].locator('#private').isHidden());
    // Clue validation rejects a visible board word from the phone
    const boardWord = await tv.evaluate(()=>s.match.board[0]);
    await phones[0].locator('#clue-word').fill(boardWord);
    await press(0,'Give clue');
    await phones[0].locator('#status-note').filter({hasText:/still visible on the board/i}).waitFor();
    // Valid clue submitted from phone starts guessing phase
    const validClue = await tv.evaluate(()=>
      ['SIGNAL','VOYAGE','BEACON','CIPHER'].find(w=>!s.match.board.some(b=>b.toLowerCase()===w.toLowerCase())));
    await phones[0].locator('#clue-word').fill(validClue);
    await press(0,'Give clue');
    await tv.waitForFunction(()=>s.match.phase==='guess');
    const firstTarget = await tv.evaluate(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft[0]);
    await press(0,firstTarget);
    await tv.waitForFunction(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft.length===8);
    const remaining = await tv.evaluate(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft);
    assert.equal(remaining.length,8);
    await phones[0].waitForFunction(words=>
      document.querySelector('#private').firstChild?.textContent === 'Secret targets · '+words.join(' · '), remaining);
    assert(await phones[0].locator('#private').isHidden());
    await phones[0].reload();
    await phones[0].getByRole('button',{name:'Show clues'}).click();
    await Promise.all(phones.slice(1).map(async p=>{
      await p.getByText('Codewords',{exact:true}).first().waitFor();
      assert.equal(await p.locator('#private').innerText(),'');
    }));
    await phones[0].getByText(/Secret targets/).waitFor();
    assert.equal(await phones[0].locator('#private strong').innerText(),avoid);
    // Ending guessing hands the turn and private key to Team 2
    await press(0,'End guessing');
    await phones[1].locator('#private').getByText(/Secret targets/).waitFor();
    assert.equal(await phones[0].locator('#private').innerText(),'');
    console.log('Codewords controller clues, validation, privacy and turn handoff passed');
    // Guess Which: each team phone privately displays its own mystery face and never the opponent's.
    await tv.evaluate(()=>{
      document.body.classList.add('reduced-motion');
      localStorage.setItem('gamesboard:gw-bestof','1');
      localStorage.setItem('gamesboard:gw-autoflip','1');
      localStorage.setItem('gamesboard:gw-pickmode','deal');
      intro(5);
      start(2);
    });
    const gwSecrets = await tv.evaluate(()=>[
      GuessWhichData.characters[s.match.sides[0].secret].name,
      GuessWhichData.characters[s.match.sides[1].secret].name,
    ]);
    await phones[0].locator('#private').filter({hasText:'Your mystery face · '+gwSecrets[0]}).waitFor();
    await phones[1].locator('#private').filter({hasText:'Your mystery face · '+gwSecrets[1]}).waitFor();
    // Whole words only: the name Bea is also inside the trait "Beard".
    const names = async p => (await p.locator('#private').innerText()).split(/[^A-Za-z]+/);
    assert(!(await names(phones[0])).includes(gwSecrets[1]));
    assert(!(await names(phones[1])).includes(gwSecrets[0]));
    await phones[0].getByRole('button',{name:'Hide mystery'}).click();
    assert(await phones[0].locator('#private').isHidden());
    await phones[0].getByRole('button',{name:'Show mystery'}).click();
    assert(!(await phones[0].locator('#private').isHidden()));
    await press(0,'Hat?');
    await tv.waitForFunction(()=>s.match.current===1);
    await phones[1].locator('#pad').getByRole('button',{name:'Glasses?',exact:true}).waitFor();
    console.log('Guess Which private mystery cards and turn handoff passed');
    // Battlefleet: each team places and sees only its own fleet; the TV keeps fleets hidden.
    await tv.evaluate(()=>{document.body.classList.add('reduced-motion');intro(6);start(2)});
    await phones[0].getByText('Shuffle',{exact:true}).waitFor();
    assert(await phones[0].evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await press(0,'Shuffle');
    await phones[0].locator('#private .bf-map .c-S').first().waitFor();
    assert.equal(await phones[0].locator('#private .bf-map .c-S').count(),17);
    await capture(phones[0],'fleet');
    assert.equal(await phones[1].locator('#private .bf-map .c-S').count(),0);
    await press(0,'Ready · hand over');
    await press(1,'Shuffle');
    await phones[1].locator('#private .bf-map .c-S').first().waitFor();
    assert.equal(await phones[1].locator('#private .bf-map .c-S').count(),17);
    await press(1,'Start battle');
    await tv.waitForFunction(()=>s.match.phase==='battle');
    assert.equal(await tv.locator('.bf-private').count(),0);
    const shooter = await tv.evaluate(()=>s.match.current);
    await phones[shooter].locator('#pad.fleet').waitFor();
    await press(shooter,'A1');
    await tv.waitForFunction(()=>s.match.history.length===1,null,{timeout:5000});
    // The other team's own map shows the incoming peg, and a spectator sees no fleet.
    const target = 1-shooter;
    await phones[target].locator('#private .bf-map .c-H, #private .bf-map .c-M').first().waitFor();
    assert.equal(await phones[2].locator('#private').innerText(),'');
    console.log('Battlefleet private fleets and phone firing passed');
    await tv.evaluate(()=>home());
    await tv.getByRole('button',{name:'Scan to join'}).click();
    await tv.getByRole('button',{name:'Release',exact:true}).first().click();
    await tv.getByRole('button',{name:'Confirm release'}).click();
    await phones[0].waitForFunction(()=>document.querySelector('select').value==='0');
    assert.equal(await phones[0].locator('#private').innerText(),'');
    await phones[1].locator('summary').click();
    await phones[1].locator('select').selectOption('1');
    await phones[1].waitForFunction(()=>!document.querySelector('#ready').disabled);
    console.log(count,'controllers, private clue recovery and shared shot passed');
  } finally {
    await browser?.close();
    server.kill();
  }
})();
