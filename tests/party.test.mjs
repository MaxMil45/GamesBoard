import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/games/bright-sparks/engine.js';

const {GamesBoardQuiz: quiz} = globalThis;
const copy = array => [...array];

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
