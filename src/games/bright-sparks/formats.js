// The kinds of question in the quiz show that are more than words and four answers, and what they ask.
globalThis.GamesBoardFormats = (() => {
  // `say` is what the screen tells everyone to do. `picture` kinds need the TV.
  const STYLES = {
    classic:{ name:"Straight Question", icon:"❓", say:"Tap the right answer. Fast answers score more." },
    zoom:{ name:"Zoom Out", icon:"🔍", picture:true, say:"The picture zooms out. Tap as soon as you know it." },
    flag:{ name:"Flag Reveal", icon:"🚩", picture:true, say:"The flag appears bit by bit. Tap as soon as you know it." },
    emoji:{ name:"Picture Puzzle", icon:"🧩", picture:true, say:"Put the pictures together. What do they say?" },
    truth:{ name:"True or False", icon:"⚖️", say:"True or false? Be quick, the clock is short." },
    drip:{ name:"One by One", icon:"⏳", say:"Answers appear one at a time. Tap early if you’re sure." },
  };
  const table = text => text.trim().split("\n").map(row => row.split("|"));

  // Level (0 easy to 2 hard), topic, picture, answer, three others, and a fact.
  const zoom = table(`
0|0|🥑|Avocado|Kiwi fruit|Pear|Lime|An avocado is a fruit, and botanists call it a berry.
0|0|🍉|Watermelon|Strawberry|Tomato|Dragon fruit|A watermelon is more than nine tenths water.
1|0|🥨|Pretzel|Croissant|Bagel|Cinnamon roll|Pretzels get their brown shine from a dip in an alkaline bath before baking.
0|0|🍍|Pineapple|Mango|Corn on the cob|Artichoke|One pineapple plant takes well over a year to grow its first fruit.
1|0|🥥|Coconut|Walnut|Chestnut|Potato|A coconut can float across a sea and still grow where it lands.
1|0|🌮|Taco|Burrito|Pitta bread|Pancake|Tacos come from Mexico, where they are often made with corn tortillas.
0|0|🧀|Cheese|Butter|Sponge cake|Banana bread|Bubbles of gas make the holes in Swiss cheese.
2|0|🍤|Fried prawn|Corn dog|Chicken wing|Spring roll|Japanese cooks call prawns fried in batter ebi tempura.
0|1|🎸|Guitar|Violin|Banjo|Cello|Most guitars have six strings.
1|1|🎷|Saxophone|Trumpet|Trombone|French horn|A saxophone is made of brass but counts as a woodwind instrument.
1|1|🎻|Violin|Guitar|Harp|Ukulele|A violin has four strings, tuned to G, D, A and E.
0|1|🥁|Drum|Cake|Barrel|Lampshade|Drums are among the oldest instruments people have made.
1|1|📻|Radio|Microwave|Toaster|Suitcase|The first regular radio broadcasts began around 1920.
2|1|🎺|Trumpet|Saxophone|Bugle|Tuba|An ordinary trumpet has only three valves.
0|1|🍿|Popcorn|Cauliflower|Clouds|Marshmallows|A kernel pops when the water inside it turns to steam.
1|2|🏰|Castle|Church|Lighthouse|Railway station|Many castles had spiral stairs that made attackers climb with little room to fight.
0|2|👑|Crown|Birthday cake|Trophy|Candlestick|The crown used to crown British monarchs weighs over two kilograms.
1|2|🏺|Ancient pot|Teapot|Lamp|Trophy|The Greeks used tall jars called amphorae to carry wine and oil.
0|2|⚓|Anchor|Pickaxe|Key|Bow and arrow|Early anchors were simply heavy stones on a rope.
1|2|📜|Scroll|Newspaper|Carpet|Toilet roll|The ancient Egyptians made scrolls from papyrus, a plant that grew by the Nile.
2|2|🛡️|Shield|Badge|Kite|Door|Roman soldiers locked their shields together in a shape called the tortoise.
2|2|🧭|Compass|Pocket watch|Stopwatch|Speedometer|Chinese sailors were using magnetic compasses about a thousand years ago.
0|3|🎨|Artist’s palette|Pizza|Biscuit|Ladybird|Red, yellow and blue are the painter’s three primary colours.
1|3|🎭|Theatre masks|Lemons|Fried eggs|Balloons|The two masks stand for comedy and tragedy.
1|3|🧵|Reel of thread|Candle|Drinks can|Stack of coins|Thread is spun by twisting many short fibres together.
0|3|🧶|Ball of wool|Planet|Brain|Beach ball|One sheep can give several kilograms of wool a year.
0|3|📚|Books|Bricks|Suitcases|Sandwiches|The word library comes from the Latin word for book.
2|3|🖍️|Crayon|Lipstick|Candle|Carrot|Most wax crayons are made from paraffin wax and pigment.
1|3|💃|Dancer|Bullfighter|Witch|Superhero|Flamenco comes from Andalusia, in the south of Spain.
0|4|🦓|Zebra|Tiger|Skunk|Badger|No two zebras have the same stripes.
1|4|🐙|Octopus|Squid|Jellyfish|Starfish|An octopus has three hearts and blue blood.
0|4|🦋|Butterfly|Peacock|Parrot|Dragonfly|Butterflies taste with their feet.
1|4|🦔|Hedgehog|Porcupine|Mole|Beaver|A grown hedgehog has around five thousand spines.
0|4|🌵|Cactus|Cucumber|Broccoli|Pine tree|The spines of a cactus are really leaves.
1|4|🐢|Tortoise|Crocodile|Lizard|Snail|A tortoise’s shell is part of its skeleton, so it can never climb out.
0|4|🌻|Sunflower|Daisy|Lion|Dandelion|Young sunflowers turn to follow the sun across the sky.
2|4|🦉|Owl|Hawk|Turkey|Sloth|An owl can turn its head about 270 degrees.
2|4|🦚|Peacock|Parrot|Kingfisher|Pheasant|Only the male is a peacock. The female is a peahen.
0|5|🏀|Basketball|Orange|Pumpkin|Mars|The first basketball hoops were peach baskets.
0|5|🎾|Tennis ball|Lime|Green apple|Peach|Tennis balls at Wimbledon were white until 1986.
1|5|🎳|Tenpin bowling|Croquet|Snooker|Table football|A perfect game of tenpin bowling scores 300.
0|5|🎯|Dartboard|Roundabout|Traffic sign|Lollipop|The highest score with three darts is 180.
1|5|🏉|Rugby ball|Almond|Coconut|Loaf of bread|Early rugby balls were made around a pig’s bladder.
1|5|⚾|Baseball|Golf ball|Snowball|Cricket ball|A baseball is held together with 108 double stitches.
2|5|🎱|Pool ball|Bowling ball|Olive|Planet Earth|In pool, you lose at once if you pot the black too early.
2|5|🏓|Table tennis bat|Frying pan|Lollipop|Hand mirror|A table tennis ball weighs only 2.7 grams.
`).map(([level, topic, show, answer, a, b, c, fact]) => ({ level:+level, topic:+topic, show, prompt:"What is this?", answer, wrong:[a, b, c], fact }));

  // Level, country, three others, and a fact. The flags are the ones painted for Oligopoly.
  const flag = table(`
0|Japan|South Korea|China|Vietnam|The red disc stands for the sun.
0|Canada|Denmark|Austria|Switzerland|The maple leaf flag was first flown in 1965.
0|United States|Liberia|Malaysia|Australia|Fifty stars for the states, thirteen stripes for the first colonies.
0|United Kingdom|Iceland|Norway|New Zealand|The Union Flag joins the crosses of three patron saints.
0|Italy|Ireland|Hungary|Mexico|Italians call their flag the Tricolore.
0|France|The Netherlands|Russia|Italy|The blue, white and red date from the French Revolution.
0|Germany|Belgium|Spain|Romania|Germans call the three colours black, red and gold.
1|Ireland|Italy|Ivory Coast|India|The white stands for peace between the green and the orange.
1|Australia|New Zealand|Fiji|United Kingdom|The small stars make the Southern Cross.
1|South Korea|Japan|Taiwan|Singapore|The circle in the middle stands for balance in the universe.
1|Norway|Iceland|Denmark|Finland|The cross is shared by all the Nordic countries.
1|Portugal|Spain|Brazil|Morocco|The golden globe on it was a tool for finding the way at sea.
1|Egypt|Iraq|Syria|Yemen|The golden bird in the middle is the Eagle of Saladin.
1|Vietnam|China|Morocco|Turkey|The five points of the star stand for five groups of people.
1|Austria|Latvia|Poland|Denmark|Legend says the white band is where a duke’s belt kept his tunic clean in battle.
2|Morocco|Tunisia|Turkey|Vietnam|The green star is known as the Seal of Solomon.
2|Tunisia|Turkey|Algeria|Pakistan|Its crescent and star sit in a white disc like the sun.
2|Thailand|Costa Rica|North Korea|Cambodia|The flag looks the same either way up.
2|Philippines|Czechia|Cuba|Puerto Rico|In wartime the flag is flown with the red half on top.
2|Colombia|Ecuador|Venezuela|Romania|The yellow band takes up half of the flag.
2|Ecuador|Colombia|Venezuela|Bolivia|A condor spreads its wings above the shield.
2|Peru|Canada|Austria|Indonesia|Peruvians celebrate their flag every 7 June.
2|Czechia|Poland|Slovakia|Philippines|Czechia kept this flag when Czechoslovakia split in 1993.
2|Bulgaria|Hungary|Italy|Iran|The colours are white, green and red.
2|Latvia|Austria|Poland|Denmark|Latvia’s dark red has its own name: Latvian red.
2|Qatar|Bahrain|Latvia|Tunisia|The maroon came from red dye that darkened in the sun.
`).map(([level, show, a, b, c, fact]) => ({ level:+level, topic:0, show, prompt:"Whose flag is this?", answer:show, wrong:[a, b, c], fact }));

  // Level, topic, the question, the pictures, the answer, three others, and a fact.
  const emoji = table(`
0|0|Which food is this?|🌭 🐕|Hot dog|Meatball|Sausage roll|Fish finger|Hot dogs became popular in the United States in the late 1800s.
0|0|Which country is this?|👢 🍕 🛵|Italy|Spain|France|Mexico|On a map, Italy looks like a boot.
1|0|Which country is this?|🦘 🐨 🏄|Australia|South Africa|New Zealand|Brazil|Australia has more kangaroos than people.
1|0|Which city is this?|🗽 🍎 🚕|New York|London|Chicago|Las Vegas|New York is nicknamed the Big Apple.
2|0|Which country is this?|🧊 🌋 🐴|Iceland|Greenland|Norway|Chile|Iceland has more than thirty active volcano systems.
1|0|Which food is this?|🐑 🥧|Shepherd’s pie|Pork pie|Cornish pasty|Haggis|With beef instead of lamb, it is a cottage pie.
2|0|Which dish is this?|🐸 🕳️ 🍞|Toad in the hole|Bubble and squeak|Black pudding|Spotted dick|It is really sausages baked in Yorkshire pudding batter.
0|1|Which film is this?|🦁 👑|The Lion King|Madagascar|The Jungle Book|Zootopia|The film came out in 1994 and later became a stage musical.
0|1|Which film is this?|🧜‍♀️ 🌊 🦀|The Little Mermaid|Moana|Finding Nemo|Aquaman|The story was written by Hans Christian Andersen.
0|1|Which film is this?|🔎 🐠|Finding Nemo|Jaws|Shark Tale|Deep Blue Sea|Nemo is a clownfish. They live among the arms of anemones.
1|1|Which film is this?|🚢 🧊 💔|Titanic|Frozen|Jaws|Cast Away|Titanic won eleven Oscars.
1|1|Which film is this?|🦖 🏞️|Jurassic Park|King Kong|Ice Age|Godzilla|The T. rex roar was mixed from several animals, with a baby elephant among them.
1|1|Which film is this?|👽 🚲 🌕|E.T.|Alien|Star Trek|Men in Black|The bike flying past the Moon became the symbol of Steven Spielberg’s film company.
2|1|Which film is this?|🤫 🐑|The Silence of the Lambs|Babe|A Quiet Place|Shaun the Sheep|It is one of very few films to win all five of the main Oscars.
2|1|Which film is this?|🌧️ 👨|Rain Man|Singin’ in the Rain|Waterworld|The Rainmaker|Dustin Hoffman won an Oscar for the title role.
1|1|Which band is this?|👸 🎤 🎸|Queen|The Beatles|ABBA|The Rolling Stones|Freddie Mercury chose the name, and drew the band’s crest himself.
0|2|Who is this?|🍎 🌳 💡 👨‍🔬|Isaac Newton|Albert Einstein|Charles Darwin|Galileo|Newton himself told friends about watching an apple fall.
0|2|Who were they?|⚔️ 🛶 ❄️ 🧔|The Vikings|The Romans|The Aztecs|The Samurai|Real Viking helmets had no horns.
1|2|Which event is this?|👨‍🚀 👣 🌕|The Moon landing|The first space walk|The launch of Sputnik|The first flight|Neil Armstrong stepped onto the Moon in July 1969.
1|2|Which event is this?|🥖 🔥 🏙️ 1666|The Great Fire of London|The Gunpowder Plot|The French Revolution|The Blitz|It began in a bakery on Pudding Lane.
1|2|Who is this?|👩 👑 🐍 🏺|Cleopatra|Boudica|Joan of Arc|Helen of Troy|Cleopatra lived closer in time to us than to the building of the Great Pyramid.
2|2|Which legend is this?|🐴 🎁 🏛️ 🤫|The Trojan Horse|The Minotaur|Pegasus|The Golden Fleece|Greek soldiers were said to have hidden inside it.
2|2|Which event is this?|🍵 🌊 😡|The Boston Tea Party|The Opium War|The Spanish Armada|Dunkirk|In 1773 protesters threw 342 chests of tea into the harbour.
0|3|Which story is this?|👧 🔴 🐺|Little Red Riding Hood|Goldilocks|Snow White|Peter and the Wolf|The story was told aloud for centuries before anyone wrote it down.
0|3|Which story is this?|👧 🥣 🐻 🐻 🐻|Goldilocks|Hansel and Gretel|Rapunzel|Cinderella|In the first printed version the visitor was an old woman.
0|3|Which saying is this?|🌧️ 🐱 🐶|Raining cats and dogs|Every dog has its day|Let sleeping dogs lie|A wet weekend|The saying has been in print since the 1600s.
1|3|Which saying is this?|🍰 🚶|A piece of cake|Walk the line|Have your cake and eat it|Selling like hot cakes|It means that something is very easy.
1|3|Which book is this?|🍫 🏭 👦|Charlie and the Chocolate Factory|Matilda|Oliver Twist|The BFG|Roald Dahl tasted chocolate bars for Cadbury as a schoolboy.
1|3|Which play is this?|👦 ❤️ 👧 ☠️|Romeo and Juliet|Hamlet|Macbeth|Twelfth Night|Shakespeare set the play in Verona, in Italy.
2|3|Which book is this?|👨 🎣 🌊 🐟|The Old Man and the Sea|Moby-Dick|Treasure Island|Life of Pi|Ernest Hemingway won a Pulitzer Prize for it in 1953.
2|3|Which book is this?|🐷 🏡 ✊|Animal Farm|Charlotte’s Web|The Three Little Pigs|Black Beauty|George Orwell’s pigs decide that some animals are more equal than others.
0|4|What is this?|☀️ 🌧️ ➡️ 🌈|A rainbow|The northern lights|A sunset|A comet|Sunlight splits into colours inside each drop of rain.
0|4|Which animal is this?|⭐ 🐟|Starfish|Jellyfish|Angelfish|Swordfish|A starfish can grow back a lost arm.
0|4|What comes next?|🐛 ➡️ 🛌 ➡️ ❓|A butterfly|A spider|A snail|A worm|Inside the chrysalis much of the caterpillar turns to liquid.
1|4|What is this?|🌞 🌑 🌍 😎|A solar eclipse|A lunar eclipse|A full moon|A heatwave|The Moon passes exactly between the Sun and the Earth.
1|4|Which animal is this?|🌊 🐎|Seahorse|Sea lion|Narwhal|Manatee|It is the father seahorse that carries the babies.
2|4|What is this?|🌿 ☀️ 💨 🍬|Photosynthesis|Digestion|Evaporation|Pollination|Plants make sugar from light, water and carbon dioxide.
2|4|What is this?|⭐ 💥 🕳️|A black hole|A shooting star|The Big Bang|An eclipse|Some black holes form when a huge star collapses.
0|5|Which sport is this?|🏊 🚴 🏃|Triathlon|Pentathlon|Decathlon|Biathlon|An Olympic triathlon ends with a run of ten kilometres.
0|5|Which event is this?|🔥 🏅 ⭕ ⭕ ⭕|The Olympic Games|The World Cup|The Tour de France|The Super Bowl|The rings are blue, yellow, black, green and red.
1|5|Which sport is this?|🎿 🔫|Biathlon|Triathlon|Curling|Clay shooting|Biathletes ski hard, then have to hold steady to shoot.
1|5|Which event is this?|🚴 🥐 💛 👕|The Tour de France|The Monaco Grand Prix|The French Open|The Six Nations|The leader of the race wears the yellow jersey.
2|5|Which board game is this?|🏠 🔪 🕯️ 🔎|Cluedo|Monopoly|Risk|Mouse Trap|It was invented by a musician, Anthony Pratt, during the Second World War.
2|5|Which chess move is this?|👑 🔄 🏰|Castling|Checkmate|En passant|Promotion|It is the only move in which a player moves two pieces at once.
`).map(([level, topic, prompt, show, answer, a, b, c, fact]) => ({ level:+level, topic:+topic, show, prompt, answer, wrong:[a, b, c], fact }));

  // Level, topic, T or F, what is claimed, and the fact.
  const truth = table(`
0|0|T|Bananas grow pointing upwards.|They bend up towards the light as they grow.
0|0|F|The capital of Australia is Sydney.|The capital is Canberra.
1|0|T|Russia has eleven time zones.|When it is breakfast in Kaliningrad, it is evening in Kamchatka.
1|0|F|The Great Wall of China can be seen easily from the Moon.|From there you could not pick out any single building or wall.
2|0|F|The croissant was invented in Italy.|It grew out of an Austrian roll called the kipferl, and was perfected in France.
2|0|T|Africa is the only continent that touches all four hemispheres.|Both the equator and the prime meridian cross it.
0|0|F|Sushi means raw fish.|The word is about the vinegared rice.
1|0|T|Honey can stay good for thousands of years.|Pots of it have been found in ancient tombs.
2|0|T|Canada has more lakes than any other country.|It has hundreds of thousands of them.
0|1|T|In Toy Story, Woody is a cowboy.|Tom Hanks gives him his voice.
0|1|F|Darth Vader is Han Solo’s father.|He is the father of Luke and Leia.
1|1|F|In Star Wars, Darth Vader says, “Luke, I am your father.”|He really says, “No, I am your father.”
1|1|T|Mickey Mouse was first voiced by Walt Disney himself.|He did the voice for nearly twenty years.
2|1|T|The Beatles could not read music.|Paul McCartney has said that none of the four could read or write it.
2|1|F|The first film ever to win Best Picture was in colour.|It was Wings, a silent film in black and white.
0|1|T|A full-size piano has 88 keys.|Fifty-two are white and thirty-six are black.
1|1|F|The Simpsons live in a town called Shelbyville.|They live in Springfield. Shelbyville is the town next door.
2|1|T|Freddie Mercury was born in Zanzibar.|His family moved to England when he was a teenager.
0|2|F|Napoleon Bonaparte was born in Paris.|He was born on the island of Corsica.
0|2|T|The Romans had underfloor heating.|Hot air from a fire flowed beneath the floor.
1|2|T|The Great Pyramid was the tallest building in the world for over 3,000 years.|Lincoln Cathedral in England is thought to have passed it in the 1300s.
1|2|F|Viking helmets had horns.|The idea came from costumes in the 1800s.
2|2|T|Oxford University is older than the Aztec Empire.|There was teaching at Oxford by 1096. The Aztecs founded their capital in 1325.
2|2|F|The Hundred Years’ War lasted exactly one hundred years.|It lasted 116 years, from 1337 to 1453.
0|2|T|The Titanic sank on its first voyage.|It hit an iceberg in April 1912.
1|2|F|Marie Antoinette is proven to have said, “Let them eat cake.”|There is no record that she ever said it.
2|2|T|The shortest war in history lasted less than an hour.|Britain and Zanzibar fought it in 1896.
0|3|T|Vincent van Gogh painted sunflowers.|He painted several pictures of them for a friend’s bedroom.
0|3|F|Leonardo da Vinci painted the ceiling of the Sistine Chapel.|That was Michelangelo.
1|3|T|Shakespeare’s Hamlet is a prince of Denmark.|The play is set at the castle of Elsinore.
1|3|F|In the book, Frankenstein is the name of the monster.|Frankenstein is the scientist. The creature has no name.
2|3|T|The longest novel by Leo Tolstoy is War and Peace.|It has more than five hundred characters.
2|3|F|The Mona Lisa is painted on canvas.|It is painted on a panel of poplar wood.
0|3|F|There are 24 letters in the English alphabet.|There are 26.
1|3|T|Agatha Christie wrote the longest-running play in the world.|The Mousetrap opened in London in 1952.
2|3|T|Pablo Picasso’s first word is said to have been “pencil”.|His mother told the story. In Spanish he said “piz”, for lápiz.
0|4|T|Sound travels faster in water than in air.|It is more than four times as fast.
0|4|F|Spiders are insects.|They are arachnids, with eight legs instead of six.
1|4|T|A day on Venus is longer than its year.|Venus spins once in 243 Earth days and goes round the Sun in 225.
1|4|F|Goldfish have a memory of three seconds.|Tests show that they remember things for months.
2|4|T|Bananas are slightly radioactive.|They contain potassium, and a tiny part of it is radioactive.
2|4|F|The hottest planet is Mercury.|Venus is hotter, because its thick air traps the heat.
0|4|T|Penguins cannot fly.|They use their wings to swim instead.
1|4|T|An octopus has three hearts.|Two serve the gills and one serves the rest of the body.
2|4|F|Water is the only liquid that expands when it freezes.|A few others do too, such as gallium and bismuth.
0|5|T|A football team has eleven players on the pitch.|One of them is the goalkeeper.
0|5|F|A marathon is exactly 40 kilometres long.|It is 42.195 kilometres long.
1|5|F|A chessboard has 100 squares.|It has 64, in eight rows of eight.
1|5|T|The opposite sides of a dice add up to seven.|So the one is always opposite the six.
2|5|T|Golf has been played on the Moon.|Alan Shepard hit two balls there in 1971.
2|5|F|The number one is a prime number.|A prime has exactly two factors, and one has only itself.
0|5|T|A snooker player scores one point for potting a red.|The black is worth the most, at seven.
1|5|F|Tug of war has never been an Olympic sport.|It was in every Games from 1900 to 1920.
2|5|T|There are 28 dominoes in an ordinary double-six set.|Each pair of numbers from blank to six appears once.
`).map(([level, topic, yes, prompt, fact]) => ({ level:+level, topic:+topic, prompt, yes:yes === "T", fact }));

  return { STYLES, zoom, flag, emoji, truth };
})();
