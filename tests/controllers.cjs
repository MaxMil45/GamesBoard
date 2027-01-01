const {spawn} = require('node:child_process');
const assert = require('node:assert/strict');
const {chromium}=require('./browser.cjs');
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
    // This is a test of the phones, so the TV draws as little as it can on machines without a graphics chip.
    await tv.addInitScript(()=>localStorage.setItem('gamesboard:quality','Low'));
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    await tv.getByRole('button',{name:'Players'}).click();
    assert.equal(await tv.locator('dialog b').textContent(),base);
    assert.equal(await tv.locator('dialog svg').count(),1);
    await tv.getByRole('button',{name:'Back to board'}).click();
    const count=6;
    const phones=await Promise.all(Array.from({length:count},async(_,i)=>{
      const viewport=[{width:360,height:800},{width:390,height:844},{width:430,height:932}][i%3];
      const page=await browser.newPage({viewport});
      page.setDefaultTimeout(20000);
      page.on('pageerror', console.error);
      await page.goto(base);
      await page.waitForFunction(() => document.querySelector('#connection').title === 'Connected');
      await page.locator('#name').fill(['Ana','Ben','Cy','Dee','Eli','Fay'][i]);
      await page.locator(`[data-seat="${i+1}"]`).last().click();
      if(i===0) await capture(page,'lobby');
      await page.locator('#join').click();
      await page.locator('#pad button').first().waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      return page;
    }));
    // A phone that slept can be left holding a request that will never be answered. Waking it asks again.
    let asks=0;
    await phones[1].route(/\/state\?/, route => { if(asks++) return route.continue(); });
    await phones[1].reload();
    for(let k=0;k<100&&!asks;k++) await phones[1].waitForTimeout(100);
    assert(asks,'the phone never asked for its turn');
    await phones[1].evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await phones[1].locator('#pad button').first().waitFor({timeout:8000});
    await phones[1].unroute(/\/state\?/);
    const getLobby=()=>tv.evaluate(()=>fetch('lobby').then(res=>res.json()));
    await tv.waitForFunction(async n=>(await (await fetch('lobby')).json()).ready===n,count);
    assert.equal((await getLobby()).ready,count);
    // Table talk reaches the TV from any seat, even with no game on, and the tray stays shut until asked for.
    await tv.waitForFunction(()=>phoneNames[1]==='Ben');
    assert.equal(await phones[1].locator('#cheer').isVisible(),false);
    await phones[1].getByRole('button',{name:'Table talk'}).click();
    assert(await phones[1].evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await capture(phones[1],'table-talk');
    await phones[1].getByRole('button',{name:'On fire'}).click();
    await tv.locator('.cheers').getByText(/^\S+ Ben$/).waitFor();
    await capture(tv,'table-talk-tv');
    await phones[1].getByRole('button',{name:'Table talk'}).click();
    // In Codewords the team that is playing cannot pull faces, but the other team can.
    await tv.evaluate(()=>{document.querySelector('.cheers').remove();localStorage.setItem('gamesboard:codewords-starter','0');intro(0);start(2);cheered(1,3);});
    assert.equal(await tv.locator('.cheers div').count(),0);
    await tv.evaluate(()=>cheered(2,3));
    assert.equal(await tv.locator('.cheers div').count(),1);
    // A 2 + 3 reaches the first hub. Check the phone seat follows bids and offers.
    await tv.evaluate(()=>{intro(2);start(2);const real=nextGameRandom,dice=[.2,.4];nextGameRandom=x=>dice.length?dice.shift():real(x);});
    // How to play and Players sit side by side, clear of the title in the middle.
    const [title,...help]=await tv.evaluate(()=>['header + .row h2','header .help-open','header .help-open + .help-open'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return {left:r.left,right:r.right};}));
    assert(title.right<=help[0].left,'How to play covers the title');
    assert(help[1].left-help[0].right<40,'Players is apart from How to play');
    const hub = await tv.evaluate(()=>GamesBoardHarbour.board[5].name);
    const press = (i,name) => phones[i].locator('#pad').getByRole('button',{name,exact:true}).click();
    await press(0,'Roll dice');
    await press(0,'Auction');
    // Both paddles open at once, whoever's turn it is, and nobody waits to be asked.
    const paddle = (i,name) => phones[i].locator('#sale').getByRole('button',{name,exact:true});
    await Promise.all([paddle(0,'Bid £10').waitFor(),paddle(1,'Bid £10').waitFor()]);
    await capture(phones[1],'auction');
    await capture(tv,'auction-tv');
    // A TV that freezes for longer than the whole clock must not knock the lot down unbid.
    await tv.evaluate(()=>{const until=Date.now()+15000;while(Date.now()<until);});
    await paddle(1,'£50').click();
    await phones[1].locator('#sale.lead').waitFor();
    await phones[0].locator('#sale').getByText('Ben is winning').waitFor();
    // The same price from both phones at the same instant: one bid counts and nothing breaks.
    await paddle(0,'Bid £60').click();
    await phones[0].locator('#sale.lead').waitFor();
    await phones[1].locator('#sale').getByText('Ana is winning').waitFor();
    const cash = await tv.evaluate(()=>s.match.players[1].cash);
    await tv.evaluate(()=>{const {id=0,lots}=s.match.auction;companion.act(1,'bid',60);companion.act(1,'bid',[id-1,lots[0],70]);companion.act(1,'bid',[id,lots[0],60]);companion.act(1,'bid',[id,lots[0],99999]);companion.act(5,'bid',[id,lots[0],70]);});
    assert.deepEqual(await tv.evaluate(()=>[s.match.auction.bid,s.match.auction.leader]),[60,0]);
    assert.equal(cash,1520); // Fair start: the second of two teams begins with £20 more.
    // Then the clock runs out by itself: once, twice, sold.
    await phones[1].locator('#call').filter({hasText:'Going once'}).waitFor();
    await phones[1].locator('#call').filter({hasText:'Going twice'}).waitFor();
    await tv.waitForFunction(()=>!s.match.auction,null,{timeout:12000});
    assert.equal(await tv.evaluate(()=>s.match.players[0].cash),1440);
    await phones[0].locator('.deed').filter({hasText:hub}).waitFor();
    await capture(phones[0],'wallet');
    // It is Ana's turn, but Ben can offer for the hub from his own phone. Ana turns down the first price.
    const deal = (i,name) => phones[i].locator('#deal').getByRole('button',{name}).click();
    await phones[1].getByRole('button',{name:/^Trade with .*Ana$/}).click();
    await deal(1,hub);
    await deal(1,/^\+£10$/);
    await capture(phones[1],'trade');
    await deal(1,'Send offer');
    await phones[0].locator('#deal').getByText('Ben offers a deal').waitFor();
    await capture(phones[0],'trade-offer');
    await capture(tv,'trade-tv');
    await deal(0,'Decline');
    await tv.waitForFunction(()=>!s.match.offer);
    // One refusal is final until the next turn. Ana can still make an offer herself.
    await phones[1].getByRole('button',{name:/^Trade with .*Ana$/}).waitFor({state:'detached'});
    await phones[0].getByRole('button',{name:/^Trade with .*Ben$/}).click();
    await deal(0,hub);
    await deal(0,/−£100$/);
    await phones[0].locator('#deal').getByText('Ben pays £100').waitFor();
    await deal(0,'Send offer');
    await phones[1].locator('#deal').getByText('Ana offers a deal').waitFor();
    await deal(1,'Accept');
    await press(0,'End turn');
    await phones[1].getByText('Roll dice',{exact:true}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.deeds[5].owner,...s.match.players.map(p=>p.cash)]),[1,1540,1420]);
    console.log('Oligopoly live auction on two phones, wallet and trade passed');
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
    const land = (i,name) => phones[i].locator('.isles').getByRole('button',{name}).click();
    await land(0,/^Yukon/);
    await land(0,/^Prairies/);
    // The TV follows the aim but leaves the controls and the cards to the phone.
    await tv.locator('.ri-duel').getByText('Prairies').waitFor();
    assert.equal(await tv.locator('.ri-list').count(),0);
    await land(0,/^Roll once$/);
    await phones[1].getByText('Ana attacks Prairies').waitFor();
    await capture(phones[1],'isles-defend');
    await land(1,'Defend');
    await phones[0].locator('.rolled').waitFor();
    await phones[0].getByRole('button',{name:'Roll once',exact:true}).waitFor();
    // An order from an earlier step, or from the wrong seat, changes nothing.
    await tv.evaluate(()=>{companion.act(0,'attack',[s.step-1,0,1,1]);companion.act(1,'cease',[s.step]);companion.act(0,'attack',[s.step,0,40,3]);});
    assert.equal(await tv.evaluate(()=>s.match.phase),'attack');
    assert.deepEqual(await tv.evaluate(()=>[turn,s.match.last.attack.length,s.match.last.defence.length]),[0,3,2]);
    // Each phone is sent its own cards and only a count of everyone else's.
    assert.deepEqual(await tv.evaluate(()=>{s.match.hands=[[1,2],[3]];const v=companion.view(0);return [v.hand,v.players.map(p=>p.cards),'hands' in v]}),[[1,2],[2,1],false]);
    // Both teams deploy at once, in any order.
    await tv.evaluate(()=>{const match=GamesBoardIsles.create(2,0,undefined,undefined,{quick:true});match.reserve.fill(0);match.phase='attack';intro(4);teams=2;s={match,settings:strategyPreferences(4),step:2,randomState:27};isles();});
    // The phone that waits says whose turn it is. It used to stay on its last page.
    await phones[1].locator('.isles').getByText(/ is attacking$/).waitFor();
    await tv.evaluate(()=>{intro(4);teams=2;s={match:GamesBoardIsles.create(2),settings:strategyPreferences(4),step:0,randomState:27};isles();});
    await phones[0].getByText('Place your armies').waitFor();
    await land(1,'Place for me');
    await phones[1].getByText(/Waiting for \S+ Ana\./).waitFor();
    await land(0,'Place for me');
    await phones[0].getByText('Reinforce',{exact:true}).waitFor();
    // Choosing countries in turns, then an auto-attack that settles a border in one order.
    await tv.evaluate(()=>{intro(4);teams=2;s={match:GamesBoardIsles.create(2,0,undefined,undefined,{draft:true,quick:true}),settings:strategyPreferences(4),step:0,randomState:27};isles();});
    await phones[0].getByText('Claim a country').waitFor();
    await capture(phones[0],'isles-claim');
    const bare = await tv.evaluate(()=>GamesBoardIsles.territories[GamesBoardIsles.open(s.match)[3]].name);
    await land(0,new RegExp('^'+bare));
    await phones[1].getByText('Claim a country').waitFor();
    await land(1,'Deal out the rest');
    await phones[1].getByText('Place your armies').waitFor();
    // The phone switches to the compact orbital map and orders an attack between stations.
    await tv.evaluate(()=>{
      const match=GamesBoardIsles.on("orbit").create(2,0,undefined,undefined,{quick:true});
      match.reserve.fill(0);
      match.phase="attack";
      match.owners[0]=0;
      match.owners[7]=1;
      match.armies[0]=20;
      s={match,settings:strategyPreferences(4),step:4,randomState:27};
      isles();
    });
    await phones[0].locator(".lands").getByRole("button",{name:/^Frost/}).click();
    await phones[0].locator(".lands").getByRole("button",{name:/^Quasar/}).click();
    await phones[0].getByRole("button",{name:/Auto-attack/}).click();
    await tv.waitForFunction(()=>s.match.last?.to===7);
    console.log("Starfall station crossing passed");
    // The Lost Isles bring their own map to the phone, and a whirlpool attack crosses it.
    await tv.evaluate(()=>{const match=GamesBoardIsles.on('lost').create(2,0,undefined,undefined,{quick:true});match.reserve.fill(0);match.phase='attack';match.owners[22]=0;match.owners[39]=1;match.armies[22]=20;s={match,settings:strategyPreferences(4),step:4,randomState:27};isles();});
    await phones[0].locator('.lands').getByRole('button',{name:/^Fernhollow/}).click();
    await phones[0].locator('.lands').getByRole('button',{name:/^Palm Haven/}).click();
    await phones[0].waitForTimeout(500);
    await capture(phones[0],'isles-lost');
    await phones[0].getByRole('button',{name:/Auto-attack/}).click();
    await tv.waitForFunction(()=>s.match.last?.to===39);
    console.log('Risky Isles Lost Isles map on a phone passed');
    // With extra sea routes, a phone can attack Australia from South Africa.
    await tv.evaluate(()=>{const match=GamesBoardIsles.on('routes').create(2,0,undefined,undefined,{quick:true});match.reserve.fill(0);match.phase='attack';match.owners[25]=0;match.owners[39]=1;match.armies[25]=20;s={match,settings:strategyPreferences(4),step:4,randomState:27};isles();});
    await phones[0].locator('.lands').getByRole('button',{name:/^Kalahari/}).click();
    await phones[0].locator('.lands').getByRole('button',{name:/^Kimberley/}).click();
    await phones[0].getByRole('button',{name:/Auto-attack/}).click();
    await tv.waitForFunction(()=>s.match.last?.to===39);
    console.log('Risky Isles extra sea routes on a phone passed');
    await tv.evaluate(()=>{const match=GamesBoardIsles.create(2,0,undefined,undefined,{quick:true});match.reserve.fill(0);match.phase='attack';match.armies[0]=30;s={match,settings:strategyPreferences(4),step:4,randomState:27};isles();});
    // The screen before this one lists the same lands, so wait for the attack to reach the phone.
    await phones[0].getByText(/^Tap an enemy next to your land/).waitFor();
    await land(0,/^Yukon/);
    await land(0,/^Prairies/);
    await capture(phones[0],'isles-attack');
    await land(0,/Auto-attack/);
    await phones[0].getByText('You took Prairies').waitFor({timeout:15000});
    assert.equal(await tv.evaluate(()=>s.match.owners[1]),0);
    console.log('Risky Isles controller attack and defence passed');
    // The Road of Life: start choice, a spin and the hand-over to the next seat.
    await tv.evaluate(()=>{
      document.body.classList.add('reduced-motion');
      intro(3);
      start(2);
      // Pin the spin so it lands on a plain space before graduation.
      s.randomState=2;
    });
    const road = (i,name) => phones[i].locator('.road').getByRole('button',{name});
    await road(0,/College/).waitFor();
    await capture(phones[0],'road-start');
    assert.equal(await phones[1].locator('.road .life-card').count(),0);
    await road(0,/College/).click();
    // A redraw that lands while a finger is down waits for it to lift, so the tap is not lost.
    const wheel = road(0,'Spin the wheel');
    await wheel.waitFor();
    await capture(phones[0],'road-spin');
    const held = await wheel.elementHandle();
    await wheel.hover();
    await phones[0].mouse.down();
    await tv.evaluate(()=>{s.match.log.push('A change');broadcast();});
    await phones[0].waitForTimeout(700);
    assert(await held.evaluate(node=>node.isConnected));
    await phones[0].mouse.up();
    await road(0,'End turn').waitFor();
    await capture(phones[0],'road-card');
    // An order from an earlier step, or from a team that is not playing, changes nothing.
    await tv.evaluate(()=>{companion.act(0,'go',[s.step-1,0]);companion.act(1,'go',[s.step,0]);});
    assert.equal(await tv.evaluate(()=>s.match.current),0);
    await road(0,'End turn').click();
    await road(1,/College/).waitFor();
    // Tuition is five loans. A card drawn on the way is random and can cost another, so ask the TV.
    const loans = await tv.evaluate(()=>s.match.players[0].loans);
    assert(loans>=5);
    await phones[0].locator('.road .bank.owing').filter({hasText:loans+' loans'}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.current,s.match.players[0].pos>0]),[1,true]);
    // A flick spins the wheel too, and every other choice has its own cards.
    await road(1,/College/).click();
    const dial = await road(1,'Spin the wheel').boundingBox();
    await phones[1].mouse.move(dial.x+dial.width/2,dial.y+dial.height/2);
    await phones[1].mouse.down();
    await phones[1].mouse.move(dial.x+dial.width/2+80,dial.y+dial.height/2+20,{steps:4});
    await phones[1].mouse.up();
    await tv.waitForFunction(()=>s.match.players[1].pos>0);
    const at = (phase,change) => tv.evaluate(([phase,change])=>{
      const R=GamesBoardRoad,m=R.create(2);
      Object.assign(m,{phase},change);
      Object.assign(m.players[0],{started:true,choice:'career',career:9,pos:R.laneStart.road1});
      Object.assign(m.players[1],{started:true,choice:'career',career:10});
      s={match:m,step:4,randomState:5};life();
    },[phase,change]);
    await at('house',{offer:{kind:'house',cards:[0,1,2]}});
    await road(0,/Terraced cottage/).waitFor();
    await capture(phones[0],'road-house');
    await road(0,/Terraced cottage/).click();
    await tv.waitForFunction(()=>s.match.players[0].house===1);
    await at('swap',{});
    await road(0,/Take .*Ben’s job/).click();
    await tv.waitForFunction(()=>s.match.players[0].career===10);
    await at('lawsuit',{});
    await road(0,/Ben/).click();
    await tv.waitForFunction(()=>s.match.players[0].cash===30000);
    await tv.locator('.rl-history').getByText(/Ana won £20,000 from \S+ Ben/).waitFor();
    console.log('Road of Life phone choices, spin, flick and turn handoff passed');
    // Codewords: seats 1, 3 and 5 against 2, 4 and 6. One phone on each team takes the key, and no other phone is sent it.
    await tv.evaluate(()=>{
      document.body.classList.add('reduced-motion');
      localStorage.setItem('gamesboard:codewords-starter','0');
      localStorage.removeItem('gamesboard:confirm');
      intro(0);
      start(2);
    });
    const spy = (i,name) => phones[i].locator('.codewords').getByRole('button',{name,exact:typeof name==='string'});
    const roles = i => tv.evaluate(i=>companion.view(i).roles.filter(role=>role!==null).length,i);
    await spy(2,'I’ll give the clues').waitFor();
    assert.deepEqual(await Promise.all([0,1,2,3].map(roles)),[0,0,0,0]);
    await capture(phones[2],'codewords-lead');
    await spy(2,'I’ll give the clues').click();
    await phones[2].getByLabel('Your clue').waitFor();
    await phones[0].getByText('Cy is thinking of a clue').waitFor();
    await spy(3,'I’ll give the clues').click();
    await tv.waitForFunction(()=>s.givers[1]);
    assert.deepEqual(await Promise.all([0,1,2,3].map(roles)),[0,0,25,25]);
    await tv.locator('.cw-action').getByText('Cy').first().waitFor();
    assert.equal(await tv.locator('#cw-clue-word').count(),0);
    // A word on the board is turned down on the clue-giver's phone alone.
    const boardWord = await tv.evaluate(()=>s.match.board[0]);
    await phones[2].getByLabel('Your clue').fill(boardWord.split(' ')[0]);
    await spy(2,'Give clue').click();
    await phones[2].getByText(/still visible on the board/).waitFor();
    assert.equal(await tv.getByText(/still visible on the board/).count(),0);
    const validClue = await tv.evaluate(()=>
      ['SIGNAL','VOYAGE','BEACON','CIPHER'].find(w=>!s.match.board.some(b=>b.toLowerCase()===w.toLowerCase())));
    await phones[2].getByLabel('Your clue').fill(validClue);
    // Typing survives a redraw.
    await tv.evaluate(()=>broadcast());
    await phones[2].waitForTimeout(300);
    assert.equal(await phones[2].getByLabel('Your clue').inputValue(),validClue);
    await spy(2,'No limit').click();
    await capture(phones[2],'codewords-clue');
    await spy(2,'Give clue').click();
    await tv.waitForFunction(()=>s.match.phase==='guess');
    // The clue-giver and the other team cannot touch the cards. Either guesser can.
    const [first,second] = await tv.evaluate(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft);
    assert.deepEqual(await tv.evaluate(()=>[0,1,2,3,4].map(i=>companion.open(i).join())),['guess','','','','guess']);
    await spy(0,first).click();
    await capture(phones[0],'codewords-guess');
    await spy(0,'Reveal '+first).click();
    await tv.waitForFunction(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft.length===8);
    // A pick is cleared when a teammate's reveal arrives, so wait for it first.
    await spy(4,new RegExp('^'+first+'.*revealed')).waitFor();
    await spy(4,second).click();
    await spy(4,'Reveal '+second).click();
    await tv.waitForFunction(()=>GamesBoardOrbit.clueSummary(s.match).targetsLeft.length===7);
    assert.equal(await roles(0),2);
    await phones[0].reload();
    await spy(0,'End guessing').click();
    await phones[3].getByLabel('Your clue').waitFor();
    // Buttons on the TV's page are out of reach, so no phone can press for the other team.
    assert.equal(await phones[0].evaluate(()=>fetch('state?seat=1',{headers:{'X-Player':localStorage.getItem('gamesboard-token')}}).then(r=>r.json()).then(v=>v.controls.length)),0);
    // A clue-giver who leaves the table can be replaced by a teammate.
    await tv.evaluate(()=>{const {4:gone,...rest}=lobbyPlayers;seatsChanged(rest);});
    await phones[1].getByText(/Dee has left the table/).waitFor();
    // Everyone on the winning side has won, and each name goes on tonight's score.
    await tv.evaluate(()=>{GamesBoardParty.resetNight();const m=s.match;m.phase='guess';m.current=0;m.clue={word:'Zephyr',number:9,team:0};m.guessesMax=10;m.guessesUsed=0;
      const left=m.key.flatMap((role,i)=>role===0&&!m.revealed[i]?[i]:[]);left.slice(1).forEach(i=>m.revealed[i]=true);words();companion.act(0,'guess',[s.step,left[0]]);});
    await tv.waitForFunction(()=>s.completed);
    assert.deepEqual(await tv.evaluate(()=>s.winners),[1,3,5]);
    for (const n of [0,2,4]) await phones[n].getByText('You win! 🏆').waitFor();
    await phones[1].locator('#night').getByText(/👑 (\S+ )?Cy/).waitFor();
    await capture(phones[1],'tonight');
    console.log('Codewords team phones, private key, clues, guesses and shared wins passed');
    // Guess Which: every phone has its own secret face, question box and board, and never learns the other face.
    await tv.evaluate(()=>{
      for (const key of Object.keys(localStorage)) if (key.startsWith('gamesboard:gw-')) localStorage.removeItem(key);
      intro(5);
      start(2);
    });
    const gwSecrets = await tv.evaluate(()=>s.match.sides.map(side=>GuessWhichFaces.people[side.secret].name));
    for (const n of [0,1]) await phones[n].locator('.faces .secret b').filter({hasText:gwSecrets[n]}).waitFor();
    const told = n => tv.evaluate(n=>JSON.stringify(companion.view(n)),n);
    for (const n of [0,1]) assert.equal(JSON.parse(await told(n)).secret,await tv.evaluate(n=>s.match.sides[n].secret,n));
    assert(!(await told(0)).includes('"sides"'));
    await phones[0].getByRole('button',{name:'Hide your mystery face'}).click();
    assert.equal(await phones[0].locator('.faces .secret b').innerText(),'Hidden');
    await phones[0].getByLabel('Your question').fill('Do they have a hat or glasses?');
    await phones[0].getByText(/will answer/).waitFor();
    if (process.env.GAMESBOARD_CAPTURES) await phones[0].screenshot({path:process.env.GAMESBOARD_CAPTURES+'/guess-which-phone.png',fullPage:true});
    await phones[0].getByRole('button',{name:'Ask',exact:true}).click();
    // The TV says nothing until the other player answers.
    await phones[1].getByRole('button',{name:'Yes',exact:true}).waitFor();
    assert.equal(await tv.evaluate(()=>s.match.phase),'answer');
    await phones[1].getByRole('button',{name:await tv.evaluate(()=>GamesBoardOdd.ai(s.match).yes?'Yes':'No'),exact:true}).click();
    await tv.waitForFunction(()=>s.match.current===1);
    assert.equal(await tv.evaluate(()=>s.match.sides[0].asked[0].text),'Do they have a hat or glasses?');
    // Something no picture can tell goes to the other team, whose phone answers it.
    await phones[1].getByLabel('Your question').fill('Would they win a quiz?');
    await phones[1].getByRole('button',{name:'Ask',exact:true}).click();
    await phones[0].getByRole('heading',{name:'Would they win a quiz?'}).waitFor();
    if (process.env.GAMESBOARD_CAPTURES) await phones[0].screenshot({path:process.env.GAMESBOARD_CAPTURES+'/guess-which-answer.png'});
    await phones[0].getByRole('button',{name:'Yes',exact:true}).click();
    await phones[1].locator('.crowd button').nth(4).click();
    await tv.waitForFunction(()=>s.match.sides[1].flipped[4]);
    await phones[1].getByRole('button',{name:'Done',exact:true}).click();
    // Typing a name lines up a guess instead of asking.
    await phones[0].getByLabel('Your question').fill('is it '+gwSecrets[1]+'?');
    await phones[0].getByRole('button',{name:'Ask',exact:true}).click();
    await phones[0].getByRole('button',{name:'Guess '+gwSecrets[1],exact:true}).click();
    // The first player got it right, so the second has one last guess on their phone, and it can only be a guess.
    await phones[1].getByRole('heading',{name:'One last guess!'}).waitFor();
    assert.equal(await phones[1].getByLabel('Your question').count(),0);
    const missed=await tv.evaluate(()=>s.match.sides[1].flipped.findIndex((down,id)=>!down&&id!==s.match.sides[0].secret));
    await phones[1].locator('.crowd button').nth(missed).click();
    await phones[1].getByRole('button',{name:/^Guess /}).click();
    await tv.waitForFunction(()=>s.completed);
    assert.equal(await tv.evaluate(()=>s.match.winner),0);
    assert.match(await tv.locator('main').innerText(),/wins!/);
    console.log('Guess Which phone questions, answers, private faces and guesses passed');
    // Battlefleet: each team places and sees only its own fleet; the TV keeps fleets hidden.
    await tv.evaluate(()=>{document.body.classList.add('reduced-motion');intro(6);start(2)});
    await phones[0].locator('.tray .ship').first().waitFor();
    assert(await phones[0].evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    // Drag the first ship out of the tray to B1, tap to turn it, then let the phone place the rest.
    const cell = async (phone,n)=>{const b=await phone.locator('.chart').last().boundingBox();return [b.x+(n%10+.5)*b.width/10,b.y+(Math.floor(n/10)+.5)*b.height/10]};
    const drag = async (phone,node,to)=>{const b=await node.boundingBox();await phone.mouse.move(b.x+8,b.y+b.height/2);await phone.mouse.down();await phone.mouse.move(b.x+30,b.y);await phone.mouse.move(...to);await phone.mouse.up()};
    await drag(phones[0],phones[0].locator('.tray .ship').first(),await cell(phones[0],10));
    await tv.waitForFunction(()=>s.match.sides[0].ships[0]?.cells.join()==='10,11,12,13,14');
    await phones[0].waitForTimeout(300);
    await phones[0].locator('.chart .ship').click();
    await tv.waitForFunction(()=>s.match.sides[0].ships[0]?.cells.join()==='10,20,30,40,50');
    assert.equal(await phones[1].locator('.chart .ship').count(),0);
    // Both sides place at the same time, in any order.
    await phones[1].getByRole('button',{name:'Place for me'}).click();
    await phones[1].getByRole('button',{name:'Ready'}).click();
    await phones[1].getByText('Fleet hidden').waitFor();
    await phones[0].getByRole('button',{name:'Place for me'}).click();
    await phones[0].getByRole('button',{name:'Mix them up'}).waitFor();
    assert.equal(await phones[0].locator('.chart .ship').count(),5);
    await capture(phones[0],'fleet');
    await phones[0].getByRole('button',{name:'Ready'}).click();
    await tv.waitForFunction(()=>s.match.phase==='battle');
    assert.equal(await tv.locator('.bf-private').count(),0);
    const shooter = await tv.evaluate(()=>s.match.current);
    await phones[shooter].getByText('Your shot').waitFor();
    assert(await phones[1-shooter].locator('.fire').isDisabled());
    await phones[shooter].mouse.click(...await cell(phones[shooter],0));
    await capture(phones[shooter],'fleet-aim');
    await phones[shooter].getByRole('button',{name:'Fire at A1'}).click();
    await tv.waitForFunction(()=>s.match.history.length===1,null,{timeout:5000});
    // The other team's own map shows the incoming peg, and a spectator sees no fleet.
    const target = 1-shooter;
    await phones[target].locator('.mini > .hit, .mini > .miss').first().waitFor();
    // A late tap from the last turn does nothing, and nobody's phone is sent the other fleet.
    await tv.evaluate(i=>companion.act(i,'fire',1),1-target);
    assert.equal(await tv.evaluate(()=>s.match.history.length),1);
    assert.equal(await tv.evaluate(()=>[0,1].some(i=>JSON.stringify(companion.view(i)).includes(JSON.stringify(GamesBoardFleet.fleetRows(s.match,1-i))))),false);
    assert.equal(await phones[2].locator('.chart').count(),0);
    console.log('Battlefleet private fleets and phone firing passed');
    // You Know: private hands, a race to catch a silent player, and a doubted Wild Draw Four.
    const dealCards=(hands,top)=>tv.evaluate(([hands,top])=>{
      intro(7);
      start(2);
      const used=[...hands.flat(),top];
      s={...s,match:{...s.match,hands,pile:[top],deck:GamesBoardKnow.pack().filter(id=>!used.includes(id)),color:GamesBoardKnow.cards[top].color,
        dir:1,current:0,phase:'play',drawn:null,exposed:null,called:null,bluff:null,shown:null,result:null}};
      know();
    },[hands,top]);
    const inHand = (i,name) => phones[i].locator('.know').getByRole('button',{name,exact:true});
    await dealCards([[2,27],[5,30,80]],1);
    await inHand(0,'Red 2').click();
    await capture(phones[0],'know-turn');
    await inHand(0,'Play Red 2').click();
    const shout=await phones[1].locator('.know .grab').innerText();
    assert.match(shout,/^Catch (\S+ )?Ana!$/);
    await phones[1].locator('.know .grab').click();
    await tv.waitForFunction(()=>s.match.hands[0].length===3);
    // Too late to catch twice, to act out of turn or to repeat an old order.
    await tv.evaluate(()=>{companion.act(1,'catch',[0]);companion.act(0,'draw',[s.match.tick]);companion.act(1,'draw',[s.match.tick-1]);});
    assert.deepEqual(await tv.evaluate(()=>s.match.hands.map(h=>h.length)),[3,3]);
    assert.deepEqual(await tv.evaluate(()=>[companion.view(0).hand.length,'hands' in companion.view(0),JSON.stringify(companion.view(0)).includes('guilty')]),[3,false,false]);
    assert.equal(await tv.locator('.yk-card').count(),0);
    await dealCards([[104,2,3,7,27,54,100],[5,30,80]],1);
    await inHand(0,'Red 2').waitFor();
    await inHand(0,'Wild Draw Four').click();
    await phones[0].getByText('You still hold red. If they challenge, you draw 4.').waitFor();
    await inHand(0,'Blue').click();
    await inHand(1,'Challenge').click();
    await phones[1].getByText('Ana’s hand, only for you').waitFor();
    assert.equal(await phones[0].getByText('only for you').count(),0);
    assert.deepEqual(await tv.evaluate(()=>[s.match.hands.map(h=>h.length),s.match.current]),[[10,3],1]);
    // A plain wild in that hand has no colour yet, wherever it sits.
    assert.ok(await phones[1].evaluate(()=>[...document.querySelectorAll('.know .fan img')].at(-1).src===KnowCards.picture(100)));
    console.log('You Know private hands, catching and challenge passed');
    // House rules from the phones: a long hand to swipe, flick to play, swap, stack and jump in.
    const houseDeal=(hands,top,rules)=>tv.evaluate(([hands,top,rules])=>{
      intro(7);
      start(2);
      const used=[...hands.flat(),top];
      s={...s,match:{...s.match,rules:{...GamesBoardKnow.RULES,...rules},pending:0,hands,pile:[top],deck:GamesBoardKnow.pack(rules).filter(id=>!used.includes(id)),color:GamesBoardKnow.cards[top].color,
        dir:1,current:0,phase:'play',drawn:null,exposed:null,called:null,bluff:null,shown:null,result:null}};
      know();
    },[hands,top,rules]);
    await houseDeal([[2,7,3,27,54,19,100,104,5,30,80,81],[23,60,61]],1,{stack:true,sevenZero:true});
    const strip=phones[0].locator('.know .strip');
    await strip.locator('button').nth(11).waitFor();
    assert(await strip.evaluate(n=>n.scrollWidth>n.clientWidth));
    await strip.evaluate(n=>n.scrollLeft=200);
    await capture(phones[0],'know-hand');
    // Flick the red two up onto the pile.
    await inHand(0,'Red 2').scrollIntoViewIfNeeded();
    const box=await inHand(0,'Red 2').boundingBox();
    await phones[0].mouse.move(box.x+box.width/2,box.y+box.height/2);
    await phones[0].mouse.down();
    await phones[0].mouse.move(box.x+box.width/2,box.y+box.height/2-90,{steps:4});
    await phones[0].mouse.up();
    await tv.waitForFunction(()=>s.match.current===1&&s.match.hands[0].length===11);
    await houseDeal([[7,3,4],[30,60,61]],1,{stack:true,sevenZero:true});
    await inHand(0,'Red 7').click();
    await inHand(0,'Play Red 7').click();
    await tv.waitForFunction(()=>s.match.hands[0].length===3&&s.match.hands[1].length===2);
    await houseDeal([[23,3,4],[48,60,61]],1,{stack:true});
    await inHand(0,'Red Draw Two').click();
    await inHand(0,'Play Red Draw Two').click();
    await inHand(1,'Pick up 2').waitFor();
    await capture(phones[1],'know-stack');
    await inHand(1,'Yellow Draw Two').click();
    await inHand(1,'Play Yellow Draw Two').click();
    await inHand(0,'Pick up 4').click();
    await tv.waitForFunction(()=>s.match.hands[0].length===6&&s.match.pending===0);
    await houseDeal([[2,3,4],[26,60,61]],1,{jumpIn:true});
    await tv.evaluate(()=>{s.match.pile=[2];s.match.hands[0]=[1,3,4];s.match.deck=s.match.deck.filter(id=>id!==2);know();});
    await tv.evaluate(()=>{const twin=GamesBoardKnow.cards.find(c=>c.id!==2&&c.color===0&&c.face===GamesBoardKnow.cards[2].face).id;s.match.current=1;s.match.hands=[[twin,4,5],[30,60,61]];s.match.deck=GamesBoardKnow.pack().filter(id=>![...s.match.hands.flat(),...s.match.pile].includes(id));know();});
    await phones[0].getByRole('button',{name:/^Jump in with/}).click();
    await tv.waitForFunction(()=>s.match.hands[0].length===2&&s.match.current===1);
    console.log('You Know swipe, flick, swap, stack and jump in passed');
    // Mischief cards: the phone explains each one, and a handed-on card is shown only to whoever gets it.
    await houseDeal([[116,28,55,3],[5,30,80]],1,{mischief:true});
    await inHand(0,'Red Hot Potato').click();
    await phones[0].getByText(/^Tap a card to hand to/).waitFor();
    await phones[0].getByText('Pass one of your cards to the next player.',{exact:false}).waitFor();
    await capture(phones[0],'know-potato');
    await inHand(0,'Yellow 3').click();
    await phones[1].getByText(/handed you Yellow 3/).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.hands[0],s.match.hands[1].includes(28),companion.view(0).event.passed,companion.view(1).event.passed]),[[55,3],true,null,28]);
    await houseDeal([[122,28,55],[5]],1,{mischief:true});
    await inHand(0,'Wild Trade').click();
    await inHand(0,'Green').click();
    await tv.waitForFunction(()=>s.match.hands[0].length===1&&s.match.hands[1].length===2&&s.match.color===2);
    await houseDeal([[120,28,55],[5,30]],1,{mischief:true});
    await inHand(0,'Wild Storm').click();
    await inHand(0,'Blue').click();
    await phones[1].locator('.know-flash').getByText('+1').waitFor();
    await tv.waitForFunction(()=>s.match.hands[1].length===3);
    console.log('You Know Mischief cards passed');
    await houseDeal([[124,28,55],[5,30]],1,{carnival:true});
    await inHand(0,"Red Spotlight").click();
    await inHand(0,"Play Red Spotlight").click();
    await tv.waitForFunction(()=>s.match.hands[1].length===4);
    await houseDeal([[128,28,55],[5,30]],1,{carnival:true});
    await inHand(0,"Wild Gust").click();
    await inHand(0,"Blue").click();
    await tv.waitForFunction(()=>s.match.event.gust && s.match.color===3);
    assert.ok(await tv.evaluate(()=>[0,1].every(i=>{
      const e=companion.view(i).event;
      return s.match.hands[i].includes(e.passed) && e.gust===true && !s.match.hands[1-i].includes(e.passed);
    })));
    console.log("Carnival cards and private gusts passed");
    // The rules are a press away on the phone, and the winner's phone says so.
    await phones[0].locator('#rules').click();
    await phones[0].getByRole('heading',{name:'How to play You Know'}).waitFor();
    await capture(phones[0],'how-phone');
    // The voice explains the game, and stops when asked or when the panel closes.
    await phones[0].evaluate(()=>{const play=HTMLMediaElement.prototype.play;window.heard=[];HTMLMediaElement.prototype.play=function(){heard.push(this);return play.call(this);};});
    await phones[0].getByRole('button',{name:'Listen'}).click();
    await phones[0].waitForFunction(()=>heard[0]?.src.endsWith('/rules-you-know.mp3')&&heard[0].currentTime>.2);
    await phones[0].getByRole('button',{name:'Stop'}).click();
    assert.equal(await phones[0].evaluate(()=>heard[0].paused),true);
    await phones[0].getByRole('button',{name:'Listen'}).click();
    await phones[0].waitForFunction(()=>heard[1]?.currentTime>0);
    await phones[0].getByRole('button',{name:'Got it'}).click();
    // The browser reports a closed panel a moment after the tap.
    await phones[0].waitForFunction(()=>heard[1].paused);
    await houseDeal([[2],[30,60,61]],1,{});
    await inHand(0,'Red 2').click();
    await inHand(0,'Play Red 2').click();
    await phones[0].getByRole('heading',{name:'You win! 🏆'}).waitFor();
    await phones[1].getByRole('heading',{name:'Ana wins!'}).waitFor();
    await capture(phones[0],'won-phone');
    await capture(tv,'won-tv');
    console.log('Phone rules and winner announcement passed');
    await tv.evaluate(()=>home());
    await tv.getByRole('button',{name:'Players'}).click();
    await tv.getByRole('button',{name:'Release',exact:true}).first().click();
    await tv.getByRole('button',{name:'Confirm release'}).click();
    await phones[0].waitForFunction(()=>document.body.dataset.seat==='0');
    await phones[1].locator('#edit').click();
    await phones[1].locator('#seats [data-seat="1"]:enabled').click({timeout:20000});
    await phones[1].locator('#join').click();
    await tv.waitForFunction(()=>phoneNames[0]==='Ben');
    console.log(count,'controllers, seat release and shared shots passed');
  } finally {
    await browser?.close();
    server.kill();
  }
})();
