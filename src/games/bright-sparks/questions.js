// More Trivial Chase questions, and the boards for the quiz show. Everything here can be edited.
// Harder questions come out as a player's streak grows, so keep each one under the right heading.
globalThis.TriviaExtra = (() => {
  // Category|Question|Right answer|Wrong|Wrong|Wrong|A fact for the reveal
  const middling = `Geography|What is the capital of Norway?|Oslo|Bergen|Stockholm|Helsinki|Oslo was called Christiania until 1925.
Geography|Which river flows through Paris?|Seine|Rhône|Loire|Danube|The Seine winds past the Eiffel Tower and Notre-Dame.
Geography|In which country is Mount Kilimanjaro?|Tanzania|Kenya|Uganda|Ethiopia|Africa’s highest mountain is a dormant volcano.
Geography|Which US state is known as the Sunshine State?|Florida|California|Texas|Arizona|California is the Golden State.
Geography|What is the capital of Egypt?|Cairo|Alexandria|Giza|Luxor|Cairo sits just south of the Nile Delta.
Geography|Which country has the cities of Porto and Faro?|Portugal|Spain|Brazil|Italy|Porto gave port wine its name.
Food|Which country does the dish pad thai come from?|Thailand|Vietnam|China|Malaysia|It was promoted as a national dish in the 1930s.
Food|What are the main leaves in a Caesar salad?|Cos lettuce|Spinach|Rocket|Kale|Caesar salad was invented in Tijuana, Mexico.
Food|Which fruit has its seeds on the outside?|Strawberry|Raspberry|Kiwi|Fig|Each “seed” is really a tiny fruit of its own.
Food|Which vegetable is used to make a traditional moussaka?|Aubergine|Courgette|Marrow|Leek|Layers of aubergine and minced meat go under white sauce.
Film|Which film has the line “Life was like a box of chocolates”?|Forrest Gump|Big|Cast Away|Rain Man|Tom Hanks won an Oscar for the role.
Film|What is the name of the lion in Narnia?|Aslan|Simba|Mufasa|Elsa|Aslan is the Turkish word for lion.
Film|Which film series features Dominic Toretto?|Fast & Furious|The Expendables|Transporter|Taken|Vin Diesel plays the street racer.
Film|Who voices the donkey in Shrek?|Eddie Murphy|Mike Myers|Chris Rock|Will Smith|Mike Myers is the voice of Shrek himself.
Television|In which city is Peaky Blinders set?|Birmingham|Manchester|Liverpool|Leeds|The real gang ran in Birmingham’s streets in the 1890s.
Television|Which programme features Del Boy and Rodney?|Only Fools and Horses|Porridge|Minder|Steptoe and Son|The Trotters’ van had three wheels.
Television|What is the name of the chemistry teacher in Breaking Bad?|Walter White|Saul Goodman|Hank Schrader|Gus Fring|He works under the name Heisenberg.
Music|Which singer had a hit with Rolling in the Deep?|Adele|Duffy|Amy Winehouse|Leona Lewis|It opens her album 21.
Music|How many lines are there on a musical stave?|5|4|6|7|Notes sit on the lines and in the four gaps.
Music|Which band is Mick Jagger the singer of?|The Rolling Stones|The Who|The Kinks|Led Zeppelin|The band played its first gig in 1962.
Music|Which Swedish DJ released Wake Me Up in 2013?|Avicii|Tiësto|David Guetta|Calvin Harris|Aloe Blacc sang the words.
History|Which ancient wonder stood in Alexandria?|A lighthouse|A colossus|A garden|A temple|The Pharos was among the tallest buildings of its age.
History|Which British king gave up his throne in 1936?|Edward VIII|George V|George VI|Edward VII|He wanted to marry Wallis Simpson.
History|Which disease was the Black Death?|Plague|Cholera|Smallpox|Typhus|Fleas on rats helped to spread it.
History|Who was US President during most of the Second World War?|Franklin D. Roosevelt|Harry S. Truman|Winston Churchill|Herbert Hoover|He is the only president to win four elections.
Science|What is the name for a scientist who studies rocks?|Geologist|Biologist|Botanist|Geographer|Geology is also how we know the Earth’s age.
Science|Which part of the eye is coloured?|Iris|Pupil|Retina|Cornea|Iris was the Greek goddess of the rainbow.
Science|How many teeth does a full adult set have?|32|28|30|36|That includes four wisdom teeth.
Science|What do you call molten rock above the ground?|Lava|Magma|Basalt|Obsidian|It is called magma while it is still underground.
Nature|What is a baby swan called?|Cygnet|Gosling|Duckling|Eaglet|Goslings are baby geese.
Nature|Which big cat has the loudest roar?|Lion|Tiger|Leopard|Jaguar|A lion can be heard up to 8 km away.
Nature|How many arms does a squid have, not counting its tentacles?|8|10|6|12|Two longer tentacles shoot out to grab prey.
Space|Which planet is famous for its bright rings?|Saturn|Mars|Venus|Mercury|The rings are mostly chunks of ice.
Space|Which dwarf planet was called a planet until 2006?|Pluto|Ceres|Eris|Haumea|It was discovered in 1930.
Sport|In which sport would you find a scrum?|Rugby|Hockey|Cricket|Handball|Eight forwards from each side pack down in rugby union.
Sport|How many points is a bullseye worth in darts?|50|25|100|60|The ring around it is worth 25.
Sport|Which country hosted the 2016 Summer Olympics?|Brazil|China|Japan|Greece|Rio was the first South American city to host them.
Technology|Which company created the Windows system?|Microsoft|Apple|IBM|Google|Windows 1.0 came out in 1985.
Technology|What does AI stand for?|Artificial intelligence|Automatic internet|Applied information|Advanced interface|The term was coined in the 1950s.
Words|What is the plural of cactus, as often used?|Cacti|Cactae|Cactum|Cactusi|Cactuses is correct as well.
Words|What does the abbreviation RSVP ask you to do?|Reply|Dress up|Bring a gift|Arrive early|It is French for “please respond”.
Books|Who wrote The Lion, the Witch and the Wardrobe?|C. S. Lewis|J. R. R. Tolkien|Roald Dahl|Enid Blyton|He and Tolkien were friends at Oxford.
Books|Which bear lives in the Hundred Acre Wood?|Winnie-the-Pooh|Paddington|Baloo|Rupert|A. A. Milne named him after his son’s teddy.
Art|Which artist cut off part of his ear?|Vincent van Gogh|Paul Gauguin|Pablo Picasso|Claude Monet|It happened in Arles in December 1888.
Numbers|What is 12 multiplied by 12?|144|124|132|148|A dozen dozens is also called a gross.
Numbers|What is half of three quarters?|Three eighths|One quarter|Two thirds|One third|Doubling the bottom number halves the fraction.`;
  const hard = `Geography|What is the capital of Kazakhstan?|Astana|Almaty|Tashkent|Bishkek|It was called Nur-Sultan from 2019 to 2022.
Geography|Which country has the most natural lakes?|Canada|Russia|Finland|Brazil|More than half of the world’s natural lakes are there.
Geography|Which strait separates Spain from Morocco?|Gibraltar|Bosphorus|Hormuz|Malacca|It is only about 14 km wide at its narrowest.
Geography|What is the longest river in Asia?|Yangtze|Mekong|Ganges|Yellow River|It flows for about 6,300 km.
Geography|Which African country was never colonised except for a brief occupation?|Ethiopia|Ghana|Kenya|Senegal|It beat an Italian army at Adwa in 1896.
Geography|In which country is the city of Timbuktu?|Mali|Niger|Chad|Sudan|It grew rich on salt, gold and books.
Geography|Which is the only country to border both the Caspian Sea and the Persian Gulf?|Iran|Iraq|Azerbaijan|Turkmenistan|It has coasts to the north and to the south.
Geography|What is the capital of Myanmar?|Naypyidaw|Yangon|Mandalay|Bago|The government moved there in 2005 and 2006.
Geography|Which line of latitude passes through northern Australia?|Tropic of Capricorn|Tropic of Cancer|Equator|Antarctic Circle|It crosses near Rockhampton and Alice Springs.
Geography|Which European capital stands on the River Vistula?|Warsaw|Prague|Budapest|Vienna|The Vistula is Poland’s longest river.
Food|Which herb is the main one in a béarnaise sauce?|Tarragon|Basil|Sage|Thyme|It is a cousin of hollandaise.
Food|What is the main spirit in a mojito?|White rum|Vodka|Gin|Tequila|Lime, mint, sugar and soda finish it.
Food|Which cheese is traditionally used in tiramisu?|Mascarpone|Ricotta|Mozzarella|Gorgonzola|Tiramisu means “pick me up”.
Food|Which country produces the most coffee?|Brazil|Colombia|Vietnam|Ethiopia|It has led the world for over 150 years.
Food|Which flower does vanilla come from?|An orchid|A lily|A rose|A daisy|Most vanilla flowers are pollinated by hand.
Food|What is the Japanese dish of thinly sliced raw fish without rice?|Sashimi|Nigiri|Tempura|Maki|Sushi always involves vinegared rice.
Food|Which grape makes most red Burgundy?|Pinot noir|Merlot|Malbec|Syrah|White Burgundy is mostly Chardonnay.
Film|Who directed Pulp Fiction?|Quentin Tarantino|Martin Scorsese|David Fincher|Guy Ritchie|It won the Palme d’Or in 1994.
Film|Which film won the first ever Academy Award for Best Animated Feature?|Shrek|Monsters, Inc.|Toy Story|Spirited Away|The prize was first given for films of 2001.
Film|In which film does HAL 9000 appear?|2001: A Space Odyssey|Alien|Blade Runner|Solaris|HAL’s eye is a glowing red lens.
Film|Who played the Joker in The Dark Knight?|Heath Ledger|Jack Nicholson|Joaquin Phoenix|Jared Leto|He won an Oscar after his death.
Film|Which South Korean film won Best Picture in 2020?|Parasite|Oldboy|Minari|Snowpiercer|It was the first winner not in English.
Film|What is the name of the hotel in The Shining?|The Overlook|The Bates|The Grand Budapest|The Continental|The real Timberline Lodge was filmed from outside.
Film|Who was the first woman to win the Oscar for Best Director?|Kathryn Bigelow|Sofia Coppola|Jane Campion|Greta Gerwig|She won for The Hurt Locker in 2010.
Television|Which series is set in the fictional town of Hawkins?|Stranger Things|Twin Peaks|Lost|Riverdale|Hawkins is in Indiana.
Television|What was the first name of Mr. Bean’s creator and star, Atkinson?|Rowan|Richard|Robert|Roger|He wrote the first episode with Richard Curtis and Ben Elton.
Television|Which starship does Captain Picard command in The Next Generation?|Enterprise|Voyager|Defiant|Discovery|The series ran from 1987 to 1994.
Television|How many seasons of Friends were made?|10|8|9|12|It ran from 1994 to 2004.
Music|How many symphonies did Beethoven complete?|9|5|7|12|The last one ends with Ode to Joy.
Music|Which singer was born Farrokh Bulsara?|Freddie Mercury|George Michael|David Bowie|Cat Stevens|He was born in Zanzibar in 1946.
Music|Which rock band recorded The Dark Side of the Moon?|Pink Floyd|Genesis|Yes|The Doors|It spent over 900 weeks in the US album chart.
Music|What does allegro mean in music?|Fast and lively|Slow and sad|Very quiet|Smoothly|It is the Italian word for cheerful.
Music|Which composer wrote the opera The Magic Flute?|Mozart|Verdi|Rossini|Wagner|It opened in Vienna just weeks before he died.
Music|Which country won Eurovision with Waterloo in 1974?|Sweden|Norway|Netherlands|Ireland|The contest was held in Brighton.
Music|What was Elvis Presley’s middle name?|Aaron|Allen|Andrew|Arthur|His twin brother was called Jesse Garon.
History|Which empire was ruled by Suleiman the Magnificent?|Ottoman|Persian|Mughal|Byzantine|He reigned for 46 years.
History|In which year did the Titanic sink?|1912|1905|1914|1921|She hit the iceberg on 14 April.
History|Which queen was known as the Nine Days’ Queen?|Lady Jane Grey|Mary I|Anne Boleyn|Matilda|She was proclaimed queen in July 1553.
History|Which city was buried along with Pompeii?|Herculaneum|Ostia|Capua|Ravenna|Mud and ash preserved its wooden beams.
History|Who led the Soviet Union during the Cuban Missile Crisis?|Nikita Khrushchev|Joseph Stalin|Leonid Brezhnev|Vladimir Lenin|The stand-off lasted 13 days in October 1962.
History|Which war was fought between the Houses of Lancaster and York?|Wars of the Roses|Hundred Years’ War|English Civil War|Barons’ War|It ended with Henry Tudor’s win at Bosworth.
History|What nationality was the explorer Vasco da Gama?|Portuguese|Spanish|Italian|Dutch|He reached India by sea in 1498.
History|Which stone helped scholars read Egyptian hieroglyphs?|Rosetta Stone|Blarney Stone|Stone of Scone|Moabite Stone|It carries the same decree in three scripts.
History|Which country gave the Statue of Liberty to the USA?|France|Britain|Italy|Spain|Gustave Eiffel designed the frame inside.
General|How many cards of each suit are in a standard pack?|13|12|14|10|Four suits of 13 make 52.
General|What is the study of flags called?|Vexillology|Heraldry|Numismatics|Philology|The word was invented in the 1950s.
General|Which metal goes with the 25th wedding anniversary?|Silver|Pearl|Ruby|Bronze|Pearl is for 30 years and ruby for 40.
General|Which Greek hero killed the Minotaur?|Theseus|Perseus|Jason|Heracles|Ariadne’s thread led him out of the maze.
General|In Greek myth, who flew too close to the Sun?|Icarus|Orpheus|Achilles|Hermes|The wax in his wings melted.
Art|Which movement did Claude Monet help to found?|Impressionism|Cubism|Surrealism|Baroque|A critic took the name from his Impression, Sunrise.
Art|Who sculpted The Thinker?|Auguste Rodin|Henry Moore|Donatello|Michelangelo|He was first meant to sit above The Gates of Hell.
Art|Which gallery in Florence holds Botticelli’s Birth of Venus?|Uffizi|Prado|Louvre|Accademia|Uffizi means offices, which it once was.
Art|What is painting on wet plaster called?|Fresco|Gouache|Tempera|Collage|The colour becomes part of the wall as it dries.
Art|Which artist wrapped the Reichstag in fabric with Jeanne-Claude?|Christo|Banksy|Damien Hirst|Jeff Koons|It took over 100,000 square metres of cloth.
Books|Who wrote The Handmaid’s Tale?|Margaret Atwood|Toni Morrison|Sylvia Plath|Doris Lessing|The Canadian author wrote part of it in West Berlin.
Books|In which city is Les Misérables mostly set?|Paris|Lyon|Marseille|Brussels|Victor Hugo finished it while living on Guernsey.
Books|Who wrote One Hundred Years of Solitude?|Gabriel García Márquez|Isabel Allende|Pablo Neruda|Jorge Luis Borges|It follows the Buendía family of Macondo.
Books|What is the name of Don Quixote’s horse?|Rocinante|Bucephalus|Shadowfax|Pegasus|Rocín is Spanish for a worn-out old horse.
Books|Which novel begins “It was a bright cold day in April”?|Nineteen Eighty-Four|Brave New World|Rebecca|Great Expectations|The clocks were striking thirteen.
Words|What does the prefix “pseudo” mean?|False|Before|Small|Against|A pseudonym is a false name.
Words|What is a fear of spiders called?|Arachnophobia|Agoraphobia|Acrophobia|Ophidiophobia|Arachne was a weaver turned into a spider.
Words|What is a word formed from initials and said as a word called?|Acronym|Anagram|Antonym|Eponym|Laser and scuba both started that way.
Words|What is a group of owls called?|Parliament|Congress|Council|Court|Rooks can be a parliament too.
Words|Which language does the word “robot” come from?|Czech|German|Latin|Japanese|Karel Čapek’s 1920 play made it famous.
Science|What is the most common element in the universe?|Hydrogen|Oxygen|Helium|Carbon|It makes up about three quarters of normal matter.
Science|Which blood type is the universal red cell donor?|O negative|AB positive|A positive|B negative|AB positive people can receive any type.
Science|What is the smallest bone in the human body?|Stapes|Femur|Patella|Coccyx|The stirrup bone in your ear is about 3 mm long.
Science|What does pH measure?|Acidity|Pressure|Temperature|Density|Pure water is a neutral 7.
Science|Which scientist discovered penicillin?|Alexander Fleming|Louis Pasteur|Marie Curie|Edward Jenner|He noticed mould on a dish in 1928.
Science|What is the chemical symbol for sodium?|Na|So|S|Sd|It comes from the Latin word natrium.
Science|Which gas gives fizzy drinks their bubbles?|Carbon dioxide|Oxygen|Nitrogen|Helium|Joseph Priestley found out how to add it to water.
Science|What is the powerhouse of the cell?|Mitochondrion|Nucleus|Ribosome|Vacuole|It turns food into energy the cell can use.
Nature|What is the largest species of shark?|Whale shark|Great white|Basking shark|Hammerhead|It eats plankton and is harmless to people.
Nature|What is an animal that eats both plants and meat called?|Omnivore|Carnivore|Herbivore|Insectivore|Bears, pigs and people are all omnivores.
Nature|How many legs does a lobster have, counting its claws?|10|8|6|12|Crabs, prawns and lobsters are all decapods: ten feet.
Nature|Which bird can fly backwards?|Hummingbird|Swift|Kestrel|Albatross|Its wings trace a figure of eight.
Nature|What is a group of flamingos called?|Flamboyance|Parade|Gaggle|Charm|Their pink comes from the food they eat.
Nature|Which mammal has the longest pregnancy?|Elephant|Blue whale|Giraffe|Rhinoceros|An African elephant carries her calf for about 22 months.
Space|How many moons does Mars have?|2|0|1|4|They are called Phobos and Deimos.
Space|Which planet spins on its side?|Uranus|Neptune|Saturn|Venus|Its axis is tilted by about 98 degrees.
Space|What was the name of the first dog to orbit the Earth?|Laika|Belka|Strelka|Rex|She flew on Sputnik 2 in 1957.
Space|Which space telescope was launched on Christmas Day 2021?|James Webb|Hubble|Kepler|Spitzer|It works about 1.5 million km from Earth.
Sport|How many players are in a volleyball team on court?|6|5|7|8|They rotate each time they win back the serve.
Sport|Which country invented judo and sumo?|Japan|China|Korea|Thailand|Judo was created by Jigorō Kanō in 1882.
Sport|In which city is the football stadium Camp Nou?|Barcelona|Madrid|Milan|Lisbon|It opened in 1957.
Sport|What is the highest possible break in snooker without a foul?|147|155|180|136|It needs 15 reds, 15 blacks and all the colours.
Sport|Which boxer was born Cassius Clay?|Muhammad Ali|Joe Frazier|George Foreman|Mike Tyson|He won Olympic gold in Rome in 1960.
Sport|What do you call one under par on a golf hole?|Birdie|Bogey|Eagle|Albatross|An eagle is two under.
Technology|What does HTML describe?|Web pages|Photos|Music files|Spreadsheets|Tim Berners-Lee created it for the first websites.
Technology|Who is seen as the first computer programmer?|Ada Lovelace|Grace Hopper|Charles Babbage|Alan Turing|She wrote notes on the Analytical Engine in 1843.
Technology|Which company released the Game Boy?|Nintendo|Sega|Sony|Atari|It came with Tetris in many countries.
Technology|What does the G in GIF stand for?|Graphics|General|Google|Grid|Graphics Interchange Format dates from 1987.
Numbers|What is the name of a triangle with three different sides?|Scalene|Isosceles|Equilateral|Right-angled|Isosceles triangles have two equal sides.
Numbers|What is 7 cubed?|343|147|294|512|Seven times seven is 49, and seven times 49 is 343.
Numbers|What does the Roman numeral D stand for?|500|50|1,000|100|C is 100 and M is 1,000.
Numbers|How many sides does a nonagon have?|9|7|8|11|Nona comes from the Latin for ninth.
Numbers|What is the sum of the numbers from 1 to 10?|55|45|50|60|Pair them up: five lots of eleven.`;
  const expert = `Geography|What is the capital of Burkina Faso?|Ouagadougou|Bamako|Niamey|Lomé|Locals often shorten it to Ouaga.
Geography|Which country has the most time zones, counting overseas lands?|France|Russia|USA|China|Its islands and territories bring it to 12.
Geography|What is the deepest lake in the world?|Baikal|Tanganyika|Superior|Titicaca|Siberia’s giant is about 1,640 m deep.
Geography|Which is the only sea without a coast?|Sargasso Sea|Coral Sea|Dead Sea|Ross Sea|Ocean currents mark its edges.
Geography|Which two countries share the longest land border?|USA and Canada|Russia and China|Chile and Argentina|India and Bangladesh|It runs for almost 8,900 km.
Geography|Which country’s flag is not a rectangle or a square?|Nepal|Bhutan|Switzerland|Qatar|It is made of two stacked triangles.
Geography|What is the most northerly capital of an independent country?|Reykjavik|Helsinki|Oslo|Tallinn|It lies just south of the Arctic Circle.
Geography|Which South American country has two capital cities, Sucre and La Paz?|Bolivia|Paraguay|Ecuador|Peru|La Paz is the highest seat of government on Earth.
Food|Which nut is poisonous until its shell oil is removed by heat?|Cashew|Almond|Pecan|Macadamia|It is related to poison ivy.
Food|What gives Earl Grey tea its flavour?|Bergamot|Jasmine|Lemon grass|Rose|Bergamot is a citrus fruit grown mainly in Calabria.
Food|What kind of creature is a langoustine?|A small lobster|A large prawn|A crab|A clam|Scampi are made from its tail.
Food|What is the hottest part of a chilli pepper?|The white pith|The seeds|The tip|The skin|The seeds only taste hot because they touch it.
Food|Which country invented the fortune cookie as we know it?|USA|China|Japan|Singapore|It was made popular in California.
Film|Which film was the first to earn more than one billion dollars?|Titanic|Jurassic Park|Avatar|Star Wars|It passed the mark in 1998.
Film|Which actor has won three Best Actor Oscars?|Daniel Day-Lewis|Jack Nicholson|Marlon Brando|Tom Hanks|They came for My Left Foot, There Will Be Blood and Lincoln.
Film|Which classic film was released in Germany in 1927 and set in a future city?|Metropolis|Nosferatu|M|Faust|Fritz Lang’s robot inspired many others.
Film|Who composed the score for The Good, the Bad and the Ugly?|Ennio Morricone|Hans Zimmer|Nino Rota|Bernard Herrmann|He finally won a competitive Oscar in 2016.
Film|What is the name of the sled in Citizen Kane?|Rosebud|Snowbird|Xanadu|Bluebell|It is also the first word spoken in the film.
Television|Which series had the most-watched scripted finale in US history?|M*A*S*H|Friends|Seinfeld|Cheers|About 106 million people watched in 1983.
Television|Which soap has been running on British TV since 1960?|Coronation Street|EastEnders|Emmerdale|Hollyoaks|It is the world’s longest-running TV soap.
Music|Which instrument did Antonio Stradivari become famous for making?|Violin|Piano|Harp|Flute|Around 500 of his violins survive.
Music|Which composer wrote the Brandenburg Concertos?|J. S. Bach|Handel|Haydn|Vivaldi|He sent them to a margrave in 1721.
Music|Who was the first woman inducted into the Rock and Roll Hall of Fame?|Aretha Franklin|Tina Turner|Janis Joplin|Diana Ross|She joined in 1987.
Music|How many semitones are there in an octave?|12|8|10|13|Count every black and white key.
Music|Which jazz musician recorded Kind of Blue?|Miles Davis|John Coltrane|Duke Ellington|Charlie Parker|It is often called the best-selling jazz album.
History|Which treaty ended the First World War with Germany?|Versailles|Utrecht|Westphalia|Ghent|It was signed on 28 June 1919.
History|Who was the first Roman emperor?|Augustus|Julius Caesar|Nero|Trajan|Caesar was a dictator, but never emperor.
History|In which year did the French Revolution begin?|1789|1776|1804|1815|The Bastille was stormed on 14 July.
History|Which dynasty was the last to rule China?|Qing|Ming|Han|Tang|The last emperor, Puyi, gave up the throne in 1912.
History|What was the name of Alexander the Great’s horse?|Bucephalus|Incitatus|Marengo|Copenhagen|The name means ox-head.
History|Which English king was called Lackland?|John|Richard I|Stephen|Henry II|As the youngest son he was not expected to inherit much.
History|Which city was the capital of the Byzantine Empire?|Constantinople|Athens|Antioch|Ravenna|It fell to the Ottomans in 1453.
History|Who was the first person to reach the South Pole?|Roald Amundsen|Robert Scott|Ernest Shackleton|Fridtjof Nansen|He arrived on 14 December 1911.
General|What is the national animal of Scotland?|Unicorn|Red deer|Golden eagle|Lion|It has been on Scottish royal arms since the Middle Ages.
General|How many time zones does China officially use?|1|3|4|5|The Sun rises very late in the far west.
General|What is the collector of coins called?|Numismatist|Philatelist|Lepidopterist|Bibliophile|Philatelists collect stamps.
General|Which god is Wednesday named after?|Woden|Thor|Tyr|Freya|He is known as Odin in Norse stories.
Art|Who painted Las Meninas?|Diego Velázquez|Francisco Goya|El Greco|Joan Miró|He put himself in the picture, at his easel.
Art|What is the Japanese art of mending pottery with gold?|Kintsugi|Ikebana|Origami|Bonsai|It shows off the cracks instead of hiding them.
Art|Which Dutch artist painted The Garden of Earthly Delights?|Hieronymus Bosch|Pieter Bruegel|Jan van Eyck|Frans Hals|The strange triptych hangs in the Prado.
Art|Which artist painted Nighthawks?|Edward Hopper|Grant Wood|Jackson Pollock|Norman Rockwell|It shows a late-night diner in 1942.
Books|Which novel was first published in parts as The Modern Prometheus?|Frankenstein|Dracula|Jekyll and Hyde|Moby-Dick|That is Frankenstein’s subtitle, from 1818.
Books|Who wrote The Master and Margarita?|Mikhail Bulgakov|Leo Tolstoy|Anton Chekhov|Boris Pasternak|The Devil visits Moscow with a giant talking cat.
Books|In which Shakespeare play does a bear chase a man off stage?|The Winter’s Tale|The Tempest|Cymbeline|Macbeth|“Exit, pursued by a bear” is its best-known direction.
Books|What was George Eliot’s real first name?|Mary Ann|Charlotte|Georgina|Harriet|Mary Ann Evans wrote Middlemarch.
Words|What does a sesquicentennial celebrate?|150 years|60 years|250 years|600 years|Sesqui is Latin for one and a half.
Words|What is the dot over a letter i called?|Tittle|Serif|Cedilla|Umlaut|“To a T” may come from “to a tittle”.
Words|Which word describes using more words than needed?|Pleonasm|Litotes|Zeugma|Oxymoron|“Free gift” and “tuna fish” are examples.
Words|What is a “lepidopterist” interested in?|Butterflies|Snakes|Shells|Mosses|Lepidoptera means scaly wings.
Science|Which element has the highest melting point?|Tungsten|Iron|Titanium|Platinum|It melts at about 3,420°C.
Science|What is the chemical symbol for tungsten?|W|Tu|Tn|T|It comes from its other name, wolfram.
Science|What particle carries the electromagnetic force?|Photon|Gluon|Neutrino|W boson|Light is a stream of photons.
Science|How many chromosomes does a normal human cell have?|46|23|44|48|They come in 23 pairs.
Science|Which scale measures the hardness of minerals?|Mohs|Beaufort|Richter|Kelvin|Talc is 1 and diamond is 10.
Science|What is the speed of light, to the nearest 100,000 km per second?|300,000|100,000|500,000|700,000|It could circle the Earth over seven times in a second.
Nature|Which creature has the highest blood pressure?|Giraffe|Elephant|Blue whale|Cheetah|It has to pump blood up that long neck.
Nature|What colour is a polar bear’s skin?|Black|White|Pink|Grey|Its fur is see-through, not white.
Nature|What is the only venomous primate?|Slow loris|Aye-aye|Tarsier|Marmoset|It mixes venom from a gland in its arm with spit.
Nature|How many eyes do most spiders have?|8|2|4|6|Some families make do with six.
Nature|Which animal’s droppings are cube-shaped?|Wombat|Koala|Tapir|Sloth|The cubes do not roll away from where they are left.
Space|What is the largest moon in the Solar System?|Ganymede|Titan|Callisto|Triton|Jupiter’s moon is bigger than Mercury.
Space|Which planet has the shortest day?|Jupiter|Mars|Mercury|Earth|It spins once in just under ten hours.
Space|Who was the first woman in space?|Valentina Tereshkova|Sally Ride|Svetlana Savitskaya|Mae Jemison|She orbited the Earth 48 times in 1963.
Space|What is the nearest star to the Sun?|Proxima Centauri|Sirius|Betelgeuse|Vega|It is about 4.2 light years away.
Sport|Which country won the first football World Cup in 1930?|Uruguay|Brazil|Italy|Argentina|They were also the hosts.
Sport|In which sport do teams compete for the Webb Ellis Cup?|Rugby union|Cricket|Polo|Rowing|It is the men’s Rugby World Cup trophy.
Sport|How many feet high is a basketball hoop?|10|8|9|12|It has been that high since 1891.
Sport|Which marathon runner won the 1960 Olympics barefoot?|Abebe Bikila|Emil Zátopek|Kipchoge Keino|Haile Gebrselassie|The Ethiopian set a world best in Rome.
Technology|What was the name of the first web browser with inline pictures to become popular?|Mosaic|Netscape|Safari|Gopher|It was released in 1993.
Technology|Which number does hexadecimal write as FF?|255|256|155|1,515|Fifteen sixteens plus fifteen.
Technology|Which metal is in most rechargeable phone batteries?|Lithium|Nickel|Zinc|Lead|It is the lightest metal of all.
Numbers|What is the smallest perfect number?|6|1|12|28|Its divisors 1, 2 and 3 add up to 6.
Numbers|Which two-digit number is twice the sum of its digits?|18|12|24|36|One plus eight is nine, and twice nine is 18.
Numbers|How many edges does a cube have?|12|6|8|10|It has six faces and eight corners too.
Numbers|What is 15% of 80?|12|8|15|16|Ten per cent is 8 and five per cent is 4.
Numbers|What is the square root of 289?|17|13|19|23|Seventeen seventeens are 289.`;

  // Quick Grab: six that fit the clue and six that do not. Topic, clue | six right | six wrong
  const grabs = `History & Lore|Names of kings of England or Britain|Henry, George, William, Charles, Richard, Stephen|Peter, Hugh, Frederick, Oliver, Arthur, Robert
Science & Nature|Bones in your body|Femur, Tibia, Scapula, Sternum, Ulna, Patella|Aorta, Cornea, Bicep, Trachea, Septum, Dermis
Science & Nature|Real chemical elements|Neon, Cobalt, Boron, Argon, Krypton, Zinc|Bronze, Steel, Brass, Ozone, Ammonia, Quartz
Science & Nature|Metals|Tin, Copper, Nickel, Silver, Aluminium, Mercury|Carbon, Sulphur, Neon, Iodine, Helium, Phosphorus
World & Food|Countries in Africa|Ghana, Namibia, Tunisia, Malawi, Gabon, Togo|Guyana, Oman, Nauru, Belize, Bhutan, Suriname
World & Food|Countries in South America|Peru, Uruguay, Ecuador, Guyana, Chile, Bolivia|Panama, Cuba, Honduras, Mexico, Angola, Jamaica
World & Food|Capital cities|Ottawa, Canberra, Ankara, Rabat, Lima, Oslo|Sydney, Istanbul, Rio de Janeiro, Milan, Casablanca, Toronto
World & Food|Kinds of pasta|Penne, Farfalle, Rigatoni, Orzo, Linguine, Fusilli|Risotto, Pesto, Ciabatta, Polenta, Focaccia, Panini
World & Food|Kinds of cheese|Gouda, Brie, Feta, Manchego, Halloumi, Stilton|Tofu, Chorizo, Brioche, Hummus, Quinoa, Tahini
World & Food|Countries with red in their flag|Japan, Canada, Turkey, Norway, Poland, Peru|Greece, Ukraine, Sweden, Jamaica, Brazil, Finland
World & Food|Islands|Malta, Iceland, Cuba, Madagascar, Sri Lanka, Crete|Qatar, Denmark, Panama, Gibraltar, Monaco, Portugal
World & Food|Fruits, to a plant scientist|Tomato, Cucumber, Pumpkin, Pepper, Avocado, Olive|Carrot, Celery, Potato, Spinach, Rhubarb, Beetroot
Screen & Sound|Films made by Pixar|Up, Coco, Cars, Brave, Ratatouille, WALL-E|Shrek, Frozen, Moana, Madagascar, Ice Age, Zootropolis
Screen & Sound|Stringed instruments|Cello, Banjo, Harp, Sitar, Ukulele, Lute|Oboe, Bassoon, Tuba, Timpani, Cornet, Piccolo
Screen & Sound|Films directed by Steven Spielberg|Jaws, E.T., Lincoln, Hook, Jurassic Park, War Horse|Titanic, Avatar, Gladiator, Star Wars, Alien, Inception
Screen & Sound|Actors who have played James Bond|Sean Connery, Roger Moore, Daniel Craig, Timothy Dalton, George Lazenby, Pierce Brosnan|Michael Caine, Hugh Grant, Colin Firth, Idris Elba, Clive Owen, Tom Hiddleston
Screen & Sound|Songs by The Beatles|Yesterday, Help!, Let It Be, Hey Jude, Something, Blackbird|Imagine, Angie, Wonderwall, Waterloo, Satisfaction, Changes
Screen & Sound|Musicals|Cats, Hamilton, Evita, Wicked, Grease, Chicago|Hamlet, Carmen, Nabucco, Macbeth, Swan Lake, Equus
History & Lore|US Presidents|Lincoln, Jefferson, Nixon, Truman, Kennedy, Carter|Franklin, Hamilton, Churchill, Rockefeller, Edison, Gore
History & Lore|Greek gods and goddesses|Zeus, Hera, Apollo, Athena, Ares, Hermes|Jupiter, Venus, Mars, Odin, Neptune, Ra
History & Lore|English and British royal houses|Tudor, Stuart, Windsor, York, Lancaster, Plantagenet|Bourbon, Habsburg, Romanov, Medici, Savoy, Valois
History & Lore|Ancient Wonders of the World|Great Pyramid, Colossus, Hanging Gardens, Lighthouse, Mausoleum, Statue of Zeus|Colosseum, Stonehenge, Taj Mahal, Petra, Parthenon, Machu Picchu
Arts & Words|Plays by Shakespeare|Othello, King Lear, Cymbeline, Twelfth Night, The Tempest, Hamlet|Doctor Faustus, Volpone, Pygmalion, The Crucible, Tartuffe, The Rivals
Arts & Words|Painters|Vermeer, Renoir, Cézanne, Turner, Klimt, Titian|Chopin, Balzac, Brahms, Rodin, Goethe, Ravel
Arts & Words|Animals in the Chinese zodiac|Rat, Ox, Rabbit, Snake, Goat, Rooster|Cat, Fox, Bear, Lion, Frog, Elephant
Arts & Words|Words that read the same backwards|Level, Radar, Kayak, Noon, Civic, Rotor|River, Tomato, Madame, Banner, Banana, Pepper
Arts & Words|Books by Roald Dahl|Matilda, The Twits, The BFG, The Witches, Esio Trot, George’s Marvellous Medicine|Stig of the Dump, The Borrowers, Peter Pan, The Gruffalo, Paddington, Heidi
Science & Nature|Birds that cannot fly|Penguin, Ostrich, Emu, Kiwi, Kakapo, Cassowary|Peacock, Swan, Puffin, Flamingo, Turkey, Pelican
Science & Nature|Mammals|Dolphin, Bat, Platypus, Seal, Hedgehog, Manatee|Penguin, Shark, Newt, Tortoise, Seahorse, Gecko
Science & Nature|Things in our Solar System|Ceres, Titan, Europa, Uranus, Phobos, Pluto|Sirius, Andromeda, Polaris, Orion, Vega, Betelgeuse
Science & Nature|Breeds of dog|Beagle, Whippet, Akita, Pug, Dalmatian, Vizsla|Siamese, Angus, Shetland pony, Merino, Manx, Burmese
Sport & Tech|Sports with a net|Tennis, Volleyball, Badminton, Football, Hockey, Table tennis|Golf, Boxing, Rowing, Judo, Archery, Fencing
Sport & Tech|Events in a decathlon|Javelin, Long jump, Pole vault, Shot put, Discus, High jump|Hammer, Triple jump, Marathon, Steeplechase, 200 metres, Relay
Sport & Tech|Programming languages|Python, Java, Ruby, Swift, Rust, C++|Chrome, Linux, Firefox, Excel, Wi-Fi, Unicode
Sport & Tech|Prime numbers|2, 13, 23, 31, 47, 97|9, 21, 27, 51, 57, 91
Sport & Tech|Cities that have hosted the Summer Olympics|Athens, Sydney, Seoul, Munich, Barcelona, Atlanta|Madrid, Toronto, Istanbul, Chicago, Cairo, Milan`;

  // Close Call: one question, eight answers, best first. Topic|Question|answer=value|…
  const ranks = `World & Food|Which country has the most people?|India=1.4 billion+|USA=about 340 million|Indonesia=about 280 million|Brazil=about 212 million|Japan=about 124 million|Germany=about 84 million|Spain=about 48 million|Portugal=about 10 million
World & Food|Which country is the biggest?|Russia=17.1 million km²|Canada=10.0 million km²|Australia=7.7 million km²|India=3.3 million km²|Mexico=2.0 million km²|France=0.55 million km²|Italy=0.30 million km²|Ireland=0.07 million km²
World & Food|Which mountain is the highest?|Everest=8,849 m|K2=8,611 m|Aconcagua=6,961 m|Kilimanjaro=5,895 m|Mont Blanc=4,806 m|Fuji=3,776 m|Etna=about 3,400 m|Ben Nevis=1,345 m
World & Food|Which city is furthest north?|Reykjavik=64° N|Oslo=60° N|Edinburgh=56° N|London=51° N|Rome=42° N|Cairo=30° N|Mumbai=19° N|Singapore=1° N
World & Food|Which food has the most calories per 100 g?|Butter=about 740|Peanut butter=about 600|Milk chocolate=about 535|Cheddar=about 410|White bread=about 265|Boiled egg=about 150|Banana=about 90|Cucumber=about 15
World & Food|Which river is the longest?|Nile=6,650 km|Yangtze=6,300 km|Mississippi=3,770 km|Danube=2,850 km|Rhine=1,230 km|Seine=777 km|Severn=354 km|Thames=346 km
World & Food|Which country has the most coastline?|Canada=202,080 km|Norway=over 80,000 km|Japan=29,751 km|New Zealand=15,134 km|Mexico=9,330 km|France=about 4,850 km|South Africa=2,798 km|Belgium=about 67 km
Screen & Sound|Which film made the most money worldwide?|Avatar=$2.9 billion|Titanic=$2.3 billion|The Lion King (2019)=$1.7 billion|Barbie=$1.4 billion|Finding Nemo=$0.94 billion|Forrest Gump=$0.68 billion|Gladiator=$0.47 billion|Grease=$0.40 billion
Screen & Sound|Which film came out first?|Snow White=1937|Psycho=1960|Star Wars=1977|Back to the Future=1985|The Matrix=1999|Avatar=2009|Frozen=2013|Barbie=2023
Screen & Sound|Which animated film is the oldest?|Pinocchio=1940|The Jungle Book=1967|Aladdin=1992|Toy Story=1995|Shrek=2001|Up=2009|Moana=2016|Encanto=2021
Screen & Sound|Which TV show started first?|Coronation Street=1960|Doctor Who=1963|The Simpsons=1989|Friends=1994|Big Brother UK=2000|Game of Thrones=2011|Stranger Things=2016|Squid Game=2021
Screen & Sound|Which singer was born first?|Frank Sinatra=1915|Elvis Presley=1935|Elton John=1947|Madonna=1958|Beyoncé=1981|Adele=1988|Dua Lipa=1995|Billie Eilish=2001
Screen & Sound|Which song came out first?|White Christmas=1942|Yesterday=1965|Dancing Queen=1976|Billie Jean=1983|Wonderwall=1995|Umbrella=2007|Uptown Funk=2014|As It Was=2022
Screen & Sound|Which instrument has the most strings?|Concert harp=47|Sitar=usually 18 to 21|Twelve-string guitar=12|Guitar=6|Banjo=usually 5|Violin=4|Balalaika=3|Erhu=2
History & Lore|Which is the oldest?|Stonehenge=about 2500 BC|Parthenon=5th century BC|Colosseum=about AD 80|Tower of London=1070s|Taj Mahal=1600s|Big Ben=1859|Eiffel Tower=1889|Sydney Opera House=1973
History & Lore|Who was born first?|Cleopatra=69 BC|Genghis Khan=about 1162|Leonardo da Vinci=1452|Shakespeare=1564|Mozart=1756|Queen Victoria=1819|Einstein=1879|Nelson Mandela=1918
History & Lore|Which happened first?|Magna Carta=1215|Columbus’s first voyage=1492|Great Fire of London=1666|French Revolution=1789|First World War begins=1914|Moon landing=1969|Berlin Wall falls=1989|London Olympics=2012
History & Lore|Which was invented first?|Printing press=about 1440|Steam engine=about 1712|Telephone=1876|Zip fastener=about 1913|Microwave oven=1940s|World Wide Web=1989|iPhone=2007|iPad=2010
History & Lore|Who reigned longest over England or Britain?|Elizabeth II=70 years|Victoria=63 years|George III=59 years|Elizabeth I=44 years|Henry VIII=37 years|Charles II=24 years|Edward VII=9 years|Edward VIII=11 months
History & Lore|Which company is the oldest?|Guinness=1759|Levi Strauss=1853|Coca-Cola=1886|Ford=1903|Disney=1923|McDonald’s=1940|Nike=1964|Google=1998
Arts & Words|Which book came out first?|Robinson Crusoe=1719|Frankenstein=1818|Oliver Twist=1830s|Dracula=1897|The Hobbit=1937|Matilda=1988|Twilight=2005|The Hunger Games=2008
Arts & Words|Which painting is the oldest?|The Birth of Venus=1480s|Mona Lisa=about 1503|Girl with a Pearl Earring=about 1665|The Starry Night=1889|The Scream=1893|The Kiss (Klimt)=1908|Guernica=1937|Campbell’s Soup Cans=1962
Arts & Words|Which letter is used most in English?|E=about 12%|T=about 9%|A=about 8%|S=about 6%|D=about 4%|M=about 2.5%|B=about 1.5%|Z=under 0.1%
Arts & Words|Which is worth the most in Scrabble?|Q=10 points|J=8 points|K=5 points|H=4 points|P=3 points|G=2 points|E=1 point|A blank=0 points
Arts & Words|Which animal has the most letters in its name?|Hippopotamus=12|Chimpanzee=10|Crocodile=9|Elephant=8|Penguin=7|Turtle=6|Tiger=5|Bear=4
Science & Nature|Which animal is the fastest?|Peregrine falcon=over 300 km/h in a dive|Cheetah=about 100 km/h|Ostrich=about 70 km/h|Zebra=about 65 km/h|Rabbit=about 45 km/h|Elephant=about 25 km/h|Chicken=about 14 km/h|Garden snail=about 0.05 km/h
Science & Nature|Which animal is the heaviest?|Blue whale=up to 150 tonnes|African elephant=about 6 tonnes|White rhino=about 2 tonnes|Giraffe=about 1 tonne|Polar bear=about 450 kg|Lion=about 190 kg|Wolf=about 40 kg|Fox=about 6 kg
Science & Nature|Which animal usually lives longest?|Greenland shark=over 250 years|Giant tortoise=over 100 years|Elephant=about 60 years|Horse=about 28 years|Dog=about 12 years|Rabbit=about 9 years|Hamster=about 2 years|Worker bee in summer=about 6 weeks
Science & Nature|Which planet is the biggest?|Jupiter=about 143,000 km across|Saturn=about 120,000 km|Uranus=about 51,000 km|Neptune=about 49,500 km|Earth=12,756 km|Venus=12,104 km|Mars=6,792 km|Mercury=4,879 km
Science & Nature|Which planet is closest to the Sun?|Mercury=58 million km|Venus=108 million km|Earth=150 million km|Mars=228 million km|Jupiter=778 million km|Saturn=1.4 billion km|Uranus=2.9 billion km|Neptune=4.5 billion km
Science & Nature|Which has the most legs?|Millipede=often 100 or more|Woodlouse=14|Crab=10|Spider=8|Ant=6|Cow=4|Chicken=2|Snake=0
Science & Nature|Which metal melts at the highest temperature?|Tungsten=3,422°C|Titanium=1,668°C|Iron=1,538°C|Gold=1,064°C|Aluminium=660°C|Lead=327°C|Tin=232°C|Mercury=−39°C
Sport & Tech|Which team has the most players on the pitch or court?|Rugby union=15|American football=11|Baseball=9|Water polo=7|Volleyball=6|Basketball=5|Curling=4|Beach volleyball=2
Sport & Tech|Which race is the longest?|Tour de France=about 3,400 km|Ironman triathlon=226 km|Marathon=42 km|Boat Race=6.8 km|Steeplechase=3 km|One mile=1.6 km|400 m hurdles=400 m|Olympic sprint=100 m
Sport & Tech|Which ball is the heaviest?|Bowling ball=up to 7.3 kg|Basketball=about 600 g|Football=about 430 g|Cricket ball=about 160 g|Tennis ball=about 58 g|Golf ball=about 46 g|Squash ball=about 24 g|Table tennis ball=2.7 g
Sport & Tech|Which came out first?|Pong=1972|Pac-Man=1980|Tetris=1984|Super Mario 64=1996|Grand Theft Auto III=2001|Wii Sports=2006|Minecraft=2011|Fortnite=2017
Sport & Tech|Which gadget is the oldest?|Typewriter=1870s|Walkman=1979|Game Boy=1989|DVD player=1996|iPod=2001|Kindle=2007|Apple Watch=2015|AirPods=2016
Sport & Tech|Which website or app started first?|Amazon=1994|Google=1998|Wikipedia=2001|Facebook=2004|YouTube=2005|Instagram=2010|Snapchat=2011|TikTok=2016
Sport & Tech|Which number is the biggest?|A googol=1 with 100 zeros|A billion=1 with 9 zeros|A million=1 with 6 zeros|Seconds in a day=86,400|Metres in a marathon=42,195|Days in ten years=about 3,652|A gross=144|A score=20`;

  // The final: two answers, one right. Topic|Question|Right|Wrong|Fact
  const duels = `World & Food|Which city is further west?|Edinburgh|Bristol|Edinburgh is at about 3.2° W and Bristol at 2.6° W.
World & Food|Which country has more people?|Nigeria|Germany|Nigeria has well over 200 million.
World & Food|Which is a real country?|Kiribati|Wakanda|It is spread over 33 islands in the Pacific.
World & Food|Which is nearer to London?|Paris|Edinburgh|Paris is about 340 km away, Edinburgh about 530 km.
World & Food|Which one is a nut to a plant scientist?|Hazelnut|Peanut|Peanuts are legumes, like peas.
World & Food|Hawaiian pizza was invented in which country?|Canada|USA|Sam Panopoulos first made it in Ontario.
World & Food|Which country has more pyramids?|Sudan|Egypt|Sudan has around 200, more than Egypt.
Screen & Sound|Whose is the older band?|The Beatles|Queen|Queen formed in 1970, the year The Beatles split.
Screen & Sound|Which film came first?|Jaws|Rocky|Jaws is from 1975 and Rocky from 1976.
Screen & Sound|Which has more keys?|A piano|An accordion|A piano has 88.
Screen & Sound|Which film won more Oscars?|Titanic|Gladiator|Titanic won 11 and Gladiator won 5.
Screen & Sound|Who was born first?|Beethoven|Chopin|They were born in 1770 and 1810.
History & Lore|Which is older?|Oxford University|The Aztec Empire|Teaching at Oxford goes back to at least 1096.
History & Lore|Which came first?|The guillotine|The bicycle with pedals|The guillotine was first used in 1792.
History & Lore|Who came first as Prime Minister?|Winston Churchill|Harold Wilson|Churchill took office in 1940, Wilson in 1964.
History & Lore|Cleopatra lived closer in time to which event?|The Moon landing|The Great Pyramid|The pyramid was already about 2,500 years old.
History & Lore|Which war lasted longer?|Hundred Years’ War|Thirty Years’ War|It dragged on for about 116 years.
History & Lore|Which hero had the weak heel?|Achilles|Hector|His mother held him by it over the River Styx.
Arts & Words|Which word is spelt correctly?|Accommodate|Accomodate|Two Cs and two Ms: there is room for both.
Arts & Words|Which word is spelt correctly?|Definitely|Definately|Think of “finite” in the middle.
Arts & Words|Which word is spelt correctly?|Separate|Seperate|There is “a rat” in separate.
Arts & Words|Who wrote Jane Eyre?|Charlotte Brontë|Emily Brontë|Emily wrote Wuthering Heights.
Arts & Words|Which painter was Spanish?|Picasso|Matisse|Picasso was born in Málaga.
Arts & Words|What does “biannual” usually mean?|Twice a year|Every two years|Every two years is biennial.
Science & Nature|Which is heavier?|A litre of water|A litre of olive oil|That is why oil floats.
Science & Nature|Which travels faster?|Light|Sound|That is why lightning comes before thunder.
Science & Nature|Which is an insect?|Ladybird|Woodlouse|Woodlice are related to crabs.
Science & Nature|Where do penguins live in the wild?|The Southern Hemisphere|The Arctic|Polar bears and wild penguins never meet.
Science & Nature|Which has more bones?|A baby|An adult|Many bones join together as we grow.
Science & Nature|A tomato is a…|Berry|Root|Bananas are berries as well, but strawberries are not.
Science & Nature|Which is hotter?|A bolt of lightning|The Sun’s surface|Lightning can reach about 30,000°C.
Science & Nature|Sharks have been around longer than…|Trees|Oceans|Sharks appeared over 400 million years ago.
Science & Nature|Which one is a planet?|Neptune|Titan|Titan is Saturn’s largest moon.
Sport & Tech|Which ball is bigger?|A basketball|A football|A basketball is about 24 cm across.
Sport & Tech|Which came first?|Facebook|Twitter|They began in 2004 and 2006.
Sport & Tech|Which is bigger?|A gigabyte|A megabyte|About a thousand times bigger.
Sport & Tech|Which sport uses a stone and a broom?|Curling|Lacrosse|Sweeping melts the ice a little so the stone goes further.
Sport & Tech|Which is more?|Three quarters|Two thirds|75% against about 67%.
Sport & Tech|Which is bigger?|10% of 90|20% of 40|It is 9 against 8.
Sport & Tech|How many is a baker’s dozen?|13|11|Bakers added one to be sure of giving full weight.`;

  const lines = text => text.split("\n").map(line => line.trim()).filter(Boolean);
  const words = text => text.split(", ").map(x => x.trim());
  return {
    questions:[[1, middling], [2, hard], [3, expert]].flatMap(([level, text]) => lines(text).map(row => {
      const parts = row.split("|");
      return { level, line:parts.slice(0, 6).join("|"), fact:parts[6] };
    })),
    grabs:lines(grabs).map(row => {
      const [topic, prompt, right, wrong] = row.split("|");
      return { topic, prompt, right:words(right), wrong:words(wrong) };
    }),
    ranks:lines(ranks).map(row => {
      const [topic, prompt, ...list] = row.split("|");
      return { topic, prompt, list:list.map(item => item.split("=")) };
    }),
    duels:lines(duels).map(row => {
      const [topic, prompt, right, wrong, fact] = row.split("|");
      return { topic, prompt, right, wrong, fact };
    }),
  };
})();
