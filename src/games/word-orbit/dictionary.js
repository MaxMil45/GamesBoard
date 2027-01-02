// The words a Codewords clue may use. Runs after src/vendor/words/english.js, and works offline.
globalThis.CodewordsDictionary = (() => {
  // Newer words, and capitalised words that dictionaries list but the word list leaves out.
  const extra = `zebrafish wifi app apps vlog vlogs vlogger vlogging minibeast minibeasts brekkie influencer influencers chav chavs popstar popstars boyband boybands girlband
    esports skatepark videogame videogames bestie besties onesie onesies prosecco sudoku covid lockdown lockdowns brexit tv tvs dvd dvds cd cds dj djs uk usa xray xrays
    lightsaber lightsabers romcom romcoms gamepad gamepads
    don't can't won't isn't aren't wasn't weren't doesn't didn't hasn't haven't couldn't shouldn't wouldn't i'm you're they're we're i've you've it's that's let's
    unfriend photobomb staycation crowdfunding livestream livestreams paywall chatbot chatbots deepfake metaverse crypto cryptocurrency bitcoin glamping hangry mansplain
    monday mondays tuesday tuesdays wednesday wednesdays thursday thursdays friday fridays saturday saturdays sunday sundays
    january february march april may june july august september october november december
    christmas xmas easter halloween hallowe'en hogmanay hanukkah diwali ramadan eid lent passover thanksgiving valentine valentines
    christian christianity catholic protestant jewish judaism muslim islam islamic hindu hinduism buddhist buddhism sikh bible koran quran god jesus buddha satan
    africa african america american americas antarctica antarctic arctic asia asian australia australian europe european oceania atlantic pacific mediterranean caribbean
    argentina argentinian austria austrian bangladesh bangladeshi belgium belgian brazil brazilian britain british briton brit bulgaria bulgarian cambodia cambodian canada canadian chile chilean china chinese
    colombia colombian croatia croatian cuba cuban cyprus cypriot czech denmark danish dane egypt egyptian england english ethiopia ethiopian fiji finland finnish france french germany german germans ghana ghanaian
    greece greek greeks greenland guatemala haiti haitian holland dutch hungary hungarian iceland icelandic india indian indonesia indonesian iran iranian iraq iraqi ireland irish israel israeli italy italian jamaica jamaican
    japan japanese jordan jordanian kenya kenyan korea korean kuwait lebanon lebanese libya libyan lithuania lithuanian luxembourg madagascar malaysia malaysian malta maltese mexico mexican mongolia mongolian morocco moroccan
    nepal nepalese netherlands nigeria nigerian norway norwegian pakistan pakistani palestine palestinian panama peru peruvian philippines filipino poland polish portugal portuguese qatar romania romanian russia russian
    scotland scottish scots scot senegal serbia serbian singapore slovakia slovenia somalia somali spain spanish spaniard sudan sweden swedish swede switzerland swiss syria syrian taiwan thailand thai tibet tibetan
    tunisia turkey turkish uganda ukraine ukrainian uruguay venezuela vietnam vietnamese wales welsh yemen zambia zimbabwe
    london londoner paris parisian rome roman romans venice venetian athens athenian berlin madrid moscow tokyo sydney hollywood bollywood broadway wembley wimbledon
    olympic olympics olympian paralympic paralympics viking vikings victorian victorians tudor tudors georgian elizabethan edwardian celtic celt saxon aztec inca mayan spartan trojan
    mars venus jupiter saturn neptune uranus pluto mercury earth aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces
    zeus hercules thor odin cupid santa oscar oscars grammy grammys nobel shakespearean dickensian orwellian arthurian nazi nazis communist marxist
    alpha bravo charlie delta echo foxtrot golf hotel juliet kilo lima mike oscar papa quebec romeo sierra tango uniform victor whiskey yankee zulu`;
  const plain = word => String(word ?? "").trim().normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]/g, "").toLowerCase();
  let words = null;
  function all() {
    return words ||= new Set([...globalThis.GamesBoardWordList.split(" "), ...extra.split(/\s+/).map(plain),
      // Every word on the Classic cards can be a clue too.
      ...(globalThis.GamesBoardOrbit?.source || []).map(plain)]);
  }
  // "well-known" counts when it is written as one word, or when each part is a word.
  function has(word) {
    const clean = plain(word), known = all();
    if (!clean) return false;
    return known.has(clean.replace(/-/g, "")) || clean.split("-").every(part => known.has(part));
  }
  return { has };
})();
