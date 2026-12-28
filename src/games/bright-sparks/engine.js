const GamesBoardQuiz = (() => {
  const original = `Geography|Which city sits on the River Liffey?|Dublin|York|Glasgow|Cardiff
Nature|Which animal has three hearts?|Octopus|Tiger|Eagle|Whale
Science|Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
Music|How many keys are on a standard modern piano?|88|72|96|80
Sport|Which sport uses a shuttlecock?|Badminton|Squash|Lacrosse|Tennis
Words|What is a group of lions called?|Pride|Flock|Pack|School
History|Which ancient people built the Colosseum?|Romans|Greeks|Vikings|Egyptians
Science|What is the chemical symbol for gold?|Au|Ag|Fe|Go
Food|Which nut is used in traditional marzipan?|Almond|Walnut|Hazelnut|Cashew
Space|Which planet has the Great Red Spot?|Jupiter|Saturn|Mars|Neptune
Geography|Which country is home to Kyoto?|Japan|Vietnam|China|Thailand
Art|Who painted The Starry Night?|Van Gogh|Monet|Picasso|Turner
Nature|Which of these mammals lays eggs?|Platypus|Dolphin|Bat|Koala
Sport|How many points is a try in rugby union worth?|5|3|4|6
Numbers|How many faces does a cube have?|6|8|12|4
Books|Who wrote Pride and Prejudice?|Jane Austen|Emily Brontë|Mary Shelley|George Eliot
Music|Which instrument has pedals and strings?|Harp|Flute|Tuba|Clarinet
Science|Which gas makes up most of Earth’s atmosphere?|Nitrogen|Oxygen|Hydrogen|Carbon dioxide
Geography|What is the capital of Canada?|Ottawa|Toronto|Montreal|Vancouver
Food|Which spice comes from a crocus flower?|Saffron|Clove|Ginger|Cumin
Words|What is the opposite of nocturnal?|Diurnal|Lunar|Seasonal|Solar
Sport|How many rings are on the Olympic flag?|5|4|6|7
Space|Which was the first human to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
Numbers|How many sides does a dodecagon have?|12|10|14|20
Geography|Which ocean lies between Africa and Australia?|Indian|Pacific|Atlantic|Arctic
Nature|Which tree produces acorns?|Oak|Birch|Elm|Ash
Art|What colour comes from mixing blue and yellow paint?|Green|Purple|Orange|Red
History|In which year did the Berlin Wall fall?|1989|1985|1991|1993
Food|What is the main ingredient in hummus?|Chickpeas|Lentils|Potatoes|Peas
Science|What does a barometer measure?|Air pressure|Wind speed|Temperature|Rainfall`;
  const notes = `The Liffey flows through central Dublin into Dublin Bay.
Two hearts pump blood through the gills. The third serves the body.
Mercury travels around the Sun in just 88 Earth days.
There are 52 white keys and 36 black keys.
Feathers or a synthetic skirt give the shuttlecock its distinctive flight.
A pride usually includes related lionesses and their cubs.
The Romans also called it the Flavian Amphitheatre.
Au comes from the Latin name aurum.
Ground almonds and sugar form the base of marzipan.
The Great Red Spot is a giant storm in Jupiter’s atmosphere.
Kyoto was once Japan’s imperial capital.
Vincent van Gogh painted the swirling night sky during his stay in Saint-Rémy.
The platypus belongs to a group of egg-laying mammals called monotremes.
A successful conversion adds two points to the try.
The six square faces form three opposite pairs.
Jane Austen published the novel in 1813.
A concert harp uses pedals to change the pitch of its strings.
Nitrogen accounts for roughly 78% of dry air.
Ottawa sits in Ontario across the river from Quebec.
Saffron threads come from the flower’s red stigmas.
Diurnal animals are active during the day.
The five interlocking rings represent the union of five continents.
Armstrong stepped onto the lunar surface during Apollo 11.
A dodecagon has twelve sides and twelve corners.
The Indian Ocean stretches from East Africa to Western Australia.
An acorn is the nut of an oak.
Blue and yellow pigments typically combine to make green.
Border crossings opened on 9 November 1989.
Chickpeas are blended with tahini, lemon and garlic.
A falling barometer can signal approaching stormy weather.`.split('\n');
  const additional = `Film|What does a cinematographer primarily direct?|Photography|Costumes|Casting|Make-up|The cinematographer plans lighting and camera work.
Film|Which film technique uses many still photographs of moving models?|Stop motion|Slow motion|Dubbing|Split screen|The animator adjusts the model between exposures.
Film|Which city hosts the festival that awards the Palme d’Or?|Cannes|Venice|Berlin|Toronto|The French name means Golden Palm.
Film|Which composer wrote the score for Jaws?|John Williams|Hans Zimmer|Danny Elfman|Howard Shore|The shark’s theme famously uses two alternating notes.
Television|What does the first B in BBC stand for?|British|Broadcasting|Broadband|Bureau|BBC stands for British Broadcasting Corporation.
Television|Which UK programme awards a badge to young viewers?|Blue Peter|Newsround|Countryfile|The One Show|The badge features a sailing ship.
Television|What does HD stand for in television formats?|High definition|Home display|Horizontal division|Hybrid digital|HD offers more picture detail than standard definition.
Technology|How many bits are in a modern byte?|8|2|4|16|Eight binary digits can represent 256 different values.
Technology|What does the S in USB mean?|Serial|System|Storage|Signal|USB stands for Universal Serial Bus.
Technology|Which number system uses only zero and one?|Binary|Decimal|Hexadecimal|Octal|In base two, each place is worth twice the place to its right.
Technology|Which device converts a paper photo to a digital image?|Scanner|Printer|Monitor|Speaker|A scanner measures reflected light across the page.
Books|Who wrote Treasure Island?|Robert Louis Stevenson|Charles Dickens|Arthur Conan Doyle|H. G. Wells|Jim Hawkins narrates much of the adventure.
Books|Who wrote the novel Frankenstein?|Mary Shelley|Bram Stoker|Jane Austen|George Eliot|The book first appeared anonymously in 1818.
Books|Which poet wrote The Raven?|Edgar Allan Poe|Robert Frost|John Keats|William Blake|The poem follows a visitor tapping at a chamber door.
History|The ancient city of Pompeii lies near which volcano?|Vesuvius|Etna|Stromboli|Olympus|The eruption in AD 79 buried Pompeii in volcanic debris.
History|Which civilisation built Machu Picchu?|Inca|Maya|Aztec|Roman|The site lies high in the Andes of Peru.
History|In which country did the Renaissance begin?|Italy|Spain|Sweden|Portugal|Florence was an early centre of Renaissance art.
Music|How many strings does a standard violin have?|4|5|6|8|The strings are usually tuned to G, D, A and E.
Music|Which composer wrote The Four Seasons?|Vivaldi|Bach|Mozart|Chopin|The work consists of four violin concertos.
Music|Which marking asks a musician to get gradually louder?|Crescendo|Piano|Adagio|Staccato|A crescendo can be shown with a widening wedge.
Art|Which artist painted the ceiling of the Sistine Chapel?|Michelangelo|Raphael|Titian|Botticelli|The ceiling includes The Creation of Adam.
Art|What is the art of folding paper called?|Origami|Ikebana|Kintsugi|Bonsai|The Japanese name combines terms for folding and paper.
Sport|How many players from each side start a basketball game on court?|5|6|7|9|Substitutions let other squad members join the five.
Sport|Which event finishes a standard men’s outdoor decathlon?|1500 metres|100 metres|High jump|Discus|The 1500 metres closes the second day.
Nature|Which creature starts life as a tadpole?|Frog|Butterfly|Salmon|Bee|During metamorphosis a frog grows legs and loses its tail.
Nature|What kind of animal is a seahorse?|Fish|Reptile|Mammal|Mollusc|Seahorses breathe through gills and swim with fins.
Geography|Which country surrounds Lesotho?|South Africa|Kenya|Namibia|Botswana|Lesotho is completely enclosed by its neighbour.
Geography|What is the largest island in the Mediterranean?|Sicily|Crete|Cyprus|Malta|Sicily sits just beyond the toe of Italy.
Food|Which grain is traditionally used for risotto?|Rice|Oats|Rye|Millet|Starchy varieties such as Arborio give risotto its texture.
Food|Which bean is used to make tofu?|Soya|Kidney|Black|Broad|Tofu is made by setting soya milk into curds.
Science|Which organ produces insulin?|Pancreas|Liver|Heart|Lung|Beta cells in the pancreas release insulin.
Science|What is the SI unit of electric current?|Ampere|Watt|Volt|Ohm|An ampere is one coulomb of charge per second.
General|How many pieces does each side start with in chess?|16|12|8|20|Eight pawns stand in front of eight other pieces.
General|Which month gains an extra day in a leap year?|February|March|April|January|Leap years have a 29 February.
General|How many dots are on all faces of a standard six-sided die?|21|18|24|36|The three opposite pairs each total seven.
General|Which compass point is opposite south-east?|North-west|South-west|North-east|East|A half turn reverses both components.
Geography|What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth|Canberra was planned as a compromise between rivals Sydney and Melbourne.
Geography|Which country is shaped like a boot?|Italy|Greece|Portugal|Croatia|The toe of the boot points at Sicily.
Geography|Which is the largest ocean on Earth?|Pacific|Atlantic|Indian|Arctic|The Pacific covers more area than all the land on Earth.
Geography|Which river flows through the Grand Canyon?|Colorado|Mississippi|Rio Grande|Missouri|The Colorado River carved the canyon over millions of years.
Geography|Which country has a maple leaf on its flag?|Canada|Norway|New Zealand|Switzerland|The maple leaf flag was first raised in 1965.
Geography|What is the capital of Turkey?|Ankara|Istanbul|Izmir|Antalya|Istanbul is the largest city, but Ankara has been the capital since 1923.
Geography|Which city straddles both Europe and Asia?|Istanbul|Athens|Cairo|Vienna|The Bosphorus strait divides its two halves.
Geography|Which mountain range contains Mount Everest?|Himalayas|Andes|Alps|Rockies|Everest stands on the border of Nepal and China.
Geography|What is the smallest country in the world by area?|Vatican City|Monaco|San Marino|Malta|Vatican City sits entirely inside Rome.
Geography|Which is the world’s largest hot desert?|Sahara|Gobi|Kalahari|Mojave|The Sahara spreads across much of North Africa.
Geography|On which continent is Chile?|South America|Africa|Europe|Asia|Chile runs down the Pacific side of South America.
Geography|What is the capital of New Zealand?|Wellington|Auckland|Christchurch|Dunedin|Wellington sits at the southern end of the North Island.
Geography|Which sea separates Great Britain from Denmark?|North Sea|Irish Sea|Baltic Sea|Celtic Sea|The North Sea lies between Britain and mainland northern Europe.
Geography|Which Scottish loch is famous for its monster?|Loch Ness|Loch Lomond|Loch Awe|Loch Fyne|Loch Ness holds more fresh water than all the lakes of England and Wales together.
Geography|What is the capital of Portugal?|Lisbon|Porto|Madrid|Faro|Lisbon sits where the River Tagus meets the Atlantic.
Geography|Which US state is made up entirely of islands?|Hawaii|Florida|Alaska|Maine|Hawaii became the fiftieth state in 1959.
Geography|In which country would you find Petra, the city carved in rock?|Jordan|Egypt|Turkey|Morocco|Petra was the capital of the Nabataean kingdom.
Geography|Which imaginary line lies at zero degrees latitude?|Equator|Prime Meridian|Tropic of Cancer|Arctic Circle|The Equator divides the world into northern and southern hemispheres.
Food|Which fruit gives guacamole its green colour?|Avocado|Pea|Cucumber|Spinach|Guacamole is mashed avocado, usually with lime and salt.
Food|Which country does feta cheese come from?|Greece|France|Italy|Spain|Feta is traditionally made from sheep’s milk, sometimes with goat’s milk.
Food|What pulse is the main ingredient of dal?|Lentils|Rice|Barley|Potatoes|Dal can also mean split peas and similar pulses.
Food|Which fruit is dried to make a prune?|Plum|Grape|Fig|Apricot|Certain plum varieties dry well without fermenting.
Food|Which fruit is dried to make a raisin?|Grape|Plum|Date|Cherry|Sultanas and currants are dried grapes too.
Food|What gives a Margherita pizza its white colour?|Mozzarella|Cream|Garlic|Ricotta|Tomato, mozzarella and basil echo the Italian flag.
Food|Which paste gives sushi its green, fiery kick?|Wasabi|Miso|Pesto|Harissa|True wasabi is grated from the stem of a Japanese plant.
Food|Which nut is used to make a traditional pesto?|Pine nut|Peanut|Cashew|Chestnut|Classic Genoese pesto blends pine nuts with basil, garlic, cheese and oil.
Food|What is the main ingredient of sauerkraut?|Cabbage|Beetroot|Onion|Turnip|The cabbage is finely cut, salted and fermented.
Food|Which country gave the world the croissant’s ancestor, the kipferl?|Austria|Belgium|Spain|Denmark|The crescent-shaped kipferl was baked in Austria long before the French croissant.
Food|Which spice is ground from dried red peppers and colours goulash?|Paprika|Turmeric|Cumin|Nutmeg|Paprika is closely linked with Hungarian cooking.
Food|What is tahini made from?|Sesame seeds|Sunflower seeds|Chickpeas|Almonds|The seeds are hulled, toasted and ground to a paste.
Food|Which bean does chocolate come from?|Cacao|Coffee|Vanilla|Carob|Cacao beans are fermented, dried and roasted.
Food|Paella comes from which country?|Spain|Mexico|Italy|Brazil|The dish has its roots in the Valencia region.
Food|Which grain is Japanese sake brewed from?|Rice|Barley|Wheat|Millet|The rice is polished before brewing.
Food|What type of pasta is shaped like little ears?|Orecchiette|Penne|Farfalle|Fusilli|Orecchiette comes from the Italian word for ear.
Food|Which sweet is traditionally toasted over a campfire?|Marshmallow|Nougat|Fudge|Liquorice|The sweet was once made using the root of the marsh mallow plant.
Food|Which food do bees make from nectar?|Honey|Jam|Treacle|Butter|Bees fan the nectar with their wings to thicken it.
Film|Which film features a snowman called Olaf?|Frozen|Tangled|Moana|Brave|Olaf is brought to life by Elsa’s magic.
Film|Who directed Jurassic Park?|Steven Spielberg|James Cameron|George Lucas|Ridley Scott|The film was released in 1993, the same year as Schindler’s List.
Film|In The Lion King, what is the name of Simba’s father?|Mufasa|Scar|Rafiki|Zazu|Scar is Mufasa’s jealous brother.
Film|What kind of animal is Remy in Ratatouille?|Rat|Mouse|Squirrel|Cat|Remy dreams of becoming a chef in Paris.
Film|Which ship is at the heart of a 1997 James Cameron film?|Titanic|Lusitania|Bounty|Poseidon|Titanic won eleven Academy Awards.
Film|What is the name of the cowboy in Toy Story?|Woody|Buzz|Rex|Hamm|Woody has a pull string and belongs to Andy.
Film|Who played Mary Poppins in the 1964 film?|Julie Andrews|Audrey Hepburn|Angela Lansbury|Maggie Smith|Julie Andrews won the Academy Award for Best Actress.
Film|Which metal is James Bond’s enemy Goldfinger obsessed with?|Gold|Silver|Platinum|Titanium|He plans to raid Fort Knox.
Film|What colour pill does Neo take in The Matrix?|Red|Blue|Green|Yellow|The blue pill would have returned him to ordinary life.
Film|In Finding Nemo, what kind of fish is Nemo?|Clownfish|Goldfish|Angelfish|Pufferfish|Clownfish live among the stinging arms of sea anemones.
Film|Which actor played Jack Sparrow in Pirates of the Caribbean?|Johnny Depp|Orlando Bloom|Geoffrey Rush|Russell Crowe|Depp first played the role in 2003.
Film|Which studio made Spirited Away?|Studio Ghibli|Pixar|Aardman|DreamWorks|Hayao Miyazaki wrote and directed the film.
Television|What is Doctor Who’s time machine called?|TARDIS|Enterprise|Galactica|Red Dwarf|From the outside it looks like a British police box.
Television|Which animated family lives in Springfield?|The Simpsons|The Flintstones|The Jetsons|The Griffins|Homer, Marge, Bart, Lisa and Maggie first got their own series in 1989.
Television|In Friends, what is the name of the coffee house?|Central Perk|Café Nervosa|The Peach Pit|MacLaren’s|The name is a pun on Central Park.
Television|Which country house drama follows the Crawley family?|Downton Abbey|Brideshead Revisited|The Crown|Bridgerton|Highclere Castle in Hampshire was used for filming.
Television|What is the best contestant each week called on The Great British Bake Off?|Star Baker|Top Chef|Head Cook|Golden Whisk|Paul Hollywood is also known for his rare handshakes.
Television|What colour is Teletubby Laa-Laa?|Yellow|Purple|Green|Red|Tinky Winky is purple, Dipsy green and Po red.
Television|Which fictional London square is home to EastEnders?|Albert Square|Coronation Square|Ramsay Square|Trafalgar Square|The Queen Vic pub stands on the square.
Television|What sort of animal is Peppa’s friend Suzy?|Sheep|Rabbit|Pony|Cat|Suzy Sheep is Peppa Pig’s best friend.
Music|Which band recorded Bohemian Rhapsody?|Queen|The Beatles|ABBA|Pink Floyd|Freddie Mercury wrote the song, released in 1975.
Music|Which country does the band ABBA come from?|Sweden|Norway|Denmark|Germany|ABBA won the Eurovision Song Contest in 1974 with Waterloo.
Music|Which instrument did Louis Armstrong famously play?|Trumpet|Saxophone|Piano|Trombone|He started out on the cornet, a close relative.
Music|Who recorded the album Thriller?|Michael Jackson|Prince|Stevie Wonder|Lionel Richie|Thriller is usually listed as the best-selling album ever.
Music|How many musicians play in a quartet?|4|3|5|6|A string quartet has two violins, a viola and a cello.
Music|Which city did The Beatles come from?|Liverpool|Manchester|London|Leeds|They played many early shows at the Cavern Club.
Music|Which composer went deaf but wrote the Ninth Symphony?|Beethoven|Haydn|Handel|Schubert|The final movement sets the poem Ode to Joy.
Music|Which family of instruments does the oboe belong to?|Woodwind|Brass|Strings|Percussion|An oboe is played through a double reed.
Music|Which singer released the album 21?|Adele|Dido|Duffy|Amy Winehouse|She has named several albums after her age.
Music|What is the lowest male singing voice called?|Bass|Tenor|Baritone|Alto|Baritone sits between bass and tenor.
Music|Who composed The Nutcracker?|Tchaikovsky|Stravinsky|Prokofiev|Rachmaninoff|The ballet was first performed in 1892.
Music|Which musical features the song Memory?|Cats|Evita|Oliver!|Grease|Grizabella the Glamour Cat sings it.
Music|Which instrument has black and white keys and is worn on the chest?|Accordion|Bagpipes|Harmonica|Banjo|Squeezing the bellows pushes air over metal reeds.
Music|Who sang Rocket Man?|Elton John|David Bowie|Rod Stewart|Cliff Richard|Bernie Taupin wrote the words.
Music|What does the word forte tell a musician to do?|Play loudly|Play quickly|Play softly|Play slowly|The opposite marking is piano, meaning softly.
Music|Which wooden instrument is traditional among Aboriginal Australians?|Didgeridoo|Sitar|Balalaika|Djembe|Players use circular breathing to keep the drone going.
History|In which year did the Second World War end?|1945|1918|1939|1950|Fighting ended in Europe in May and in the Pacific in August.
History|Which king had six wives?|Henry VIII|Henry V|Charles I|George III|The old rhyme begins: divorced, beheaded, died.
History|In which year was the Battle of Hastings?|1066|1215|1415|1666|William of Normandy defeated King Harold.
History|Which queen ruled Egypt and allied with Mark Antony?|Cleopatra|Nefertiti|Hatshepsut|Boudica|Cleopatra VII was the last active ruler of the Ptolemaic kingdom.
History|What did the Great Fire of 1666 destroy much of?|London|Paris|Rome|Edinburgh|The fire began in a bakery on Pudding Lane.
History|Who was the first woman to be UK Prime Minister?|Margaret Thatcher|Theresa May|Liz Truss|Barbara Castle|She held office from 1979 to 1990.
History|Which ship carried the Pilgrims to America in 1620?|Mayflower|Santa Maria|Golden Hind|Victory|The Mayflower sailed from Plymouth in England.
History|Who was the first President of the United States?|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams|Washington took office in 1789.
History|Which wall did the Romans build across northern England?|Hadrian’s Wall|Offa’s Dyke|Antonine Wall|London Wall|Building began in AD 122.
History|Which document did King John seal in 1215?|Magna Carta|Domesday Book|Bill of Rights|Act of Union|It was sealed at Runnymede, beside the Thames.
History|Which French leader was defeated at Waterloo?|Napoleon|Louis XIV|Charlemagne|Robespierre|Waterloo lies in modern Belgium.
History|Who tried to blow up Parliament in 1605?|Guy Fawkes|Oliver Cromwell|Dick Turpin|Wat Tyler|He was caught guarding gunpowder beneath the House of Lords.
History|Which explorer’s 1492 voyage reached the Caribbean?|Christopher Columbus|Vasco da Gama|Marco Polo|James Cook|He was seeking a westward route to Asia.
History|What did the ancient Egyptians use to write on?|Papyrus|Silk|Slate|Vellum|Papyrus was made from reeds that grew beside the Nile.
History|Which nurse became known as the Lady with the Lamp?|Florence Nightingale|Edith Cavell|Mary Seacole|Clara Barton|She cared for soldiers during the Crimean War.
History|Which wooden animal hid Greek soldiers at Troy?|Horse|Bull|Lion|Elephant|The tale is told in Virgil’s Aeneid.
History|Which Russian city was once called Leningrad?|Saint Petersburg|Moscow|Kazan|Volgograd|It took back its old name in 1991.
History|Which civil rights leader gave the I Have a Dream speech?|Martin Luther King Jr.|Malcolm X|Nelson Mandela|Jesse Jackson|He spoke in Washington in August 1963.
History|Nelson Mandela was president of which country?|South Africa|Kenya|Zimbabwe|Ghana|He was elected in 1994 after 27 years in prison.
History|Which sea battle did Admiral Nelson die winning in 1805?|Trafalgar|The Nile|Copenhagen|Jutland|His flagship was HMS Victory.
History|What was the first artificial satellite called?|Sputnik 1|Apollo 1|Explorer 1|Voyager 1|The Soviet Union launched it in October 1957.
History|Which people sailed in longships and raided Lindisfarne in 793?|Vikings|Romans|Normans|Picts|The raid is often taken as the start of the Viking Age.
General|How many days are there in a leap year?|366|365|364|360|The extra day is 29 February.
General|What colour do you get by mixing red and white?|Pink|Orange|Purple|Brown|A lighter version of any colour is called a tint.
General|What is the name of King Arthur’s sword?|Excalibur|Mjölnir|Sting|Durendal|In one tale the Lady of the Lake gives it to him.
General|Which Greek god ruled the sea?|Poseidon|Zeus|Hades|Apollo|The Romans called him Neptune.
General|Which Norse god carries a hammer?|Thor|Odin|Loki|Baldur|Thursday is named after him.
General|What does a philatelist collect?|Stamps|Coins|Butterflies|Postcards|A coin collector is a numismatist.
General|Which gemstone is red and is July’s birthstone?|Ruby|Emerald|Sapphire|Topaz|Ruby and sapphire are the same mineral in different colours.
General|How many years are in a millennium?|1,000|100|10,000|500|A century is a hundred years, and a decade is ten.
General|Which hero stole from the rich to give to the poor?|Robin Hood|William Tell|Ivanhoe|Lancelot|Legend places him in Sherwood Forest.
General|What is the monster with snakes for hair?|Medusa|Minotaur|Cyclops|Hydra|Meeting her gaze turned people to stone.
General|Which wedding anniversary is golden?|50th|25th|40th|60th|Silver marks 25 years and diamond 60.
General|What does the Latin phrase carpe diem mean?|Seize the day|Buyer beware|Time flies|In good faith|The phrase comes from the Roman poet Horace.
General|Which animal stands for the zodiac sign Leo?|Lion|Bull|Ram|Crab|Taurus is the bull, Aries the ram and Cancer the crab.
General|Which currency is used in Japan?|Yen|Won|Yuan|Baht|Won is used in Korea, yuan in China and baht in Thailand.
Art|Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Rembrandt|She hangs in the Louvre in Paris.
Art|Which artist is known for painting water lilies at Giverny?|Claude Monet|Paul Cézanne|Edgar Degas|Paul Gauguin|He painted around 250 pictures of the lilies.
Art|Which artist painted melting clocks?|Salvador Dalí|René Magritte|Joan Miró|Max Ernst|The Persistence of Memory dates from 1931.
Art|Which artist painted The Scream?|Edvard Munch|Gustav Klimt|Paul Klee|Egon Schiele|Munch made several versions of the picture.
Art|Which pop artist painted Campbell’s soup cans?|Andy Warhol|Roy Lichtenstein|David Hockney|Jasper Johns|He first showed them in 1962.
Art|What are the three primary colours of paint?|Red, yellow, blue|Red, green, blue|Orange, green, purple|Black, white, grey|Red, green and blue are the primaries of light, not paint.
Art|Which material is a potter most likely to use?|Clay|Marble|Bronze|Glass|Firing the clay in a kiln makes it hard.
Art|Which Mexican artist is famous for her self-portraits?|Frida Kahlo|Georgia O’Keeffe|Mary Cassatt|Tamara de Lempicka|About a third of her paintings are self-portraits.
Art|What is a picture made from many small tiles called?|Mosaic|Fresco|Collage|Etching|Roman floors were often decorated this way.
Art|Which street artist made Girl with Balloon?|Banksy|Keith Haring|Shepard Fairey|Invader|One copy shredded itself just after being sold in 2018.
Art|Who painted Girl with a Pearl Earring?|Johannes Vermeer|Rembrandt|Frans Hals|Jan Steen|Vermeer worked in the Dutch city of Delft.
Art|In which Spanish city is the Guernica painting displayed?|Madrid|Barcelona|Seville|Bilbao|Picasso’s painting hangs in the Reina Sofía museum.
Books|Who created Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Wilkie Collins|G. K. Chesterton|Holmes lodges at 221B Baker Street.
Books|What is the name of the boy who never grows up?|Peter Pan|Oliver Twist|Tom Sawyer|Pinocchio|J. M. Barrie’s hero lives in Neverland.
Books|Who wrote Romeo and Juliet?|William Shakespeare|Christopher Marlowe|Ben Jonson|John Milton|The lovers come from rival families in Verona.
Books|Which hobbit sets out to destroy the One Ring?|Frodo|Bilbo|Pippin|Merry|Frodo travels to Mordor with his friend Sam.
Books|Who wrote Matilda and The BFG?|Roald Dahl|Enid Blyton|David Walliams|Michael Rosen|Quentin Blake drew the famous illustrations.
Books|Which Dickens character says “Bah! Humbug!”?|Ebenezer Scrooge|Fagin|Mr Micawber|Uriah Heep|He appears in A Christmas Carol.
Books|What is the name of the whale in Herman Melville’s novel?|Moby Dick|Monstro|Leviathan|Willy|Captain Ahab hunts the white whale.
Books|Which wizard school does Harry Potter attend?|Hogwarts|Durmstrang|Beauxbatons|Ilvermorny|The train leaves from platform nine and three-quarters.
Books|Who wrote Nineteen Eighty-Four?|George Orwell|Aldous Huxley|Ray Bradbury|Graham Greene|The novel gave us Big Brother and Room 101.
Books|Which detective was invented by Agatha Christie?|Hercule Poirot|Father Brown|Lord Peter Wimsey|Philip Marlowe|The Belgian detective is proud of his little grey cells.
Books|Who wrote Wuthering Heights?|Emily Brontë|Charlotte Brontë|Anne Brontë|Jane Austen|It was her only novel.
Books|Who follows a White Rabbit down a hole?|Alice|Dorothy|Wendy|Lucy|Lewis Carroll published the story in 1865.
Books|How does Lucy first enter Narnia?|Through a wardrobe|Through a mirror|Through a painting|Through a tunnel|Her brothers and sister do not believe her at first.
Words|What do you call a word that means the opposite of another?|Antonym|Synonym|Homonym|Acronym|Hot and cold are antonyms.
Words|What is a word that reads the same backwards called?|Palindrome|Anagram|Pangram|Pseudonym|Level, civic and racecar are examples.
Words|What is a baby kangaroo called?|Joey|Cub|Kit|Calf|A newborn joey is about the size of a jelly bean.
Words|What is a group of crows called?|Murder|Parliament|Gaggle|Covey|A parliament is the word for owls.
Words|How many syllables are in a haiku?|17|14|12|21|The usual English pattern is five, seven, five.
Words|Which language gave English the word kindergarten?|German|Dutch|Swedish|Polish|It means children’s garden.
Words|What does the word nocturnal describe?|Active at night|Living in water|Eating only plants|Sleeping in winter|Owls, badgers and bats are nocturnal.
Words|What is the only number spelled with its letters in alphabetical order?|Forty|Ninety|Six|Eight|F, O, R, T, Y runs in alphabetical order.
Words|What is an adult female fox called?|Vixen|Sow|Doe|Ewe|A male fox is called a dog.
Words|What do you call a phrase such as “as brave as a lion”?|Simile|Metaphor|Proverb|Limerick|A simile compares two things using like or as.
Words|How many letters are in the English alphabet?|26|24|25|28|The Greek alphabet has 24.
Science|What is the chemical formula for water?|H₂O|CO₂|O₂|NaCl|Each molecule has two hydrogen atoms and one oxygen atom.
Science|How many bones does an adult human usually have?|206|186|226|306|Babies are born with more, and some fuse as they grow.
Science|What force pulls objects towards the Earth?|Gravity|Friction|Magnetism|Tension|Isaac Newton described its law in 1687.
Science|What is the hardest natural substance?|Diamond|Quartz|Granite|Topaz|Diamond scores 10 on the Mohs scale.
Science|At what temperature does water boil at sea level?|100°C|90°C|110°C|120°C|It boils at a lower temperature high up a mountain.
Science|Which vitamin does sunlight help our skin make?|Vitamin D|Vitamin C|Vitamin A|Vitamin K|Vitamin D helps the body absorb calcium.
Science|Which gas do plants take in to make food?|Carbon dioxide|Nitrogen|Helium|Methane|Plants use it with water and light in photosynthesis.
Science|What is the largest organ of the human body?|Skin|Liver|Brain|Lungs|The liver is the largest organ inside the body.
Science|Which metal is liquid at room temperature?|Mercury|Lead|Tin|Zinc|Old thermometers used mercury for this reason.
Science|Who developed the theory of general relativity?|Albert Einstein|Niels Bohr|Isaac Newton|Marie Curie|He presented it in 1915.
Science|What does DNA stand for?|Deoxyribonucleic acid|Dinitrogen acid|Dual nuclear acid|Dynamic nucleic atom|DNA carries genetic instructions in a double helix.
Science|Which cells carry oxygen around the body?|Red blood cells|White blood cells|Platelets|Nerve cells|Haemoglobin in the cells binds to oxygen.
Science|What is the chemical symbol for iron?|Fe|Ir|In|I|It comes from the Latin word ferrum.
Nature|What is the largest animal ever known to have lived?|Blue whale|African elephant|Giant squid|Whale shark|A blue whale can grow to around 30 metres long.
Nature|Which is the fastest land animal?|Cheetah|Lion|Greyhound|Racehorse|A cheetah can only keep up its top speed for a short sprint.
Nature|How many legs does a spider have?|8|6|10|12|Insects have six.
Nature|Which bird is the tallest in the world?|Ostrich|Emu|Flamingo|Stork|Ostriches also lay the largest eggs of any living bird.
Nature|What do caterpillars turn into?|Butterflies or moths|Beetles|Dragonflies|Wasps|The change happens inside a chrysalis or cocoon.
Nature|What do giant pandas mainly eat?|Bamboo|Eucalyptus|Fish|Honey|They may spend more than ten hours a day eating.
Nature|Which mammal can truly fly?|Bat|Flying squirrel|Colugo|Sugar glider|The others glide rather than flap.
Nature|What is a female deer called?|Doe|Stag|Fawn|Mare|A female red deer is called a hind.
Nature|Which tree loses its needles in autumn?|Larch|Scots pine|Norway spruce|Yew|Most conifers keep their needles through the winter.
Nature|What do we call a scientist who studies insects?|Entomologist|Ornithologist|Botanist|Geologist|An ornithologist studies birds.
Nature|Which animal builds dams across streams?|Beaver|Otter|Badger|Water vole|The pond behind the dam protects the beaver’s lodge.
Space|Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury|Iron oxide, or rust, colours its surface.
Space|How many planets are in our Solar System?|8|7|9|10|Pluto was reclassified as a dwarf planet in 2006.
Space|What is the name of our galaxy?|Milky Way|Andromeda|Whirlpool|Sombrero|Andromeda is our nearest large neighbour.
Space|Which is the largest planet in our Solar System?|Jupiter|Saturn|Neptune|Uranus|All the other planets together would weigh less.
Space|Who was the first person in space?|Yuri Gagarin|Alan Shepard|Buzz Aldrin|Valentina Tereshkova|He orbited the Earth in April 1961.
Space|Which planet is the hottest in the Solar System?|Venus|Mercury|Mars|Jupiter|Its thick atmosphere traps heat, making it hotter than Mercury.
Space|About how long does sunlight take to reach the Earth?|8 minutes|8 seconds|8 hours|8 days|Light covers roughly 150 million kilometres in that time.
Sport|How many players does a football team have on the pitch?|11|10|12|15|One of them is the goalkeeper.
Sport|In which sport would you perform a slam dunk?|Basketball|Volleyball|Handball|Netball|The hoop stands ten feet above the floor.
Sport|Which tennis Grand Slam is played on grass?|Wimbledon|French Open|US Open|Australian Open|The first championship was held in 1877.
Sport|How many holes are in a full round of golf?|18|9|12|21|The Old Course at St Andrews helped set the standard.
Sport|Which colour jersey does the Tour de France leader wear?|Yellow|Green|White|Pink|The Giro d’Italia leader wears pink.
Sport|In cricket, how many balls are in a standard over?|6|5|8|10|The umpire calls over after six legal deliveries.
Sport|What is a score of zero called in tennis?|Love|Duck|Nil|Blank|Duck is the cricket word for a batter out without scoring.
Sport|Which country has won the most men’s football World Cups?|Brazil|Germany|Italy|Argentina|Brazil has won five times.
Sport|How many red balls start a frame of snooker?|15|10|12|21|Six coloured balls and the white complete the set.
Sport|What do you call three strikes in a row in tenpin bowling?|Turkey|Spare|Eagle|Hat-trick|An eagle is a golf score of two under par.
Sport|How long is a marathon, to the nearest kilometre?|42 km|26 km|40 km|50 km|The exact distance is 42.195 kilometres, or just over 26 miles.
Sport|Which martial art has a name meaning gentle way?|Judo|Karate|Taekwondo|Kendo|Karate means empty hand.
Sport|In which city were the 2012 Summer Olympics held?|London|Beijing|Rio de Janeiro|Athens|London was the first city to host the Games three times.
Sport|Which chess piece can only move diagonally?|Bishop|Rook|Knight|Queen|Each bishop stays on one colour for the whole game.
Technology|What does WWW stand for?|World Wide Web|World Web Wire|Wide Web Works|Western Wire Web|Tim Berners-Lee proposed it at CERN in 1989.
Technology|Which company makes the iPhone?|Apple|Samsung|Google|Nokia|The first model went on sale in 2007.
Technology|What does CPU stand for?|Central processing unit|Computer power unit|Core program utility|Central print unit|The CPU carries out a program’s instructions.
Technology|Who is credited with patenting the telephone in 1876?|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Guglielmo Marconi|Bell was born in Edinburgh.
Technology|What does the Q in QR code stand for?|Quick|Quality|Query|Quantum|QR is short for quick response.
Technology|Which mathematician described a machine test for imitation in 1950?|Alan Turing|Ada Lovelace|Charles Babbage|John von Neumann|The Turing test asks whether a machine can pass as human.
Technology|Which brothers made the first powered aeroplane flight in 1903?|Wright|Montgolfier|Lumière|Grimm|The first flight lasted twelve seconds.
Technology|Which key usually removes the character to the left of the cursor?|Backspace|Shift|Tab|Escape|The name comes from typewriters, which moved back one space.
Technology|Which device turns sunlight directly into electricity?|Solar panel|Wind turbine|Dynamo|Transformer|Its cells are usually made from silicon.
Numbers|What is the square root of 81?|9|8|7|18|Nine nines are eighty-one.
Numbers|How many degrees are in a right angle?|90|45|180|360|Four right angles make a full turn.
Numbers|What is the only even prime number?|2|4|6|0|Every other even number can be divided by two.
Numbers|What is 25% of 200?|50|25|40|75|A quarter of two hundred is fifty.
Numbers|How many sides does a hexagon have?|6|5|7|8|Honeycomb cells are hexagons.
Numbers|What number does the Roman numeral L stand for?|50|100|500|10|C is one hundred and D is five hundred.
Numbers|What is the next number: 1, 1, 2, 3, 5, 8?|13|11|12|16|Each Fibonacci number is the sum of the two before it.
Numbers|How many minutes are there in a day?|1,440|1,240|2,400|3,600|That is 24 hours of 60 minutes.
Numbers|What do the angles inside a triangle add up to?|180°|90°|270°|360°|This holds for any triangle drawn on a flat surface.
Numbers|What is seven multiplied by eight?|56|54|48|63|A handy memory aid is 5, 6, 7, 8: 56 is 7 times 8.
Numbers|How many zeros are in one million?|6|5|7|9|A billion has nine.
Numbers|What is a shape with five sides called?|Pentagon|Octagon|Heptagon|Decagon|The US defence headquarters is named after its shape.`.split('\n');
  const base = original.split('\n');
  const hints = new Map(base.map((line, i) => [line, notes[i]]));
  for (const row of additional) {
    const fields = row.split('|');
    const explanation = fields.pop();
    hints.set(fields.join('|'), explanation);
  }

  // The big set in questions.js and more-questions.js. Each of those lines carries its own level.
  const levels = new Map();
  for (const { line, level, fact } of globalThis.TriviaExtra?.questions || []) {
    hints.set(line, fact);
    levels.set(line, level);
  }

  function validate(rows, existing = [], limit = 500) {
    const key = text => text.toLowerCase().replace(/[\s?!.,]+/g, '');
    const seen = new Set(existing.map(row => key(row.split('|')[1])));
    const result = [];
    for (const row of rows) {
      if (typeof row !== 'string') continue;
      const fields = row.split('|').map(x => x.trim());
      if (fields.length !== 6 || fields.some((x, i) =>
          !key(x) || x.length > [28, 120, 42, 42, 42, 42][i] || /[<>\r\n]/.test(x))) continue;
      if (new Set(fields.slice(2).map(key)).size !== 4 || seen.has(key(fields[1]))) continue;
      seen.add(key(fields[1]));
      result.push(fields.join('|'));
      if (result.length === limit) break;
    }
    return result;
  }
  const bank = validate([...hints.keys()], [], Infinity);
  // Editorial tiers, independent of question order. Imported packs are mixed.
  const warmUp = new Set(['Badminton', 'Pride', 'Romans', 'Japan', '6', 'Neil Armstrong',
    'Oak', 'Green', 'British', 'High definition', 'Scanner', 'Frog', 'Rice', 'February', 'North-west']);
  const challenge = new Set(['Octopus', '88', 'Saffron', 'Diurnal', 'Air pressure', 'Cannes',
    'John Williams', 'Serial', 'Robert Louis Stevenson', 'Edgar Allan Poe', 'Crescendo',
    '1500 metres', 'South Africa', 'Sicily', 'Ampere']);
  function level(line) {
    if (levels.has(line)) return levels.get(line);
    if (!hints.has(line)) return 1;
    const answer = line.split('|')[2];
    return warmUp.has(answer) ? 0 : challenge.has(answer) ? 2 : 1;
  }
  function deck(pack, history, count, randomise) {
    const recency = new Map(history.map((q, i) => [q, i]));
    const fresh = randomise(pack.filter(q => !recency.has(q)));
    const repeats = pack.filter(q => recency.has(q)).sort((a, b) => recency.get(b) - recency.get(a));
    return fresh.concat(repeats).slice(0, count).reverse();
  }
  function award(correct, risk) {
    return risk ? (correct ? 3 : -1) : Number(correct);
  }
  function rounds(pack, history, teams, randomise) {
    const sorted = deck(pack, history, teams * 5, randomise).sort((a, b) => level(b) - level(a));
    // Shuffle each round independently so its first team never gets a fixed difficulty advantage.
    const out = [];
    for (let i = 0; i < sorted.length; i += teams) out.push(...randomise(sorted.slice(i, i + teams)));
    return out;
  }
  function recordAnswer(stats, team, line, correct, risk = false, timedOut = false) {
    const category = typeof line === 'string' && line.includes('|') ? line.split('|')[0] : 'General';
    const entry = {
      team,
      category,
      level: level(line),
      correct: Boolean(correct),
      risk: Boolean(risk),
      timedOut: Boolean(timedOut),
    };
    if (Array.isArray(stats)) stats.push(entry);
    return entry;
  }
  function summarizeStats(stats = [], teamCount = 1) {
    const entries = Array.isArray(stats) ? stats : [];
    const byTeam = Array.from({ length: Math.max(1, teamCount) }, () => ({
      asked: 0, correct: 0, riskWon: 0, riskLost: 0, timedOut: 0, byCat: new Map(),
    }));
    const byCategory = new Map();
    for (const e of entries) {
      const t = byTeam[e.team];
      if (t) {
        t.asked++;
        if (e.correct) t.correct++;
        if (e.risk) {
          if (e.correct) t.riskWon++;
          else t.riskLost++;
        }
        if (e.timedOut) t.timedOut++;
        const tc = t.byCat.get(e.category) || { asked: 0, correct: 0 };
        tc.asked++;
        if (e.correct) tc.correct++;
        t.byCat.set(e.category, tc);
      }
      const c = byCategory.get(e.category) || { name: e.category, asked: 0, correct: 0 };
      c.asked++;
      if (e.correct) c.correct++;
      byCategory.set(e.category, c);
    }
    const teams = byTeam.map(t => {
      let bestCategory = null;
      for (const [name, c] of t.byCat) {
        const pct = Math.round((c.correct * 100) / c.asked);
        if (!bestCategory || pct > bestCategory.accuracy ||
            (pct === bestCategory.accuracy && c.correct > bestCategory.correct)) {
          bestCategory = { name, asked: c.asked, correct: c.correct, accuracy: pct };
        }
      }
      return {
        asked: t.asked,
        correct: t.correct,
        accuracy: t.asked ? Math.round((t.correct * 100) / t.asked) : 0,
        riskWon: t.riskWon,
        riskLost: t.riskLost,
        timedOut: t.timedOut,
        bestCategory,
      };
    });
    const categories = [...byCategory.values()]
      .map(c => ({ ...c, accuracy: c.asked ? Math.round((c.correct * 100) / c.asked) : 0 }))
      .sort((a, b) => b.accuracy - a.accuracy || b.asked - a.asked || a.name.localeCompare(b.name));
    const total = entries.length;
    const correct = entries.filter(e => e.correct).length;
    const strongest = categories[0] || null;
    const toughest = categories.length > 1 ? categories[categories.length - 1] : null;
    return {
      total,
      correct,
      accuracy: total ? Math.round((correct * 100) / total) : 0,
      teams,
      categories,
      strongest,
      toughest: toughest && strongest && toughest.name !== strongest.name ? toughest : null,
    };
  }
  return { bank, hints, validate, deck, level, rounds, award, recordAnswer, summarizeStats };
})();
globalThis.GamesBoardQuiz = GamesBoardQuiz;

// Pure wheel-trivia rules for Trivial Chase.
// apply() copies its input and takes explicit die/category/option order, so actions replay deterministically.
globalThis.GamesBoardTrivial = (() => {
  function data() {
    if (!globalThis.TrivialChaseData) throw new Error("TrivialChaseData must be loaded first");
    return globalThis.TrivialChaseData;
  }
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Trivial Chase action");
  }
  const questionLine = line => typeof line === "string" && line.split("|").length === 6;

  function buildDecks(extraPack = [], history = [], randomise = list => [...list]) {
    const { categories, mapCategory } = data();
    const extra = GamesBoardQuiz.validate(Array.isArray(extraPack) ? extraPack : [], GamesBoardQuiz.bank);
    const pool = [...GamesBoardQuiz.bank, ...extra];
    const recency = new Map((Array.isArray(history) ? history : []).map((q, i) => [q, i]));
    const buckets = Array.from({ length: categories.length }, () => []);
    for (const line of pool) {
      const cat = mapCategory(line.split("|")[0]);
      buckets[cat].push(line);
    }
    return buckets.map(bucket => {
      const fresh = randomise(bucket.filter(q => !recency.has(q)));
      const repeats = bucket.filter(q => recency.has(q)).sort((a, b) => recency.get(b) - recency.get(a));
      return fresh.concat(repeats).reverse();
    });
  }

  function reachable(start, steps) {
    const { board } = data();
    check(Number.isInteger(start) && start >= 0 && start < board.length);
    check(Number.isInteger(steps) && steps >= 1 && steps <= 6);
    const found = new Map();
    const visited = new Set([start]);
    const path = [];
    function dfs(node, left) {
      if (left === 0) {
        if (!found.has(node)) found.set(node, [...path]);
        return;
      }
      for (const next of board[node].neighbors) {
        if (visited.has(next)) continue;
        visited.add(next);
        path.push(next);
        dfs(next, left - 1);
        path.pop();
        visited.delete(next);
      }
    }
    dfs(start, steps);
    return [...found.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([to, hops]) => ({ to, path: hops }));
  }

  // Gems needed before the Final Question. Older saves always played for all six.
  const goal = g => g.goal || data().categories.length;
  const ready = (g, i = g.current) => g.players[i].tokens.length >= goal(g);

  // Fewest spaces from a space to each target, walking the wheel.
  function distance(from, targets) {
    const { board } = data(), seen = new Map([[from, 0]]), queue = [from];
    for (const node of queue) {
      if (targets.includes(node)) return seen.get(node);
      for (const next of board[node].neighbors) if (!seen.has(next)) {
        seen.set(next, seen.get(node) + 1);
        queue.push(next);
      }
    }
    return Infinity;
  }

  // The wheel offers up to a dozen landing spaces. Players see only the best three, each a different topic:
  // gems first, then whatever brings the next gem (or the Hub) closest.
  function choices(g) {
    const { board } = data(), p = g.players[g.current], home = ready(g);
    const wanted = home ? [0] : board.filter(s => s.kind === "hq" && !p.tokens.includes(s.category)).map(s => s.index);
    const top = g.decks?.[0]?.at(-1) || "";
    let salt = (g.round * 31 + g.current * 17 + g.die * 13 + (g.stats?.length || 0) * 7) >>> 0;
    for (let i = 0; i < Math.min(top.length, 24); i++) salt = (Math.imul(salt, 33) + top.charCodeAt(i)) >>> 0;
    const tie = to => (Math.imul(to + 1, 2654435761) ^ salt) >>> 0;
    const ranked = reachable(p.pos, g.die).map(target => {
      const space = board[target.to], gap = distance(target.to, wanted), prize = gap === 0;
      const fresh = space.category >= 0 && !p.tokens.includes(space.category) ? 1 : 0;
      return { ...target, prize, gap, topic: space.kind === "hub" ? "hub" : space.kind === "rollAgain" ? "roll" : space.category,
        value: (prize ? 100 : 0) - gap * 2 + fresh };
    }).sort((a, b) => b.value - a.value || tie(a.to) - tie(b.to));
    const picked = [];
    for (const target of ranked) if (picked.length < 3 && !picked.some(other => other.topic === target.topic)) picked.push(target);
    return picked;
  }

  function actor(g) {
    return g.phase === "finalCategory" ? g.chooser : g.current;
  }

  function create(count, options = {}) {
    const { categories } = data();
    check(Number.isInteger(count) && count >= 1 && count <= 6);
    const decks = options.decks
      ? options.decks.map(list => [...list])
      : buildDecks(options.extraPack, options.history);
    check(options.goal === undefined || Number.isInteger(options.goal) && options.goal >= 1 && options.goal <= categories.length);
    check(Array.isArray(decks) && decks.length === categories.length && decks.every(d => d.length > 0));
    const current = options.starter || 0, difficulty = options.difficulty || "normal";
    check(Object.keys(ORDERS).includes(difficulty));
    check(Number.isInteger(current) && current >= 0 && current < count);
    const players = Array.from({ length: count }, () => ({
      pos: 0,
      tokens: [],
      asked: 0,
      correct: 0,
    }));
    return {
      players,
      current,
      chooser: 0,
      round: 1,
      phase: "roll",
      die: 1,
      timed: Boolean(options.timed),
      difficulty,
      goal: options.goal || categories.length,
      decks,
      used: [],
      question: null,
      result: null,
      winner: -1,
      stats: [],
      log: [],
    };
  }

  function log(g, message) {
    g.log = [...g.log.slice(-4), message];
  }

  // 0 is easy, 1 medium and 2 hard. The shares match the quiz show's.
  const ORDERS = { easy:[0, 1, 0, 0, 2, 0, 1, 0, 1, 0], normal:[0, 1, 2, 1, 0, 2], hard:[2, 1, 2, 2, 0, 2, 1, 2, 1, 2] };
  function drawQuestion(g, category, meta, optionsOrder, events) {
    const { categories, mapCategory } = data();
    check(Number.isInteger(category) && category >= 0 && category < categories.length);
    if (!g.decks[category].length) {
      const recycled = [];
      const remainingUsed = [];
      for (const line of g.used) {
        if (mapCategory(line.split("|")[0]) === category) recycled.push(line);
        else remainingUsed.push(line);
      }
      g.used = remainingUsed;
      if (recycled.length) {
        g.decks[category] = recycled.reverse();
      } else {
        g.decks[category] = GamesBoardQuiz.bank.filter(line => mapCategory(line.split("|")[0]) === category).reverse();
      }
    }
    // Every team meets easy, medium and hard questions in the same order, so nobody gets a harder game.
    const mode = g.difficulty || "normal", order = ORDERS[mode], deck = g.decks[category];
    const tier = order[g.stats.filter(e => e.team === g.current).length % order.length];
    const fits = level => tier < 2 || mode === "easy" ? level === tier : level >= 2;
    let at = deck.length - 1;
    while (at >= 0 && !fits(GamesBoardQuiz.level(deck[at]))) at--;
    const [line] = deck.splice(at < 0 ? deck.length - 1 : at, 1);
    check(questionLine(line));
    g.used.push(line);
    const parts = line.split("|");
    const rawOptions = parts.slice(2, 6);
    let options = rawOptions;
    if (optionsOrder) {
      check(Array.isArray(optionsOrder) && optionsOrder.length === 4 &&
        new Set(optionsOrder).size === 4 &&
        optionsOrder.every(n => Number.isInteger(n) && n >= 0 && n < 4));
      options = optionsOrder.map(i => rawOptions[i]);
    }
    g.question = {
      category,
      line,
      options,
      hq: Boolean(meta.hq),
      final: Boolean(meta.final),
    };
    g.phase = "question";
    events.push({ deck: category, line });
  }

  function apply(state, action) {
    const { board, categories } = data();
    const g = structuredClone(state);
    const events = [];
    check(g.phase !== "over");
    check(action && typeof action === "object");
    const p = g.players[g.current];
    const teamTag = "T" + (g.current + 1);

    if (g.phase === "roll") {
      check(action.type === "roll");
      check(Number.isInteger(action.die) && action.die >= 1 && action.die <= 6);
      g.die = action.die;
      g.phase = "choose";
      events.push({ die: g.die });
      log(g, teamTag + " rolled a " + g.die);
    } else if (g.phase === "choose") {
      check(action.type === "move");
      const targets = reachable(p.pos, g.die);
      const chosen = targets.find(t => t.to === action.to);
      check(!!chosen);
      p.pos = chosen.to;
      for (const hop of chosen.path) events.push({ hop });
      const space = board[p.pos];
      if (space.kind === "rollAgain") {
        g.phase = "roll";
        log(g, teamTag + " landed on Roll Again — roll once more!");
      } else if (space.kind === "hub") {
        if (ready(g)) {
          if (g.players.length === 1) {
            const cat = action.category === undefined ? 0 : action.category;
            check(Number.isInteger(cat) && cat >= 0 && cat < categories.length);
            log(g, teamTag + " reached the Hub for the Final Question (" + categories[cat].name + ")!");
            drawQuestion(g, cat, { hq: false, final: true }, action.optionsOrder, events);
          } else {
            g.chooser = (g.current + 1) % g.players.length;
            g.phase = "finalCategory";
            log(g, teamTag + " reached the Hub! T" + (g.chooser + 1) + " chooses the final category.");
          }
        } else {
          g.phase = "hubCategory";
          log(g, teamTag + " reached the Central Hub — pick any category.");
        }
      } else {
        drawQuestion(g, space.category, { hq: space.kind === "hq", final: false }, action.optionsOrder, events);
      }
    } else if (g.phase === "hubCategory" || g.phase === "finalCategory") {
      check(action.type === "pickCategory");
      const cat = action.category;
      check(Number.isInteger(cat) && cat >= 0 && cat < categories.length);
      const final = g.phase === "finalCategory";
      log(g, (final ? "Final category · " : teamTag + " picked ") + categories[cat].name);
      drawQuestion(g, cat, { hq: false, final }, action.optionsOrder, events);
    } else if (g.phase === "question") {
      check(action.type === "answer");
      const q = g.question;
      check(action.choice === null || q.options.includes(action.choice));
      const [, prompt, right] = q.line.split("|");
      const hit = action.choice === right;
      const timedOut = action.choice === null;
      p.asked++;
      if (hit) p.correct++;
      GamesBoardQuiz.recordAnswer(g.stats, g.current, q.line, hit, q.final, timedOut);
      const result = {
        choice: action.choice,
        right,
        hit,
        timedOut,
        hint: GamesBoardQuiz.hints.get(q.line) || prompt,
        category: q.category,
        hq: q.hq,
        final: q.final,
        earnedToken: false,
        won: false,
      };
      if (hit && q.final) {
        result.won = true;
        g.result = result;
        g.winner = g.current;
        g.phase = "over";
        log(g, teamTag + " answered the Final Question and won!");
      } else if (hit) {
        if (q.hq && !p.tokens.includes(q.category)) {
          p.tokens = [...p.tokens, q.category].sort((a, b) => a - b);
          result.earnedToken = true;
          events.push({ token: q.category, team: g.current });
          log(g, teamTag + " earned the " + categories[q.category].name + " gem!");
        } else {
          log(g, teamTag + " answered correctly — roll again!");
        }
        g.result = result;
        g.phase = "reveal";
      } else {
        g.result = result;
        g.phase = "reveal";
        if (q.final) {
          log(g, teamTag + " missed the Final Question — must leave the Hub and try again.");
        } else {
          log(g, teamTag + (timedOut ? " ran out of time — turn passes." : " missed — turn passes."));
        }
      }
    } else if (g.phase === "reveal") {
      check(action.type === "continue");
      const keepTurn = Boolean(g.result?.hit);
      g.question = null;
      g.result = null;
      if (!keepTurn) {
        g.current = (g.current + 1) % g.players.length;
        if (g.current === 0) g.round++;
      }
      g.phase = "roll";
    } else {
      check(false);
    }
    return { state: g, events };
  }

  function valid(g, count) {
    if (g?.show) return Boolean(globalThis.GamesBoardShow?.valid(g, count));
    if (!globalThis.TrivialChaseData || !g || typeof g !== "object") return false;
    const { board, categories } = data();
    const integer = (n, max = 1e8) => Number.isInteger(n) && n >= 0 && n < max;
    const list = (xs, n, fn) => Array.isArray(xs) && xs.length === n && xs.every(fn);
    if (!integer(count, 7) || count < 1) return false;
    if (!integer(g.current, count) || !integer(g.chooser, count) || !integer(g.round) || g.round < 1) return false;
    if (!integer(g.die, 7) || g.die < 1) return false;
    if (!["roll", "choose", "hubCategory", "finalCategory", "question", "reveal"].includes(g.phase)) return false;
    if (typeof g.timed !== "boolean" || g.winner !== -1) return false;
    if (g.goal !== undefined && (!integer(g.goal, categories.length + 1) || g.goal < 1)) return false;
    if (g.difficulty !== undefined && !Object.keys(ORDERS).includes(g.difficulty)) return false;
    if (!Array.isArray(g.log) || !g.log.every(x => typeof x === "string")) return false;
    if (!Array.isArray(g.used) || !g.used.every(questionLine)) return false;
    if (!Array.isArray(g.stats)) return false;
    if (!list(g.decks, categories.length, d => Array.isArray(d) && d.every(questionLine))) return false;
    const validPlayer = p =>
      p && integer(p.pos, board.length) &&
      Array.isArray(p.tokens) && p.tokens.length <= categories.length &&
      new Set(p.tokens).size === p.tokens.length &&
      p.tokens.every(t => integer(t, categories.length)) &&
      integer(p.asked) && integer(p.correct) && p.correct <= p.asked;
    if (!list(g.players, count, validPlayer)) return false;
    const cur = g.players[g.current];
    if (g.phase === "hubCategory") {
      if (cur.pos !== 0 || ready(g)) return false;
    }
    if (g.phase === "finalCategory") {
      if (count < 2 || cur.pos !== 0 || !ready(g) || g.chooser === g.current) return false;
    }
    if (g.phase === "question" || g.phase === "reveal") {
      const q = g.question;
      if (!q || !integer(q.category, categories.length) || !questionLine(q.line) ||
          !list(q.options, 4, x => typeof x === "string" && x.length > 0) ||
          new Set(q.options).size !== 4 || !q.options.includes(q.line.split("|")[2]) ||
          typeof q.hq !== "boolean" || typeof q.final !== "boolean") return false;
      if (g.phase === "reveal") {
        const r = g.result;
        if (!r || typeof r.hit !== "boolean" || typeof r.right !== "string" ||
            typeof r.hint !== "string" || !integer(r.category, categories.length)) return false;
      } else if (g.result !== null) {
        return false;
      }
    } else if (g.question !== null || g.result !== null) {
      return false;
    }
    return true;
  }

  const api = { create, apply, valid, actor, reachable, choices, goal, ready, buildDecks };
  Object.defineProperties(api, {
    board: { enumerable: true, get: () => data().board },
    categories: { enumerable: true, get: () => data().categories },
    teamColors: { enumerable: true, get: () => data().teamColors },
    sectors: { enumerable: true, get: () => data().sectors },
    between: { enumerable: true, get: () => data().between },
    spokeLen: { enumerable: true, get: () => data().spokeLen },
    mapCategory: { enumerable: true, get: () => data().mapCategory },
  });
  return api;
})();
