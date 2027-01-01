// Themed word packs for Codewords. Each has its own words, colours and little pictures on the cards.
// Every word is one ordinary dictionary word: no names of people, brands, films or places.
// `cloth` and `mat` colour the table, `strip` and `ink` the top of each card, and `icons` are scattered over it.
globalThis.CodewordsThemes = (() => {
  const list = text => text.split("|").map(word => word.trim());
  const themes = {
    classic:{ name:"Classic", icon:"🕵️", about:"Everyday words with more than one meaning.", cloth:"#10272e", mat:["#1c3f46","#0d1f25"], strip:"#e6d6b5", ink:"#6c5737", icons:["🔍","🗝️","✉️"] },
    movies:{ name:"Movies", icon:"🎬", about:"Heroes, villains, popcorn and behind the camera.", cloth:"#2a0f16", mat:["#5a1a28","#260b12"], strip:"#23202b", ink:"#ffd66b", icons:["🎬","🍿","🎟️"], words:list(`
      Camera|Director|Actor|Actress|Script|Scene|Trailer|Sequel|Popcorn|Ticket|Premiere|Screen|Projector|Usher|Credits|Stunt|Villain|Hero|Heroine|Extra|Costume|Makeup|Studio|Reel|
      Clapper|Spotlight|Audition|Rehearsal|Dialogue|Narrator|Soundtrack|Musical|Comedy|Thriller|Horror|Western|Romance|Drama|Animation|Cartoon|Documentary|Fantasy|Adventure|Mystery|Detective|Gangster|Spy|Superhero|
      Monster|Zombie|Vampire|Alien|Robot|Pirate|Cowboy|Gladiator|Shark|Dinosaur|Explosion|Chase|Kiss|Cliffhanger|Twist|Ending|Flashback|Blockbuster|Flop|Award|Critic|Plot|Prop|Set|
      Cast|Crew|Cut|Action|Close|Edit|Subtitle|Limousine|Matinee|Cinema|Foyer`) },
    celebrities:{ name:"Celebrities", icon:"⭐", about:"Fame, fashion, red carpets and the famous jobs.", cloth:"#1c1038", mat:["#452a86","#1b1038"], strip:"#f3c74f", ink:"#3b2405", icons:["⭐","📸","🕶️"], words:list(`
      Singer|Dancer|Comedian|Model|Athlete|Champion|Presenter|Author|Painter|Inventor|Scientist|Explorer|Astronaut|President|Queen|Royal|Chef|Magician|Rapper|Drummer|Guitarist|Composer|Poet|Designer|
      Boxer|Footballer|Racer|Legend|Idol|Icon|Star|Fan|Autograph|Photograph|Paparazzi|Limousine|Bodyguard|Mansion|Yacht|Stage|Curtain|Spotlight|Applause|Encore|Trophy|Medal|Award|
      Speech|Interview|Magazine|Headline|Gossip|Rumour|Scandal|Secret|Disguise|Sunglasses|Gown|Tuxedo|Tiara|Diamond|Fashion|Runway|Perfume|Agent|Manager|Stylist|Entourage|Premiere|Tour|
      Podium|Television|Radio|Channel|Follower|Fame|Fortune|Glamour|Talent|Debut|Comeback|Statue|Waxwork|Nickname|Biography`) },
    music:{ name:"Music", icon:"🎸", about:"Instruments, styles, singing and the stage.", cloth:"#0f1f3d", mat:["#1f4a8a","#0e1c38"], strip:"#ff7ab8", ink:"#3d0a24", icons:["🎵","🎸","🎤"], words:list(`
      Guitar|Piano|Drums|Violin|Trumpet|Saxophone|Flute|Harp|Cello|Ukulele|Bagpipes|Banjo|Triangle|Tambourine|Maracas|Accordion|Harmonica|Organ|Synthesizer|Turntable|Microphone|Headphones|Conductor|Orchestra|
      Choir|Karaoke|Concert|Festival|Encore|Album|Playlist|Vinyl|Radio|Chorus|Verse|Melody|Rhythm|Bass|Tempo|Duet|Solo|Lullaby|Opera|Jazz|Blues|Country|Reggae|
      Disco|Punk|Metal|Gospel|Salsa|Backstage|Busker|Waltz|Ballet|Tango|Anthem|Carol|Hymn|Ballad|Clarinet|Trombone|Tuba|Oboe|Cymbal|Gong|Bell|Whistle|Xylophone|Keyboard|
      Pedal|String|Bow|Chord|Note|Scale|Pitch|Beat|Groove|Speaker|Amplifier|Roadie|Band|Quartet|Overture|Symphony`) },
    food:{ name:"Food", icon:"🍕", about:"Everything from pizza to pudding.", cloth:"#33200f", mat:["#8a4a1c","#3a200c"], strip:"#d8453b", ink:"#fff3df", icons:["🍕","🧁","🍓"], words:list(`
      Pizza|Spaghetti|Lasagne|Sushi|Burger|Taco|Burrito|Curry|Noodles|Dumpling|Pancake|Waffle|Croissant|Bagel|Toast|Porridge|Omelette|Bacon|Sausage|Steak|Turkey|Lobster|Prawn|Oyster|
      Soup|Salad|Sandwich|Cheese|Butter|Yoghurt|Chocolate|Caramel|Toffee|Marshmallow|Popcorn|Crisps|Pretzel|Biscuit|Brownie|Cheesecake|Doughnut|Cupcake|Trifle|Jelly|Custard|Honey|Jam|Ketchup|
      Mustard|Mayonnaise|Garlic|Onion|Mushroom|Potato|Carrot|Broccoli|Avocado|Tomato|Pepper|Chilli|Pineapple|Mango|Banana|Strawberry|Watermelon|Lemon|Coconut|Cherry|Coffee|Lemonade|Pudding|Pie|
      Crumble|Gravy|Stuffing|Peanut|Vinegar|Pickle|Rhubarb|Cinnamon|Vanilla|Raisin|Muffin|Kebab`) },
    sport:{ name:"Sport", icon:"🏆", about:"Games, gear and match day.", cloth:"#0f2c17", mat:["#2a7a3f","#0f3019"], strip:"#f4f7ee", ink:"#14522a", icons:["⚽","🏆","🎾"], words:list(`
      Football|Rugby|Cricket|Tennis|Golf|Boxing|Basketball|Baseball|Hockey|Volleyball|Badminton|Squash|Darts|Snooker|Bowling|Swimming|Diving|Surfing|Sailing|Rowing|Skiing|Snowboarding|Skating|Curling|
      Gymnastics|Trampoline|Judo|Karate|Fencing|Archery|Cycling|Marathon|Relay|Hurdles|Javelin|Discus|Decathlon|Wrestling|Climbing|Skateboarding|Polo|Lacrosse|Referee|Whistle|Penalty|Goalkeeper|Knockout|Trophy|
      Medal|Podium|Stadium|Scoreboard|Captain|Coach|Substitute|Trainers|Racket|Helmet|Goggles|Net|Paddle|Tackle|Serve|Sprint|Sledge|Dribble|Goal|Pitch|Court|Tee|Caddie|Bunker|
      Umpire|Wicket|Offside|Overtime|Champion|Mascot|Crowd|Locker|Saddle|Harness`) },
    animals:{ name:"Animals", icon:"🦁", about:"Pets, beasts, birds and creepy-crawlies.", cloth:"#1c2c10", mat:["#4c7a26","#1d300f"], strip:"#f2a541", ink:"#45230a", icons:["🐾","🦁","🦋"], words:list(`
      Lion|Tiger|Elephant|Giraffe|Zebra|Hippo|Rhino|Gorilla|Chimpanzee|Orangutan|Kangaroo|Koala|Platypus|Panda|Bear|Wolf|Fox|Badger|Hedgehog|Squirrel|Rabbit|Hamster|Mouse|Bat|
      Otter|Beaver|Moose|Reindeer|Camel|Llama|Horse|Donkey|Cow|Pig|Sheep|Goat|Chicken|Duck|Goose|Swan|Peacock|Parrot|Penguin|Flamingo|Ostrich|Eagle|Owl|Robin|
      Seagull|Pigeon|Crocodile|Tortoise|Snake|Chameleon|Frog|Shark|Dolphin|Whale|Octopus|Jellyfish|Starfish|Crab|Goldfish|Butterfly|Bumblebee|Ladybird|Spider|Scorpion|Ant|Snail|Worm|Sloth|
      Meerkat|Skunk|Cheetah|Dinosaur|Walrus|Lobster|Weasel|Vulture|Turkey|Toad`) },
    places:{ name:"Places", icon:"🗽", about:"Buildings, wild places and days out.", cloth:"#0b2a3d", mat:["#1d6c93","#0b2b40"], strip:"#8fe0d2", ink:"#0c3f45", icons:["✈️","🧭","🏝️"], words:list(`
      Airport|Lighthouse|Seaside|Castle|Supermarket|Hospital|Museum|Library|School|Church|Temple|Palace|Pyramid|Tower|Bridge|Tunnel|Harbour|Market|Theatre|Cinema|Restaurant|Bakery|Factory|Farm|
      Windmill|Barn|Stable|Zoo|Aquarium|Circus|Fairground|Playground|Stadium|Park|Garden|Forest|Jungle|Desert|Island|Beach|Cliff|Cave|Mountain|Volcano|Glacier|Waterfall|River|Lake|
      Swamp|Canyon|Valley|Meadow|Village|City|Capital|Suburb|Street|Station|Garage|Prison|Bank|Hotel|Campsite|Cottage|Mansion|Igloo|Lodge|Skyscraper|Attic|Cellar|Dungeon|Monastery|
      Cathedral|Cemetery|Embassy|University|Laboratory|Observatory|Oasis|Reef|Peninsula|Border|Pier|Reservoir|Quarry|Vineyard|Moon`) },
    games:{ name:"Games", icon:"🎮", about:"Board games, card games, consoles and toys.", cloth:"#17142f", mat:["#3b3390","#16122f"], strip:"#4fe0c1", ink:"#0b3b33", icons:["🎮","👾","🎲"], words:list(`
      Chess|Draughts|Monopoly|Twister|Operation|Charades|Dominoes|Poker|Snap|Solitaire|Bingo|Jigsaw|Hangman|Hopscotch|Tag|Conkers|Marbles|Kite|Dice|Joystick|Controller|Dungeon|Joker|Checkmate|
      Arcade|Pinball|Quiz|Puzzle|Maze|Riddle|Token|Counter|Pawn|Rook|Bishop|Knight|King|Queen|Ace|Spade|Heart|Club|Diamond|Shuffle|Deck|Dealer|Bluff|Wager|
      Jackpot|Roulette|Blackjack|Rummy|Bridge|Backgammon|Checkers|Croquet|Skittles|Darts|Leapfrog|Doll|Puppet|Robot|Teddy|Rocket|Catapult|Seesaw|Swing|Slide|Rattle|Balloon|Bubble|
      Console|Screen|Pixel|Avatar|Level|Boss|Bonus|Life|Cheat|Quest|Treasure|Winner|Loser|Turn|Rule|Champion|Whistle|Spinner|Trampoline`) },
    magic:{ name:"Fairy Tales", icon:"🐉", about:"Dragons, wizards, castles and curses.", cloth:"#241238", mat:["#6b2f8f","#241038"], strip:"#c9b2ff", ink:"#36145a", icons:["✨","🐉","🏰"], words:list(`
      Dragon|Unicorn|Wizard|Witch|Fairy|Mermaid|Giant|Goblin|Troll|Elf|Dwarf|Ogre|Vampire|Werewolf|Ghost|Zombie|Mummy|Phoenix|Griffin|Kraken|Yeti|Cyclops|Medusa|Genie|
      Leprechaun|Beanstalk|Gingerbread|Merlin|Broomstick|Cauldron|Potion|Spell|Curse|Castle|Tower|Moat|Knight|Throne|Crown|Prince|Princess|King|Queen|Jester|Dungeon|Drawbridge|Armour|Sword|
      Quest|Slipper|Pumpkin|Carriage|Mirror|Apple|Wolf|Frog|Swan|Bear|Cottage|Woodcutter|Spindle|Carpet|Crystal|Wand|Cloak|Treasure|Pirate|Forest|Wish|Feast|Ball|Midnight|
      Lantern|Harp|Goose|Porridge|Tinderbox|Riddle|Stepmother|Godmother|Piper|Hood|Enchantment|Invisible|Transform|Happily`) },
    scifi:{ name:"Sci-Fi", icon:"🚀", about:"Starships, robots, portals and distant worlds.", cloth:"#0b141f", mat:["#1b3248","#09101a"], strip:"#102436", ink:"#63f5ff", icons:["🚀","🛸","🤖"], words:list(`
      Starship|Nebula|Android|Cyborg|Clone|Laser|Portal|Hologram|Asteroid|Comet|Pulsar|Quasar|Eclipse|Orbit|Gravity|Vacuum|Thruster|Warp|Beacon|Probe|Drone|Rover|Satellite|Station|
      Colony|Outpost|Dome|Bunker|Reactor|Plasma|Photon|Ion|Antimatter|Singularity|Wormhole|Supernova|Galaxy|Cosmos|Void|Horizon|Terraform|Biosphere|Stasis|Teleport|Shuttle|Paradox|Timeline|Future|
      Dystopia|Utopia|Mutant|Alien|Martian|Saucer|Abduction|Contact|Signal|Radar|Scanner|Visor|Spacesuit|Shield|Turret|Microchip|Mainframe|Circuit|Sensor|Glitch|Synthetic|Spire|Monolith|Starlight|
      Rocket|Robot|Astronaut|Telescope|Meteor|Capsule|Invasion|Hyperspace|Planet|Crater|Launch|Countdown|Antenna|Fusion`) },
    folklore:{ name:"Folklore", icon:"🦊", about:"Myths, spirits, tall tales and ancient legends.", cloth:"#291711", mat:["#663322","#24120d"], strip:"#e6a874", ink:"#3a170a", icons:["🦊","🕯️","🪶"], words:list(`
      Banshee|Kelpie|Pixie|Kobold|Dryad|Nymph|Satyr|Centaur|Sphinx|Chimera|Hydra|Siren|Harpy|Basilisk|Roc|Kappa|Tanuki|Valkyrie|Wyvern|Manticore|Wendigo|Bigfoot|Golem|Djinn|
      Thunderbird|Imp|Changeling|Phantom|Wraith|Poltergeist|Crossroads|Cairn|Barrow|Labyrinth|Underworld|Fountain|Relic|Talisman|Amulet|Rune|Oracle|Prophecy|Riddle|Fable|Ballad|Trickster|Hearth|Lantern|
      Raven|Stag|Silver|Mistletoe|Rowan|Solstice|Harvest|Sprite|Gnome|Bogeyman|Ghoul|Specter|Serpent|Titan|Myth|Legend|Omen|Charm|Hex|Ritual|Bonfire|Maypole|Horseshoe|Clover|
      Scarecrow|Nightmare|Spirit|Minstrel|Storyteller|Folktale|Warlock|Seer|Tomb|Moonlight`) },
    crafts:{ name:"Art & Craft", icon:"🎨", about:"Paints, clay, textiles, tools and studio creations.", cloth:"#0e2824", mat:["#215c53","#0b211e"], strip:"#f7c2cf", ink:"#4a1224", icons:["🎨","🧶","🏺"], words:list(`
      Canvas|Easel|Palette|Brush|Pigment|Acrylic|Gouache|Pastel|Charcoal|Inkwell|Sketch|Doodle|Portrait|Mural|Fresco|Mosaic|Collage|Stencil|Woodcut|Etching|Lithograph|Silhouette|Origami|Calligraphy|
      Pottery|Ceramics|Clay|Kiln|Glaze|Enamel|Porcelain|Vase|Sculpture|Marble|Bronze|Chisel|Mallet|Carving|Lathe|Joinery|Veneer|Varnish|Lacquer|Gilding|Loom|Tapestry|Quilt|Patchwork|
      Crochet|Knitting|Macrame|Embroidery|Needle|Thimble|Spool|Bobbin|Yarn|Thread|Linen|Velvet|Silk|Felt|Batik|Indigo|Ochre|Crimson|Cobalt|Ivory|Dye|Stitch|Seam|Pleat|
      Pattern|Motif|Beadwork|Ribbon|Diorama|Filigree|Cameo|Frame|Gallery|Scissors|Glitter|Crayon|Stamp`) },
  };
  const ids = Object.keys(themes);
  return { themes, ids, of:id => themes[id] || themes.classic };
})();
