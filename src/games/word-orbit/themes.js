// Themed word packs for Codewords. Each has its own words, colours and little pictures on the cards.
// `cloth` and `mat` colour the table, `strip` and `ink` the top of each card, and `icons` are scattered over it.
globalThis.CodewordsThemes = (() => {
  const list = text => text.split("|").map(word => word.trim());
  const themes = {
    classic:{ name:"Classic", icon:"🕵️", about:"Everyday words with more than one meaning.", cloth:"#10272e", mat:["#1c3f46","#0d1f25"], strip:"#e6d6b5", ink:"#6c5737", icons:["🔍","🗝️","✉️"] },
    movies:{ name:"Movies", icon:"🎬", about:"Blockbusters, cartoons and cult hits.", cloth:"#2a0f16", mat:["#5a1a28","#260b12"], strip:"#23202b", ink:"#ffd66b", icons:["🎬","🍿","🎟️"], words:list(`
      Titanic|Star Wars|Jaws|Frozen|Avatar|Shrek|The Lion King|Toy Story|Finding Nemo|Jurassic Park|Home Alone|Rocky|Grease|The Matrix|Gladiator|Inception|Barbie|Top Gun|Ghostbusters|Back to the Future|
      Indiana Jones|Harry Potter|James Bond|King Kong|Godzilla|Alien|Psycho|Cinderella|Aladdin|Moana|Encanto|Up|Cars|Coco|Mean Girls|Elf|Paddington|Mary Poppins|The Wizard of Oz|Batman|Superman|Spider-Man|
      Black Panther|The Avengers|Iron Man|The Hunger Games|Twilight|Dirty Dancing|Pretty Woman|Love Actually|Notting Hill|Mamma Mia|La La Land|Wicked|Kung Fu Panda|Madagascar|Ice Age|Despicable Me|Men in Black|
      Mission Impossible|Forrest Gump|The Terminator|Bambi|Dumbo|Beetlejuice|Gremlins|E.T.|The Goonies|The Karate Kid|Chicken Run|Ratatouille|Monsters, Inc.|The Incredibles|Jumanji|The Mask|School of Rock|Sister Act|Oppenheimer|Dune|Mulan`) },
    celebrities:{ name:"Celebrities", icon:"⭐", about:"Stars of screen, stage, sport and history.", cloth:"#1c1038", mat:["#452a86","#1b1038"], strip:"#f3c74f", ink:"#3b2405", icons:["⭐","📸","🕶️"], words:list(`
      Taylor Swift|Beyoncé|Tom Hanks|Lady Gaga|David Beckham|Oprah Winfrey|Dwayne Johnson|Adele|Elton John|Ed Sheeran|Rihanna|Leonardo DiCaprio|Brad Pitt|Angelina Jolie|Will Smith|Jennifer Lopez|Madonna|Elvis Presley|
      Marilyn Monroe|Freddie Mercury|David Bowie|Michael Jackson|Harry Styles|Billie Eilish|Ariana Grande|Zendaya|Emma Watson|Daniel Radcliffe|Daniel Craig|Judi Dench|Meryl Streep|Morgan Freeman|Samuel L. Jackson|Tom Cruise|
      Julia Roberts|George Clooney|Ryan Reynolds|Hugh Jackman|Margot Robbie|Chris Hemsworth|Scarlett Johansson|Keanu Reeves|Jim Carrey|Jackie Chan|Charlie Chaplin|Audrey Hepburn|Usain Bolt|Serena Williams|Lionel Messi|
      Cristiano Ronaldo|Muhammad Ali|Michael Jordan|Tiger Woods|Lewis Hamilton|Simone Biles|Gordon Ramsay|Jamie Oliver|Simon Cowell|David Attenborough|Stephen Hawking|Albert Einstein|William Shakespeare|Pablo Picasso|
      Walt Disney|Steven Spielberg|J.K. Rowling|Stephen King|Dolly Parton|Shakira|Bob Marley|Paul McCartney|Mick Jagger|Celine Dion|Whitney Houston|Eminem|Drake|Snoop Dogg|Rowan Atkinson|Kylie Minogue|Bruno Mars`) },
    music:{ name:"Music", icon:"🎸", about:"Instruments, styles, bands and songs.", cloth:"#0f1f3d", mat:["#1f4a8a","#0e1c38"], strip:"#ff7ab8", ink:"#3d0a24", icons:["🎵","🎸","🎤"], words:list(`
      Guitar|Piano|Drums|Violin|Trumpet|Saxophone|Flute|Harp|Cello|Ukulele|Bagpipes|Banjo|Triangle|Tambourine|Maracas|Accordion|Harmonica|Organ|Synthesizer|Turntable|Microphone|Headphones|Conductor|Orchestra|Choir|Karaoke|
      Concert|Festival|Encore|Album|Playlist|Vinyl|Radio|Chorus|Verse|Melody|Rhythm|Bass|Tempo|Duet|Solo|Lullaby|Opera|Jazz|Blues|Country|Reggae|Hip Hop|Techno|Disco|Punk|Heavy Metal|K-Pop|Gospel|Salsa|The Beatles|Queen|ABBA|
      Coldplay|Oasis|Spice Girls|Pink Floyd|The Rolling Stones|Nirvana|Mozart|Beethoven|Eurovision|Happy Birthday|Jingle Bells|Thriller|Dancing Queen|Bohemian Rhapsody|Yellow Submarine|Baby Shark|Macarena|Imagine|Hallelujah|Backstage|Busker|DJ`) },
    food:{ name:"Food", icon:"🍕", about:"Everything from pizza to pavlova.", cloth:"#33200f", mat:["#8a4a1c","#3a200c"], strip:"#d8453b", ink:"#fff3df", icons:["🍕","🧁","🍓"], words:list(`
      Pizza|Spaghetti|Lasagne|Sushi|Burger|Hot Dog|Taco|Burrito|Curry|Noodles|Fried Rice|Dumpling|Pancake|Waffle|Croissant|Bagel|Toast|Porridge|Omelette|Scrambled Eggs|Bacon|Sausage|Steak|Roast Chicken|Turkey|Fish and Chips|
      Lobster|Prawn|Oyster|Soup|Salad|Sandwich|Cheese|Butter|Yoghurt|Ice Cream|Chocolate|Caramel|Toffee|Marshmallow|Popcorn|Crisps|Pretzel|Biscuit|Brownie|Cheesecake|Doughnut|Cupcake|Apple Pie|Trifle|Jelly|Custard|Honey|Jam|
      Peanut Butter|Ketchup|Mustard|Mayonnaise|Garlic|Onion|Mushroom|Potato|Carrot|Broccoli|Avocado|Tomato|Pepper|Chilli|Pineapple|Mango|Banana|Strawberry|Watermelon|Lemon|Coconut|Cherry|Coffee|Milkshake|Lemonade|Hot Chocolate`) },
    sport:{ name:"Sport", icon:"🏆", about:"Games, gear and famous events.", cloth:"#0f2c17", mat:["#2a7a3f","#0f3019"], strip:"#f4f7ee", ink:"#14522a", icons:["⚽","🏆","🎾"], words:list(`
      Football|Rugby|Cricket|Tennis|Golf|Boxing|Basketball|Baseball|Hockey|Volleyball|Badminton|Table Tennis|Squash|Darts|Snooker|Bowling|Swimming|Diving|Surfing|Sailing|Rowing|Skiing|Snowboarding|Ice Skating|Curling|Bobsleigh|
      Gymnastics|Trampoline|Judo|Karate|Fencing|Archery|Cycling|Marathon|Relay|Hurdles|High Jump|Long Jump|Javelin|Shot Put|Pole Vault|Decathlon|Wrestling|Climbing|Skateboarding|Formula One|Horse Racing|Polo|Water Polo|Lacrosse|
      Olympics|World Cup|Wimbledon|Super Bowl|Tour de France|Referee|Whistle|Penalty|Red Card|Goalkeeper|Hat Trick|Home Run|Slam Dunk|Knockout|Hole in One|Bullseye|Trophy|Gold Medal|Podium|Stadium|Scoreboard|Captain|Coach|Substitute|
      Trainers|Racket|Helmet|Goggles|Net|Finish Line`) },
    animals:{ name:"Animals", icon:"🦁", about:"Pets, beasts, birds and creepy-crawlies.", cloth:"#1c2c10", mat:["#4c7a26","#1d300f"], strip:"#f2a541", ink:"#45230a", icons:["🐾","🦁","🦋"], words:list(`
      Lion|Tiger|Elephant|Giraffe|Zebra|Hippo|Rhino|Gorilla|Chimpanzee|Orangutan|Kangaroo|Koala|Platypus|Panda|Polar Bear|Grizzly Bear|Wolf|Fox|Badger|Hedgehog|Squirrel|Rabbit|Hamster|Guinea Pig|Mouse|Bat|Otter|Beaver|Moose|Reindeer|
      Camel|Llama|Horse|Donkey|Cow|Pig|Sheep|Goat|Chicken|Duck|Goose|Swan|Peacock|Parrot|Penguin|Flamingo|Ostrich|Eagle|Owl|Robin|Seagull|Pigeon|Crocodile|Tortoise|Snake|Chameleon|Frog|Shark|Dolphin|Blue Whale|Octopus|Jellyfish|Seahorse|
      Starfish|Crab|Goldfish|Clownfish|Butterfly|Bumblebee|Ladybird|Spider|Scorpion|Ant|Snail|Worm|Sloth|Meerkat|Skunk|Cheetah|Dinosaur`) },
    places:{ name:"Places", icon:"🗽", about:"Cities, countries, landmarks and wonders.", cloth:"#0b2a3d", mat:["#1d6c93","#0b2b40"], strip:"#8fe0d2", ink:"#0c3f45", icons:["✈️","🧭","🏝️"], words:list(`
      London|Paris|New York|Tokyo|Rome|Sydney|Dubai|Rio de Janeiro|Venice|Barcelona|Amsterdam|Berlin|Dublin|Edinburgh|Cardiff|Istanbul|Cairo|Cape Town|Mumbai|Bangkok|Singapore|Hong Kong|Los Angeles|Las Vegas|Hollywood|San Francisco|Mexico City|
      Egypt|Brazil|Canada|Australia|Japan|China|India|Kenya|Iceland|Norway|Greece|Jamaica|Hawaii|Madagascar|Antarctica|Sahara Desert|Amazon Rainforest|Mount Everest|Grand Canyon|Niagara Falls|Great Barrier Reef|The Alps|River Nile|
      Eiffel Tower|Big Ben|Buckingham Palace|Statue of Liberty|Golden Gate Bridge|Taj Mahal|Great Wall of China|The Pyramids|The Sphinx|Colosseum|Leaning Tower|Stonehenge|Loch Ness|The White House|Times Square|Machu Picchu|Disneyland|
      North Pole|The Moon|Mars|Atlantis|Bermuda Triangle|Airport|Lighthouse|Theme Park|Seaside|Castle|Supermarket|Hospital|Museum`) },
    games:{ name:"Games", icon:"🎮", about:"Video games, board games and toys.", cloth:"#17142f", mat:["#3b3390","#16122f"], strip:"#4fe0c1", ink:"#0b3b33", icons:["🎮","👾","🎲"], words:list(`
      Minecraft|Mario Kart|Pac-Man|Tetris|Sonic|Zelda|Pokémon|Fortnite|Roblox|The Sims|Donkey Kong|Space Invaders|Lara Croft|Crash Bandicoot|Animal Crossing|Among Us|Angry Birds|Candy Crush|Guitar Hero|Wii Sports|Street Fighter|Halo|Pong|
      Snake|Chess|Draughts|Monopoly|Scrabble|Cluedo|Jenga|Twister|Connect Four|Snakes and Ladders|Operation|Buckaroo|Trivial Pursuit|Pictionary|Charades|Dominoes|Poker|Snap|Solitaire|Bingo|Jigsaw|Noughts and Crosses|Hangman|Hide and Seek|
      Hopscotch|Musical Chairs|Pass the Parcel|Rock Paper Scissors|Tag|Conkers|Marbles|Yo-Yo|Lego|Rubik’s Cube|Frisbee|Kite|Skipping Rope|Teddy Bear|Dice|Joystick|Controller|High Score|Level Up|Game Over|Extra Life|Power-Up|Final Boss|
      Treasure Chest|Dungeon|Joker|Checkmate|Cheat Code|Arcade|Pinball|Escape Room|Quiz|Virtual Reality`) },
    magic:{ name:"Fairy Tales", icon:"🐉", about:"Dragons, wizards, castles and curses.", cloth:"#241238", mat:["#6b2f8f","#241038"], strip:"#c9b2ff", ink:"#36145a", icons:["✨","🐉","🏰"], words:list(`
      Dragon|Unicorn|Wizard|Witch|Fairy|Mermaid|Giant|Goblin|Troll|Elf|Dwarf|Ogre|Vampire|Werewolf|Ghost|Zombie|Mummy|Phoenix|Pegasus|Griffin|Kraken|Yeti|Cyclops|Medusa|Genie|Leprechaun|Tooth Fairy|Santa Claus|Jack Frost|Humpty Dumpty|
      Snow White|Sleeping Beauty|Rapunzel|Goldilocks|Red Riding Hood|Big Bad Wolf|Three Little Pigs|Jack and Jill|Beanstalk|Gingerbread Man|Pinocchio|Peter Pan|Tinker Bell|Captain Hook|Robin Hood|King Arthur|Merlin|Excalibur|Puss in Boots|
      Pied Piper|Ugly Duckling|Frog Prince|Wicked Stepmother|Prince Charming|Fairy Godmother|Glass Slipper|Magic Mirror|Poisoned Apple|Spinning Wheel|Flying Carpet|Crystal Ball|Magic Wand|Broomstick|Cauldron|Potion|Spell|Curse|
      Invisibility Cloak|Treasure Map|Pirate Ship|Secret Door|Enchanted Forest|Castle|Tower|Moat|Knight|Throne|Crown|Three Wishes|Happily Ever After`) },
    scifi:{ name:"Sci-Fi", icon:"🚀", about:"Starships, robots, portals and distant worlds.", cloth:"#0b141f", mat:["#1b3248","#09101a"], strip:"#102436", ink:"#63f5ff", icons:["🚀","🛸","🤖"], words:list(`
      Starship|Nebula|Android|Cyborg|Clone|Laser|Portal|Hologram|Asteroid|Comet|Pulsar|Quasar|Eclipse|Orbit|Gravity|Vacuum|Airlock|Thruster|Starport|Warp|Beacon|Probe|Drone|Rover|Satellite|Station|Colony|Outpost|
      Dome|Bunker|Reactor|Plasma|Photon|Ion|Antimatter|Singularity|Black Hole|Wormhole|Supernova|Galaxy|Cosmos|Void|Horizon|Exoplanet|Moonbase|Terraform|Biosphere|Cryosleep|Stasis|Teleport|Shuttle|Paradox|Timeline|Future|Dystopia|Utopia|
      Mutant|Alien|Martian|Saucer|Abduction|Contact|Signal|Radar|Scanner|Visor|Spacesuit|Jetpack|Raygun|Shield|Turret|Mech|Exosuit|Nanobot|Microchip|Mainframe|Circuit|Sensor|Glitch|Synthetic|Spire|Monolith|Starlight|Lightyear`) },
    folklore:{ name:"Folklore", icon:"🦊", about:"Myths, spirits, tall tales and ancient legends.", cloth:"#291711", mat:["#663322","#24120d"], strip:"#e6a874", ink:"#3a170a", icons:["🦊","🕯️","🪶"], words:list(`
      Banshee|Kelpie|Selkie|Spriggan|Pixie|Kobold|Pooka|Dryad|Nymph|Satyr|Centaur|Minotaur|Sphinx|Chimera|Hydra|Siren|Harpy|Basilisk|Roc|Kitsune|Tengu|Kappa|Tanuki|Oni|Valkyrie|Jotun|Fenrir|Boggart|
      Wyvern|Manticore|Anansi|Baba Yaga|Domovoi|Rusalka|Wendigo|Chupacabra|Bigfoot|Nessie|Mothman|Golem|Djinn|Ifrit|Garuda|Naga|Thunderbird|Jackalope|Imp|Changeling|Phantom|Wraith|Poltergeist|Will-o-Wisp|Crossroads|Stone Circle|Cairn|Barrow|
      Labyrinth|Underworld|Valhalla|Olympus|Avalon|El Dorado|Shangri-La|Fountain|Relic|Talisman|Amulet|Rune|Grimoire|Oracle|Prophecy|Riddle|Fable|Ballad|Trickster|Hearth|Lantern|Raven|Stag|Silver|Mistletoe|Rowan|Solstice|Harvest`) },
    crafts:{ name:"Art & Craft", icon:"🎨", about:"Paints, clay, textiles, tools and studio creations.", cloth:"#0e2824", mat:["#215c53","#0b211e"], strip:"#f7c2cf", ink:"#4a1224", icons:["🎨","🧶","🏺"], words:list(`
      Canvas|Easel|Palette|Brush|Pigment|Acrylic|Gouache|Pastel|Charcoal|Inkwell|Sketch|Doodle|Portrait|Mural|Fresco|Mosaic|Collage|Stencil|Woodcut|Etching|Lithograph|Silhouette|Origami|Papercraft|Calligraphy|Pottery|Ceramics|Clay|
      Kiln|Glaze|Enamel|Porcelain|Terracotta|Vase|Sculpture|Marble|Bronze|Chisel|Mallet|Carving|Lathe|Joinery|Veneer|Varnish|Lacquer|Gilding|Loom|Tapestry|Quilt|Patchwork|Crochet|Knitting|Macrame|Embroidery|Needle|Thimble|
      Spool|Bobbin|Yarn|Thread|Linen|Velvet|Silk|Felt|Batik|Indigo|Ochre|Crimson|Cobalt|Ivory|Dye|Stitch|Seam|Pleat|Pattern|Motif|Beadwork|Ribbon|Stained Glass|Diorama|Filigree|Cameo|Frame|Gallery`) },
  };
  const ids = Object.keys(themes);
  return { themes, ids, of:id => themes[id] || themes.classic };
})();
