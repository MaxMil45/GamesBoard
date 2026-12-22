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
    // This is a test of the phones, so the TV draws as little as it can on machines without a graphics chip.
    await tv.addInitScript(()=>localStorage.setItem('gamesboard:quality','Low'));
    await tv.goto(url);
    await tv.getByRole('button',{name:'Players'}).click();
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
      await page.locator('#name').fill(['Ana','Ben','Cy','Dee','Eli','Fay'][i]);
      await page.locator(`[data-seat="${i+1}"]`).last().click();
      if(i===0) await capture(page,'lobby');
      await page.locator('#join').click();
      await page.locator('#pad button').first().waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      return page;
    }));
    const getLobby=()=>tv.evaluate(()=>fetch('lobby').then(res=>res.json()));
    await tv.waitForFunction(async n=>(await (await fetch('lobby')).json()).ready===n,count);
    assert.equal((await getLobby()).ready,count);
    // A 2 + 3 reaches the first hub. Check the phone seat follows bids and offers.
    await tv.evaluate(()=>{intro(2);start(2);const real=nextGameRandom,dice=[.2,.4];nextGameRandom=x=>dice.length?dice.shift():real(x);});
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
    await tv.evaluate(()=>{companion.act(1,'bid',60);companion.act(1,'bid',99999);companion.act(5,'bid',70);});
    assert.deepEqual(await tv.evaluate(()=>[s.match.auction.bid,s.match.auction.leader]),[60,0]);
    assert.equal(cash,1500);
    // Then the clock runs out by itself: once, twice, sold.
    await phones[1].locator('#call').filter({hasText:'Going once'}).waitFor();
    await phones[1].locator('#call').filter({hasText:'Going twice'}).waitFor();
    await tv.waitForFunction(()=>!s.match.auction,null,{timeout:12000});
    assert.equal(await tv.evaluate(()=>s.match.players[0].cash),1440);
    await phones[0].locator('.deed').filter({hasText:hub}).waitFor();
    await capture(phones[0],'wallet');
    // It is Ana's turn, but Ben can offer for the hub from his own phone. Ana turns down the first price.
    const deal = (i,name) => phones[i].locator('#deal').getByRole('button',{name}).click();
    await phones[1].getByRole('button',{name:'Trade with Ana'}).click();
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
    await phones[1].getByRole('button',{name:'Trade with Ana'}).waitFor({state:'detached'});
    await phones[0].getByRole('button',{name:'Trade with Ben'}).click();
    await deal(0,hub);
    await deal(0,/−£100$/);
    await phones[0].locator('#deal').getByText('Ben pays £100').waitFor();
    await deal(0,'Send offer');
    await phones[1].locator('#deal').getByText('Ana offers a deal').waitFor();
    await deal(1,'Accept');
    await press(0,'End turn');
    await phones[1].getByText('Roll dice',{exact:true}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.deeds[5].owner,...s.match.players.map(p=>p.cash)]),[1,1540,1400]);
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
    await tv.evaluate(()=>{intro(4);teams=2;s={match:GamesBoardIsles.create(2),settings:strategyPreferences(4),step:0,randomState:27};isles();});
    await phones[0].getByText('Place your armies').waitFor();
    await land(1,'Place for me');
    await phones[1].getByText('Waiting for Ana.').waitFor();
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
    await tv.evaluate(()=>{const match=GamesBoardIsles.create(2,0,undefined,undefined,{quick:true});match.reserve.fill(0);match.phase='attack';match.armies[0]=30;s={match,settings:strategyPreferences(4),step:4,randomState:27};isles();});
    // The screen before this one lists the same lands, so wait for the attack to reach the phone.
    await phones[0].getByText('Tap a land to attack from.').waitFor();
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
    await press(0,'College · borrow £60,000');
    // A redraw that lands while a finger is down waits for it to lift, so the tap is not lost.
    const wheel = phones[0].locator('#pad').getByRole('button',{name:'Spin the wheel',exact:true});
    await wheel.waitFor();
    const held = await wheel.elementHandle();
    await wheel.hover();
    await phones[0].mouse.down();
    await tv.evaluate(()=>broadcast());
    await phones[0].waitForTimeout(700);
    assert(await held.evaluate(node=>node.isConnected));
    await phones[0].mouse.up();
    await press(0,'End turn');
    await phones[1].locator('#pad').getByRole('button',{name:'College · borrow £60,000',exact:true}).waitFor();
    // Tuition is three loans. The card drawn on the way is random and can cost a fourth, so ask the TV.
    const loans = await tv.evaluate(()=>s.match.players[0].loans);
    assert(loans>=3);
    await phones[0].locator('#private').filter({hasText:loans+' loans'}).waitFor();
    assert.deepEqual(await tv.evaluate(()=>[s.match.current,s.match.players[0].pos>0]),[1,true]);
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
    await phones[0].getByText('The board can answer that').waitFor();
    if (process.env.GAMESBOARD_CAPTURES) await phones[0].screenshot({path:process.env.GAMESBOARD_CAPTURES+'/guess-which-phone.png',fullPage:true});
    await phones[0].getByRole('button',{name:'Ask',exact:true}).click();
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
    await tv.waitForFunction(()=>s.completed);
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
    assert.equal(await phones[2].locator('#private').innerText(),'');
    console.log('Battlefleet private fleets and phone firing passed');
    // You Know: private hands, a race to catch a silent player, and a doubted Wild Draw Four.
    const dealCards=(hands,top)=>tv.evaluate(([hands,top])=>{
      intro(7);
      start(2);
      const used=[...hands.flat(),top];
      s={...s,match:{...s.match,hands,pile:[top],deck:GamesBoardKnow.cards.map(c=>c.id).filter(id=>!used.includes(id)),color:GamesBoardKnow.cards[top].color,
        dir:1,current:0,phase:'play',drawn:null,exposed:null,called:null,bluff:null,shown:null,result:null}};
      know();
    },[hands,top]);
    const inHand = (i,name) => phones[i].locator('.know').getByRole('button',{name,exact:true});
    await dealCards([[2,27],[5,30,80]],1);
    await inHand(0,'Red 2').click();
    await capture(phones[0],'know-turn');
    await inHand(0,'Play Red 2').click();
    const shout=await phones[1].locator('.know .grab').innerText();
    assert.equal(shout,'Catch Ana!');
    await phones[1].locator('.know .grab').click();
    await tv.waitForFunction(()=>s.match.hands[0].length===3);
    // Too late to catch twice, to act out of turn or to repeat an old order.
    await tv.evaluate(()=>{companion.act(1,'catch',[0]);companion.act(0,'draw',[s.match.tick]);companion.act(1,'draw',[s.match.tick-1]);});
    assert.deepEqual(await tv.evaluate(()=>s.match.hands.map(h=>h.length)),[3,3]);
    assert.deepEqual(await tv.evaluate(()=>[companion.view(0).hand.length,'hands' in companion.view(0),JSON.stringify(companion.view(0)).includes('guilty')]),[3,false,false]);
    assert.equal(await tv.locator('.yk-card').count(),0);
    await dealCards([[104,2,3],[5,30,80]],1);
    await inHand(0,'Red 2').waitFor();
    await inHand(0,'Wild Draw Four').click();
    await phones[0].getByText('You still hold red. If they challenge, you draw 4.').waitFor();
    await inHand(0,'Blue').click();
    await inHand(1,'Challenge').click();
    await phones[1].getByText('Ana’s hand, only for you').waitFor();
    assert.equal(await phones[0].getByText('only for you').count(),0);
    assert.deepEqual(await tv.evaluate(()=>[s.match.hands.map(h=>h.length),s.match.current]),[[6,3],1]);
    console.log('You Know private hands, catching and challenge passed');
    // House rules from the phones: a long hand to swipe, flick to play, swap, stack and jump in.
    const houseDeal=(hands,top,rules)=>tv.evaluate(([hands,top,rules])=>{
      intro(7);
      start(2);
      const used=[...hands.flat(),top];
      s={...s,match:{...s.match,rules:{...GamesBoardKnow.RULES,...rules},pending:0,hands,pile:[top],deck:GamesBoardKnow.cards.map(c=>c.id).filter(id=>!used.includes(id)),color:GamesBoardKnow.cards[top].color,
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
    await tv.evaluate(()=>{const twin=GamesBoardKnow.cards.find(c=>c.id!==2&&c.color===0&&c.face===GamesBoardKnow.cards[2].face).id;s.match.current=1;s.match.hands=[[twin,4,5],[30,60,61]];s.match.deck=GamesBoardKnow.cards.map(c=>c.id).filter(id=>![...s.match.hands.flat(),...s.match.pile].includes(id));know();});
    await phones[0].getByRole('button',{name:/^Jump in with/}).click();
    await tv.waitForFunction(()=>s.match.hands[0].length===2&&s.match.current===1);
    console.log('You Know swipe, flick, swap, stack and jump in passed');
    // The rules are a press away on the phone, and the winner's phone says so.
    await phones[0].locator('#rules').click();
    await phones[0].getByRole('heading',{name:'How to play You Know'}).waitFor();
    await capture(phones[0],'how-phone');
    await phones[0].getByRole('button',{name:'Got it'}).click();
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
    assert.equal(await phones[0].locator('#private').innerText(),'');
    await phones[1].locator('#edit').click();
    await phones[1].locator('#seats [data-seat="1"]:enabled').click({timeout:20000});
    await phones[1].locator('#join').click();
    await tv.waitForFunction(()=>phoneNames[0]==='Ben');
    console.log(count,'controllers, private clue recovery and shared shot passed');
  } finally {
    await browser?.close();
    server.kill();
  }
})();
