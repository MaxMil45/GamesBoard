// Many more Trivial Chase questions, in two parts. Everything here can be edited.
// Levels: 0 easy, 1 medium, 2 hard, 3 expert.
(() => {
  // Part one: tables. Each makes one question a row. A row is: subject | answer | level | a fact (optional).
  // The wrong answers come from the neighbouring rows, so keep similar things next to each other.
  const tables = [
    ["Geography", "What is the capital of #?", "@ is the capital of #.", `Spain|Madrid|0
Italy|Rome|0
Greece|Athens|0
Croatia|Zagreb|2
Slovenia|Ljubljana|2|A bridge of dragons crosses its river.
Slovakia|Bratislava|2|It borders two other countries, Austria and Hungary.
Hungary|Budapest|1|Buda and Pest were joined in 1873.
Austria|Vienna|1
Romania|Bucharest|1
Bulgaria|Sofia|2
Serbia|Belgrade|2|The Sava meets the Danube there.
Albania|Tirana|3
North Macedonia|Skopje|3|Mother Teresa was born there.
Estonia|Tallinn|2
Latvia|Riga|2
Lithuania|Vilnius|2
Finland|Helsinki|1
Sweden|Stockholm|0|It is spread over 14 islands.
Denmark|Copenhagen|1
Iceland|Reykjavik|1
Belgium|Brussels|0
Switzerland|Bern|2|Bern is also called the federal city.
Ukraine|Kyiv|1
Belarus|Minsk|2
Moldova|Chişinău|3
Georgia|Tbilisi|3
Armenia|Yerevan|3
Azerbaijan|Baku|3|It lies below sea level, beside the Caspian Sea.
Uzbekistan|Tashkent|3
Kyrgyzstan|Bishkek|3
Mongolia|Ulaanbaatar|2|It is the coldest national capital.
South Korea|Seoul|1
China|Beijing|0
Japan|Tokyo|0
Vietnam|Hanoi|1
Cambodia|Phnom Penh|2
Laos|Vientiane|3
Thailand|Bangkok|1
Malaysia|Kuala Lumpur|1
Indonesia|Jakarta|2|The government is building a new capital, Nusantara.
India|New Delhi|1
Nepal|Kathmandu|1
Bangladesh|Dhaka|2
Bhutan|Thimphu|3|It is known for having no traffic lights.
Pakistan|Islamabad|2
Iran|Tehran|1
Iraq|Baghdad|1
Saudi Arabia|Riyadh|2
Qatar|Doha|2
Oman|Muscat|3
Kenya|Nairobi|1
Ethiopia|Addis Ababa|2|The name means new flower.
Uganda|Kampala|2
Rwanda|Kigali|3
Ghana|Accra|2
Senegal|Dakar|2
Morocco|Rabat|2
Algeria|Algiers|1
Zimbabwe|Harare|2
Zambia|Lusaka|3
Madagascar|Antananarivo|3
Cuba|Havana|1
Jamaica|Kingston|1
Argentina|Buenos Aires|1
Uruguay|Montevideo|2
Paraguay|Asunción|3
Peru|Lima|1
Ecuador|Quito|2|It sits just south of the Equator.
Colombia|Bogotá|1
Venezuela|Caracas|2
Costa Rica|San José|2
Fiji|Suva|3`],
    ["Geography", "In which country would you find #?", "You would find # in @.", `Machu Picchu|Peru|0
Chichen Itza|Mexico|1
Angel Falls|Venezuela|2|It is the world’s highest uninterrupted waterfall.
Christ the Redeemer|Brazil|0
Easter Island’s giant statues|Chile|2|The island is about 3,500 km from the mainland.
the Galápagos Islands|Ecuador|1
the Taj Mahal|India|0
the temples of Angkor Wat|Cambodia|1
the Petronas Towers|Malaysia|1
the Terracotta Army|China|0
Mount Fuji|Japan|0
Uluru|Australia|0
Milford Sound|New Zealand|2
the Burj Khalifa|United Arab Emirates|0
the Blue Mosque|Turkey|1
Bran Castle|Romania|2|It is sold to visitors as Dracula’s castle.
Neuschwanstein Castle|Germany|1
Charles Bridge|Czechia|1
the Matterhorn|Switzerland|1|It stands on the border with Italy.
the Little Mermaid statue|Denmark|1
the Atomium|Belgium|2
the Alhambra|Spain|1
the Leaning Tower of Pisa|Italy|0
the island of Santorini|Greece|0
the city of Dubrovnik|Croatia|2
Lake Bled|Slovenia|3
Table Mountain|South Africa|1
the Serengeti National Park|Tanzania|2
the Okavango Delta|Botswana|3
the rock churches of Lalibela|Ethiopia|3
the city of Marrakesh|Morocco|1
Abu Simbel|Egypt|1
the Bay of Kotor|Montenegro|3
the Giant’s Causeway visitor centre at Bushmills|United Kingdom|2
the Cliffs of Moher|Ireland|1`],
    ["Geography", "What is the currency of #?", "@ is the money used in #.", `Japan|Yen|0
China|Yuan|1
South Korea|Won|1
Thailand|Baht|1
Vietnam|Dong|2
India|Rupee|0
Bangladesh|Taka|3
Russia|Rouble|1
Ukraine|Hryvnia|3
Poland|Zloty|1
Czechia|Koruna|2
Hungary|Forint|2
Sweden|Krona|1
Denmark|Krone|2
Switzerland|Franc|1
Turkey|Lira|1
Israel|Shekel|2
Saudi Arabia|Riyal|2
Morocco|Dirham|2
South Africa|Rand|1
Kenya|Shilling|3
Ghana|Cedi|3
Nigeria|Naira|3
Brazil|Real|2
Peru|Sol|3
Mexico|Peso|0`],
    ["Food", "Which country does # come from?", "# is from @.", `goulash|Hungary|1
moussaka with a white sauce top|Greece|1
borscht|Ukraine|2|Its cooking tradition is on a UNESCO list.
Wiener schnitzel|Austria|1
fondue|Switzerland|1
Peking duck|China|0
kimchi|Korea|0
pho|Vietnam|1
satay|Indonesia|2
adobo cooked with vinegar and soy sauce|Philippines|3
butter chicken|India|1
ceviche|Peru|2
mole poblano|Mexico|2
feijoada|Brazil|2
the pavlova’s namesake, Anna Pavlova|Russia|3|The meringue itself was made in Australia or New Zealand.
haggis|Scotland|0
pierogi|Poland|1
cawl|Wales|2
colcannon|Ireland|2
gravlax|Sweden|2
bratwurst|Germany|0
bouillabaisse|France|1
gazpacho|Spain|1
pastéis de nata|Portugal|1
gelato|Italy|0
jerk chicken|Jamaica|1
poutine|Canada|1
biltong|South Africa|2
thieboudienne, the ancestor of jollof rice,|Senegal|3
injera|Ethiopia|2`],
    ["Books", "Who wrote #?", "@ wrote #.", `Emma|Jane Austen|1
Middlemarch|George Eliot|2
Tess of the d’Urbervilles|Thomas Hardy|2
A Christmas Carol|Charles Dickens|0
Alice’s Adventures in Wonderland|Lewis Carroll|0
The Jungle Book|Rudyard Kipling|1
Peter Pan|J. M. Barrie|1
The Wind in the Willows|Kenneth Grahame|2
Dracula|Bram Stoker|1
The Picture of Dorian Gray|Oscar Wilde|1
The War of the Worlds|H. G. Wells|1
Around the World in Eighty Days|Jules Verne|1
The Three Musketeers|Alexandre Dumas|2
Madame Bovary|Gustave Flaubert|3
War and Peace|Leo Tolstoy|1
Crime and Punishment|Fyodor Dostoevsky|2
Doctor Zhivago|Boris Pasternak|3
The Metamorphosis|Franz Kafka|2
The Name of the Rose|Umberto Eco|3
Animal Farm|George Orwell|0
Brave New World|Aldous Huxley|1
Lord of the Flies|William Golding|2
A Clockwork Orange|Anthony Burgess|2
Rebecca|Daphne du Maurier|2
Mrs Dalloway|Virginia Woolf|2
Brideshead Revisited|Evelyn Waugh|3
Casino Royale|Ian Fleming|0
Murder on the Orient Express|Agatha Christie|0
The Big Sleep|Raymond Chandler|3
The Great Gatsby|F. Scott Fitzgerald|1
The Grapes of Wrath|John Steinbeck|2
The Old Man and the Sea|Ernest Hemingway|1
Moby-Dick|Herman Melville|1
Little Women|Louisa May Alcott|1
To Kill a Mockingbird|Harper Lee|1
The Catcher in the Rye|J. D. Salinger|1
Beloved|Toni Morrison|2
Slaughterhouse-Five|Kurt Vonnegut|3
The Shining|Stephen King|0
The Da Vinci Code|Dan Brown|0
The Kite Runner|Khaled Hosseini|2
Life of Pi|Yann Martel|3
Wolf Hall|Hilary Mantel|2
Never Let Me Go|Kazuo Ishiguro|2
White Teeth|Zadie Smith|3
Northern Lights|Philip Pullman|1
Good Omens, with Neil Gaiman,|Terry Pratchett|2
War Horse|Michael Morpurgo|1
The Tiger Who Came to Tea|Judith Kerr|1`],
    ["Art", "Who painted #?", "@ painted #.", `The Last Supper|Leonardo da Vinci|1
The School of Athens|Raphael|2
The Birth of Venus|Sandro Botticelli|2
The Arnolfini Portrait|Jan van Eyck|3
The Ambassadors, with its stretched skull,|Hans Holbein|3
The Night Watch|Rembrandt|1
The Laughing Cavalier|Frans Hals|2
The Fighting Temeraire|J. M. W. Turner|2
The Hay Wain|John Constable|1
Liberty Leading the People|Eugène Delacroix|3
Water Lilies|Claude Monet|0
A Bar at the Folies-Bergère|Édouard Manet|3
A Sunday Afternoon on the Island of La Grande Jatte|Georges Seurat|3|It is made of tiny dots of colour.
The Scream|Edvard Munch|1
The Kiss, covered in gold leaf,|Gustav Klimt|1
Guernica|Pablo Picasso|1
The Persistence of Memory|Salvador Dalí|1|It is the picture with the melting clocks.
The Son of Man, with an apple in front of his face,|René Magritte|2
American Gothic|Grant Wood|2
Campbell’s Soup Cans|Andy Warhol|0
Whaam!|Roy Lichtenstein|2
A Bigger Splash|David Hockney|2`],
    ["Film", "Who directed #?", "@ directed #.", `Psycho|Alfred Hitchcock|0
Citizen Kane|Orson Welles|2
Some Like It Hot|Billy Wilder|3
Lawrence of Arabia|David Lean|2
The Godfather|Francis Ford Coppola|1
Taxi Driver|Martin Scorsese|1
Annie Hall|Woody Allen|2
Alien|Ridley Scott|2
The Terminator|James Cameron|1
E.T. the Extra-Terrestrial|Steven Spielberg|0
The Shining|Stanley Kubrick|1
Edward Scissorhands|Tim Burton|0
The Lord of the Rings films|Peter Jackson|0
Inception|Christopher Nolan|0
Fight Club|David Fincher|2
Fargo|Joel and Ethan Coen|2
Reservoir Dogs|Quentin Tarantino|1
Amélie|Jean-Pierre Jeunet|3
Spirited Away|Hayao Miyazaki|2
Seven Samurai|Akira Kurosawa|2
Crouching Tiger, Hidden Dragon|Ang Lee|2
Pan’s Labyrinth|Guillermo del Toro|2
Roma, released in 2018,|Alfonso Cuarón|3
Lady Bird|Greta Gerwig|2
Lost in Translation|Sofia Coppola|2
The Piano|Jane Campion|3
Get Out|Jordan Peele|2
Moonlight|Barry Jenkins|3
Dune, released in 2021,|Denis Villeneuve|2
The Grand Budapest Hotel|Wes Anderson|1
Slumdog Millionaire|Danny Boyle|1
Shaun of the Dead|Edgar Wright|2`],
    ["Television", "Which series has the character #?", "# is in @.", `Tyrion Lannister|Game of Thrones|0
Geralt of Rivia|The Witcher|1
Eleven, a girl with strange powers|Stranger Things|0
Dana Scully|The X-Files|1
Special Agent Dale Cooper|Twin Peaks|3
Jack Bauer|24|1
Don Draper|Mad Men|2
Tony Soprano|The Sopranos|0
Omar Little|The Wire|3
Jesse Pinkman|Breaking Bad|1
Tommy Shelby|Peaky Blinders|0
Lady Mary Crawley|Downton Abbey|1
Sheldon Cooper|The Big Bang Theory|0
Leslie Knope|Parks and Recreation|2
Jake Peralta|Brooklyn Nine-Nine|1
George Costanza|Seinfeld|2
Chandler Bing|Friends|0
Barney Stinson|How I Met Your Mother|1
Moira Rose|Schitt’s Creek|2
Michael Scott|The Office (US)|1
Basil the hotel owner and Manuel the waiter|Fawlty Towers|0
Edmund, with his servant Baldrick|Blackadder|1
Captain Mainwaring|Dad’s Army|1
Hyacinth Bucket|Keeping Up Appearances|2
Compo, Clegg and Foggy|Last of the Summer Wine|2
Father Dougal McGuire|Father Ted|2
Maurice Moss|The IT Crowd|2
Mark Corrigan|Peep Show|2
Kendall Roy|Succession|2
Villanelle|Killing Eve|2
Seong Gi-hun|Squid Game|2
June Osborne|The Handmaid’s Tale|3`],
    ["Music", "Who recorded #?", "@ recorded #.", `Bohemian Rhapsody|Queen|0
Stairway to Heaven|Led Zeppelin|1
Hotel California|Eagles|1
Go Your Own Way|Fleetwood Mac|1
Smells Like Teen Spirit|Nirvana|0
Wonderwall|Oasis|0
Parklife|Blur|1
Common People|Pulp|2
Creep, their first single,|Radiohead|1
Yellow|Coldplay|0
Mr. Brightside|The Killers|0
Bizarre Love Triangle|New Order|3
Just Can’t Get Enough|Depeche Mode|2
Tainted Love, a 1981 hit,|Soft Cell|2
Rio|Duran Duran|2
Purple Rain|Prince|0
Like a Prayer|Madonna|0
Heroes|David Bowie|1
Rocket Man|Elton John|0
Wuthering Heights|Kate Bush|1
Superstition|Stevie Wonder|1
What’s Going On|Marvin Gaye|2
Jolene|Dolly Parton|0
Ring of Fire|Johnny Cash|1
Respect, the 1967 hit version,|Aretha Franklin|1
Back to Black|Amy Winehouse|0
Crazy in Love|Beyoncé|0
Shake It Off|Taylor Swift|0
Bad Guy|Billie Eilish|1
Someone You Loved|Lewis Capaldi|1
Running Up That Hill first, in 1985,|Kate Bush|1|It topped the UK chart 37 years later.
Blue Monday|New Order|2
Born to Run|Bruce Springsteen|1
Blowin’ in the Wind first|Bob Dylan|2`],
    ["Music", "Who composed #?", "@ composed #.", `Für Elise|Beethoven|1
Eine kleine Nachtmusik|Mozart|1
Messiah, with its Hallelujah Chorus,|Handel|1
The Creation|Haydn|3
Swan Lake|Tchaikovsky|0
The Rite of Spring|Stravinsky|2|Its first night in 1913 caused uproar.
Peter and the Wolf|Prokofiev|2
Pictures at an Exhibition for piano|Mussorgsky|3
Peer Gynt’s Morning Mood|Grieg|2
Finlandia|Sibelius|2
The Blue Danube|Johann Strauss II|1
The Ring Cycle|Wagner|1
Aida|Verdi|1
Madama Butterfly|Puccini|2
The Barber of Seville|Rossini|2
Carmen|Bizet|1
Boléro|Ravel|2
Clair de lune|Debussy|2
The Planets|Gustav Holst|1
The Enigma Variations|Elgar|2
The Lark Ascending|Vaughan Williams|3
Rhapsody in Blue|George Gershwin|2
Appalachian Spring|Aaron Copland|3`],
    ["History", "In which year #?", "It was in @.", `did the Battle of Hastings take place|1066|0
did the Black Death reach England|1348|3
was the Battle of Agincourt|1415|2
did Columbus first reach the Americas|1492|0
did the Spanish Armada sail against England|1588|1
was the Gunpowder Plot|1605|0
was Charles I of England executed|1649|2
did the Great Fire of London burn|1666|0
was the Battle of Culloden|1746|2
was the US Declaration of Independence adopted|1776|0
was the Battle of Trafalgar|1805|1
was the Battle of Waterloo|1815|0
did Queen Victoria come to the throne|1837|1
was the American Civil War’s first shot fired|1861|2
did the Suez Canal open|1869|3
did the Wright brothers first fly|1903|1
did the First World War begin|1914|0
was the Russian Revolution|1917|1
was penicillin discovered|1928|2
did the Second World War begin in Europe|1939|0
was D-Day|1944|0
was the UK’s National Health Service founded|1948|1
was Elizabeth II crowned|1953|1
was the Suez Crisis|1956|2
was President John F. Kennedy shot|1963|1
did people first land on the Moon|1969|0
did the UK switch to decimal money|1971|2
did Margaret Thatcher become Prime Minister|1979|1
did the Chernobyl disaster happen|1986|1
was Nelson Mandela freed from prison|1990|1
did the Channel Tunnel open|1994|2
was Hong Kong handed back to China|1997|2
did London host its third Summer Olympics|2012|0`],
    ["Sport", "Which sport is # known for?", "The sport of # is: @.", `Serena Williams|Tennis|0
Simone Biles|Gymnastics|0
Usain Bolt|Sprinting|0
Michael Phelps|Swimming|0
Tom Daley|Diving|0
Lewis Hamilton|Motor racing|0
Tiger Woods|Golf|0
Michael Jordan|Basketball|0
Tom Brady|American football|0
Babe Ruth|Baseball|0
Wayne Gretzky|Ice hockey|1
Tony Hawk|Skateboarding|0
Kelly Slater|Surfing|1
Shaun White|Snowboarding|1
Lindsey Vonn|Alpine skiing|1
Torvill and Dean|Ice dancing|1
Eddie the Eagle Edwards|Ski jumping|1
Ronnie O’Sullivan|Snooker|0
Phil Taylor|Darts|1
Steve Redgrave|Rowing|1
Ben Ainslie|Sailing|2
Chris Hoy|Track cycling|1
Jonah Lomu|Rugby union|1
Sachin Tendulkar|Cricket|1
Lin Dan|Badminton|2
Ma Long|Table tennis|3
Magnus Carlsen|Chess|1
Teddy Riner|Judo|3
Hakuhō|Sumo wrestling|3
Katie Taylor|Boxing|1
Frankie Dettori|Horse racing|1
Charlotte Dujardin|Dressage|2`],
    ["Sport", "Which city hosted the Summer Olympics in #?", "@ hosted the Games of #.", `1936|Berlin|1|Jesse Owens won four golds there.
1948|London|1
1952|Helsinki|3
1956|Melbourne|2
1960|Rome|2
1964|Tokyo|2
1968|Mexico City|2|Bob Beamon’s long jump record there lasted nearly 23 years.
1972|Munich|2
1976|Montreal|2
1980|Moscow|1
1984|Los Angeles|1
1988|Seoul|1
1992|Barcelona|1
1996|Atlanta|1
2000|Sydney|0
2004|Athens|0
2008|Beijing|0
2024|Paris|0`],
    ["Science", "What is the chemical symbol for #?", "The symbol for # is @.", `carbon|C|0
calcium|Ca|1
chlorine|Cl|1
copper|Cu|1|It comes from the Latin cuprum.
cobalt|Co|2
chromium|Cr|2
caesium|Cs|3
fluorine|F|1
phosphorus|P|1
potassium|K|1|It comes from kalium.
krypton|Kr|2
platinum|Pt|2
lead|Pb|1|Plumbum also gave us the word plumber.
silver|Ag|1|It comes from the Latin argentum.
argon|Ar|2
arsenic|As|2
magnesium|Mg|1
manganese|Mn|2
mercury|Hg|2|It comes from words for liquid silver.
helium|He|0
tin|Sn|2|It comes from the Latin stannum.
antimony|Sb|3
strontium|Sr|3
silicon|Si|1
zinc|Zn|0
iodine|I|1`],
    ["Science", "What does a # study?", "A # studies @.", `botanist|plants|0
zoologist|animals|0
entomologist|insects|1
ornithologist|birds|1
herpetologist|reptiles and amphibians|2
ichthyologist|fish|3
mycologist|fungi|2
palaeontologist|fossils|0
seismologist|earthquakes|1
volcanologist|volcanoes|0
meteorologist|the weather|0
oceanographer|the sea|0
glaciologist|ice and glaciers|1
hydrologist|water on land|2
speleologist|caves|3
cardiologist|the heart|0
neurologist|the brain and nerves|1
dermatologist|the skin|0
haematologist|blood|1
osteologist|bones|2
nephrologist|kidneys|3
oncologist|cancer|1
geneticist|genes|0`],
    ["Science", "What is the everyday name for the #?", "The # is the @.", `clavicle|collarbone|1
scapula|shoulder blade|1
sternum|breastbone|1
patella|kneecap|0
tibia|shin bone|1
mandible|jawbone|1
cranium|skull|0
coccyx|tailbone|1
phalanges|finger and toe bones|2
humerus|upper arm bone|2
trachea|windpipe|1
oesophagus|food pipe|1
larynx|voice box|1
tympanic membrane|eardrum|2
epidermis|outer skin|1
umbilicus|belly button|3
hallux|big toe|3
pollex|thumb|3`],
    ["Science", "Who #?", "It was @.", `described the laws of motion and gravity in 1687|Isaac Newton|0
put the Sun at the centre in a book of 1543|Nicolaus Copernicus|1
saw four moons of Jupiter in 1610|Galileo Galilei|1
worked out that planets move in ellipses|Johannes Kepler|2
published On the Origin of Species|Charles Darwin|0
grew peas to study how traits are passed on|Gregor Mendel|1
made the first vaccine against smallpox|Edward Jenner|1
gave his name to heating milk to kill germs|Louis Pasteur|0
arranged the elements into a periodic table in 1869|Dmitri Mendeleev|1
won Nobel Prizes in both physics and chemistry|Marie Curie|0
wrote the theory of general relativity|Albert Einstein|0
split the nucleus and named the proton|Ernest Rutherford|2
led the work behind Photo 51, the X-ray picture of DNA|Rosalind Franklin|2
gave his name to the unit of electrical resistance|Georg Ohm|2
built the first battery, a pile of discs|Alessandro Volta|2
wrote A Brief History of Time|Stephen Hawking|0
discovered radio waves, and has a unit of frequency|Heinrich Hertz|2
is remembered for a cat that is alive and dead|Erwin Schrödinger|1`],
    ["Space", "Which planet does the moon # go around?", "# is a moon of @.", `Europa|Jupiter|1|It may hide a salty ocean under its ice.
Titan|Saturn|1
Triton|Neptune|2|It travels backwards compared with the planet’s spin.
Phobos|Mars|1
Miranda|Uranus|3
Io|Jupiter|2|It has more active volcanoes than anywhere known.
Enceladus|Saturn|2
Deimos|Mars|2
Oberon|Uranus|3
Callisto|Jupiter|2
Mimas|Saturn|3|Its huge crater makes it look like the Death Star.
Nereid|Neptune|3`],
    ["Nature", "What is a baby # called?", "A baby # is a @.", `goat|kid|0
deer|fawn|0
hare|leveret|2
fox|cub|0
goose|gosling|0
swan, before its white feathers,|cygnet|1
horse|foal|0
cow|calf|0
eel|elver|3
eagle|eaglet|1
hedgehog|hoglet|1
fish, once it can feed itself,|fry|2
otter|pup|1
owl|owlet|0
pigeon|squab|2
platypus, informally,|puggle|3`],
    ["Nature", "What is a group of # called?", "It is a @ of #.", `magpies|tiding|3
ravens|unkindness|2
starlings|murmuration|1
larks|exaltation|3
geese on the ground|gaggle|0
wolves|pack|0
whales|pod|0
bees|swarm|0
giraffes|tower|2
zebras|dazzle|2
rhinos|crash|2
hippos|bloat|2
jellyfish|smack|2
porcupines|prickle|3
ferrets|business|3
foxes|skulk|2
leopards|leap|3
cats|clowder|3
peacocks|muster|3`],
    ["Nature", "What kind of creature is #?", "# is a @.", `a gecko|lizard|0
an adder|snake|0
a leatherback|turtle|1
an axolotl|salamander|1|It can grow back a lost leg.
a natterjack|toad|2
a red admiral|butterfly|1
an emperor hawker|dragonfly|2
a stag|male deer|0
a Portuguese man o’ war|colony of tiny sea animals|3|It looks like a jellyfish, but it is not one animal.
a nautilus|mollusc|2
a barnacle|crustacean|2
a brittle star|relative of the starfish|2
a dogfish|small shark|1
a pipistrelle|bat|1
a capybara|rodent|0|It is the biggest rodent alive.
a dugong|sea mammal|2
a gibbon|ape|1
a dingo|wild dog|0
a caracal|wild cat|2
a pangolin|scaly mammal|1
a chamois|goat-like mountain animal|2
a wombat|marsupial|0
an echidna|egg-laying mammal|2
a merlin|falcon|2
a pochard|duck|3
a dunnock|small songbird|2
a condor|vulture|1`],
    ["General", "In myth, who was the god or goddess of #?", "@ was the god or goddess of #.", `the sea, to the Greeks|Poseidon|0
the underworld, to the Greeks|Hades|0
wisdom, to the Greeks|Athena|0
love, to the Greeks|Aphrodite|0
wine, to the Greeks|Dionysus|1
the hunt, to the Greeks|Artemis|1
the harvest, to the Greeks|Demeter|2
fire and the forge, to the Greeks|Hephaestus|2
victory, to the Greeks|Nike|1
the rainbow, to the Greeks|Iris|2
war, to the Romans|Mars|0
love, to the Romans|Venus|0
the hearth, to the Romans|Vesta|2
doors and beginnings, to the Romans|Janus|1|January is named after him.
farming, to the Romans|Saturn|2
thunder, to the Vikings|Thor|0
mischief, to the Vikings|Loki|0
light, to the Vikings, killed by mistletoe,|Baldur|3
the Sun, to the Egyptians|Ra|0
the dead, with a jackal’s head, to the Egyptians|Anubis|1
the sky, with a falcon’s head, to the Egyptians|Horus|2
cats, to the Egyptians|Bastet|2
success, with an elephant’s head, to Hindus|Ganesha|1
destruction, in the great Hindu three|Shiva|2`],
    ["General", "What is # a fear of?", "# is a fear of @.", `claustrophobia|small spaces|0
agoraphobia|open or crowded places|1
acrophobia|heights|1
arachnophobia|spiders|0
ophidiophobia|snakes|2
cynophobia|dogs|2
ailurophobia|cats|3
ornithophobia|birds|2
coulrophobia|clowns|1
triskaidekaphobia|the number 13|2
nyctophobia|the dark|2
hydrophobia|water|0
pyrophobia|fire|0
trypanophobia|needles|3
glossophobia|speaking in public|3
xenophobia|foreigners or strangers|1
haemophobia|blood|1
pogonophobia|beards|3`],
    ["Words", "In which language does # mean “thank you”?", "# is thank you in @.", `danke|German|0
grazie|Italian|0
obrigado|Portuguese|1
gracias|Spanish|0
merci|French|0
dank je|Dutch|1
tak|Danish|2
kiitos|Finnish|2
dziękuję|Polish|2
spasibo|Russian|1
köszönöm|Hungarian|3
efharistó|Greek|2
teşekkürler|Turkish|2
shukran|Arabic|1
toda|Hebrew|2
arigato|Japanese|0
xièxie|Mandarin Chinese|1
kamsahamnida|Korean|2
asante|Swahili|2
diolch|Welsh|1
go raibh maith agat|Irish|2
mahalo|Hawaiian|2
takk fyrir|Icelandic|3`],
    ["Words", "What does the word “#” mean?", "“#” means @.", `loquacious|very talkative|2
taciturn|saying very little|2
gregarious|fond of company|1
lugubrious|sad and gloomy|2
ebullient|full of cheerful energy|2
pusillanimous|timid and cowardly|3
intrepid|fearless|0
obstinate|stubborn|0
parsimonious|very mean with money|3
munificent|very generous|3
gluttonous|greedy for food|1
abstemious|careful not to eat or drink much|3
ephemeral|lasting a very short time|2
perpetual|never ending|0
crepuscular|active at twilight|3
somnolent|sleepy|2
verdant|green with plants|1
arid|very dry|0
petrichor|the smell of rain on dry ground|2
zephyr|a gentle breeze|2
halcyon|calm and peaceful|2
tempestuous|very stormy|1
defenestrate|throw out of a window|1
exacerbate|make worse|1
mitigate|make less severe|1
prevaricate|avoid telling the truth|2
masticate|chew|1
expectorate|spit|3
sesquipedalian|using long words|3
brevity|shortness of speech or writing|1
nadir|lowest point|2
zenith|highest point|1`],
    ["Technology", "Who #?", "It was @.", `founded Microsoft with Paul Allen|Bill Gates|0
founded Apple with Steve Wozniak|Steve Jobs|0
founded Amazon|Jeff Bezos|0
created Facebook in a Harvard dorm|Mark Zuckerberg|0
invented the World Wide Web|Tim Berners-Lee|0
started Google with Larry Page|Sergey Brin|2
created the Linux kernel|Linus Torvalds|2
broke Enigma codes at Bletchley Park|Alan Turing|0
patented the telephone in 1876|Alexander Graham Bell|0
patented the phonograph|Thomas Edison|1
first sent radio signals across the Atlantic|Guglielmo Marconi|1
showed the first working television in 1926|John Logie Baird|1
pushed alternating current and has a coil named after him|Nikola Tesla|0
built the Rocket steam locomotive with his father|Robert Stephenson|2
improved the steam engine and has a unit of power|James Watt|1
designed the SS Great Britain|Isambard Kingdom Brunel|1
invented dynamite and founded famous prizes|Alfred Nobel|0
created the bagless Dual Cyclone vacuum cleaner|James Dyson|0
invented the cat’s-eye road reflector|Percy Shaw|3
designed the Analytical Engine|Charles Babbage|2
invented a raised-dot alphabet for blind readers|Louis Braille|0`],
    ["Words", "Which word can follow both # to make two single words?", "Both take the ending “@”.", `rain and cross|bow|0|Rainbow and crossbow both end in bow.
foot and basket|ball|0|Football and basketball are both sports.
sun and moon|light|0|Sunlight and moonlight both end in light.
tooth and paint|brush|0|Toothbrush and paintbrush are both tools.
news and wall|paper|1|Newspaper and wallpaper both end in paper.
book and stair|case|1|Bookcase and staircase both end in case.
pan and cup|cake|1|Pancake and cupcake both end in cake.
star and shell|fish|1|Starfish and shellfish both end in fish.
key and skate|board|1|Keyboard and skateboard both end in board.
hand and year|book|2|Handbook and yearbook both end in book.`],
    ["Numbers", "What is # in ordinary numbers?", "The Roman numeral # stands for @.", `IV|4|0
IX|9|0
XII|12|0
XIX|19|1
XL|40|1
LXIV|64|1
XCIX|99|2
CDXL|440|2
CMXC|990|3
MMCDIX|2409|3`],
    ["Geography", "Which river flows through #?", "The @ flows through #.", `London|Thames|0
Paris and Rouen|Seine|1
Rome|Tiber|1
Vienna|Danube|1
Dublin|Liffey|1
Prague|Vltava|2
Warsaw|Vistula|2
Lisbon|Tagus|2
Florence|Arno|2
Avignon|Rhône|3`],
    ["Food", "Which ingredient forms the base of #?", "The key ingredient in # is @.", `guacamole|Avocado|0
traditional hummus|Chickpeas|0
traditional marzipan|Almonds|1
traditional tahini|Sesame seeds|1
traditional polenta|Maize|1
traditional tofu|Soya beans|1
traditional sauerkraut|Cabbage|1
traditional dhal made from masoor|Red lentils|2
traditional Japanese mochi|Sticky rice|2
traditional seitan|Wheat gluten|2`],
  ];

  // Part two: written questions. Category|Question|Right|Wrong|Wrong|Wrong|Fact
  const written = [
    [0, `Food|What do you call a baker’s mix of flour and water that rises by itself?|Sourdough|Shortcrust|Filo|Choux|Wild yeast in the starter does the lifting.
Food|Which fruit is the main flavour of cider?|Apple|Pear|Plum|Cherry|The same drink made with pears is called perry.
Food|What is the main ingredient of an omelette?|Eggs|Milk|Flour|Cheese|A French omelette is rolled and never browned.
Food|Which vegetable makes people cry when they chop it?|Onion|Carrot|Leek|Potato|A gas from the cut cells stings your eyes.
Food|What colour is the inside of a pistachio?|Green|White|Red|Black|The colour comes from chlorophyll.
Food|Which meal comes between breakfast and lunch?|Brunch|Supper|Dinner|High tea|The word was first used in Britain in the 1890s.
Film|What kind of fish is Nemo?|Clownfish|Goldfish|Angelfish|Pufferfish|Clownfish live safely among stinging anemones.
Film|Which toy cowboy leads the gang in Toy Story?|Woody|Buzz|Rex|Slinky|Tom Hanks is his voice.
Film|What does Dorothy click together to go home?|Her heels|Her fingers|Two sticks|Two stones|Her shoes were silver in the book.
Film|Which wizard school does Harry Potter go to?|Hogwarts|Durmstrang|Beauxbatons|Ilvermorny|New pupils catch the train on 1 September.
Film|What is Batman’s home city called?|Gotham City|Metropolis|Star City|Smallville|It was first named in a 1941 comic.
Film|What colour is the pill Neo swallows in The Matrix?|Red|Blue|Green|White|Blue would have sent him back to sleep.
Television|What sort of animal is Peppa’s family?|Pigs|Sheep|Rabbits|Bears|Her little brother is called George.
Television|Which town do the Simpsons live in?|Springfield|Quahog|South Park|Shelbyville|The show has aired since 1989.
Television|What does the Doctor travel in?|The TARDIS|The Enterprise|A DeLorean|The Falcon|It is bigger on the inside.
Television|Who lives in a pineapple under the sea?|SpongeBob SquarePants|Patrick Star|Squidward|Nemo|His pet snail is called Gary.
Music|How many people are in a quartet?|4|3|5|8|A quintet has five.
Music|Which instrument has black and white keys?|Piano|Violin|Trumpet|Drum|Its full name was pianoforte: soft and loud.
Music|Which group sang Dancing Queen?|ABBA|Boney M.|The Bangles|Bee Gees|The name comes from the members’ initials.
Music|What do you call the words of a song?|Lyrics|Chords|Verses only|Score|The word comes from the lyre.
History|What did knights wear in battle?|Armour|Togas|Kilts only|Silk robes|A full suit weighed about 20 kg.
History|What were Egyptian kings called?|Pharaohs|Caesars|Tsars|Sultans|The word first meant great house.
History|Which ship sank on its first voyage in 1912?|Titanic|Lusitania|Mary Rose|Bismarck|It had left Southampton for New York.
History|Which wall kept invaders out of northern China?|The Great Wall|Hadrian’s Wall|The Berlin Wall|The Wailing Wall|Its many parts add up to thousands of kilometres.
Science|What do plants take in from the air to make food?|Carbon dioxide|Helium|Nitrogen|Smoke|They give out oxygen in return.
Science|At what temperature does water freeze?|0°C|10°C|32°C|100°C|That is 32 degrees Fahrenheit.
Science|Which sense uses your nose?|Smell|Taste|Touch|Hearing|Most of what we call taste is really smell.
Science|What force pulls things to the ground?|Gravity|Magnetism|Friction|Lift|On the Moon it is about one sixth as strong.
Science|How many legs does an insect have?|6|8|4|10|Spiders have eight, so they are not insects.
Nature|What do pandas mostly eat?|Bamboo|Fish|Fruit|Grass|They can munch for 12 hours a day.
Nature|Which is the tallest animal?|Giraffe|Elephant|Ostrich|Camel|Its neck has seven bones, the same as yours.
Nature|What do bees collect from flowers besides nectar?|Pollen|Seeds|Leaves|Dew|They carry it in baskets on their back legs.
Nature|Where does a mole live?|Underground|In trees|In rivers|In nests on cliffs|It can dig several metres of tunnel in an hour.
Space|What is at the centre of our Solar System?|The Sun|The Earth|The Moon|Jupiter|It holds over 99% of the Solar System’s mass.
Space|How long does the Earth take to go around the Sun?|A year|A day|A month|A week|To be exact, about 365 and a quarter days.
Sport|What do you score with in tennis after deuce?|Advantage|Fifty|A break|A set|You need two points in a row to win the game.
Sport|What colour card sends a footballer off?|Red|Yellow|Blue|Black|Cards were first used at the 1970 World Cup.
Sport|What do you hit with a bat in cricket?|A ball|A puck|A shuttle|A quoit|The ball is cork wrapped in leather.
Technology|What does the “e” in email stand for?|Electronic|Easy|Express|Extra|The first was sent between two computers in 1971.
Technology|Which small animal shares its name with a computer pointer?|Mouse|Rat|Mole|Hamster|The first one was carved from wood.
Words|What is the opposite of “ancient”?|Modern|Old|Tiny|Early|Modern comes from a Latin word for just now.
Words|Which word means more than one mouse?|Mice|Mouses|Meese|Mices|Lice and dice work in the same way.
Words|How many vowels are in the English alphabet, without Y?|5|6|4|7|A, E, I, O and U.
Books|Who is Sherlock Holmes’s best friend?|Dr Watson|Moriarty|Lestrade|Poirot|He tells most of the stories.
Books|What does the hungry caterpillar turn into?|A butterfly|A moth|A bee|A bird|Eric Carle’s book came out in 1969.
Books|Which boy never grew up?|Peter Pan|Oliver Twist|Tom Sawyer|Huckleberry Finn|He lives in Neverland.
Art|What do you get if you mix red and white paint?|Pink|Purple|Orange|Brown|A colour with white added is called a tint.
Art|What does a sculptor make?|Statues|Songs|Maps|Recipes|Marble, clay and bronze are all popular.
Numbers|How many days are there in a fortnight?|14|10|7|21|It is short for fourteen nights.
Numbers|What is a quarter of 100?|25|20|40|50|Four 25s make 100.
Numbers|How many sides does a square have?|4|3|5|6|All four are the same length.
Numbers|What is 9 times 9?|81|72|99|90|The digits of the answer add up to nine.
General|Which season comes after winter?|Spring|Summer|Autumn|Monsoon|In Australia it starts in September.
General|How many hours are there in two days?|48|24|36|72|Two lots of 24.
General|What colour do you get on the bottom of a traffic light?|Green|Red|Amber|Blue|Red goes on top so it is easy to see from far away.
General|Which chess piece can jump over others?|Knight|Bishop|Rook|Queen|It moves in an L shape.`],
    [1, `Food|What are the bubbles in Aero-style chocolate filled with?|Gas|Cream|Water|Sugar|Gas is mixed in and swells when the pressure drops.
Food|Which pasta’s name means little worms?|Vermicelli|Linguine|Penne|Tagliatelle|Linguine means little tongues.
Food|What is a dried plum called?|Prune|Sultana|Date|Currant|Prunes were once a luxury from Damascus.
Food|What is the main ingredient of a Bloody Mary besides vodka?|Tomato juice|Cranberry juice|Beetroot juice|Cherry juice|Without vodka it is a Virgin Mary.
Food|Which seeds are on top of most burger buns?|Sesame|Poppy|Sunflower|Pumpkin|The plant’s pods burst open, as in “open sesame”.
Food|What is crème brûlée topped with?|Burnt sugar|Chocolate|Cream|Nuts|The name means burnt cream.
Film|Which actor plays Jack Sparrow?|Johnny Depp|Orlando Bloom|Russell Crowe|Geoffrey Rush|Keith Richards was an inspiration, and later played his father.
Film|Which film is about a man reliving 2 February?|Groundhog Day|Big|About Time|Click|Bill Murray plays the weatherman.
Film|What is the name of Han Solo’s ship?|Millennium Falcon|Enterprise|Nostromo|Serenity|He won it in a card game.
Film|Which animal is Remy in Ratatouille?|A rat|A mouse|A mole|A squirrel|He cooks in a Paris restaurant.
Film|In Titanic, what is the name of Kate Winslet’s character?|Rose|Ruby|Molly|Lily|Jack draws her wearing the Heart of the Ocean.
Film|Which film features the song Let It Go?|Frozen|Tangled|Moana|Encanto|It won the Oscar for Best Original Song.
Television|Which baking show takes place in a white tent?|The Great British Bake Off|MasterChef|Come Dine with Me|Ready Steady Cook|The best baker each week is named Star Baker.
Television|What are the detectives Bunk and McNulty’s home city?|Baltimore|Boston|Chicago|Detroit|They are in The Wire.
Television|Which Star Trek race has pointed ears and loves logic?|Vulcans|Klingons|Romulans|Ferengi|Mr Spock is half human.
Television|In Doctor Who, which villains shout “Exterminate”?|Daleks|Cybermen|Autons|Sontarans|They first appeared in 1963.
Music|What does a conductor hold?|A baton|A bow|A plectrum|A mute|Before batons, some beat time with a big staff.
Music|Which instrument did Jimi Hendrix play?|Guitar|Drums|Saxophone|Piano|He played a right-handed guitar upside down.
Music|Which festival is held at Worthy Farm in Somerset?|Glastonbury|Reading|Download|Latitude|Its main stage is shaped like a pyramid.
Music|Which singer’s real name is Stefani Germanotta?|Lady Gaga|Katy Perry|Pink|Sia|A Queen song gave her the stage name.
Music|How many strings does a ukulele have?|4|6|5|8|The name is Hawaiian for jumping flea.
History|Which queen was beheaded in the French Revolution?|Marie Antoinette|Josephine|Catherine de’ Medici|Eleanor of Aquitaine|She probably never said “Let them eat cake”.
History|Who painted, invented and drew flying machines in the 1400s?|Leonardo da Vinci|Galileo|Michelangelo|Raphael|He wrote many notes in mirror writing.
History|Which explorers used longships?|Vikings|Romans|Aztecs|Persians|They reached North America about 1,000 years ago.
History|How many wives did Henry VIII have?|6|5|7|8|Divorced, beheaded, died, divorced, beheaded, survived.
History|Who was Britain’s Prime Minister at the end of 1940?|Winston Churchill|Neville Chamberlain|Clement Attlee|Anthony Eden|He took over in May that year.
History|What did the Romans call the city of London?|Londinium|Eboracum|Aquae Sulis|Deva|Eboracum was York.
Science|Which vitamin do we make in sunlight?|Vitamin D|Vitamin C|Vitamin A|Vitamin K|It helps our bones to use calcium.
Science|What sort of energy does a stretched elastic band store?|Elastic|Chemical|Nuclear|Thermal|It turns into movement when you let go.
Science|Which blood cells fight infection?|White|Red|Platelets|Blue|Red cells carry oxygen.
Science|What is frozen carbon dioxide called?|Dry ice|Black ice|Hot ice|Rime|It turns straight from solid to gas.
Nature|Which bird lays the largest egg?|Ostrich|Emu|Albatross|Eagle|One weighs about the same as 24 hen’s eggs.
Nature|How many legs does a scorpion have?|8|6|10|12|It is related to spiders.
Nature|Which animal can turn its head about 270 degrees?|Owl|Cat|Meerkat|Parrot|Its eyes cannot move in their sockets.
Nature|What is the fastest land animal?|Cheetah|Lion|Horse|Pronghorn|It can only keep up its sprint for a few hundred metres.
Nature|Which tree do conkers come from?|Horse chestnut|Sweet chestnut|Beech|Sycamore|Do not eat them: they are poisonous.
Nature|What do you call animals that sleep through winter?|Hibernators|Migrators|Predators|Nesters|Dormice can sleep for over half the year.
Space|What is a shooting star really?|A meteor|A comet|A dying star|A satellite|Most are no bigger than a grain of sand.
Space|How many people have walked on the Moon?|12|2|6|24|All of them went between 1969 and 1972.
Space|What is our galaxy called?|The Milky Way|Andromeda|The Big Dipper|The Whirlpool|It has at least 100 billion stars.
Sport|In which city does the Tour de France usually end?|Paris|Lyon|Nice|Marseille|The last stage often finishes on the Champs-Élysées.
Sport|What do you call three goals by one player in a match?|Hat-trick|Treble top|Triple|Trio|It comes from cricket.
Sport|Which grand slam is played on clay?|French Open|Wimbledon|US Open|Australian Open|The courts are really crushed brick over limestone.
Sport|How long is an Olympic swimming pool?|50 metres|25 metres|75 metres|100 metres|It has ten lanes, though races use eight.
Sport|What is the maximum score with one dart?|60|50|20|100|It is treble 20.
Technology|What does Wi-Fi let your phone do?|Connect without a cable|Charge faster|Take photos|Make paper copies|The name was chosen because it sounds like hi-fi.
Technology|Which company makes the PlayStation?|Sony|Microsoft|Nintendo|Sega|The first came out in Japan in 1994.
Technology|What do three stacked lines on an app usually open?|A menu|The camera|A call|The volume|It is nicknamed the hamburger button.
Technology|What does GPS help you find?|Your location|Your files|Your password|Your contacts|It listens to satellites 20,000 km up.
Words|What do you call a word that means the opposite?|Antonym|Synonym|Homonym|Acronym|A synonym means the same.
Words|What do you call a word like “buzz” or “splash”?|Onomatopoeia|Alliteration|Metaphor|Rhyme|It sounds like the thing it names.
Words|Which punctuation mark shows something belongs to someone?|Apostrophe|Comma|Colon|Hyphen|It also marks missing letters.
Words|What is a palindrome?|A word the same backwards|A rhyming slang|A mix of two words|A very long word|“Level” and “kayak” are two.
Words|From which language does “kindergarten” come?|German|Dutch|Swedish|French|It means children’s garden.
Books|Who created Miss Marple?|Agatha Christie|Dorothy L. Sayers|P. D. James|Ruth Rendell|She lives in St Mary Mead.
Books|What is the name of Harry Potter’s owl?|Hedwig|Errol|Pigwidgeon|Crookshanks|She is a snowy owl.
Books|How many Little Pigs were there?|3|2|4|7|Only the brick house stood up to the wolf.
Books|Which Shakespeare play has Juliet in it?|Romeo and Juliet|Hamlet|Othello|Macbeth|The famous balcony scene is in Act 2.
Books|Who wrote The Gruffalo?|Julia Donaldson|Jacqueline Wilson|Roald Dahl|Judith Kerr|Axel Scheffler drew the pictures.
Art|Which three colours are the primary colours of paint?|Red, yellow, blue|Red, green, blue|Orange, green, purple|Black, white, grey|Screens use red, green and blue light instead.
Art|What is a picture of a bowl of fruit called?|A still life|A landscape|A portrait|A mural|In French it is “dead nature”.
Art|In which city is the Louvre?|Paris|Rome|Madrid|London|It was once a royal palace.
Art|Which street artist hid a shredder in a frame?|Banksy|Keith Haring|Shepard Fairey|Invader|The picture shredded itself just after it was sold in 2018.
Numbers|What is 20% of 50?|10|20|5|25|One fifth of 50.
Numbers|How many seconds are in an hour?|3,600|360|6,000|1,800|Sixty lots of sixty.
Numbers|What is the square root of 144?|12|11|14|72|Twelve twelves are 144.
General|Which finger is next to your thumb?|Index finger|Ring finger|Middle finger|Little finger|It is also called the forefinger.
General|What is the 13th star sign some stargazers add?|Ophiuchus|Orion|Cygnus|Draco|The Sun passes through it in December.
General|What are the two colours on a chess board called?|Black and white|Red and black|Blue and white|Gold and silver|They may be any light and dark colours.
General|Which gemstone is green?|Emerald|Ruby|Sapphire|Topaz|It is the birthstone for May.
General|What is the traditional gift for a first wedding anniversary?|Paper|Cotton|Wood|Tin|Wood is for the fifth.`],
    [2, `Food|Which part of the plant is a caper?|A flower bud|A seed|A root|A leaf|Left to open, it would be a white flower.
Food|What is the main ingredient of baba ganoush?|Aubergine|Courgette|Chickpeas|Peppers|The aubergine is charred for a smoky taste.
Food|Which fish is a kipper made from?|Herring|Mackerel|Haddock|Trout|It is split, salted and cold-smoked.
Food|What is umami often called?|The fifth taste|The first taste|A Japanese knife|A kind of rice|A Japanese chemist named it in 1908.
Food|Which spice is the most expensive by weight?|Saffron|Vanilla|Cardamom|Cinnamon|It takes about 150 flowers to make a gram.
Food|What is couscous made from?|Wheat|Rice|Maize|Quinoa|It is tiny balls of semolina, not a grain itself.
Food|Which French word describes food cooked slowly in its own fat?|Confit|Flambé|Julienne|Sauté|It was a way of keeping meat before fridges.
Food|What gives Worcestershire sauce its fishy kick?|Anchovies|Oysters|Prawns|Cod|They ferment in vinegar for many months.
Food|Which country eats the most chocolate per person, by most counts?|Switzerland|Belgium|USA|France|The Swiss average is around 10 kg a year.
Food|What is a Granny Smith?|An apple|A biscuit|A pear|A potato|Maria Ann Smith found it in Australia in 1868.
Geography|Which is the longest mountain range on land?|Andes|Rockies|Himalayas|Urals|It runs about 7,000 km down South America.
Geography|Which US state is the smallest?|Rhode Island|Delaware|Connecticut|Hawaii|Alaska is over 400 times bigger.
Geography|Which sea is the saltiest of these?|Red Sea|Baltic Sea|Black Sea|North Sea|Hot sun and few rivers make it salty.
Geography|Which country was once called Siam?|Thailand|Myanmar|Vietnam|Cambodia|It changed its name in 1939.
Geography|Which country was formerly Ceylon?|Sri Lanka|Maldives|Myanmar|Bangladesh|The old name lives on in tea.
Geography|Which city was once called Saigon?|Ho Chi Minh City|Hanoi|Phnom Penh|Vientiane|It was renamed in 1976.
Geography|How many countries border Germany?|9|7|6|11|Denmark is the only one to the north.
Geography|Which river flows through Vienna, Bratislava, Budapest and Belgrade?|Danube|Rhine|Elbe|Vistula|No other river passes four capitals.
Geography|What is the largest country with no coast?|Kazakhstan|Mongolia|Chad|Bolivia|It does have a shore on the Caspian, which is a lake.
Geography|Which two countries share the island of Hispaniola?|Haiti and Dominican Republic|Cuba and Jamaica|Trinidad and Tobago|St Kitts and Nevis|Columbus landed there in 1492.
Geography|Which strait separates Alaska from Russia?|Bering Strait|Cook Strait|Hudson Strait|Bass Strait|In the middle, two islands are only 4 km apart.
Geography|Which desert covers much of Botswana?|Kalahari|Namib|Sahara|Gobi|Meerkats are among its best-known residents.
Film|How many Oscars did Titanic win?|11|9|7|14|It shares the record with Ben-Hur and The Return of the King.
Film|Which film features the bar Rick’s Café?|Casablanca|Gilda|The Big Sleep|Notorious|Nobody says “Play it again, Sam” in it.
Film|Who played Ellen Ripley?|Sigourney Weaver|Linda Hamilton|Jamie Lee Curtis|Carrie Fisher|Ripley was written so a man or a woman could play it.
Film|Which film is told backwards by a man with no short-term memory?|Memento|Inception|Primer|Shutter Island|He uses tattoos and photos as notes.
Film|What was the first feature film made entirely by computer animation?|Toy Story|Shrek|Tron|A Bug’s Life|It opened in 1995.
Film|Which actor voiced Darth Vader?|James Earl Jones|David Prowse|Alec Guinness|Peter Cushing|David Prowse wore the suit.
Film|Which silent star played the Little Tramp?|Charlie Chaplin|Buster Keaton|Harold Lloyd|Stan Laurel|The bowler hat and cane first appeared in 1914.
Film|In which city is In Bruges set?|Bruges|Brussels|Ghent|Antwerp|The clue is in the title. The belfry has 366 steps.
Television|Which drama follows the Dutton family’s ranch?|Yellowstone|Ozark|Bonanza|Dallas|Kevin Costner played the father.
Television|What is the name of the coffee shop in Friends?|Central Perk|Café Nervosa|MacLaren’s|Monk’s|Café Nervosa is in Frasier.
Television|Which detective’s dog was simply called Dog?|Columbo|Kojak|Morse|Poirot|He was a basset hound.
Television|Which city is Frasier set in?|Seattle|Boston|Chicago|Portland|Frasier Crane had moved there from Boston.
Television|Which spin-off follows the lawyer from Breaking Bad?|Better Call Saul|El Camino|The Practice|Suits|His real name is Jimmy McGill.
Television|Which comedy is set on the fictional Craggy Island?|Father Ted|Derry Girls|Ballykissangel|The Young Offenders|Dermot Morgan played Ted.
Music|Which note lasts twice as long as a crotchet?|Minim|Quaver|Semiquaver|Breve|In the USA it is a half note.
Music|Which instrument is Yo-Yo Ma famous for?|Cello|Violin|Piano|Flute|He played for President Kennedy at the age of seven.
Music|Which was the first UK number one for The Beatles on every chart?|From Me to You|Love Me Do|Help!|Yesterday|Please Please Me stopped at number two on one chart.
Music|What is the highest female singing voice?|Soprano|Alto|Tenor|Mezzo|Mezzo-soprano comes just below.
Music|Which city is the birthplace of Motown?|Detroit|Memphis|Nashville|Chicago|The name is short for motor town.
Music|Which opera has the Toreador Song?|Carmen|Aida|Tosca|Rigoletto|It is set in Seville.
Music|Which band had a drummer called Keith Moon?|The Who|The Kinks|Cream|The Doors|He joined in 1964.
Music|Which film’s soundtrack brought the Bee Gees Stayin’ Alive?|Saturday Night Fever|Grease|Footloose|Flashdance|Its beat is the right speed for CPR.
History|Which king sealed Magna Carta?|John|Henry II|Richard I|Edward I|It was sealed at Runnymede in 1215.
History|Who was the last Tudor monarch?|Elizabeth I|Mary I|Edward VI|Henry VIII|James I, a Stuart, came next.
History|Which battle ended Napoleon’s rule for good?|Waterloo|Trafalgar|Austerlitz|Leipzig|The battlefield is in Belgium.
History|What was the name of the plan to rebuild Europe after 1945?|Marshall Plan|Dawes Plan|Schlieffen Plan|Truman Plan|It was named after a US Secretary of State.
History|Which ancient city had the Hanging Gardens?|Babylon|Nineveh|Athens|Memphis|Nobody has ever found firm proof of them.
History|Who crossed the Alps with elephants?|Hannibal|Julius Caesar|Attila|Alexander|He was marching from Spain to Italy in 218 BC.
History|Which country did Simón Bolívar give his name to?|Bolivia|Colombia|Ecuador|Peru|He helped free much of South America.
History|What did the 1920s ban in the USA under Prohibition?|Alcohol|Gambling|Tobacco|Jazz|It lasted from 1920 to 1933.
History|Which warship was raised from the Solent in 1982?|Mary Rose|Victory|Warrior|Royal George|Henry VIII watched her sink in 1545.
History|Who was the first woman to fly solo across the Atlantic?|Amelia Earhart|Amy Johnson|Bessie Coleman|Jean Batten|She landed in a field in Northern Ireland in 1932.
Science|What is the pH of pure water?|7|0|5|10|Lower numbers are acids, higher ones alkalis.
Science|Which part of the brain controls balance?|Cerebellum|Hippocampus|Amygdala|Cortex|The name means little brain.
Science|What is the study of matter at very low temperatures called?|Cryogenics|Thermodynamics|Acoustics|Optics|Liquid nitrogen boils at −196°C.
Science|What makes leaves green?|Chlorophyll|Melanin|Carotene|Keratin|When it fades in autumn the other colours show.
Science|How many chambers does a human heart have?|4|2|3|6|Two atria and two ventricles.
Science|Which gas has the chemical formula O₃?|Ozone|Oxygen|Oxide|Peroxide|High in the sky it blocks harmful sunlight.
Science|What is the unit of force?|Newton|Joule|Pascal|Watt|An apple weighs about one.
Science|What type of rock is marble?|Metamorphic|Igneous|Sedimentary|Volcanic|It is limestone changed by heat and pressure.
Nature|Which bird travels furthest each year?|Arctic tern|Swallow|Albatross|Swift|It flies between the Arctic and Antarctic.
Nature|What is the largest living lizard?|Komodo dragon|Iguana|Monitor of the Nile|Gila monster|It can grow to three metres long.
Nature|What are a rhino’s horns made of?|Keratin|Bone|Ivory|Enamel|It is the same stuff as your fingernails.
Nature|How many stomach compartments does a cow have?|4|2|3|1|The biggest is called the rumen.
Nature|Which plant catches flies with snapping leaves?|Venus flytrap|Sundew|Pitcher plant|Nettle|It grows wild only in the Carolinas.
Nature|What is the only mammal that can truly fly?|Bat|Flying squirrel|Sugar glider|Colugo|The others only glide.
Nature|Which fish swims upright and has a father that gives birth?|Seahorse|Pipefish|Salmon|Eel|The male carries the eggs in a pouch.
Nature|What is the world’s largest rainforest?|Amazon|Congo|Daintree|Borneo|About 60% of it is in Brazil.
Space|What was the first artificial satellite?|Sputnik 1|Explorer 1|Vostok 1|Telstar|It went beep over the world in 1957.
Space|Who was the first human in space?|Yuri Gagarin|Alan Shepard|John Glenn|Neil Armstrong|His flight on 12 April 1961 took 108 minutes.
Space|What is the biggest volcano in the Solar System?|Olympus Mons|Mauna Loa|Etna|Maat Mons|It rises about 22 km above the plains of Mars.
Space|What do we call the path of one object around another?|Orbit|Axis|Eclipse|Equinox|The space station does 16 of them a day.
Space|What is the Moon between when there is a solar eclipse?|Sun and Earth|Earth and Mars|Sun and Venus|Earth and stars|It just fits over the Sun’s face.
Sport|How many players are in a rugby league team?|13|15|11|12|Rugby union has 15.
Sport|In which sport is there a “Fosbury flop”?|High jump|Diving|Gymnastics|Pole vault|Dick Fosbury won gold with it in 1968.
Sport|How many dimples does a typical golf ball have, roughly?|About 300 to 400|About 50|About 100|About 1,000|They help it to fly almost twice as far.
Sport|Which horse race has a jump called Becher’s Brook?|Grand National|The Derby|Cheltenham Gold Cup|Royal Ascot|It is run at Aintree.
Sport|Which country do the All Blacks play for?|New Zealand|Australia|South Africa|Fiji|They perform a haka before matches.
Technology|How many bytes are there in a kibibyte?|1,024|1,000|512|2,048|It is two to the power of ten.
Technology|What does LED stand for?|Light-emitting diode|Low-energy display|Laser edge device|Light energy dot|The blue one won a Nobel Prize in 2014.
Technology|What was the first product with a scanned barcode?|Chewing gum|Milk|Soup|Toothpaste|It was sold in Ohio in 1974.
Technology|What does PDF stand for?|Portable document format|Printed data file|Public domain file|Page design form|Adobe launched it in 1993.
Technology|Which video site’s first upload was called Me at the zoo?|YouTube|Vimeo|TikTok|Twitch|It is 19 seconds long and shows elephants.
Technology|What animal is the Linux mascot?|Penguin|Fox|Whale|Elephant|He is called Tux.
Words|What is a word formed by blending two others, like brunch?|Portmanteau|Palindrome|Oxymoron|Acronym|Lewis Carroll gave it that meaning.
Words|What is “deafening silence” an example of?|Oxymoron|Simile|Onomatopoeia|Hyperbole|Oxymoron itself means sharp-dull.
Words|Which language gave us “shampoo” and “pyjamas”?|Hindi|Arabic|Turkish|Malay|Shampoo first meant to massage.
Words|What is a sentence that uses every letter called?|Pangram|Anagram|Epigram|Monogram|“The quick brown fox…” is the famous one.
Words|What do the letters “e.g.” stand for in Latin?|Exempli gratia|Ergo grandis|Et ceterum|Exit grade|It means for the sake of an example.
Words|Which language has the most native speakers?|Mandarin Chinese|English|Spanish|Hindi|Spanish comes second.
Books|In which book does Big Brother watch you?|Nineteen Eighty-Four|Brave New World|Fahrenheit 451|The Trial|George Orwell finished it on the island of Jura.
Books|Who is the captain in Moby-Dick?|Ahab|Nemo|Hook|Flint|The whale has taken his leg.
Books|Which Dickens novel features Miss Havisham?|Great Expectations|Bleak House|Oliver Twist|Hard Times|She still wears her wedding dress.
Books|What is the first book of the Bible?|Genesis|Exodus|Matthew|Leviticus|The name means origin.
Books|At what temperature does paper burn, says Ray Bradbury’s title?|Fahrenheit 451|Fahrenheit 212|Fahrenheit 911|Fahrenheit 100|Firemen in the story burn books.
Books|How many lines does a sonnet have?|14|10|12|16|Shakespeare wrote 154 of them.
Art|What does “chiaroscuro” describe?|Strong light and dark|Painting outdoors|Tiny dots|Gold leaf|It is Italian for light-dark.
Art|Which artist is known for mobiles that hang and move?|Alexander Calder|Henry Moore|Barbara Hepworth|Donald Judd|Marcel Duchamp gave them their name.
Art|Which Mexican artist painted many self-portraits with flowers?|Frida Kahlo|Diego Rivera|Georgia O’Keeffe|Tamara de Lempicka|A third of her works are self-portraits.
Art|Which Japanese artist made The Great Wave?|Hokusai|Hiroshige|Utamaro|Kusama|Mount Fuji is tiny in the background.
Art|What is made by pressing small tiles into cement?|A mosaic|A fresco|A tapestry|A relief|The small pieces are called tesserae.
Art|Which city has the Guggenheim with a titanium skin?|Bilbao|Barcelona|Venice|Berlin|Frank Gehry designed it.
Numbers|What is 2 to the power of 10?|1,024|512|2,048|1,000|That is why a kilobyte is not always 1,000.
Numbers|What is the name for the top number in a fraction?|Numerator|Denominator|Quotient|Divisor|The bottom one is the denominator.
Numbers|What is one eighth as a percentage?|12.5%|8%|18%|15%|Half of a quarter.
Numbers|How many vertices does a triangular prism have?|6|5|8|9|There are three at each end.
Numbers|What is 13 squared?|169|139|156|196|196 is 14 squared.
Numbers|What is the Roman numeral for 90?|XC|LXXXX|IC|CX|Ten before a hundred.
General|What does a sommelier look after?|Wine|Horses|Books|Clocks|It comes from an old word for a pack-animal driver.
General|Which country drives on the left?|Japan|Germany|Brazil|China|About a third of the world’s people live in left-driving countries.
General|What is the highest rank in the British Army?|Field Marshal|General|Brigadier|Colonel|The rank is now mostly an honour.
General|What are the wooden strips across a railway track called in Britain?|Sleepers|Rails|Points|Ties only|Americans call them ties.
General|What does the “D” in D-Day stand for?|Day|Defence|Deliverance|Departure|It simply marks the day an operation starts.`],
    [3, `Food|What is the bitter compound in tonic water?|Quinine|Caffeine|Tannin|Capsaicin|It glows blue under ultraviolet light.
Food|Which cheese is made in the caves of Combalou?|Roquefort|Gorgonzola|Comté|Reblochon|It is made from sheep’s milk.
Food|What are the tiny eggs called tobiko from?|Flying fish|Salmon|Sturgeon|Smelt|Smelt eggs are called masago.
Food|What is the name of the scale of chilli heat?|Scoville|Mohs|Brix|Kelvin|Brix measures sugar.
Food|What is bresaola?|Air-dried beef|Smoked ham|Pickled fish|Blue cheese|It comes from the Valtellina valley in Italy.
Food|Which fruit is a cross of a pomelo and a mandarin?|Orange|Lemon|Lime|Grapefruit|Grapefruit is a pomelo crossed with an orange.
Geography|Which is the only country named after a woman, by most accounts?|Saint Lucia|Dominica|Grenada|Barbados|It is named after Saint Lucy of Syracuse.
Geography|Which country has a flag with a Kalashnikov-style rifle on it?|Mozambique|Angola|Zimbabwe|Eswatini|There is also a hoe and a book.
Geography|Which African country has Spanish as an official language?|Equatorial Guinea|Gabon|Angola|Djibouti|Malabo was its capital city for decades.
Geography|What is the lowest point on land?|Dead Sea shore|Death Valley|Lake Assal|Turpan basin|It is more than 430 m below sea level.
Geography|Which river forms part of the border between the USA and Mexico?|Rio Grande|Mississippi|Pecos|Red River|Mexico calls it the Río Bravo.
Geography|Which country completely surrounds San Marino?|Italy|France|Austria|Switzerland|San Marino claims to date from AD 301.
Geography|What is the capital of the Falkland Islands?|Stanley|Port Howard|Hamilton|Jamestown|Jamestown is on St Helena.
Geography|Which sea has shrunk to about a tenth of its size?|Aral Sea|Caspian Sea|Black Sea|Sea of Galilee|Its rivers were used to water cotton fields.
Geography|What is the world’s largest island that is not a continent?|Greenland|New Guinea|Borneo|Madagascar|About 80% of it lies under ice.
Geography|Which country has 11 official written languages plus sign language?|South Africa|India|Switzerland|Singapore|Sign language became the twelfth in 2023.
Film|Which film won the first Best Picture Oscar?|Wings|Sunrise|The Jazz Singer|Metropolis|The ceremony in 1929 lasted about 15 minutes.
Film|Who has won the most acting Oscars?|Katharine Hepburn|Meryl Streep|Jack Nicholson|Ingrid Bergman|She won four, all for leading roles.
Film|What was Alfred Hitchcock’s first film in colour?|Rope|Vertigo|Rear Window|Psycho|It seems to be shot in one long take.
Film|Which film features the droogs?|A Clockwork Orange|The Warriors|Quadrophenia|Trainspotting|They drink at the Korova Milk Bar.
Film|Which country is the director Ingmar Bergman from?|Sweden|Denmark|Norway|Germany|Death plays chess in his Seventh Seal.
Film|In Blade Runner, what are the human-like robots called?|Replicants|Androids|Synths|Cylons|A test of feelings tells them apart.
Television|Which long-running BBC children’s drama was set in a school of the same name?|Grange Hill|Byker Grove|Hollyoaks|Press Gang|It began in 1978.
Television|Which number was The Prisoner?|Number Six|Number Two|Number One|Number Nine|It was filmed in Portmeirion, Wales.
Television|Who founded the town of Springfield in The Simpsons?|Jebediah Springfield|Hiram Burns|Cletus Spuckler|Abraham Simpson|His statue lost its head in an early episode.
Television|In which city is the hospital drama ER set?|Chicago|Boston|Seattle|New York|The hospital is County General.
Music|Which composer wrote 4′33″, played in silence?|John Cage|Philip Glass|Steve Reich|Erik Satie|The music is whatever the room sounds like.
Music|What is the lowest male voice called?|Bass|Baritone|Tenor|Countertenor|A basso profundo goes lower still.
Music|Which instrument does a luthier make?|Stringed instruments|Drums|Bells|Organs|The word comes from the lute.
Music|Which key has no sharps or flats besides C major?|A minor|G major|D minor|F major|It is C major’s relative minor.
Music|Which singer was known as the Little Sparrow?|Édith Piaf|Nina Simone|Ella Fitzgerald|Maria Callas|Piaf is Paris slang for sparrow.
Music|Who wrote the words of the opera Don Giovanni?|Lorenzo Da Ponte|Mozart|Emanuel Schikaneder|Arrigo Boito|He later taught Italian in New York.
History|Which emperor had a horse he was said to want as consul?|Caligula|Nero|Commodus|Tiberius|The horse was called Incitatus.
History|Who was the first Tudor king?|Henry VII|Henry VIII|Richard III|Edward IV|He won his crown at Bosworth in 1485.
History|Which war had the Battle of Balaclava?|Crimean War|Boer War|Peninsular War|Seven Years’ War|The Charge of the Light Brigade was there in 1854.
History|Which pharaoh’s wife was Nefertiti?|Akhenaten|Tutankhamun|Ramesses II|Khufu|He tried to make Egypt worship one god.
History|Which Scottish king had seen a spider try and try again, in legend?|Robert the Bruce|William Wallace|Macbeth|David II|He won at Bannockburn in 1314.
History|What was the first capital of the United States under the Constitution?|New York|Philadelphia|Boston|Washington|George Washington was sworn in there.
History|Who assassinated Archduke Franz Ferdinand?|Gavrilo Princip|Lee Harvey Oswald|Leon Czolgosz|John Wilkes Booth|He was 19 years old.
History|Which city did the Mongols sack in 1258?|Baghdad|Damascus|Cairo|Constantinople|It ended the Abbasid Caliphate there.
History|Which people built the city of Tenochtitlan?|Aztecs|Maya|Inca|Olmec|Mexico City stands on top of it.
History|Which treaty split the New World between Spain and Portugal?|Tordesillas|Utrecht|Versailles|Verdun|That is why Brazil speaks Portuguese.
Science|What is the heaviest naturally common element used as nuclear fuel?|Uranium|Lead|Radium|Gold|It is named after the planet Uranus.
Science|How many bones are there in an adult human body?|206|196|216|300|Over half are in the hands and feet.
Science|What is absolute zero in Celsius?|−273.15°C|−100°C|−459°C|−196°C|Nothing can be colder.
Science|Which organ makes bile?|Liver|Gall bladder|Pancreas|Kidney|The gall bladder only stores it.
Science|What is the main gas in the bubbles of boiling water?|Water vapour|Oxygen|Hydrogen|Carbon dioxide|It is steam, not air.
Science|What do you call a substance that speeds up a reaction without being used up?|Catalyst|Solvent|Isotope|Buffer|Cars use one to clean their exhaust.
Science|What are atoms of one element with different numbers of neutrons?|Isotopes|Ions|Isomers|Alloys|Carbon-14 is used to date old things.
Science|Which law says pressure and volume are inversely related?|Boyle’s law|Hooke’s law|Ohm’s law|Charles’s law|Squeeze a gas to half the size and its pressure doubles.
Science|What does an anemometer measure?|Wind speed|Humidity|Rainfall|Depth|Its little cups spin in the wind.
Science|Which type of electromagnetic wave has the shortest wavelength?|Gamma rays|X-rays|Radio waves|Ultraviolet|Radio waves are the longest.
Science|What is the pigment that colours human skin and hair?|Melanin|Keratin|Haemoglobin|Collagen|Freckles are little patches of it.
Science|What is the second most common element in the universe?|Helium|Oxygen|Carbon|Hydrogen|It was found in the Sun before it was found on Earth.
Nature|What is the largest bird of prey by weight, on average?|Andean condor|Golden eagle|Osprey|Harpy eagle|It can weigh 15 kg.
Nature|What is a female fox called?|Vixen|Sow|Jill|Doe|The male is a dog fox.
Nature|Which mammal has a duck-like bill and a venomous spur?|Platypus|Echidna|Beaver|Tapir|Scientists first thought it was a hoax.
Nature|How long does a mayfly usually live as an adult?|About a day|About a month|About a year|About a week and a half|It does not even have a working mouth.
Nature|What is the tallest kind of tree?|Coast redwood|Giant sequoia|Douglas fir|Eucalyptus|The tallest is about 116 m high.
Nature|What are baby sharks called?|Pups|Fry|Calves|Kits|Some kinds eat their brothers and sisters before birth.
Nature|Which bird’s eye is bigger than its brain?|Ostrich|Eagle|Owl|Penguin|It is about 5 cm across.
Nature|What colour is an octopus’s blood?|Blue|Red|Green|Clear|It uses copper instead of iron.
Nature|What does a detritivore eat?|Dead plants and animals|Living insects|Only fruit|Only blood|Earthworms and woodlice do this useful job.
Nature|Which insect carries malaria?|Mosquito|Tsetse fly|Flea|Tick|Only the females bite.
Space|What is the name of the largest known dwarf planet by mass?|Eris|Pluto|Ceres|Makemake|Pluto is very slightly wider.
Space|Which spacecraft was first to leave the Sun’s bubble, in 2012?|Voyager 1|Voyager 2|Pioneer 10|New Horizons|It carries a golden record of sounds from Earth.
Space|Which planet takes longer to spin once than to go round the Sun?|Venus|Saturn|Mars|Neptune|It also spins backwards.
Space|What is the boundary around a black hole called?|Event horizon|Corona|Photosphere|Kuiper belt|Not even light gets out from inside it.
Space|Between which two planets is the main asteroid belt?|Mars and Jupiter|Earth and Mars|Jupiter and Saturn|Venus and Earth|All of it together weighs less than our Moon.
Sport|Badminton is named after a grand house in which country?|England|India|Denmark|China|It grew from a game played in Pune, India.
Sport|How many Olympic gold medals did Michael Phelps win?|23|18|21|28|He won 28 medals of all colours.
Sport|Who was the first footballer to win five Ballon d’Or awards?|Lionel Messi|Cristiano Ronaldo|Michel Platini|Johan Cruyff|He won his fifth in January 2016.
Sport|Which sport did Alan Shepard play on the Moon?|Golf|Football|Bowls|Cricket|He hit two balls in 1971.
Sport|In which year was the first modern Olympics?|1896|1900|1888|1912|It was held in Athens.
Sport|What is a perfect score in ten-pin bowling?|300|200|250|500|It takes 12 strikes in a row.
Sport|How wide is a football goal?|7.32 metres|6 metres|8.5 metres|10 metres|It is eight yards wide and eight feet high.
Technology|Which early electronic computer broke codes at Bletchley Park?|Colossus|ENIAC|Manchester Baby|Enigma|Tommy Flowers designed it to break Lorenz messages.
Technology|Which country does Skype’s first software team come from?|Estonia|Sweden|Finland|Israel|It was launched in 2003.
Technology|What does “bug” famously refer to in Grace Hopper’s logbook?|A moth|A spider|A beetle|A wasp|It was taped into the book in 1947.
Technology|What does the “S” in HTTPS stand for?|Secure|Standard|Server|System|It means the page is sent in code.
Technology|Which programming language is named after a comedy group?|Python|Java|Ruby|Perl|Guido van Rossum was a Monty Python fan.
Technology|What was Google’s search engine first called?|BackRub|Googol|PageFinder|AltaVista|It looked at a page’s back links.
Words|What is the term for a word that is its own opposite, like “cleave”?|Contronym|Antonym|Homophone|Heteronym|“Sanction” is another.
Words|What is the & sign called?|Ampersand|Octothorpe|Tilde|Obelus|It began as “et”, the Latin for and.
Words|What is an octothorpe better known as?|The hash sign|The at sign|A semicolon|An asterisk|Telephone engineers gave it the odd name.
Words|Which language family does Finnish belong to?|Uralic|Germanic|Slavic|Romance|Its relatives are Estonian and, more distantly, Hungarian.
Words|What does the Latin “carpe diem” mean?|Seize the day|Time flies|I came, I saw|Buyer beware|It is from a poem by Horace.
Books|Who wrote Things Fall Apart?|Chinua Achebe|Wole Soyinka|Ben Okri|Ngũgĩ wa Thiong’o|The title comes from a poem by W. B. Yeats.
Books|What is Captain Nemo’s submarine called?|Nautilus|Pequod|Hispaniola|Argo|Nemo is Latin for nobody.
Books|Which poet wrote The Waste Land?|T. S. Eliot|Ezra Pound|W. H. Auden|Philip Larkin|His cat poems became a musical.
Books|In Dante’s Inferno, how many circles does hell have?|9|7|6|13|The last one is frozen.
Books|Which novel begins “Call me Ishmael”?|Moby-Dick|Treasure Island|Robinson Crusoe|Kidnapped|Ishmael is the only one to survive.
Books|Which prize did Wole Soyinka win in 1986?|Nobel Prize in Literature|Booker Prize|Pulitzer Prize|Costa Book Award|He was the first African winner.
Art|Which art movement did André Breton write a manifesto for?|Surrealism|Dada|Futurism|Fauvism|It was published in 1924.
Art|Which artist signed a urinal “R. Mutt”?|Marcel Duchamp|Man Ray|Max Ernst|Piet Mondrian|He called it Fountain.
Art|Who designed the glass pyramid at the Louvre?|I. M. Pei|Norman Foster|Le Corbusier|Zaha Hadid|It opened in 1989.
Art|What is the painting technique of thick, textured paint?|Impasto|Glazing|Sfumato|Wash|Van Gogh loved it.
Art|Which Spanish artist painted The Third of May 1808?|Goya|Velázquez|El Greco|Zurbarán|It shows a firing squad in Madrid.
Art|Which architect designed the Sagrada Família?|Antoni Gaudí|Gio Ponti|Oscar Niemeyer|Santiago Calatrava|Building began in 1882.
Numbers|What is the sum of the angles in a hexagon?|720°|540°|600°|360°|It splits into four triangles.
Numbers|What is the next prime after 31?|37|33|35|41|33 is 3 times 11 and 35 is 5 times 7.
Numbers|What is 17 times 6?|102|96|112|108|Ten sixes and seven sixes: 60 and 42.
Numbers|What is the third digit of pi after the decimal point?|1|4|5|9|Pi begins 3.14159.
Numbers|What is a number like 153, equal to the sum of its digits cubed, called?|Narcissistic|Perfect|Prime|Triangular|1 + 125 + 27 = 153.
Numbers|How many different ways can you arrange the letters A, B, C and D?|24|16|12|4|Four times three times two.
Numbers|What is 0.375 as a fraction?|3/8|3/5|2/7|5/16|Three lots of 0.125.
General|What is the Beaufort scale used for?|Wind|Earthquakes|Hardness|Noise|Force 12 is a hurricane.
General|Which Roman road ran from Exeter to Lincoln?|Fosse Way|Watling Street|Ermine Street|Icknield Way|It is remarkably straight.
General|What is the collective name for the study of handwriting to judge character?|Graphology|Calligraphy|Cryptology|Etymology|Scientists doubt that it works.
General|In heraldry, what colour is “gules”?|Red|Blue|Green|Black|Azure is blue and sable is black.
General|What is the smallest unit of time named here?|Nanosecond|Microsecond|Millisecond|Centisecond|Light travels about 30 cm in one.
General|How many squares are there on a chess board, counting every size?|204|64|128|256|There are 64 small ones, 49 of the next size, and so on.`],
  ];

  const fill = (text, subject, answer) => {
    const line = text.replace("#", subject).replace("@", answer).replace(/,([?.])$/, "$1");
    return line[0].toUpperCase() + line.slice(1);
  };
  const made = tables.flatMap(([category, ask, say, text], kind) => {
    const rows = text.split("\n").map(row => row.split("|"));
    const answers = [...new Set(rows.map(row => row[1]))];
    return rows.map(([subject, answer, level, fact]) => {
      const at = answers.indexOf(answer), n = answers.length, near = [1, -1, 2].map(step => answers[(at + step + n) % n]);
      return { level:+level, kind:"t" + kind, line:[category, fill(ask, subject, answer), answer, ...near].join("|"), fact:fact || fill(say, subject, answer) };
    });
  });
  const own = written.flatMap(([level, text]) => text.split("\n").map(row => {
    const parts = row.split("|");
    return { level, line:parts.slice(0, 6).join("|"), fact:parts[6] };
  }));
  TriviaExtra.questions.push(...made, ...own);
})();
