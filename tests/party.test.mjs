import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/games/word-orbit/engine.js';
import '../src/games/bright-sparks/engine.js';

const {GamesBoardQuiz: quiz, GamesBoardOrbit: orbit} = globalThis;
const copy = array => [...array];

test('Orbit roles never overlap, boards rotate and custom packs are case-insensitive', () => {
  assert.deepEqual(orbit.parse('Sun sun,MOON moon <script> 4'), ['sun','moon']);
  let last = [];
  for (const [mode,size,count] of [['easy',12,1],['standard',16,3],['expert',20,4]]) {
    const state = orbit.deal(mode,orbit.source,copy,last);
    assert.equal(state.board.length,size);
    assert.equal(state.danger.length,count);
    assert.equal(new Set([...state.targets,...state.danger]).size,5+count);
    assert.ok(!state.board.some(word => last.includes(word)));
    last = state.board;
  }
});

test('Orbit rejects unknown, repeated, peek and post-game guesses', () => {
  const s = orbit.deal('easy',orbit.source,copy);
  assert.equal(orbit.guess(s,'not a card'),false);
  s.peek = true;
  assert.equal(orbit.guess(s,s.targets[0]),false);
  s.peek = false;
  for (const target of s.targets) {
    assert.ok(orbit.guess(s,target));
    assert.equal(orbit.guess(s,target),false);
  }
  assert.deepEqual(orbit.status(s),{hits:5,misses:0,done:true,points:13});
  assert.equal(orbit.guess(s,s.danger[0]),false);
});

test('Orbit records danger separately from neutral misses', () => {
  const s = orbit.deal('easy',orbit.source,copy);
  orbit.guess(s,s.targets[0]);
  orbit.guess(s,s.board[6]);
  const resumed = JSON.parse(JSON.stringify(s));
  orbit.guess(resumed,s.danger[0]);
  assert.deepEqual(orbit.status(resumed),{hits:1,misses:1,done:true,points:2});
  orbit.guess(s,s.board[7]);
  orbit.guess(s,s.board[8]);
  assert.equal(s.roundOver,true);
});

test('Every included quiz question has four distinct choices and an explanation', () => {
  assert.ok(quiz.bank.length >= 66);
  assert.deepEqual(quiz.validate(quiz.bank),quiz.bank);
  assert.ok(quiz.bank.every(q => quiz.hints.get(q)?.length > 10));
});

test('Question packs reject duplicates, markup, missing answers and repeated options', () => {
  const good = 'Food|What fruit?|Pear|Nut|Bean|Pea';
  assert.deepEqual(quiz.validate([good,good.toLowerCase(),good.replace('Pear','PEA'),
    good.replace('Nut',''),good.replace('Pear','<img>'),null,'A|B|C|D|E',quiz.bank[0]],quiz.bank),[good]);
});

test('Quiz exhausts unseen questions before recycling and awards final wagers once', () => {
  const deck = quiz.deck(quiz.bank,quiz.bank.slice(3),20,copy);
  assert.equal(new Set(deck).size,20);
  assert.equal(deck.pop(),quiz.bank[0]);
  assert.equal(deck.pop(),quiz.bank[1]);
  assert.equal(deck.pop(),quiz.bank[2]);
  assert.deepEqual([quiz.award(true,false),quiz.award(false,false),quiz.award(true,true),quiz.award(false,true)],[1,0,3,-1]);
});
test('Quiz groups difficulty by round and favours least recent repeats', () => {
  const rounds = quiz.rounds(quiz.bank,[],4,copy).reverse();
  for (let i=4; i<rounds.length; i+=4) {
    assert.ok(Math.max(...rounds.slice(i-4,i).map(quiz.level)) <= Math.min(...rounds.slice(i,i+4).map(quiz.level)));
  }
  assert.equal(quiz.deck(quiz.bank,quiz.bank,20,copy).pop(),quiz.bank.at(-1));
});
