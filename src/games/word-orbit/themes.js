// Themed word packs for Codewords. Each has its own words, colours and little pictures on the cards.
// Movies, Celebrities, Places and the like are real names that people know, so a card may hold several words.
// `cloth` and `mat` colour the table, `strip` and `ink` the top of each card, and `icons` are scattered over it.
globalThis.CodewordsThemes = (() => {
  const list = text => text.split("|").map(word => word.trim());
  const themes = {
    classic:{ name:"Classic", icon:"🕵️", about:"Everyday words with more than one meaning.", cloth:"#10272e", mat:["#1c3f46","#0d1f25"], strip:"#e6d6b5", ink:"#6c5737", icons:["🔍","🗝️","✉️"] },
    movies:{ name:"Movies", icon:"🎬", about:"Blockbusters, cartoons and cult hits.", cloth:"#2a0f16", mat:["#5a1a28","#260b12"], strip:"#23202b", ink:"#ffd66b", icons:["🎬","🍿","🎟️"], words:list(`
      Titanic|Star Wars|Jaws|Frozen|Avatar|Shrek|The Lion King|Toy Story|Finding Nemo|Jurassic Park|Home Alone|Rocky|Grease|The Matrix|Gladiator|Inception|Barbie|Top Gun|Ghostbusters|Back to the Future|
      Indiana Jones|Harry Potter|James Bond|King Kong|Godzilla|Alien|Psycho|Cinderella|Aladdin|Moana|Encanto|Up|Cars|Coco|Mean Girls|Elf|Paddington|Mary Poppins|The Wizard of Oz|Batman|Superman|Spider-Man|
      Black Panther|The Avengers|Iron Man|The Hunger Games|Twilight|Dirty Dancing|Pretty Woman|Love Actually|Notting Hill|Mamma Mia|La La Land|Wicked|Kung Fu Panda|Madagascar|Ice Age|Despicable Me|Men in Black|
      Mission Impossible|Forrest Gump|The Terminator|Bambi|Dumbo|Beetlejuice|Gremlins|E.T.|The Goonies|The Karate Kid|Chicken Run|Ratatouille|Monsters, Inc.|The Incredibles|Jumanji|The Mask|School of Rock|Sister Act|Oppenheimer|Dune|Mulan|
      Casablanca|Gone with the Wind|Jurassic World|The Lord of the Rings|The Hobbit|Shaun of the Dead|Hot Fuzz|The Full Monty|Billy Elliot|Trainspotting|Bridget Jones|Nanny McPhee|Wallace and Gromit|The Italian Job|Zootopia|Inside Out|Lilo & Stitch|Tangled|Beauty and the Beast|The Little Mermaid|
      Peter Pan|Pinocchio|Lady and the Tramp|The Jungle Book|The Aristocats|Winnie the Pooh|Wall-E|Brave|Minions|Sing|Trolls|The Lego Movie|The Polar Express|The Grinch|Die Hard|Gravity|Interstellar|The Martian|Apollo 13|Cast Away|
      Jerry Maguire|Ghost|Footloose|Flashdance|Hairspray|Chicago|Cats|Annie|Oliver!|Matilda|Willy Wonka|The Sound of Music|Singin’ in the Rain|West Side Story|Some Like It Hot|Vertigo|The Birds|The Godfather|Pulp Fiction|Fight Club|
      The Shining|Carrie|Scream|Deadpool|Wonder Woman|Aquaman|Joker|Thor|Captain America|Ant-Man|Transformers|Fast and Furious|Mad Max|Blade Runner|Independence Day|Armageddon|Zoolander|Legally Blonde|Clueless|High School Musical|
      The Parent Trap|Mrs. Doubtfire|Big|Hook|Babe|Free Willy|Happy Feet|Rio|Bolt|Puss in Boots|Night at the Museum|Paddington 2|Cool Runnings|Bend It Like Beckham|Chariots of Fire|The Greatest Showman|Rocketman|
      Saving Private Ryan|Braveheart|Goodfellas|Groundhog Day|The Truman Show|Austin Powers|Johnny English|Kill Bill|The Princess Bride|The NeverEnding Story|Labyrinth|Edward Scissorhands|Charlie’s Angels|Ocean’s Eleven|The Da Vinci Code|Slumdog Millionaire|The King’s Speech|
      About a Boy|The Holiday|The Notebook|Miss Congeniality|Freaky Friday|The Princess Diaries|Enchanted|Maleficent|Cruella|Hercules|Tarzan|Pocahontas|Robin Hood|Dr. Dolittle|Stuart Little|Flubber|Hocus Pocus|
      Casper|The Addams Family|Scooby-Doo|Garfield|The Smurfs|Sonic the Hedgehog|Detective Pikachu|A Bug’s Life|Monsters University|Luca|Turning Red|Soul|Onward|Elemental|Wreck-It Ralph|
      Big Hero 6|Frozen 2|Shark Tale|Over the Hedge|Megamind|Rango|Hotel Transylvania|The Croods|The Boss Baby|The Iron Giant|Spirited Away|My Neighbour Totoro|Corpse Bride|Coraline|Flushed Away|Early Man|
      The Muppets|Bugsy Malone|The Railway Children|Kes|Zulu|The Great Escape|Lawrence of Arabia|Ben-Hur|Spartacus|Cleopatra|Citizen Kane|Rear Window|Breakfast at Tiffany’s|My Fair Lady|Taxi Driver|The Exorcist|
      Halloween|Dracula|Frankenstein|The Sixth Sense|Poltergeist|The Blues Brothers|Airplane!|Police Academy|Ace Ventura|Dumb and Dumber|Step Brothers|Anchorman|Bridesmaids|The Hangover|Borat|Paul Blart|Bruce Almighty|
      Liar Liar|Hitch|Bad Boys|Rush Hour|Lethal Weapon|Speed|Con Air|Face/Off|The Rock|Predator|RoboCop|Total Recall|The Fifth Element|Starship Troopers|Pacific Rim|War of the Worlds|Close Encounters|Cocoon|
      Short Circuit|Herbie|Days of Thunder|Le Mans|Million Dollar Baby|Creed|Space Jam|The Mighty Ducks|The Sandlot|Seabiscuit|War Horse|Dunkirk|1917|The Imitation Game|Philomena|Calendar Girls|Made in Dagenham|
      Kinky Boots|Yesterday|Bohemian Rhapsody|Elvis|Wonka|A Star Is Born|Moulin Rouge|Les Misérables|Evita|Little Shop of Horrors|Enola Holmes|Sherlock Holmes|Knives Out|Glass Onion|Doctor Strange|The Hulk|
      X-Men|Wolverine|Fantastic Four|Venom|Suicide Squad|Shazam|Catwoman|Tomb Raider|The Mummy|National Treasure|Divergent|The Maze Runner|The Golden Compass|Narnia|Percy Jackson|Eragon|Free Guy|
      Ready Player One|Tenet|Parasite|Everything Everywhere|
      Cabaret|Fame|Rent|Dreamgirls|Dear Evan Hansen|In the Heights|Jersey Boys|Across the Universe|Easter Parade|Top Hat|High Noon|True Grit|Shane|The Searchers|Django Unchained|Butch Cassidy|Young Guns|Blazing Saddles|
      The Producers|Young Frankenstein|Spaceballs|Galaxy Quest|Monty Python|Life of Brian|The Holy Grail|The Pink Panther|The Naked Gun|Hot Shots|Scary Movie|Wayne’s World|Bill and Ted|Ferris Bueller|The Breakfast Club|Sixteen Candles|Pretty in Pink|Stand by Me|
      Weird Science|Big Momma’s House|White Chicks|The Nutty Professor|Coming to America|Trading Places|Beverly Hills Cop|Twins|Kindergarten Cop|Junior|True Lies|Last Action Hero|Jingle All the Way|The Santa Clause|Miracle on 34th Street|It’s a Wonderful Life|The Snowman|Arthur Christmas|
      Nativity!|Scrooged|Krampus|Fantasia|Sleeping Beauty|Snow White|Robots|Home on the Range|The Black Cauldron|The Rescuers|Oliver & Company|The Sword in the Stone|The Fox and the Hound|Treasure Planet|Brother Bear|Chicken Little|Meet the Robinsons|Ron’s Gone Wrong|
      The Bad Guys|Migration|Smallfoot|Storks|Surf’s Up|Open Season|Bee Movie|Antz|The Prince of Egypt|Spirit|Sinbad|Shaun the Sheep|The Iron Lady|The Queen|Darkest Hour|Lincoln|Gandhi|Amadeus|
      Schindler’s List|Life Is Beautiful|The Pianist|Platoon|Full Metal Jacket|Apocalypse Now|Black Hawk Down|Top Secret!|The Dam Busters|Battle of Britain|The Dirty Dozen|Where Eagles Dare|Kelly’s Heroes|Troy|300|Kingdom of Heaven|A Knight’s Tale|King Arthur|
      First Knight|Willow|Legend|The Dark Crystal|Conan the Barbarian|The Scorpion King|Dr. No|Goldfinger|Thunderball|Moonraker|Octopussy|Live and Let Die|Casino Royale|Skyfall|Spectre|No Time to Die|The Bourne Identity|Jack Reacher|
      John Wick|Taken|The Equalizer|The Transporter|Baby Driver|Snatch|Layer Cake|Get Carter|The Gentlemen|Kingsman|Argo|Catch Me If You Can|The Terminal|Philadelphia|Rain Man|A Few Good Men|The Green Mile|Shawshank Redemption|
      Misery|It|Jaws 2|The Meg|Sharknado|Anaconda|Arachnophobia|Lake Placid|Twister|Volcano|Dante’s Peak|The Perfect Storm|Deep Impact|2012|San Andreas|Contagion|I Am Legend|World War Z|
      28 Days Later|Zombieland|A Quiet Place|Get Out|Us|Nope|Bird Box|The Conjuring|Insidious|Saw|Final Destination|The Ring|Chucky|Gladiator II|Barry Lyndon|Emma|Little Women|Pride and Prejudice|
      Sense and Sensibility|Atonement|The Duchess|Shakespeare in Love|Romeo and Juliet|Brief Encounter|The Third Man|Passport to Pimlico|The Ladykillers|Carry On Camping|Brassed Off|Local Hero|Gregory’s Girl|Withnail and I|Quadrophenia|Trolls World Tour|Jungle Cruise|
      Free Solo|Super Size Me|March of the Penguins|The Social Network|Steve Jobs|Moneyball|Ford v Ferrari|Rush|Talladega Nights|Dodgeball|Happy Gilmore|Caddyshack|Escape to Victory|The Damned United|King Richard|Cinderella Man|Raging Bull|
      Nacho Libre|The Devil Wears Prada|Sex and the City|Crazy Rich Asians|27 Dresses|The Proposal|Sleepless in Seattle|You’ve Got Mail|When Harry Met Sally|Ghost Rider|Hellboy|The Crow|Sin City|Watchmen|Kick-Ass|The Flash|Black Widow|Captain Marvel|
      The Eternals|Logan|Ted|Paul|The World’s End`) },
    celebrities:{ name:"Celebrities", icon:"⭐", about:"Stars of screen, stage, sport and history.", cloth:"#1c1038", mat:["#452a86","#1b1038"], strip:"#f3c74f", ink:"#3b2405", icons:["⭐","📸","🕶️"], words:list(`
      Taylor Swift|Beyoncé|Tom Hanks|Lady Gaga|David Beckham|Oprah Winfrey|Dwayne Johnson|Adele|Elton John|Ed Sheeran|Rihanna|Leonardo DiCaprio|Brad Pitt|Angelina Jolie|Will Smith|Jennifer Lopez|Madonna|Elvis Presley|
      Marilyn Monroe|Freddie Mercury|David Bowie|Michael Jackson|Harry Styles|Billie Eilish|Ariana Grande|Zendaya|Emma Watson|Daniel Radcliffe|Daniel Craig|Judi Dench|Meryl Streep|Morgan Freeman|Samuel L. Jackson|Tom Cruise|
      Julia Roberts|George Clooney|Ryan Reynolds|Hugh Jackman|Margot Robbie|Chris Hemsworth|Scarlett Johansson|Keanu Reeves|Jim Carrey|Jackie Chan|Charlie Chaplin|Audrey Hepburn|Usain Bolt|Serena Williams|Lionel Messi|
      Cristiano Ronaldo|Muhammad Ali|Michael Jordan|Tiger Woods|Lewis Hamilton|Simone Biles|Gordon Ramsay|Jamie Oliver|Simon Cowell|David Attenborough|Stephen Hawking|Albert Einstein|William Shakespeare|Pablo Picasso|
      Walt Disney|Steven Spielberg|J.K. Rowling|Stephen King|Dolly Parton|Shakira|Bob Marley|Paul McCartney|Mick Jagger|Celine Dion|Whitney Houston|Eminem|Drake|Snoop Dogg|Rowan Atkinson|Kylie Minogue|Bruno Mars|
      Justin Bieber|Britney Spears|Katy Perry|Lady Diana|Dua Lipa|Olivia Rodrigo|Sabrina Carpenter|Lizzo|Pink|Cher|Tina Turner|Stevie Wonder|Ray Charles|Aretha Franklin|Diana Ross|Lionel Richie|Prince|George Michael|Boy George|Phil Collins|
      Rod Stewart|Tom Jones|Cliff Richard|Robbie Williams|Gary Barlow|Lewis Capaldi|Sam Smith|Stormzy|Kanye West|Jay-Z|John Lennon|Ringo Starr|Ozzy Osbourne|Jimi Hendrix|Johnny Cash|Frank Sinatra|Louis Armstrong|Benedict Cumberbatch|Idris Elba|Kate Winslet|
      Helen Mirren|Maggie Smith|Ian McKellen|Hugh Grant|Colin Firth|Emma Thompson|Olivia Colman|Tom Holland|Timothée Chalamet|Robert Downey Jr.|Chris Evans|Chris Pratt|Johnny Depp|Nicolas Cage|Matt Damon|Denzel Washington|Viola Davis|Whoopi Goldberg|Eddie Murphy|Robin Williams|
      Jack Black|Adam Sandler|Jennifer Aniston|Sandra Bullock|Cameron Diaz|Anne Hathaway|Natalie Portman|Nicole Kidman|Sean Connery|Roger Moore|Harrison Ford|Sylvester Stallone|Bruce Lee|Bruce Willis|Arnold Schwarzenegger|Alfred Hitchcock|Peter Jackson|Roald Dahl|Agatha Christie|Charles Dickens|
      Jane Austen|Leonardo da Vinci|Vincent van Gogh|Frida Kahlo|Andy Warhol|Banksy|Isaac Newton|Charles Darwin|Marie Curie|Neil Armstrong|Tim Peake|Brian Cox|Winston Churchill|Queen Victoria|Cleopatra|Julius Caesar|Napoleon|Nelson Mandela|Gandhi|Barack Obama|
      Martin Luther King|Florence Nightingale|Amelia Earhart|Pelé|Diego Maradona|Harry Kane|Wayne Rooney|Marcus Rashford|Gary Lineker|Mo Farah|Jessica Ennis|Tom Daley|Andy Murray|Roger Federer|Rafael Nadal|Emma Raducanu|Tyson Fury|Mike Tyson|LeBron James|Max Verstappen|
      Michael Schumacher|Chris Hoy|Ant and Dec|Graham Norton|Jonathan Ross|Claudia Winkleman|Bruce Forsyth|Paul O’Grady|Alan Carr|Michael McIntyre|Peter Kay|Lenny Henry|Dawn French|Stephen Fry|Jeremy Clarkson|Bear Grylls|Mary Berry|Paul Hollywood|Nigella Lawson|Alan Sugar|
      Richard Branson|Bill Gates|Steve Jobs|Elon Musk|Mark Zuckerberg|Greta Thunberg|Mr Bean|MrBeast|Joe Wicks|
      Ryan Gosling|Emma Stone|Emily Blunt|John Krasinski|Steve Carell|Will Ferrell|Ben Stiller|Owen Wilson|Jackie Collins|Kevin Hart|Chris Rock|Jamie Foxx|Bradley Cooper|Cate Blanchett|Charlize Theron|Halle Berry|Jodie Foster|Sigourney Weaver|
      Goldie Hawn|Kate Hudson|Reese Witherspoon|Drew Barrymore|Jennifer Lawrence|Kristen Stewart|Robert Pattinson|Florence Pugh|Millie Bobby Brown|Jenna Ortega|Pedro Pascal|Jason Momoa|Gal Gadot|Vin Diesel|Jason Statham|Liam Neeson|Pierce Brosnan|Michael Caine|
      Anthony Hopkins|Patrick Stewart|David Tennant|Matt Smith|Jodie Whittaker|Ncuti Gatwa|Martin Freeman|Simon Pegg|Nick Frost|Hugh Laurie|John Cleese|Michael Palin|Ricky Gervais|Steve Coogan|James Corden|David Walliams|Matt Lucas|Catherine Tate|
      Miranda Hart|Jennifer Saunders|Joanna Lumley|Julie Walters|Victoria Wood|Billy Connolly|Lee Mack|Jimmy Carr|Romesh Ranganathan|Sarah Millican|Jo Brand|Sandi Toksvig|Greg Davies|Rob Brydon|Dara Ó Briain|Jack Whitehall|Mo Gilligan|Bradley Walsh|
      Ben Shephard|Dermot O’Leary|Phillip Schofield|Holly Willoughby|Davina McCall|Alison Hammond|Lorraine Kelly|Piers Morgan|Susanna Reid|Richard Osman|Alexander Armstrong|Noel Edmonds|Tess Daly|Craig Revel Horwood|Len Goodman|Anton Du Beke|Darcey Bussell|RuPaul|
      Ellen DeGeneres|Jimmy Fallon|David Letterman|Jerry Springer|Dr Phil|Judge Judy|Kim Kardashian|Kylie Jenner|Kendall Jenner|Paris Hilton|Victoria Beckham|Kate Moss|Naomi Campbell|Cindy Crawford|Heidi Klum|Coco Chanel|Vivienne Westwood|King Charles|
      Queen Elizabeth|Prince William|Kate Middleton|Prince Harry|Meghan Markle|Henry VIII|Anne Boleyn|William Wallace|Joan of Arc|Guy Fawkes|Admiral Nelson|Christopher Columbus|Marco Polo|Genghis Khan|Alexander the Great|Tutankhamun|Aristotle|Michelangelo|
      Claude Monet|Salvador Dalí|Rembrandt|Galileo|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Alan Turing|Ada Lovelace|Tim Berners-Lee|Rosa Parks|Emmeline Pankhurst|Mother Teresa|The Dalai Lama|Margaret Thatcher|Tony Blair|Boris Johnson|Abraham Lincoln|
      George Washington|John F. Kennedy|Donald Trump|Joe Biden|Buzz Aldrin|Yuri Gagarin|Ernest Shackleton|Edmund Hillary|Houdini|David Blaine|Derren Brown|Dynamo|Enid Blyton|Beatrix Potter|Jacqueline Wilson|Julia Donaldson|Philip Pullman|J.R.R. Tolkien|
      C.S. Lewis|Lewis Carroll|Mark Twain|Oscar Wilde|Ernest Hemingway|Dr. Seuss|Stan Lee|George Lucas|Tim Burton|Quentin Tarantino|Christopher Nolan|Greta Gerwig|James Cameron|Andrew Lloyd Webber|Mozart|Beethoven|Chappell Roan|Post Malone|
      The Weeknd|Travis Scott|Nicki Minaj|Cardi B|Selena Gomez|Miley Cyrus|Demi Lovato|Shawn Mendes|Camila Cabello|Megan Thee Stallion|SZA|Alicia Keys|John Legend|Usher|50 Cent|Dr. Dre|Ice Cube|Will.i.am|
      Fergie|Pharrell Williams|Justin Timberlake|Christina Aguilera|Gwen Stefani|Avril Lavigne|Shania Twain|Kelly Clarkson|Michael Bublé|Barry Manilow|Barbra Streisand|Bette Midler|Liza Minnelli|Judy Garland|Julie Andrews|Gene Kelly|Fred Astaire|Chuck Berry|
      Buddy Holly|Little Richard|James Brown|Marvin Gaye|Bob Dylan|Bruce Springsteen|Jon Bon Jovi|Steven Tyler|Dave Grohl|Kurt Cobain|Noel Gallagher|Liam Gallagher|Damon Albarn|Jarvis Cocker|Chris Martin|Bono|Sting|Annie Lennox|
      Kate Bush|Amy Winehouse|Lily Allen|Ellie Goulding|Jess Glynne|Paloma Faith|Leona Lewis|Alexandra Burke|Olly Murs|Susan Boyle|James Blunt|George Ezra|Sam Fender|Raye|Niall Horan|Louis Tomlinson|Zayn Malik|Mel B|
      Geri Halliwell|Emma Bunton|Cheryl|Simon Le Bon|Tony Hadley|Rick Astley|Shirley Bassey|Cilla Black|Vera Lynn|Katherine Jenkins|Jude Bellingham|Bukayo Saka|Phil Foden|Declan Rice|Jack Grealish|Raheem Sterling|Steven Gerrard|Frank Lampard|
      Paul Gascoigne|Bobby Moore|Bobby Charlton|Geoff Hurst|George Best|Eric Cantona|Thierry Henry|Zinedine Zidane|Ronaldinho|Neymar|Kylian Mbappé|Erling Haaland|Mo Salah|Alex Ferguson|José Mourinho|Jürgen Klopp|Pep Guardiola|Gareth Southgate|
      Lucy Bronze|Leah Williamson|Chloe Kelly|Alex Scott|Ian Wright|Alan Shearer|Jonny Wilkinson|Jonah Lomu|Freddie Flintoff|Ben Stokes|Ian Botham|Shane Warne|Tim Henman|John McEnroe|Björn Borg|Novak Djokovic|Venus Williams|Steffi Graf|
      Billie Jean King|Carlos Alcaraz|Rory McIlroy|Ronnie O’Sullivan|Phil Taylor|Luke Littler|Jenson Button|Lando Norris|Nigel Mansell|Damon Hill|Ayrton Senna|Valentino Rossi|Bradley Wiggins|Mark Cavendish|Laura Kenny|Kelly Holmes|Daley Thompson|Linford Christie|
      Jesse Owens|Dina Asher-Smith|Tanni Grey-Thompson|Ellie Simmonds|Adam Peaty|Michael Phelps|Rebecca Adlington|Max Whitlock|Steve Redgrave|Torvill and Dean|Eddie the Eagle|Frank Bruno|Anthony Joshua|Nicola Adams|Conor McGregor|Hulk Hogan|John Cena|Kobe Bryant|
      Shaquille O’Neal|Tom Brady|Delia Smith|Rick Stein|Heston Blumenthal|Ainsley Harriott|Prue Leith|Hairy Bikers|Levi Roots|Alan Titchmarsh|Monty Don|Chris Packham|Steve Irwin|Steve Backshall|Michaela Strachan|Ben Fogle|Ray Mears|Louis Theroux|
      Jeremy Paxman|Huw Edwards|Trevor McDonald|Carol Vorderman|Rachel Riley|Martin Lewis|Kirstie Allsopp|Kevin McCloud|Richard Hammond|James May|Peter Jones|Deborah Meaden|Jeff Bezos`) },
    music:{ name:"Music", icon:"🎸", about:"Instruments, styles, bands and songs.", cloth:"#0f1f3d", mat:["#1f4a8a","#0e1c38"], strip:"#ff7ab8", ink:"#3d0a24", icons:["🎵","🎸","🎤"], words:list(`
      Guitar|Piano|Drums|Violin|Trumpet|Saxophone|Flute|Harp|Cello|Ukulele|Bagpipes|Banjo|Triangle|Tambourine|Maracas|Accordion|Harmonica|Organ|Synthesizer|Turntable|Microphone|Headphones|Conductor|Orchestra|Choir|Karaoke|
      Concert|Festival|Encore|Album|Playlist|Vinyl|Radio|Chorus|Verse|Melody|Rhythm|Bass|Tempo|Duet|Solo|Lullaby|Opera|Jazz|Blues|Country|Reggae|Hip Hop|Techno|Disco|Punk|Heavy Metal|K-Pop|Gospel|Salsa|The Beatles|Queen|ABBA|
      Coldplay|Oasis|Spice Girls|Pink Floyd|The Rolling Stones|Nirvana|Mozart|Beethoven|Eurovision|Happy Birthday|Jingle Bells|Thriller|Dancing Queen|Bohemian Rhapsody|Yellow Submarine|Baby Shark|Macarena|Imagine|Hallelujah|Backstage|Busker|DJ|
      Trombone|Tuba|Clarinet|Oboe|Recorder|Xylophone|Cymbals|Gong|Bongos|Kazoo|Mandolin|Sitar|Double Bass|Panpipes|Tin Whistle|Cowbell|Amplifier|Speaker|Sheet Music|Metronome|
      Soundcheck|Roadie|Groupie|Mosh Pit|Air Guitar|Jukebox|Cassette|Ballet|Ballroom|Musical|Soul|Funk|Folk|Grime|Ska|Swing|Samba|Tango|Waltz|Take That|
      Blur|Radiohead|U2|AC/DC|Metallica|Guns N’ Roses|Led Zeppelin|Fleetwood Mac|The Beach Boys|Bee Gees|Duran Duran|Madness|The Clash|Sex Pistols|Green Day|Foo Fighters|Arctic Monkeys|One Direction|Little Mix|Girls Aloud|
      BTS|Blackpink|Daft Punk|Gorillaz|Bach|Vivaldi|Tchaikovsky|Elgar|Chopin|Hey Jude|Wonderwall|Billie Jean|Rolling in the Deep|Shake It Off|Sweet Caroline|Waterloo|Mamma Mia|Wannabe|Yesterday|Three Lions|
      Let It Go|Livin’ on a Prayer|Gangnam Style|Agadoo|Auld Lang Syne|Silent Night|Last Christmas|God Save the King|Swan Lake|The Nutcracker|Glastonbury|Top of the Pops|
      Viola|Cornet|Bugle|French Horn|Bassoon|Piccolo|Flugelhorn|Euphonium|Harpsichord|Lute|Lyre|Zither|Dulcimer|Didgeridoo|Steel Drums|Snare Drum|Bass Drum|Castanets|
      Glockenspiel|Hand Bells|Tubular Bells|Grand Piano|Keyboard|Bass Guitar|Electric Guitar|Theremin|Vocoder|Drumsticks|Plectrum|Guitar Strings|Fretboard|Violin Bow|Tuning Fork|Music Stand|Mouthpiece|Reed|
      Pedal|Baton|Treble Clef|Bass Clef|Crotchet|Quaver|Minim|Semibreve|Sharp|Flat|Key Change|Chord|Scale|Octave|Arpeggio|Harmony|Riff|Hook|
      Bridge|Lyrics|Remix|Sample|Mixtape|Single|B-Side|Cover Version|Greatest Hits|Number One|Chart|Gold Disc|Record Player|Record Shop|Compact Disc|Walkman|iPod|Boombox|
      Earphones|Streaming|Music Video|Mic Drop|Lip Sync|Beatbox|Rapper|Crooner|Soprano|Alto|Tenor|Baritone|Falsetto|Diva|Boy Band|Girl Group|One-Hit Wonder|Tribute Act|
      Support Act|Headliner|Tour Bus|World Tour|Stage Dive|Crowd Surfing|Fireworks|Spotlight|Smoke Machine|Standing Ovation|Sound Engineer|Songwriter|Composer|Lead Singer|Backing Dancer|Drum Solo|Drum Roll|Brass Band|
      String Quartet|Steel Band|Big Band|Marching Band|Barbershop|Busking|Open Mic|The Proms|Live Aid|Royal Albert Hall|Abbey Road|Cavern Club|Woodstock|Coachella|Top 40|MTV|The X Factor|The Voice|
      The Masked Singer|Brit Awards|Grammys|Rave|House|Garage|Drum and Bass|Dubstep|Trance|Ambient|Classical|Baroque|Bluegrass|Ragtime|Rock and Roll|Glam Rock|Britpop|Indie|
      Emo|Goth|Grunge|Motown|Northern Soul|R and B|Rap|Drill|Afrobeats|Calypso|Flamenco|Bossa Nova|Polka|Ceilidh|Conga|Can-Can|Charleston|Foxtrot|
      Jive|Rumba|Cha-Cha-Cha|Line Dancing|Breakdancing|Tap Dance|Sea Shanty|National Anthem|Hymn|Christmas Carol|Nursery Rhyme|Aria|Symphony|Concerto|Sonata|Overture|Requiem|Handel|
      Verdi|Wagner|Puccini|Pavarotti|Hans Zimmer|John Williams|Simon and Garfunkel|The Who|The Kinks|The Police|Status Quo|Black Sabbath|Iron Maiden|Deep Purple|Genesis|Bon Jovi|Aerosmith|KISS|
      The Cure|The Smiths|Joy Division|New Order|Depeche Mode|Pet Shop Boys|Eurythmics|Spandau Ballet|Wham!|Culture Club|Bananarama|Simply Red|UB40|Erasure|Pulp|Suede|Supergrass|Stereophonics|
      Manic Street Preachers|The Verve|Travis|Snow Patrol|Keane|Kaiser Chiefs|The Killers|Muse|Linkin Park|Red Hot Chili Peppers|Pearl Jam|R.E.M.|Destiny’s Child|TLC|Backstreet Boys|NSYNC|Boyzone|Westlife|
      Five|S Club 7|Steps|Atomic Kitten|Sugababes|All Saints|Hear’Say|JLS|The Wanted|McFly|Busted|Maroon 5|Black Eyed Peas|The Prodigy|The Chemical Brothers|Fatboy Slim|Basement Jaxx|Calvin Harris|
      David Guetta|Mumford and Sons|The Pogues|The Proclaimers|The Cranberries|Village People|Earth, Wind and Fire|The Supremes|The Jackson 5|The Monkees|Slade|T. Rex|Wizzard|Let It Be|Penny Lane|Here Comes the Sun|Hotel California|Stairway to Heaven|
      Smoke on the Water|Born to Run|Purple Rain|Like a Virgin|Beat It|Bad|Smooth Criminal|Careless Whisper|Tainted Love|Blue Monday|Don’t Stop Believin’|Eye of the Tiger|The Final Countdown|Jump|Sweet Dreams|Take On Me|Time After Time|Total Eclipse|
      Islands in the Stream|Jolene|9 to 5|I Will Survive|Stayin’ Alive|YMCA|Le Freak|September|Superstition|Respect|My Girl|Stand by Me|Twist and Shout|Hound Dog|Jailhouse Rock|Rock Around the Clock|Delilah|Angels|
      Parklife|Common People|Mr. Brightside|Chasing Cars|Viva la Vida|Yellow|Umbrella|Single Ladies|Bad Romance|Poker Face|Roar|Uptown Funk|Happy|Blurred Lines|Get Lucky|Despacito|Shape of You|Someone Like You|
      Anti-Hero|Espresso|Flowers|Levitating|Bad Guy|As It Was|Cotton Eye Joe|Mambo No. 5|Crazy Frog|The Birdie Song|Barbie Girl|Saturday Night|Cha Cha Slide|Oops Upside Your Head|The Time Warp|Over the Rainbow|My Way|New York, New York|
      Fly Me to the Moon|What a Wonderful World|Moon River|White Christmas|Feliz Navidad|Fairytale of New York|Deck the Halls|Away in a Manger|Frosty the Snowman|Twinkle Twinkle|Jerusalem|Land of Hope and Glory|Flower of Scotland|Danny Boy|Amazing Grace|Ode to Joy|Für Elise|Moonlight Sonata|
      The Four Seasons|Ride of the Valkyries|Bolero|Nessun Dorma|The Planets|The Blue Danube|1812 Overture`) },
    food:{ name:"Food", icon:"🍕", about:"Everything from pizza to pavlova.", cloth:"#33200f", mat:["#8a4a1c","#3a200c"], strip:"#d8453b", ink:"#fff3df", icons:["🍕","🧁","🍓"], words:list(`
      Pizza|Spaghetti|Lasagne|Sushi|Burger|Hot Dog|Taco|Burrito|Curry|Noodles|Fried Rice|Dumpling|Pancake|Waffle|Croissant|Bagel|Toast|Porridge|Omelette|Scrambled Eggs|Bacon|Sausage|Steak|Roast Chicken|Turkey|Fish and Chips|
      Lobster|Prawn|Oyster|Soup|Salad|Sandwich|Cheese|Butter|Yoghurt|Ice Cream|Chocolate|Caramel|Toffee|Marshmallow|Popcorn|Crisps|Pretzel|Biscuit|Brownie|Cheesecake|Doughnut|Cupcake|Apple Pie|Trifle|Jelly|Custard|Honey|Jam|
      Peanut Butter|Ketchup|Mustard|Mayonnaise|Garlic|Onion|Mushroom|Potato|Carrot|Broccoli|Avocado|Tomato|Pepper|Chilli|Pineapple|Mango|Banana|Strawberry|Watermelon|Lemon|Coconut|Cherry|Coffee|Milkshake|Lemonade|Hot Chocolate|
      Paella|Risotto|Ravioli|Macaroni Cheese|Meatball|Kebab|Falafel|Hummus|Nachos|Guacamole|Fajita|Quiche|Shepherd’s Pie|Cottage Pie|Cornish Pasty|Sausage Roll|Scotch Egg|Pork Pie|Yorkshire Pudding|Toad in the Hole|
      Bubble and Squeak|Bangers and Mash|Baked Beans|Full English|Black Pudding|Haggis|Ploughman’s Lunch|Jacket Potato|Chips|Gravy|Roast Beef|Lamb Chop|Gammon|Salmon|Tuna|Crab Stick|Fish Finger|Mince Pie|Christmas Pudding|Hot Cross Bun|
      Scone|Crumpet|Flapjack|Shortbread|Jaffa Cake|Custard Cream|Battenberg|Victoria Sponge|Meringue|Pavlova|Tiramisu|Eton Mess|Rice Pudding|Sticky Toffee Pudding|Candyfloss|Lollipop|Liquorice|Fudge|Chewing Gum|Cereal|
      Granola|Cornflakes|Maple Syrup|Marmite|Marmalade|Vinegar|Salt|Cinnamon|Ginger|Vanilla|Aubergine|Courgette|Cauliflower|Brussels Sprout|Sweetcorn|Beetroot|Cucumber|Lettuce|Spinach|Pumpkin|
      Leek|Celery|Raspberry|Blueberry|Grape|Kiwi|Peach|Pear|Plum|Orange|Lime|Olive|Peanut|Smoothie|Cola|Ginger Beer|Cup of Tea|Sunday Roast|Picnic|Barbecue|
      Baguette|Sourdough|Garlic Bread|Naan Bread|Poppadom|Pitta Bread|Ciabatta|Focaccia|Crispbread|Breadstick|French Toast|Eggy Bread|Cheese Toastie|Club Sandwich|Bacon Butty|Chip Butty|Crumble|Carbonara|
      Bolognese|Pesto|Gnocchi|Macaroni|Tortellini|Calzone|Pepperoni|Mozzarella|Parmesan|Cheddar|Brie|Stilton|Feta|Halloumi|Cottage Cheese|Cream Cheese|Cheese Board|Fondue|
      Raclette|Cauliflower Cheese|Korma|Tikka Masala|Vindaloo|Biryani|Samosa|Onion Bhaji|Mango Chutney|Tandoori Chicken|Dal|Thai Green Curry|Pad Thai|Spring Roll|Prawn Cracker|Chow Mein|Sweet and Sour|Crispy Duck|
      Wonton|Stir Fry|Tofu|Ramen|Miso Soup|Tempura|Teriyaki|Katsu Curry|Wasabi|Soy Sauce|Kimchi|Bibimbap|Chilli con Carne|Quesadilla|Enchilada|Salsa|Sour Cream|Tortilla Wrap|
      Jambalaya|Gumbo|Jerk Chicken|Plantain|Goulash|Moussaka|Tzatziki|Kofta|Couscous|Tagine|Shawarma|Baklava|Turkish Delight|Bratwurst|Sauerkraut|Schnitzel|Strudel|Stroopwafel|
      Crêpe|Snails|Frogs’ Legs|Ratatouille|Coq au Vin|Beef Bourguignon|Beef Wellington|Steak and Kidney Pie|Chicken Kiev|Chicken Nuggets|Chicken Wings|Drumstick|Fried Chicken|Turkey Twizzlers|Mixed Grill|Spare Ribs|Pulled Pork|Pork Chop|
      Crackling|Stuffing|Pigs in Blankets|Cranberry Sauce|Mint Sauce|Apple Sauce|Horseradish|Tartare Sauce|Brown Sauce|Salad Cream|Chilli Sauce|Barbecue Sauce|Worcestershire Sauce|Stew|Casserole|Hotpot|Irish Stew|Corned Beef Hash|
      Liver and Onions|Kippers|Kedgeree|Sardines|Mackerel|Cod|Haddock|Anchovy|Calamari|Mussels|Scallops|Cockles|Whelks|Jellied Eels|Fish Pie|Fishcake|Scampi|
      Mushy Peas|Pickled Egg|Pickled Onion|Gherkin|Saveloy|Battered Sausage|Curry Sauce|Mash|Roast Potatoes|Hash Brown|Potato Wedges|Onion Rings|Coleslaw|Potato Salad|Caesar Salad|Tomato Soup|Chicken Soup|Minestrone|
      Crouton|Boiled Egg|Poached Egg|Fried Egg|Eggs Benedict|Dippy Egg and Soldiers|Muesli|Weetabix|Rice Krispies|Coco Pops|Shreddies|Golden Syrup|Treacle|Nutella|Lemon Curd|Clotted Cream|Whipped Cream|Double Cream|
      Condensed Milk|Evaporated Milk|Margarine|Lard|Olive Oil|Flour|Yeast|Baking Powder|Icing|Sprinkles|Marzipan|Gingerbread|Carrot Cake|Birthday Cake|Wedding Cake|Chocolate Cake|Red Velvet|Swiss Roll|
      Lemon Drizzle|Fruit Cake|Cheese Scone|Rock Cake|Welsh Cake|Bakewell Tart|Jam Tart|Treacle Tart|Egg Custard|Banoffee Pie|Key Lime Pie|Lemon Meringue|Pecan Pie|Pumpkin Pie|Profiterole|Éclair|Macaron|Danish Pastry|
      Cinnamon Roll|Churros|Muffin|Angel Delight|Spotted Dick|Jam Roly-Poly|Bread Pudding|Semolina|Panna Cotta|Crème Brûlée|Sorbet|Knickerbocker Glory|Banana Split|Choc Ice|Ice Lolly|99 Flake|Arctic Roll|Viennetta|
      Chocolate Fountain|Easter Egg|Selection Box|Chocolate Orange|After Eight|Kit Kat|Mars Bar|Twix|Maltesers|Smarties|Jelly Babies|Wine Gums|Love Hearts|Sherbet|Gobstopper|Pick and Mix|Bonbon|Humbug|
      Rock|Nougat|Mint|Digestive|Rich Tea|Hobnob|Bourbon|Ginger Nut|Jammie Dodger|Party Ring|Custard Tart|Pink Wafer|Cream Cracker|Oatcake|Rice Cake|Cheese Straw|Twiglets|Hula Hoops|
      Wotsits|Pringles|Pork Scratchings|Almond|Cashew|Walnut|Pistachio|Hazelnut|Chestnut|Raisin|Sultana|Prune|Date|Fig|Apricot|Apple|Rhubarb|Gooseberry|
      Blackberry|Cranberry|Pomegranate|Passion Fruit|Papaya|Lychee|Melon|Grapefruit|Satsuma|Nectarine|Cabbage|Kale|Peas|Runner Bean|Asparagus|Parsnip|Turnip|Swede|
      Radish|Artichoke|Butternut Squash|Sweet Potato|Spring Onion|Shallot|Lentil|Chickpea|Kidney Bean|Basil|Parsley|Coriander|Rosemary|Thyme|Sage|Curry Powder|Paprika|Nutmeg|
      Saffron|Stock Cube|Rocket|Watercress|Herbal Tea|Iced Tea|Espresso|Cappuccino|Latte|Orange Juice|Tonic Water|Squash|Cordial|Afternoon Tea|Packed Lunch|Takeaway|Buffet|School Dinner|
      Tapas|Midnight Feast`) },
    sport:{ name:"Sport", icon:"🏆", about:"Games, gear and famous events.", cloth:"#0f2c17", mat:["#2a7a3f","#0f3019"], strip:"#f4f7ee", ink:"#14522a", icons:["⚽","🏆","🎾"], words:list(`
      Football|Rugby|Cricket|Tennis|Golf|Boxing|Basketball|Baseball|Hockey|Volleyball|Badminton|Table Tennis|Squash|Darts|Snooker|Bowling|Swimming|Diving|Surfing|Sailing|Rowing|Skiing|Snowboarding|Ice Skating|Curling|Bobsleigh|
      Gymnastics|Trampoline|Judo|Karate|Fencing|Archery|Cycling|Marathon|Relay|Hurdles|High Jump|Long Jump|Javelin|Shot Put|Pole Vault|Decathlon|Wrestling|Climbing|Skateboarding|Formula One|Horse Racing|Polo|Water Polo|Lacrosse|
      Olympics|World Cup|Wimbledon|Super Bowl|Tour de France|Referee|Whistle|Penalty|Red Card|Goalkeeper|Hat Trick|Home Run|Slam Dunk|Knockout|Hole in One|Bullseye|Trophy|Gold Medal|Podium|Stadium|Scoreboard|Captain|Coach|Substitute|
      Trainers|Racket|Helmet|Goggles|Net|Finish Line|
      Netball|Rounders|Handball|Dodgeball|Softball|Pool|Croquet|Bowls|Triathlon|Steeplechase|Discus|Hammer Throw|Triple Jump|Sprint|Cross Country|Weightlifting|Taekwondo|Sumo|Kickboxing|Bungee Jump|
      Parachute|Hang Gliding|Canoeing|Kayaking|White Water Rafting|Windsurfing|Scuba Diving|Synchronised Swimming|Butterfly Stroke|Backstroke|Figure Skating|Ice Hockey|Luge|Ski Jump|Motocross|Rallying|Go-Kart|BMX|Showjumping|Dressage|
      Parkour|Yoga|Aerobics|Tug of War|Egg and Spoon Race|Sack Race|Paralympics|Commonwealth Games|FA Cup|Premier League|Grand National|Ryder Cup|The Ashes|Six Nations|Champions League|Wembley|Lord’s|Silverstone|Umpire|Linesman|
      Ball Boy|Commentator|Mascot|Cheerleader|Supporter|Mexican Wave|Free Kick|Corner Flag|Offside|Own Goal|Extra Time|Half Time|Throw-In|Yellow Card|Scrum|Try|Touchdown|Wicket|Century|Googly|
      Love|Deuce|Ace|Double Fault|Birdie|Bunker|Caddie|Pit Stop|Chequered Flag|Starting Gun|Photo Finish|World Record|Personal Best|Treadmill|Dumbbell|Shin Pads|Boxing Gloves|Gumshield|Snorkel|Surfboard|
      Shuttlecock|Team Talk|
      Ten-Pin Bowling|Crown Green Bowls|Crazy Golf|Real Tennis|Beach Volleyball|Ultimate Frisbee|American Football|Aussie Rules|Gaelic Football|Hurling|Shinty|Korfball|Futsal|Five-a-Side|Sevens|Rugby League|Padel|Pickleball|
      Fives|Billiards|Shove Ha’penny|Arm Wrestling|Thumb War|Welly Wanging|Cheese Rolling|Conkers|Caber Toss|Highland Games|Three-Legged Race|Sports Day|Hopscotch|Skipping|Fell Running|Fun Run|Park Run|Ultramarathon|
      London Marathon|Great North Run|Race Walking|Orienteering|Mountaineering|Bouldering|Abseiling|Caving|Zip Wire|Base Jumping|Skydiving|Paragliding|Gliding|Hot Air Balloon|Wingsuit|Free Running|Rock Climbing|Ice Climbing|
      Hiking|Nordic Skiing|Slalom|Downhill|Ski Lift|Half Pipe|Skeleton|Speed Skating|Ice Dance|Biathlon|Winter Olympics|Husky Racing|Greyhound Racing|Pigeon Racing|The Derby|Royal Ascot|Jockey|
      Saddle|Stirrups|Horseshoe|Starting Gate|Rosette|Rodeo|Bullfighting|Bull Riding|Falconry|Fishing|Fly Fishing|Fishing Rod|Clay Pigeon|Crossbow|Target|Quiver|Épée|
      Sabre|Ju-Jitsu|Kung Fu|Aikido|Kendo|Tai Chi|Mixed Martial Arts|Black Belt|Uppercut|Left Hook|Jab|Punchbag|Corner Man|Weigh-In|Heavyweight|Featherweight|Body Slam|
      Headlock|Tag Team|WrestleMania|Royal Rumble|Pommel Horse|Parallel Bars|Uneven Bars|Balance Beam|Floor Routine|Rings|Vault|Springboard|Somersault|Cartwheel|Handstand|Backflip|Forward Roll|The Splits|
      Rhythmic Gymnastics|High Dive|Belly Flop|Front Crawl|Breaststroke|Doggy Paddle|Swimming Cap|Armbands|Lifeguard|Lane Rope|Tumble Turn|Water Slide|Water Skiing|Jet Ski|Wakeboarding|Kitesurfing|Paddleboarding|Bodyboarding|
      Wetsuit|Flippers|Oar|Cox|The Boat Race|Regatta|Life Jacket|Paddle|Yacht|Spinnaker|America’s Cup|Velodrome|Keirin|Mountain Biking|Yellow Jersey|Peloton|Stabilisers|Puncture|
      Cycle Helmet|Handlebars|Grand Prix|Monaco Grand Prix|Pole Position|Safety Car|Fastest Lap|Crash Barrier|Steering Wheel|Racing Driver|Ferrari|McLaren|Red Bull|MotoGP|Speedway|Drag Racing|Stock Car|Monster Truck|
      Le Mans|NASCAR|Banger Racing|Isle of Man TT|Spoiler|Champagne|Lap of Honour|Trophy Cabinet|Silver Medal|Bronze Medal|Wooden Spoon|Opening Ceremony|Olympic Torch|Olympic Rings|Closing Ceremony|National Anthem|Team GB|Invictus Games|
      Youth Team|Transfer Window|Manager|Dugout|Changing Room|Shower|Kit Bag|Football Boots|Studs|Shirt Number|Goalposts|Crossbar|Penalty Shootout|Golden Goal|Golden Boot|Corner Kick|Header|Volley|
      Overhead Kick|Nutmeg|Dribble|Tackle|Slide Tackle|Dive|Foul|VAR|Assistant Referee|Pitch Invasion|Season Ticket|Programme|Half-Time Oranges|Meat Pie|Scarf|Rattle|
      Football Chant|Local Derby|Relegation|Promotion|Play-Offs|League Table|Cup Final|Clean Sheet|Hand of God|Match of the Day|Fantasy Football|Manchester United|Liverpool|Arsenal|Chelsea|Tottenham Hotspur|Manchester City|Everton|
      Newcastle United|Aston Villa|Leeds United|Celtic|Rangers|Real Madrid|Barcelona|Juventus|Bayern Munich|Old Trafford|Anfield|Hampden Park|Twickenham|Murrayfield|Principality Stadium|St Andrews|Aintree|The Crucible|
      Alexandra Palace|Madison Square Garden|The Lions|All Blacks|The Haka|Line-Out|Drop Goal|Conversion|Sin Bin|Prop|Fly Half|Scrum Half|Ruck|Maul|Cricket Bat|Stumps|Bails|
      Bowler|Batsman|Wicket Keeper|Silly Mid-Off|Duck|Maiden Over|Sixer|Test Match|Twenty20|Leg Before Wicket|Centre Court|Ball Girl|Grand Slam|Tie Break|Backhand|Forehand|Serve|
      Lob|Drop Shot|Match Point|Strawberries and Cream|Tennis Elbow|Golf Club|Golf Buggy|Golf Ball|Tee|Putter|Driver|Fairway|The Rough|Sand Trap|Eagle|Albatross|Bogey|Handicap|
      Green Jacket|Clubhouse|Cue|Chalk|Black Ball|Maximum Break|Triangle|Snooker Table|Double Top|Oche|Treble Twenty|Strike|Spare|Gutter Ball|Free Throw|Three-Pointer|Rebound|Harlem Globetrotters|
      NBA|Backboard|Quarterback|Field Goal|End Zone|Half-Time Show|Pitcher|Catcher’s Mitt|Baseball Cap|World Series|Hockey Stick|Puck|Zamboni|Face-Off|Curling Broom|Personal Trainer|Protein Shake|
      Sports Bra|Tracksuit|Sweatband|Leotard|Lycra|Vest|Shorts|Water Bottle|Stopwatch|Starting Blocks|False Start|Hamstring|Ice Pack|Stretcher|Cramp|Warm-Up|Cool Down|
      Press-Up|Sit-Up|Star Jump|Burpee|Plank|Squat|Exercise Bike|Rowing Machine|Kettlebell|Barbell|Spin Class|Pilates|Zumba`) },
    animals:{ name:"Animals", icon:"🦁", about:"Pets, beasts, birds and creepy-crawlies.", cloth:"#1c2c10", mat:["#4c7a26","#1d300f"], strip:"#f2a541", ink:"#45230a", icons:["🐾","🦁","🦋"], words:list(`
      Lion|Tiger|Elephant|Giraffe|Zebra|Hippo|Rhino|Gorilla|Chimpanzee|Orangutan|Kangaroo|Koala|Platypus|Panda|Polar Bear|Grizzly Bear|Wolf|Fox|Badger|Hedgehog|Squirrel|Rabbit|Hamster|Guinea Pig|Mouse|Bat|Otter|Beaver|Moose|Reindeer|
      Camel|Llama|Horse|Donkey|Cow|Pig|Sheep|Goat|Chicken|Duck|Goose|Swan|Peacock|Parrot|Penguin|Flamingo|Ostrich|Eagle|Owl|Robin|Seagull|Pigeon|Crocodile|Tortoise|Snake|Chameleon|Frog|Shark|Dolphin|Blue Whale|Octopus|Jellyfish|Seahorse|
      Starfish|Crab|Goldfish|Clownfish|Butterfly|Bumblebee|Ladybird|Spider|Scorpion|Ant|Snail|Worm|Sloth|Meerkat|Skunk|Cheetah|Dinosaur|
      Leopard|Jaguar|Panther|Puma|Lynx|Hyena|Jackal|Warthog|Wild Boar|Buffalo|Bison|Yak|Antelope|Gazelle|Deer|Elk|Lemur|Baboon|Monkey|Armadillo|
      Anteater|Aardvark|Porcupine|Raccoon|Weasel|Stoat|Ferret|Mole|Shrew|Rat|Gerbil|Chinchilla|Chipmunk|Hare|Tasmanian Devil|Wombat|Wallaby|Possum|Dingo|Poodle|
      Labrador|Greyhound|Dalmatian|Bulldog|Corgi|Sausage Dog|Sheepdog|Kitten|Puppy|Pony|Alpaca|Bull|Lamb|Turkey|Cockerel|Budgie|Canary|Cockatoo|Toucan|Puffin|
      Pelican|Heron|Stork|Kingfisher|Woodpecker|Magpie|Crow|Cuckoo|Blackbird|Sparrow|Swallow|Hummingbird|Vulture|Falcon|Emu|Kiwi|Turtle|Lizard|Gecko|Iguana|
      Komodo Dragon|Alligator|Python|Cobra|Rattlesnake|Toad|Newt|Tadpole|Whale|Killer Whale|Walrus|Seal|Sea Lion|Manatee|Swordfish|Piranha|Pufferfish|Stingray|Eel|Salmon|
      Squid|Lobster|Prawn|Hermit Crab|Oyster|Slug|Wasp|Dragonfly|Grasshopper|Cricket|Moth|Caterpillar|Beetle|Centipede|Tarantula|Mosquito|Earwig|Woodlouse|Stick Insect|Woolly Mammoth|
      Dodo|Tyrannosaurus Rex|Triceratops|
      Gibbon|Mandrill|Marmoset|Capuchin|Tarsier|Bush Baby|Aye-Aye|Ring-Tailed Lemur|Silverback|Red Panda|Black Bear|Brown Bear|Sun Bear|Honey Badger|Wolverine|Polecat|Mink|Pine Marten|
      Mongoose|Civet|Ocelot|Bobcat|Caracal|Serval|Snow Leopard|Mountain Lion|Wildcat|Arctic Fox|Fennec Fox|Coyote|Wild Dog|Husky|German Shepherd|Golden Retriever|Border Collie|Chihuahua|
      Pug|Beagle|Boxer|Rottweiler|Great Dane|St Bernard|Jack Russell|Yorkshire Terrier|Cocker Spaniel|Springer Spaniel|Cockapoo|Labradoodle|Whippet|Basset Hound|Bloodhound|Shih Tzu|Pomeranian|Old English Sheepdog|
      Guide Dog|Police Dog|Mongrel|Siamese Cat|Persian Cat|Tabby Cat|Maine Coon|Sphynx Cat|Ginger Tom|Black Cat|Shire Horse|Shetland Pony|Racehorse|Foal|Calf|Piglet|Kid|Duckling|
      Gosling|Cygnet|Chick|Fawn|Cub|Joey|Leveret|Highland Cow|Ox|Water Buffalo|Musk Ox|Wildebeest|Impala|Springbok|Ibex|Mountain Goat|Ram|Ewe|
      Sow|Stallion|Mare|Zebu|Okapi|Tapir|Capybara|Coypu|Dormouse|Vole|Water Vole|Lemming|Harvest Mouse|Field Mouse|Red Squirrel|Grey Squirrel|Flying Squirrel|Prairie Dog|
      Groundhog|Marmot|Pangolin|Echidna|Numbat|Quokka|Bilby|Bandicoot|Sugar Glider|Tree Kangaroo|Fruit Bat|Vampire Bat|Pipistrelle|Narwhal|Beluga|Humpback Whale|Sperm Whale|
      Porpoise|Dugong|Leopard Seal|Elephant Seal|Sea Otter|Great White Shark|Hammerhead Shark|Basking Shark|Whale Shark|Tiger Shark|Dogfish|Manta Ray|Electric Eel|Conger Eel|Moray Eel|Barracuda|Marlin|Sailfish|
      Flying Fish|Angelfish|Lionfish|Parrotfish|Catfish|Koi Carp|Carp|Pike|Perch|Trout|Herring|Mackerel|Sardine|Cod|Plaice|Halibut|Anglerfish|Stickleback|
      Guppy|Minnow|Sturgeon|Coelacanth|Cuttlefish|Nautilus|Giant Squid|Sea Urchin|Sea Cucumber|Sea Anemone|Sea Slug|Coral|Barnacle|Limpet|Mussel|Clam|Cockle|Winkle|
      Shrimp|Krill|Crayfish|Horseshoe Crab|Sponge|Plankton|Portuguese Man o’ War|Salamander|Axolotl|Tree Frog|Bullfrog|Poison Dart Frog|Natterjack Toad|Frogspawn|Terrapin|Sea Turtle|Giant Tortoise|Caiman|
      Gila Monster|Bearded Dragon|Skink|Slow Worm|Adder|Grass Snake|Viper|Boa Constrictor|Anaconda|Corn Snake|Black Mamba|Sidewinder|Albatross|Cormorant|Gannet|Tern|Guillemot|Razorbill|
      Oystercatcher|Curlew|Lapwing|Avocet|Spoonbill|Ibis|Crane|Egret|Bittern|Moorhen|Coot|Mallard|Mandarin Duck|Grebe|Canada Goose|Black Swan|Emperor Penguin|Golden Eagle|
      Bald Eagle|Osprey|Kestrel|Buzzard|Red Kite|Sparrowhawk|Hawk|Condor|Secretary Bird|Barn Owl|Snowy Owl|Tawny Owl|Raven|Rook|Jackdaw|Jay|Starling|Thrush|
      Wren|Blue Tit|Goldfinch|Chaffinch|Bullfinch|Nightingale|Skylark|Swift|House Martin|Wagtail|Nuthatch|Waxwing|Dove|Collared Dove|Pheasant|Partridge|Grouse|Quail|
      Guinea Fowl|Turkey Vulture|Hen|Bantam|Lovebird|Parakeet|Macaw|African Grey|Kookaburra|Lyrebird|Cassowary|Rhea|Roadrunner|Hornbill|Bird of Paradise|Honeybee|Queen Bee|Hornet|
      Mayfly|Daddy Long Legs|Bluebottle|Fruit Fly|Horsefly|Midge|Flea|Louse|Nit|Tick|Bed Bug|Cockroach|Termite|Leafcutter Ant|Fire Ant|Locust|Praying Mantis|Stag Beetle|
      Dung Beetle|Firefly|Glow-Worm|Greenfly|Shield Bug|Pond Skater|Red Admiral|Painted Lady|Cabbage White|Peacock Butterfly|Silkworm|Maggot|Millipede|Leech|Earthworm|Tapeworm|Black Widow|House Spider|
      Money Spider|Trapdoor Spider|Velociraptor|Stegosaurus|Diplodocus|Brachiosaurus|Pterodactyl|Ankylosaurus|Iguanodon|Spinosaurus|Megalodon|Sabre-Toothed Tiger|Giant Sloth|Ammonite|Trilobite`) },
    places:{ name:"Places", icon:"🗽", about:"Cities, countries, landmarks and wonders.", cloth:"#0b2a3d", mat:["#1d6c93","#0b2b40"], strip:"#8fe0d2", ink:"#0c3f45", icons:["✈️","🧭","🏝️"], words:list(`
      London|Paris|New York|Tokyo|Rome|Sydney|Dubai|Rio de Janeiro|Venice|Barcelona|Amsterdam|Berlin|Dublin|Edinburgh|Cardiff|Istanbul|Cairo|Cape Town|Mumbai|Bangkok|Singapore|Hong Kong|Los Angeles|Las Vegas|Hollywood|San Francisco|Mexico City|
      Egypt|Brazil|Canada|Australia|Japan|China|India|Kenya|Iceland|Norway|Greece|Jamaica|Hawaii|Madagascar|Antarctica|Sahara Desert|Amazon Rainforest|Mount Everest|Grand Canyon|Niagara Falls|Great Barrier Reef|The Alps|River Nile|
      Eiffel Tower|Big Ben|Buckingham Palace|Statue of Liberty|Golden Gate Bridge|Taj Mahal|Great Wall of China|The Pyramids|The Sphinx|Colosseum|Leaning Tower|Stonehenge|Loch Ness|The White House|Times Square|Machu Picchu|Disneyland|
      North Pole|The Moon|Mars|Atlantis|Bermuda Triangle|Airport|Lighthouse|Theme Park|Seaside|Castle|Supermarket|Hospital|Museum|
      Manchester|Liverpool|Birmingham|Glasgow|Belfast|Oxford|Cambridge|Bath|York|Brighton|Blackpool|Cornwall|Lake District|Scotland|Wales|Ireland|Isle of Wight|Ben Nevis|Snowdon|Hadrian’s Wall|
      Land’s End|White Cliffs of Dover|Giant’s Causeway|Tower of London|Tower Bridge|London Eye|Trafalgar Square|Hyde Park|Wembley|Windsor Castle|Downing Street|Chicago|Miami|Washington|Boston|New Orleans|Texas|Alaska|Florida|Toronto|
      Vancouver|Havana|Lima|Buenos Aires|Moscow|Prague|Vienna|Budapest|Athens|Lisbon|Madrid|Copenhagen|Stockholm|Oslo|Helsinki|Brussels|Geneva|Milan|Florence|Pompeii|
      Marrakesh|Nairobi|Jerusalem|Delhi|Shanghai|Beijing|Seoul|Bali|Melbourne|France|Spain|Italy|Germany|Portugal|Switzerland|Turkey|Russia|Poland|Sweden|Finland|
      Denmark|Netherlands|Belgium|Morocco|Nigeria|South Africa|Ghana|Ethiopia|Peru|Argentina|Chile|Colombia|Cuba|Mexico|Thailand|Vietnam|Nepal|Sri Lanka|South Korea|New Zealand|
      Fiji|Maldives|Barbados|Ibiza|Majorca|Tenerife|Sicily|Easter Island|Galapagos|Transylvania|Siberia|Mount Rushmore|Central Park|Empire State Building|Area 51|Uluru|Sydney Opera House|Notre-Dame|The Louvre|Vatican City|
      Trevi Fountain|Petra|Mount Fuji|Kilimanjaro|Vesuvius|Panama Canal|Dead Sea|South Pole|Zoo|Library|Cinema|Swimming Pool|Train Station|Farm|
      Leeds|Sheffield|Newcastle|Nottingham|Leicester|Bristol|Plymouth|Southampton|Portsmouth|Norwich|Hull|Sunderland|Coventry|Derby|Stoke-on-Trent|Wolverhampton|Exeter|Canterbury|
      Salisbury|Winchester|Chester|Durham|Lancaster|Carlisle|Lincoln|Peterborough|Ipswich|Swansea|Aberdeen|Dundee|Inverness|Stirling|Londonderry|Cork|Galway|Scarborough|
      Whitby|Skegness|Great Yarmouth|Southend|Margate|Bournemouth|Torquay|Newquay|St Ives|Weston-super-Mare|Llandudno|Stratford-upon-Avon|Milton Keynes|Gretna Green|John o’ Groats|Devon|Dorset|Somerset|
      Kent|Essex|Sussex|Norfolk|Suffolk|Yorkshire|Lancashire|Cumbria|Northumberland|Cheshire|The Cotswolds|The New Forest|Peak District|Dartmoor|Exmoor|Yorkshire Dales|The Broads|Scottish Highlands|
      Isle of Skye|Orkney|Shetland|Isle of Man|Jersey|Guernsey|Isles of Scilly|Anglesey|Lundy Island|Windermere|Scafell Pike|Cheddar Gorge|Jurassic Coast|Sherwood Forest|River Thames|River Severn|River Mersey|The Shard|
      The Gherkin|St Paul’s Cathedral|Westminster Abbey|Houses of Parliament|Piccadilly Circus|Covent Garden|Oxford Street|Camden Market|Notting Hill|Soho|Chinatown|Harrods|Hamleys|Madame Tussauds|The O2|Canary Wharf|Greenwich|Kew Gardens|
      London Zoo|The British Museum|Natural History Museum|The Science Museum|King’s Cross|Heathrow|Gatwick|Baker Street|Abbey Road|The Cenotaph|Angel of the North|Blackpool Tower|Alton Towers|Thorpe Park|Chessington|Legoland|Eden Project|Hampton Court|
      Edinburgh Castle|Arthur’s Seat|Balmoral|Sandringham|Chatsworth House|Blenheim Palace|Ironbridge|Humber Bridge|Forth Bridge|Channel Tunnel|Spaghetti Junction|Coronation Street|Silverstone|Old Trafford|Austria|Hungary|Czech Republic|Slovakia|
      Romania|Bulgaria|Croatia|Serbia|Slovenia|Albania|Ukraine|Estonia|Latvia|Lithuania|Luxembourg|Monaco|Liechtenstein|Andorra|San Marino|Malta|Cyprus|Israel|
      Jordan|Lebanon|Saudi Arabia|Qatar|Iran|Iraq|Afghanistan|Pakistan|Bangladesh|Myanmar|Cambodia|Laos|Malaysia|Indonesia|The Philippines|Taiwan|Mongolia|North Korea|
      Kazakhstan|Papua New Guinea|Samoa|Tonga|Tahiti|Bora Bora|Tasmania|Algeria|Tunisia|Libya|Sudan|Uganda|Tanzania|Zanzibar|Zambia|Zimbabwe|Botswana|Namibia|
      Angola|Congo|Cameroon|Senegal|Mali|Mauritius|The Seychelles|Ecuador|Bolivia|Paraguay|Uruguay|Venezuela|Panama|Costa Rica|Guatemala|Honduras|The Bahamas|Bermuda|
      Trinidad|Saint Lucia|Antigua|Dominican Republic|Puerto Rico|Haiti|Greenland|Lapland|Corfu|Crete|Rhodes|Santorini|Mykonos|Sardinia|Corsica|Gran Canaria|Lanzarote|Madeira|
      The Algarve|Costa del Sol|Benidorm|Magaluf|Ayia Napa|Seville|Valencia|Granada|Porto|Naples|Pisa|Turin|Verona|Lake Como|The Vatican|Nice|Cannes|Marseille|
      Lyon|Bordeaux|Versailles|Monte Carlo|Arc de Triomphe|Champs-Élysées|Moulin Rouge|Montmartre|Disneyland Paris|Calais|Bruges|The Hague|Rotterdam|Hamburg|Munich|Cologne|Frankfurt|Black Forest|
      Berlin Wall|Brandenburg Gate|Neuschwanstein Castle|Salzburg|Innsbruck|Zurich|The Matterhorn|Mont Blanc|Krakow|Warsaw|Dubrovnik|Bucharest|Sofia|Kyiv|St Petersburg|The Kremlin|Red Square|Chernobyl|
      Reykjavik|The Blue Lagoon|The Acropolis|Mount Olympus|The Parthenon|Sagrada Familia|Camp Nou|Las Ramblas|The Alhambra|Rialto Bridge|Grand Canal|St Mark’s Square|Spanish Steps|Sistine Chapel|Mount Etna|Gibraltar|Bosphorus|Grand Bazaar|
      Valley of the Kings|Suez Canal|Red Sea|Sharm El Sheikh|Table Mountain|Robben Island|Victoria Falls|The Serengeti|Kruger National Park|Johannesburg|Lagos|Casablanca|Timbuktu|Mecca|Abu Dhabi|Burj Khalifa|Doha|Tehran|
      Baghdad|Damascus|Beirut|Bethlehem|Kathmandu|The Himalayas|Kolkata|Goa|Kerala|Angkor Wat|Hanoi|Ha Long Bay|Phuket|Kuala Lumpur|Jakarta|Borneo|Krakatoa|Manila|
      Macau|The Forbidden City|Terracotta Army|Tiananmen Square|Osaka|Kyoto|Hiroshima|Bondi Beach|Perth|Brisbane|Adelaide|Darwin|Alice Springs|The Outback|Auckland|Wellington|Queenstown|Hobbiton|
      Philadelphia|Detroit|Dallas|Houston|Austin|Atlanta|Nashville|Memphis|Seattle|Portland|Denver|Phoenix|San Diego|Salt Lake City|Roswell|Orlando|Walt Disney World|Universal Studios|
      Kennedy Space Center|Cape Canaveral|Everglades|Key West|Graceland|Alcatraz|Yosemite|Yellowstone|Death Valley|Monument Valley|Route 66|Rocky Mountains|Mississippi River|Hoover Dam|Silicon Valley|Beverly Hills|Venice Beach|Hollywood Sign|
      Broadway|Brooklyn Bridge|Manhattan|The Bronx|Wall Street|Coney Island|Ellis Island|Grand Central Station|Rockefeller Center|Harlem|Madison Square Garden|Capitol Hill|The Pentagon|Lincoln Memorial|California|Nevada|Arizona|Colorado|
      Utah|Kansas|Kentucky|Tennessee|Georgia|Virginia|Ohio|Montana|New Jersey|Vermont|Maine|Quebec|Montreal|Ottawa|Calgary|Nova Scotia|The Yukon|CN Tower|
      Lake Superior|Cancun|Acapulco|Chichen Itza|Tijuana|Copacabana|Christ the Redeemer|Iguazu Falls|Angel Falls|The Andes|Lake Titicaca|Nazca Lines|Patagonia|Santiago|Bogotá|Falkland Islands|Atacama Desert|Gobi Desert|
      Pacific Ocean|Atlantic Ocean|Indian Ocean|Arctic Circle|The Equator|Mariana Trench|Mediterranean|The Caribbean|Bay of Biscay|English Channel|North Sea|Loch Lomond|Lake Geneva|River Seine|River Danube|River Rhine|River Ganges|Europe|
      Africa|Asia|Outer Space|Jupiter|Saturn|The Sun|Narnia|Hogwarts|Wonderland|Gotham City|Neverland|Jurassic Park|Bikini Bottom|Springfield|Middle-earth|School|Classroom|Playground|
      University|Post Office|Police Station|Fire Station|Prison|Court|Town Hall|Church|Cathedral|Mosque|Temple|Graveyard|Park|Beach|Pier|Harbour|Campsite|Hotel|
      Casino|Nightclub|Pub|Café|Restaurant|Chip Shop|Bakery|Butcher’s|Hairdresser’s|Shopping Centre|Petrol Station|Car Park|Car Wash|Motorway Services|Bus Stop|Bridge|Tunnel|Canal|
      Theatre|Art Gallery|Stadium|Gym|Ice Rink|Bowling Alley|Aquarium|Safari Park|Vet’s|Dentist’s|Garden Centre|Allotment|Rubbish Tip|Factory|Office|Bank|Jungle|Desert|
      Forest|Volcano|Waterfall|Cave|Island|Attic|Cellar|Treehouse|Haunted House|Igloo`) },
    games:{ name:"Games", icon:"🎮", about:"Video games, board games and toys.", cloth:"#17142f", mat:["#3b3390","#16122f"], strip:"#4fe0c1", ink:"#0b3b33", icons:["🎮","👾","🎲"], words:list(`
      Minecraft|Mario Kart|Pac-Man|Tetris|Sonic|Zelda|Pokémon|Fortnite|Roblox|The Sims|Donkey Kong|Space Invaders|Lara Croft|Crash Bandicoot|Animal Crossing|Among Us|Angry Birds|Candy Crush|Guitar Hero|Wii Sports|Street Fighter|Halo|Pong|
      Snake|Chess|Draughts|Monopoly|Scrabble|Cluedo|Jenga|Twister|Connect Four|Snakes and Ladders|Operation|Buckaroo|Trivial Pursuit|Pictionary|Charades|Dominoes|Poker|Snap|Solitaire|Bingo|Jigsaw|Noughts and Crosses|Hangman|Hide and Seek|
      Hopscotch|Musical Chairs|Pass the Parcel|Rock Paper Scissors|Tag|Conkers|Marbles|Yo-Yo|Lego|Rubik’s Cube|Frisbee|Kite|Skipping Rope|Teddy Bear|Dice|Joystick|Controller|High Score|Level Up|Game Over|Extra Life|Power-Up|Final Boss|
      Treasure Chest|Dungeon|Joker|Checkmate|Cheat Code|Arcade|Pinball|Escape Room|Quiz|Virtual Reality|
      Super Mario|Luigi|Princess Peach|Bowser|Yoshi|Kirby|Pikachu|Link|Splatoon|Wii Fit|Just Dance|Rock Band|FIFA|Football Manager|Grand Theft Auto|Call of Duty|Overwatch|Rocket League|Fall Guys|Stardew Valley|
      Resident Evil|Assassin’s Creed|God of War|Final Fantasy|Tekken|Mortal Kombat|Gran Turismo|Need for Speed|Lemmings|Frogger|Asteroids|Flappy Bird|Temple Run|Fruit Ninja|Words with Friends|Wordle|Sudoku|Crossword|Minesweeper|Pokémon Go|
      Tamagotchi|Game Boy|PlayStation|Xbox|Nintendo Switch|Risk|Battleship|Mouse Trap|Hungry Hippos|Guess Who?|Kerplunk|Pop-Up Pirate|Articulate|Catan|Carcassonne|Ticket to Ride|Pandemic|Dobble|Uno|Exploding Kittens|
      Top Trumps|Rummy|Blackjack|Go Fish|Old Maid|Beggar My Neighbour|Backgammon|Ludo|Mahjong|Go|Tiddlywinks|Pick-Up Sticks|Blind Man’s Buff|Simon Says|Sleeping Lions|Duck Duck Goose|Stuck in the Mud|British Bulldog|Kiss Chase|I Spy|
      Truth or Dare|Spin the Bottle|Tug of War|Apple Bobbing|Piñata|Crazy Golf|Laser Tag|Paintball|Play-Doh|Barbie|Action Man|Sylvanian Families|Hot Wheels|Scalextric|Etch A Sketch|Fidget Spinner|Spinning Top|Slinky|Water Pistol|Nerf Gun|
      Hula Hoop|Trampoline|Space Hopper|Pogo Stick|Skateboard|Roller Skates|Doll’s House|Jack-in-the-Box|Rocking Horse|Train Set|Puppet|Bubbles|Board|Counter|Timer|Rulebook|Boss Fight|Save Point|Speedrun|Loot Box|
      Mario Party|Wario|Toad|Princess Daisy|Metroid|Mega Man|Bubble Bobble|Bomberman|Dig Dug|Galaga|Centipede|Breakout|Duck Hunt|Rayman|Spyro the Dragon|Earthworm Jim|Worms|Theme Hospital|
      RollerCoaster Tycoon|SimCity|Age of Empires|Command and Conquer|Civilization|Warcraft|Starcraft|Diablo|Skyrim|Fallout|BioShock|Half-Life|Portal|Doom|Quake|Wolfenstein|GoldenEye|Tomb Raider|
      Uncharted|The Last of Us|Horizon Zero Dawn|Ghost of Tsushima|Spider-Man|Batman Arkham|Hogwarts Legacy|Red Dead Redemption|Elden Ring|Dark Souls|Silent Hill|Plants vs. Zombies|Cut the Rope|Doodle Jump|Clash of Clans|Clash Royale|Brawl Stars|
      Subway Surfers|Crossy Road|Geometry Dash|Goat Simulator|Untitled Goose Game|Human: Fall Flat|Overcooked|Cuphead|Hollow Knight|Hades|Celeste|Undertale|Terraria|Valheim|Rust|Garry’s Mod|Counter-Strike|League of Legends|
      Dota|Valorant|Apex Legends|Destiny|Titanfall|Gears of War|Forza|Ridge Racer|Burnout|Wipeout|Micro Machines|Crazy Taxi|Top Spin|Madden|NBA Jam|Tony Hawk|Wii|Wii Remote|
      Nintendogs|Brain Training|Dance Mat|Singstar|Dance Dance Revolution|Beat Saber|Ring Fit|Pikmin|Star Fox|Smash Bros.|Mario Odyssey|Luigi’s Mansion|Ganon|Triforce|Master Chief|Dr. Robotnik|Tails|Knuckles|
      Blanka|Chun-Li|Kratos|Solid Snake|Geralt|Charizard|Bulbasaur|Squirtle|Eevee|Mewtwo|Poké Ball|Creeper|Enderman|Diamond Pickaxe|Battle Bus|Chug Jug|Victory Royale|Impostor|
      Red Shell|Banana Skin|Rainbow Road|Mystery Box|Warp Pipe|Gold Coin|Power Pellet|Health Bar|Hit Points|Experience Points|Inventory|Side Quest|Open World|Respawn|Checkpoint|Lag|Headset|Gaming Chair|
      Streamer|Twitch|Esports|Split Screen|Button Mashing|Combo|Pause|Cutscene|Easter Egg|Pixel|Sprite|Avatar|Skin|Emote|Battle Royale|Platformer|First-Person Shooter|Role Play|
      Racing Game|Beat ’Em Up|Simulator|Commodore 64|ZX Spectrum|Atari|Sega Mega Drive|Dreamcast|Nintendo 64|GameCube|Nintendo DS|PSP|Steam Deck|Oculus Rift|Game Cartridge|Memory Card|Coin Slot|Penny Pusher|
      Claw Machine|Air Hockey|Table Football|Whac-A-Mole|Coconut Shy|Hook-a-Duck|Dodgems|Slot Machine|Roulette|Craps|Baccarat|Bridge|Whist|Cribbage|Canasta|Hearts|Spades|Clubs|
      Diamonds|Patience|Cheat|Pontoon|Newmarket|Racing Demon|Spoons|Slapjack|Crazy Eights|Gin Rummy|Happy Families|Pairs|Flashcards|Ace of Spades|Royal Flush|Full House|Poker Chip|Dealer|
      Shuffle|House of Cards|Pass the Pigs|Yahtzee|Boggle|Bananagrams|Upwords|Rummikub|Othello|Reversi|Mastermind|Stratego|Game of Life|The Game of Goose|Frustration|Sorry!|
      Downfall|Perfection|Crossfire|Crocodile Dentist|Pie Face|Bop It|Simon|Speak Out|Cards Against Humanity|Taboo|Cranium|Balderdash|Scattergories|Outburst|Linkee|Who’s in the Bag?|Telestrations|
      Codenames|Dixit|Azul|Splendor|Wingspan|Dominion|Agricola|Terraforming Mars|Gloomhaven|Settlers|Betrayal|Werewolf|Mafia|Coup|The Resistance|Love Letter|Sushi Go!|Skull|
      Cockroach Poker|Camel Up|King of Tokyo|Rhino Hero|Perudo|Shut the Box|Chinese Chequers|Nine Men’s Morris|Mancala|Shogi|Bagatelle|Shove Ha’penny|Skittles|Quoits|Boules|Horseshoes|Cornhole|
      Beer Pong|Giant Jenga|Swingball|French Cricket|Kerby|Wall Ball|Forty Forty|Kick the Can|Capture the Flag|Grandma’s Footsteps|Red Light, Green Light|Oranges and Lemons|Ring a Ring o’ Roses|Hokey Cokey|Musical Statues|Musical Bumps|
      Pin the Tail|Chinese Whispers|Wink Murder|Murder Mystery|Who Am I?|Twenty Questions|Would You Rather|Two Truths and a Lie|Consequences|Dots and Boxes|Paper Aeroplane|Cat’s Cradle|Fortune Teller|Jacks|Leapfrog|Piggyback|Wheelbarrow Race|Limbo|
      Water Balloon|Snowball Fight|Sandcastle|Swing|Slide|Seesaw|Roundabout|Climbing Frame|Monkey Bars|Zip Line|Sandpit|Ball Pit|Bouncy Castle|Go-Karting|Remote Control Car|Toy Soldier|Transformers|
      Power Rangers|Teenage Turtles|My Little Pony|Care Bears|Cabbage Patch Kids|Beanie Babies|Furby|Polly Pocket|Bratz|Playmobil|Meccano|K’Nex|Stickle Bricks|Duplo|Lego Star Wars|Brio|Thomas the Tank Engine|Hornby|
      Matchbox Car|Toy Kitchen|Toy Garage|Fuzzy Felt|Spirograph|Magna Doodle|Mr Potato Head|Stretch Armstrong|Glo Worm|Tiny Tears|Baby Annabell|Loom Bands|Pogs|Football Stickers|Pokémon Cards|Yu-Gi-Oh!|Beyblade|Bakugan|
      Warhammer|Dungeons and Dragons|Twenty-Sided Dice|Dungeon Master|Magic: The Gathering|Juggling Balls|Diabolo|Kaleidoscope|View-Master|Magic 8 Ball|Whoopee Cushion|Silly Putty|Slime|Bouncy Ball|Boomerang|Catapult|Pea Shooter|Cap Gun|
      Lightsaber|Dressing-Up Box|Word Search|Spot the Difference|Dot-to-Dot|Colouring Book|Maze|Riddle|Brain Teaser|Tongue Twister|Pub Quiz|Tombola|Raffle|Lucky Dip|Bingo Caller|Scratch Card|Lottery|Winner|
      Referee|Tiebreak|Forfeit|Time Out|Sore Loser|House Rules|Roll a Six|Get Out of Jail Free|Mayfair|Park Lane|Colonel Mustard|Miss Scarlett|Professor Plum|Lead Piping|Triple Word Score`) },
    magic:{ name:"Fairy Tales", icon:"🐉", about:"Dragons, wizards, castles and curses.", cloth:"#241238", mat:["#6b2f8f","#241038"], strip:"#c9b2ff", ink:"#36145a", icons:["✨","🐉","🏰"], words:list(`
      Dragon|Unicorn|Wizard|Witch|Fairy|Mermaid|Giant|Goblin|Troll|Elf|Dwarf|Ogre|Vampire|Werewolf|Ghost|Zombie|Mummy|Phoenix|Pegasus|Griffin|Kraken|Yeti|Cyclops|Medusa|Genie|Leprechaun|Tooth Fairy|Santa Claus|Jack Frost|Humpty Dumpty|
      Snow White|Sleeping Beauty|Rapunzel|Goldilocks|Red Riding Hood|Big Bad Wolf|Three Little Pigs|Jack and Jill|Beanstalk|Gingerbread Man|Pinocchio|Peter Pan|Tinker Bell|Captain Hook|Robin Hood|King Arthur|Merlin|Excalibur|Puss in Boots|
      Pied Piper|Ugly Duckling|Frog Prince|Wicked Stepmother|Prince Charming|Fairy Godmother|Glass Slipper|Magic Mirror|Poisoned Apple|Spinning Wheel|Flying Carpet|Crystal Ball|Magic Wand|Broomstick|Cauldron|Potion|Spell|Curse|
      Invisibility Cloak|Treasure Map|Pirate Ship|Secret Door|Enchanted Forest|Castle|Tower|Moat|Knight|Throne|Crown|Three Wishes|Happily Ever After|
      Sorcerer|Enchantress|Warlock|Sprite|Gnome|Imp|Hobbit|Centaur|Minotaur|Hydra|Gargoyle|Banshee|Sea Monster|Headless Horseman|Sandman|Father Time|Mother Goose|Old King Cole|Little Bo Peep|Little Miss Muffet|
      Jack and the Beanstalk|Hansel and Gretel|Rumpelstiltskin|Thumbelina|Tom Thumb|Cinderella|Aladdin|Ali Baba|Sinbad|The Little Mermaid|Beauty and the Beast|The Snow Queen|The Nutcracker|Princess and the Pea|The Tin Soldier|The Magic Porridge Pot|Emperor’s New Clothes|Billy Goats Gruff|The Seven Dwarfs|
      Alice in Wonderland|Mad Hatter|White Rabbit|Cheshire Cat|Queen of Hearts|Wicked Witch|Tin Man|Scarecrow|Cowardly Lion|Yellow Brick Road|Ruby Slippers|Neverland|Camelot|Lady of the Lake|Round Table|Sherwood Forest|Friar Tuck|Maid Marian|Sheriff of Nottingham|Lost Boys|
      Evil Queen|Princess|Jester|Court Magician|Royal Ball|Pumpkin Coach|Midnight|Golden Egg|Magic Beans|Magic Lamp|Magic Carpet|Spell Book|Love Potion|Wishing Well|Dragon’s Egg|Fire Breath|Treasure|Dungeon|Drawbridge|Secret Passage|
      Haunted House|Gingerbread House|Straw House|Breadcrumbs|Woodcutter|Candlestick|Talking Mirror|Fairy Dust|Fairy Ring|Toadstool|Shooting Star|Rainbow|Pot of Gold|Golden Goose|Black Cat|Crystal Cave|Cloak|Sword in the Stone|Once Upon a Time|True Love’s Kiss|
      Hundred Year Sleep|Seven League Boots|
      Ghoul|Skeleton|Spirit|Spectre|Shape-Shifter|Familiar|Necromancer|Alchemist|Druid|Seer|Fortune Teller|Oracle|Magician|Illusionist|Apprentice|Archmage|Elf King|
      Ice Palace|Winter Witch|Fairy Queen|Pixie|Brownie|Nymph|Gremlin|Bogeyman|Basilisk|Chimera|Cerberus|Sphinx|Siren|Harpy|Faun|Satyr|Golem|Wyvern|
      Hippogriff|Jabberwocky|Loch Ness Monster|Bigfoot|Abominable Snowman|Frankenstein|Dracula|Mr Hyde|Swamp Monster|Three-Headed Dog|Talking Cat|Talking Tree|White Stag|Black Unicorn|Winged Horse|Giant Spider|Giant Squid|Sea Serpent|
      Fire Dragon|Ice Dragon|Baby Dragon|Dragon Slayer|Dragon’s Lair|Dragon Scales|Unicorn Horn|Phoenix Feather|Mermaid’s Tail|Troll Bridge|Goblin Market|Elven Cloak|Dwarf Mine|Giant’s Castle|Witch’s Hat|Witch’s Cottage|Wizard’s Tower|Wizard’s Beard|
      Wizard’s Staff|School of Magic|Sorting Hat|Hogwarts|Dumbledore|Gandalf|Gollum|Bilbo Baggins|Frodo|Aslan|The White Witch|The Wardrobe|Narnia|Middle-earth|Oz|Dorothy|Toto|Glinda|
      Munchkin|Flying Monkey|Ruby|Emerald City|Tornado|Mary Poppins|Nanny McPhee|Matilda|The BFG|Willy Wonka|Golden Ticket|The Grinch|Scrooge|Rudolph|Elf on the Shelf|Father Christmas|Mrs Claus|
      Santa’s Grotto|Sleigh|Flying Reindeer|North Pole|Snowman|Easter Bunny|Cupid|Cupid’s Arrow|Grim Reaper|Mother Nature|Lady Luck|Man in the Moon|Little Boy Blue|Little Jack Horner|Little Tommy Tucker|Mary Had a Little Lamb|
      Baa Baa Black Sheep|Hey Diddle Diddle|Hickory Dickory Dock|Three Blind Mice|Incy Wincy Spider|Itsy Bitsy Spider|Simple Simon|Georgie Porgie|Wee Willie Winkie|Old Mother Hubbard|Mary, Mary|Tom, Tom|Tweedledum|Tweedledee|The March Hare|The Dormouse|The Caterpillar|The Jabberwock|
      Looking Glass|Rabbit Hole|Drink Me|Eat Me|Tea Party|The Mock Turtle|Mr Tumnus|Peter Rabbit|The Gruffalo|The Three Bears|Porridge Bowl|Chicken Licken|The Little Red Hen|Town Mouse|Country Mouse|Tortoise and the Hare|The Boy Who Cried Wolf|
      The Golden Touch|King Midas|Pandora’s Box|Trojan Horse|Achilles’ Heel|Icarus|Hercules|Zeus|Poseidon|Hades|Athena|Aphrodite|Apollo|Hermes|Thor|Thor’s Hammer|Loki|Odin|
      Valkyrie|Viking Longship|Robin Goodfellow|Oberon|Titania|Puck|Prospero|The Three Witches|Macbeth|Morgan le Fay|Lancelot|Guinevere|Sir Galahad|The Green Knight|The Holy Grail|Little John|Will Scarlet|Dick Turpin|
      Lady Godiva|Saint George|Nessie|Finn McCool|The Blarney Stone|Atlantis|El Dorado|Shangri-La|Fountain of Youth|Philosopher’s Stone|Elixir of Life|Truth Serum|Sleeping Potion|Shrinking Potion|Growing Potion|Eye of Newt|Toe of Frog|Bat Wing|
      Spider’s Web|Full Moon|Blue Moon|Midnight Feast|Witching Hour|Halloween|Trick or Treat|Jack-o’-Lantern|Apple Bobbing|Costume Party|Masked Ball|Magic Trick|Magic Show|Magician’s Assistant|Rabbit from a Hat|Top Hat|Pack of Cards|Disappearing Act|
      Sawn in Half|Mind Reader|Hypnotist|Abracadabra|Hocus Pocus|Open Sesame|Hey Presto|Bibbidi-Bobbidi-Boo|Tarot Card|Ouija Board|Palm Reading|Tea Leaves|Horoscope|Star Sign|Dreamcatcher|Lucky Charm|Four-Leaf Clover|Rabbit’s Foot|
      Lucky Horseshoe|Wishbone|Broken Mirror|Evil Eye|Voodoo Doll|Magic Ring|Magic Sword|Magic Flute|Magic Harp|Magic Mushroom|Magic Roundabout|Magic Paintbrush|Magic Key|Singing Sword|Dancing Shoes|Red Shoes|Seven Swans|
      The Wild Swans|The Little Match Girl|The Fisherman’s Wife|The Goose Girl|Rose Red|Bluebeard|The Golden Fleece|Argonauts|The Arabian Nights|Scheherazade|Genie’s Bottle|Sultan|Vizier|Forty Thieves|Desert Palace|Buried Treasure|Skull Island|Jolly Roger|
      Long John Silver|Blackbeard|Davy Jones|Message in a Bottle|Pirate’s Parrot|Ghost Ship|Lighthouse Keeper|Mermaid Lagoon|Underwater City|Cloud Castle|Secret Garden|Maze|Tree House|Hollow Tree|Mushroom House|Toadstool Ring|Fairy Lights|Fairy Wings|
      Fairy Cake|Wishing Star|Birthday Wish|Silver Slipper|Golden Key|Golden Apple|Golden Harp|Golden Crown|Royal Wedding|Coronation|Crown Jewels|Sceptre|Royal Guard|Suit of Armour|Shining Armour|Jousting|Battering Ram|Castle Ghost|
      Headless Ghost|Creaky Door|Suspicious Butler|Cobweb|Owl Post|Raven’s Nest|Night Mare|Lost Kingdom|Evil Twin|Wicked Uncle|Long-Lost Prince|Talking Animals|Time Machine|Parallel World|Invisible Man|Giant Peach|Enormous Turnip|Gold Coins|
      Fools’ Gold|Changeling|Love at First Sight|The Moral of the Story|The End`) },
    scifi:{ name:"Sci-Fi", icon:"🚀", about:"Starships, robots, portals and distant worlds.", cloth:"#0b141f", mat:["#1b3248","#09101a"], strip:"#102436", ink:"#63f5ff", icons:["🚀","🛸","🤖"], words:list(`
      Starship|Nebula|Android|Cyborg|Clone|Laser|Portal|Hologram|Asteroid|Comet|Pulsar|Quasar|Eclipse|Orbit|Gravity|Vacuum|Airlock|Thruster|Starport|Warp|Beacon|Probe|Drone|Rover|Satellite|Station|Colony|Outpost|
      Dome|Bunker|Reactor|Plasma|Photon|Ion|Antimatter|Singularity|Black Hole|Wormhole|Supernova|Galaxy|Cosmos|Void|Horizon|Exoplanet|Moonbase|Terraform|Biosphere|Cryosleep|Stasis|Teleport|Shuttle|Paradox|Timeline|Future|Dystopia|Utopia|
      Mutant|Alien|Martian|Saucer|Abduction|Contact|Signal|Radar|Scanner|Visor|Spacesuit|Jetpack|Raygun|Shield|Turret|Mech|Exosuit|Nanobot|Microchip|Mainframe|Circuit|Sensor|Glitch|Synthetic|Spire|Monolith|Starlight|Lightyear|
      Spaceship|Rocket|Lander|Capsule|Escape Pod|Mothership|Flying Saucer|Cockpit|Autopilot|Countdown|Launchpad|Liftoff|Splashdown|Zero Gravity|Spacewalk|Astronaut|Cosmonaut|Mission Control|
      Space Station|Space Race|Moon Landing|Moon Buggy|Telescope|Observatory|Meteor|Meteorite|Meteor Shower|Milky Way|Andromeda|Solar System|Solar Flare|Solar Sail|Solar Panel|Big Bang|Dark Matter|Dark Energy|
      Red Giant|White Dwarf|Neutron Star|Red Planet|Mercury|Venus|Jupiter|Saturn|Uranus|Neptune|Pluto|Crater|Atmosphere|Stratosphere|Star Map|Star Cruiser|Starfighter|Space Pirate|
      Bounty Hunter|Smuggler|Rebel|Empire|Federation|Captain|Crew|First Officer|Engineer|Hyperspace|Hyperdrive|Light Speed|Force Field|Tractor Beam|Lightsaber|Blaster|Phaser|Stun Gun|
      Death Ray|Ray Shield|Deflector|Torpedo|Missile|Explosion|Self-Destruct|Red Alert|Robot|Robot Dog|Robot Butler|Killer Robot|Chatbot|Algorithm|Neural Link|Virtual World|Simulation|
      Matrix|Hacker|Virus|Firewall|Supercomputer|Quantum|Atom|Electron|Neutron|Nuclear|Fusion|Fission|Radiation|Uranium|Antigravity|Magnet|Force|Laboratory|
      Mad Scientist|Test Tube|Microscope|Experiment|Formula|Serum|Antidote|DNA|Gene|Chromosome|Dinosaur DNA|Petri Dish|Brain in a Jar|Bionic Arm|X-Ray Vision|Shrink Ray|Giant Insect|
      Time Machine|Time Travel|Time Loop|Time Lord|TARDIS|Dalek|Cyberman|Sonic Screwdriver|Spock|Captain Kirk|Klingon|Darth Vader|Yoda|Luke Skywalker|Princess Leia|Chewbacca|Stormtrooper|Death Star|
      Millennium Falcon|Jedi|Ewok|E.T.|Predator|Godzilla|Transformer|Terminator|RoboCop|Wall-E|Buzz Lightyear|Thunderbirds|Red Dwarf|Hitchhiker|Doctor Who|Star Trek|The X-Files|Roswell|
      Area 51|Crop Circle|UFO|Little Green Men|Alien Egg|Alien Invasion|First Contact|Tentacle|Antenna|Third Eye|Telepathy|Telekinesis|Mind Control|Parasite|Hive Mind|Shapeshifter|Body Snatcher|
      Doppelganger|Hoverboard|Hovercar|Flying Car|Self-Driving Car|Monorail|Submarine|Space Elevator|Conveyor|Moon Cheese|Space Food|Food Pill|Smart Watch|Headset|Touchscreen|Password|Barcode|
      Fingerprint|Retina Scan|Control Panel|Big Red Button|Lever|Joystick|Battery|Generator|Power Cell|Crystal|Metal|Chrome|Neon|Silver Suit|Helmet|Gravity Boots|Oxygen|Hydrogen|
      Helium|Nitrogen|Evolution|Extinction|Apocalypse|Wasteland|Survivor|Zombie|Underground City|Ice Planet|Desert Planet|Ocean Planet|Twin Suns|Two Moons|Galactic Council|Prime Directive|Secret Base|Distress Call|
      Morse Code|Translator|Universe|Multiverse|Dimension|Infinity|Destiny|Tomorrow|Year 3000|
      Alien Autopsy|Abandoned Ship|Airship|Alien Language|Anomaly|Arena|Armour|Ash Cloud|Assimilation|Astronomer|Aurora|Automaton|Ballistics|Bio-Dome|Black Market|Blueprint|Brainwave|
      Bridge|Brain Scan|Cargo Bay|Chemical|Chimera|Chrononaut|Clone Army|Cloud City|Code Breaker|Cogs|Command Centre|Communicator|Computer|Constellation|Containment|Coordinates|Core|
      Cosmic Ray|Crash Landing|Cryogenics|Cyberspace|Data|Debris|Decoy|Delta Wave|Diagnostic|Docking Bay|Double Agent|Dwarf Planet|Earthling|Electromagnet|Emperor|Energy Beam|Engine Room|Entropy|
      Equation|Escape Velocity|Exile|Explorer|Extraterrestrial|Fallout|Flux|Fossil|Frequency|Fuel Tank|Future Self|Galactic Map|Gamma Ray|Gas Giant|Geiger Counter|Genetics|Ghost Signal|Giant Robot|
      Glow|Goggles|GPS|Gyroscope|Halley’s Comet|Hangar|Hazmat Suit|Heat Shield|Hibernation|High Council|Holodeck|Homeworld|Hull|Humanoid|Hybrid|Impact|Implant|Infrared|
      Interstellar|Intruder|Isotope|Jump Gate|Kepler|Landing Gear|Lava Planet|Life Form|Life Support|Lightning|Lunar Module|Machine|Mars Rover|Maze|Memory Chip|Mercenary|Meteor Strike|
      Mirror World|Molecule|Moon Rock|Mutation|Navigator|Neuron|Night Vision|Nova|Nucleus|Oil|Orb|Organism|Overlord|Oxygen Tank|Particle|Periscope|Phase Shift|Pilot|
      Pioneer|Planet|Power Surge|Propulsion|Prototype|Quarantine|Radio Wave|Reboot|Recon|Re-entry|Remote Control|Replicator|Resistance|Ringworld|Rocket Fuel|Rogue Planet|Sabotage|Sandworm|
      Scavenger|Scientist|Scout|Settlers|Shockwave|Silo|Siren|Slime|Sonic Boom|Space Dust|Space Junk|Space Lizard|Space Tourist|Space Whale|Spark|Specimen|Stardust|Stargate|
      Stealth|Storm|Stowaway|Sunspot|Superhero|Swarm|Symbiote|Technology|Terminal|Thermal|Toxic Waste|Tracker|Transmission|Trench Run|Trooper|Turbine|Ultraviolet|
      Upload|Vaccine|Vapour|Vortex|Voyage|Voyager|Warlord|Warning Light|Weather Machine|Weightless|X-Ray|Zap|Zero Hour`) },
    folklore:{ name:"Folklore", icon:"🦊", about:"Myths, spirits, tall tales and ancient legends.", cloth:"#291711", mat:["#663322","#24120d"], strip:"#e6a874", ink:"#3a170a", icons:["🦊","🕯️","🪶"], words:list(`
      Banshee|Kelpie|Selkie|Spriggan|Pixie|Kobold|Pooka|Dryad|Nymph|Satyr|Centaur|Minotaur|Sphinx|Chimera|Hydra|Siren|Harpy|Basilisk|Roc|Kitsune|Tengu|Kappa|Tanuki|Oni|Valkyrie|Jotun|Fenrir|Boggart|
      Wyvern|Manticore|Anansi|Baba Yaga|Domovoi|Rusalka|Wendigo|Chupacabra|Bigfoot|Nessie|Mothman|Golem|Djinn|Ifrit|Garuda|Naga|Thunderbird|Jackalope|Imp|Changeling|Phantom|Wraith|Poltergeist|Will-o-Wisp|Crossroads|Stone Circle|Cairn|Barrow|
      Labyrinth|Underworld|Valhalla|Olympus|Avalon|El Dorado|Shangri-La|Fountain|Relic|Talisman|Amulet|Rune|Grimoire|Oracle|Prophecy|Riddle|Fable|Ballad|Trickster|Hearth|Lantern|Raven|Stag|Silver|Mistletoe|Rowan|Solstice|Harvest|
      Green Man|Jack Frost|Jack in the Green|Herne the Hunter|Black Shuck|Hellhound|Cerberus|Pegasus|Unicorn|Phoenix|Griffin|Kraken|Leviathan|Sea Serpent|Mermaid|Merman|Yeti|Loch Ness Monster|
      Beast of Bodmin|Cyclops|Medusa|Gorgon|Titan|Zeus|Hera|Poseidon|Hades|Athena|Ares|Apollo|Artemis|Hermes|Aphrodite|Dionysus|Hercules|Achilles|
      Odysseus|Perseus|Theseus|Jason|Icarus|Daedalus|Orpheus|Persephone|Narcissus|Pandora|Prometheus|Atlas|Midas|Trojan Horse|Golden Fleece|Argonaut|Odin|Thor|
      Loki|Freya|Baldur|Ragnarok|Yggdrasil|Asgard|Bifrost|Mjolnir|Troll|Dwarf|Elf|Giant|Ogre|Goblin|Hobgoblin|Redcap|Gnome|Leprechaun|
      Clurichaun|Fairy|Fairy Ring|Fairy Queen|Brownie|Bugbear|Bogeyman|Ghoul|Ghost|Spectre|Vampire|Werewolf|Zombie|Mummy|Skeleton|Headless Horseman|Grim Reaper|Witch|
      Wizard|Warlock|Druid|Shaman|Merlin|King Arthur|Excalibur|Lancelot|Guinevere|Camelot|Holy Grail|Round Table|Green Knight|Lady of the Lake|Beowulf|Grendel|Robin Hood|Little John|
      Maid Marian|Friar Tuck|Saint George|Saint Patrick|Saint Andrew|Lady Godiva|Dick Whittington|Gog and Magog|Finn McCool|Cú Chulainn|Tír na nÓg|Ceridwen|Taliesin|Red Dragon|Giant’s Causeway|Stonehenge|Glastonbury Tor|Standing Stone|
      Burial Mound|Maypole|May Queen|Morris Dancer|Wicker Man|Corn Dolly|Scarecrow|Bonfire|Midsummer|Midwinter|Equinox|Yule Log|Wassail|Holly|Ivy|Oak|Hawthorn|Elder|
      Willow|Nightshade|Mandrake|Wolfsbane|Toadstool|Four-Leaf Clover|Horseshoe|Black Cat|Magpie|Cuckoo|Owl|Crow|Hare|Wolf|Serpent|Dragon|Dragon Slayer|Cauldron|
      Broomstick|Crystal Ball|Potion|Spell|Curse|Hex|Charm|Blessing|Omen|Evil Eye|Lucky Charm|Wishing Well|Wishbone|Full Moon|Midnight|Twilight|Mist|Marsh|
      Moor|Enchanted Forest|Hollow Hill|Cave|Waterfall|Lake Monster|Treasure|Crock of Gold|Magic Ring|Magic Harp|Seven Sisters|Ra|Anubis|Osiris|Isis|Horus|Bastet|Cleopatra|
      Pharaoh|Pyramid|Scarab|Ganesh|Shiva|Vishnu|Hanuman|Monkey King|Jade Rabbit|Chinese Dragon|Quetzalcoatl|Thunder God|Sun God|Moon Goddess|Rain Dance|Totem Pole|Dreamcatcher|Spirit Guide|
      Coyote|Tortoise|Anansi’s Web|Rainbow Serpent|Genie|Magic Lamp|Flying Carpet|Sinbad|Ali Baba|Paul Bunyan|Johnny Appleseed|Jersey Devil|Bloody Mary|Ghost Ship|Flying Dutchman|Davy Jones|Bermuda Triangle|Atlantis|
      Lost City|Fountain of Youth|Tooth Fairy|Sandman|Father Time|Old Nick|Pied Piper|Storyteller|Campfire|Legend|Myth|Saga|Superstition|Ancestor|Hero|Villain|Quest|Sacrifice|
      Immortal|Spirit|Soul|Afterlife|River Styx|Ferryman|Underwater Kingdom|
      Abbey Ruins|Alchemist|Apple of Discord|Arrow|Axe|Battlefield|Bard|Beanstalk|Bear|Beltane|Boar|Boatman|Bride|Bridge|Burning Bush|Candle|Castle|Cat Sìth|
      Cave Painting|Chalice|Chariot|Church Bell|Cloak|Clover|Cottage|Crown|Crystal|Curfew|Cursed Mirror|Dagger|Demon|Dolmen|Doppelganger|Dragon’s Hoard|Dragon’s Tooth|Drum|
      Eagle|Echo|Eclipse|Elf Arrow|Enchantress|Ember|Evil Twin|Fairy Godmother|Familiar|Feast|Feather|Fire Spirit|Firebird|Flood|Fog|Folk Dance|Folk Song|
      Forest Spirit|Fortune Teller|Fox|Frog Prince|Frost Giant|Gallows|Gargoyle|Gateway|Giantess|Goblet|Goblin King|Golden Apple|Golden Bough|Golden Goose|Gravedigger|Great Flood|Halloween|
      Hammer|Haunted Mill|Hedge Witch|Helmet|Hermit|Highwayman|Horn|Hunter|Huntress|Ice Giant|Idol|Incantation|Island|Jester|Jewel|Key|King|Knight|
      Lake|Lammas|Lamp|Lightning|Lost Child|Love Potion|Lullaby|Lyre|Magic Mirror|Maiden|Mask|Masquerade|Maze|Mead|Messenger|Milkmaid|Miller’s Daughter|Mine Spirit|
      Minstrel|Mischief|Moon|Mountain King|Nine Worlds|Nightmare|Nursery Rhyme|Oath|Old Crone|Old Oak|Outlaw|Pan Pipes|Parchment|Pilgrim|Pirate|Plague|Poisoned Apple|Procession|
      Prophet|Queen|Rapunzel|Ravens’ Tower|Revenge|Ritual|River Spirit|Robin Redbreast|Rooster|Sage|Samhain|Sandstorm|Sea Shanty|Sea Witch|Secret Name|Seer|Seventh Son|Shadow|
      Shape-Shifter|Shield|Ship Burial|Shrine|Silver Bullet|Silver Branch|Sleeping King|Smuggler|Snake Charmer|Snow Maiden|Sorcerer|Spindle|Spider|Spring|Staff|Star|Stone|Storm|
      Sun Chariot|Swan Maiden|Sword|Talking Bird|Tapestry|Tavern|Temple|Thirteen|Thunder|Tomb|Torch|Tower|Traveller|Tree of Life|Tribe|Trident|Tunnel|Turnip Lantern|
      Twins|Village|Volcano|Wanderer|Warrior|Water Horse|Well|West Wind|White Hare|White Horse|White Lady|Wild Hunt|Wise Woman|Wishing Tree|Wolf Moon|Wood Nymph|Wooden Horse|World Serpent|
      World Tree`) },
    crafts:{ name:"Art & Craft", icon:"🎨", about:"Paints, clay, textiles, tools and studio creations.", cloth:"#0e2824", mat:["#215c53","#0b211e"], strip:"#f7c2cf", ink:"#4a1224", icons:["🎨","🧶","🏺"], words:list(`
      Canvas|Easel|Palette|Brush|Pigment|Acrylic|Gouache|Pastel|Charcoal|Inkwell|Sketch|Doodle|Portrait|Mural|Fresco|Mosaic|Collage|Stencil|Woodcut|Etching|Lithograph|Silhouette|Origami|Papercraft|Calligraphy|Pottery|Ceramics|Clay|
      Kiln|Glaze|Enamel|Porcelain|Terracotta|Vase|Sculpture|Marble|Bronze|Chisel|Mallet|Carving|Lathe|Joinery|Veneer|Varnish|Lacquer|Gilding|Loom|Tapestry|Quilt|Patchwork|Crochet|Knitting|Macrame|Embroidery|Needle|Thimble|
      Spool|Bobbin|Yarn|Thread|Linen|Velvet|Silk|Felt|Batik|Indigo|Ochre|Crimson|Cobalt|Ivory|Dye|Stitch|Seam|Pleat|Pattern|Motif|Beadwork|Ribbon|Stained Glass|Diorama|Filigree|Cameo|Frame|Gallery|
      Paint|Paintbrush|Watercolour|Oil Paint|Spray Paint|Poster Paint|Finger Painting|Face Paint|Paint Roller|Paint by Numbers|Colour Wheel|Primary Colour|Shade|Shadow|Highlight|Outline|Perspective|Landscape|
      Still Life|Self-Portrait|Selfie|Caricature|Cartoon|Comic Strip|Graffiti|Street Art|Pop Art|Abstract|Cubism|Impressionism|Surrealism|Masterpiece|Mona Lisa|The Scream|Sunflowers|Water Lilies|
      Starry Night|The Thinker|Statue|Bust|Plinth|Museum|Exhibition|Auction|Artist|Art Teacher|Art Class|Model|Muse|Studio|Apron|Smock|Beret|Pencil|
      Coloured Pencil|Crayon|Chalk|Felt Tip|Highlighter|Fountain Pen|Biro|Ink|Rubber|Sharpener|Ruler|Protractor|Compass|Set Square|Sketchbook|Notebook|Scrapbook|Tracing Paper|
      Graph Paper|Tissue Paper|Crepe Paper|Wrapping Paper|Wallpaper|Cardboard|Cardboard Box|Egg Box|Paper Plate|Paper Chain|Paper Plane|Paper Crane|Paper Doll|Snowflake|Papier Mâché|Glue|Glue Stick|
      Glue Gun|Glitter|Sequin|Sticker|Stamp|Sticky Tape|Masking Tape|Double-Sided Tape|Stapler|Hole Punch|Paper Clip|Drawing Pin|Scissors|Scalpel|Craft Knife|Guillotine|Pipe Cleaner|Pom-Pom|
      Googly Eyes|Lolly Stick|Cotton Wool|Cotton Bud|String|Twine|Rope|Knot|Bow|Button|Zip|Velcro|Hook and Eye|Popper|Safety Pin|Pin Cushion|Tape Measure|Sewing Machine|
      Sewing Box|Dressmaker|Tailor|Mannequin|Fabric|Cotton|Wool|Leather|Denim|Lace|Satin|Tweed|Tartan|Fleece|Hessian|Nylon|Polyester|Polka Dot|
      Stripes|Paisley|Floral|Camouflage|Tie-Dye|Applique|Cross Stitch|Hem|Cuff|Collar|Pocket|Patch|Darning|Knitting Needle|Crochet Hook|Ball of Wool|Woolly Hat|Bobble Hat|
      Christmas Jumper|Scarf|Mittens|Tea Cosy|Cushion|Curtain|Rug|Blanket|Spinning Wheel|Weaving|Basket|Wicker|Raffia|Friendship Bracelet|Necklace|Earring|Brooch|
      Bead|Pearl|Gemstone|Goldsmith|Silversmith|Blacksmith|Anvil|Forge|Hammer|Nail|Screw|Screwdriver|Saw|Drill|Pliers|Spanner|Sandpaper|Spirit Level|
      Workbench|Toolbox|Vice|Plane|Carpenter|Sawdust|Plywood|Driftwood|Birdhouse|Shelf|Rocking Chair|Dovetail|Wood Glue|Totem|Whittling|Potter’s Wheel|Teapot|Mug|
      Bowl|Plate|Plant Pot|Tile|Brick|Plaster|Plasticine|Play-Doh|Salt Dough|Sandcastle|Ice Sculpture|Pumpkin Carving|Snowman|Balloon Animal|Candle|Wax|Soap|Wreath|
      Bauble|Tinsel|Bunting|Garland|Bouquet|Dried Flowers|Pressed Flower|Daisy Chain|Terrarium|Flower Arranging|Cake Decorating|Icing|Gingerbread House|Photograph|Camera|Darkroom|Negative|Polaroid|
      Photo Frame|Photo Album|Birthday Card|Greetings Card|Invitation|Envelope|Bookmark|Bookbinding|Typography|Alphabet|Signature|Lettering|Quill|Parchment|Wax Seal|Printing Press|Screen Print|Linocut|
      Potato Print|Rubber Stamp|Puppet|Sock Puppet|Marionette|Mask|Costume|Kite|Model Aeroplane|Model Railway|Doll’s House|Lego|Jigsaw|Dreamcatcher|Wind Chime|Mobile|Lampshade|
      Lantern|Stepping Stone|Decoupage|Upcycling|Car Boot Sale|Craft Fair|Blueprint|Architect|Designer|Animator|Illustrator|Logo|Poster|Billboard|Tattoo|Henna|Nail Art|Make-Up|
      Acorn Cup|Adhesive|Airbrush|Aluminium Foil|Angle Grinder|Antique|Arrowhead|Art Deco|Art Nouveau|Autograph|Axe|Badge|Bag|Balsa Wood|Bamboo|Bark Rubbing|Baseboard|Bath Bomb|
      Beeswax|Bell|Belt|Bias Binding|Blackboard|Blank Page|Blow Torch|Blu Tack|Bodkin|Bottle|Box Frame|Bracelet|Braid|Brass Rubbing|Bridal Veil|Bridle|Brushstroke|Bubble Wrap|
      Buckle|Bulldog Clip|Cabinet|Cable Knit|Calico|Camera Obscura|Candlewick|Cape|Card|Carpet|Cartridge Paper|Cashmere|Casting|Chainmail|Chair|Christmas Cracker|Christmas Stocking|Clapboard|
      Clasp|Claw Hammer|Clip Art|Clock|Cloth|Coaster|Cog|Colouring Book|Comb|Concrete|Copper|Coral|Corduroy|Cork Board|Corsage|Corset|Cotton Reel|Crown|
      Crystal|Cutlery|Design|Doily|Doorstop|Dot-to-Dot|Dowel|Draughtsman|Dress|Dressing Gown|Easter Bonnet|Egg Painting|Elastic|Embossing|Engraving|Eraser|Etch A Sketch|
      Eyelet|Fan|Feather|File|Fimo|Fingerprint|Flag|Flip Book|Flowerpot|Foam|Fringe|Fur|Fuse Wire|Gingham|Glass Blowing|Gold Leaf|Goose Feather|Grout|
      Guy Fawkes|Hacksaw|Hammock|Handkerchief|Hat|Hinge|Hoop|Horsehair|Inlay|Ironing Board|Jeweller|Jute|Key Ring|Kimono|Knitwear|Ladder|Laminator|Leaf Print|
      Lid|Locket|Magnet|Mandala|Map|Marker Pen|Mat|Measuring Jug|Medal|Melted Crayon|Metalwork|Millinery|Mirror|Model Village|Mould|Needlework|Net|
      Newspaper|Notice Board|Oven Glove|Oven Mitt|Overalls|Padlock|Painter|Paperweight|Parasol|Patchwork Quilt|Pebble|Pencil Case|Pendant|Petal|Pewter|Picnic Basket|Pillow|Pin|
      Pine Cone|Placemat|Plaque|Plait|Pop-Up Book|Postcard|Potter|Potting Shed|Purse|Putty|PVA|Quilling|Reed|Remnant|Resin|Restoration|Ring|Rivet|
      Robot|Rolling Pin|Rosette|Rucksack|Sack|Sail|Sash|Scarecrow|Sculptor|Sheepskin|Shell Box|Shoelace|Shoemaker|Sieve|Signpost|Silk Scarf|Silver Foil|Slate|
      Slippers|Snow Globe|Soap Carving|Soldering Iron|Sponge|Spray Can|Spring|Squeegee|Stage Set|Staple|Stilts|Stone|Storyboard|Straw|Studs|Suede|Sundial|Swatch|
      Tank Top|Tassel|Tea Towel|Teddy Bear|Template|Tent|Theatre|Tie|Tin Can|Toggle|Tote Bag|Toy Boat|Tray|Trellis|Trowel|Turban|Turpentine|Twig|
      Umbrella|Upholstery|Urn|Vest|Walking Stick|Wallet|Washing Line|Watch|Water Jar|Weaver|Whiteboard|Willow|Windmill|Wire|Woodwork|Workshop|Zigzag`) },
  };
  const ids = Object.keys(themes);
  // Separate from the packs picked by Surprise me.
  const modes = {
    easy: { ...themes.classic, name:"Easy", icon:"🌱", about:"Two groups of three related words per team. Try one clue for all three." },
    normal: { ...themes.classic, name:"Normal", icon:"🔗", about:"Two related pairs per team. The other words are random." },
    hard: { ...themes.classic, name:"Hard", icon:"🧩", about:"Random abstract and ambiguous words. No guaranteed links." },
  };
  return { themes, ids, modes, of:id => themes[id] || modes[id] || themes.classic };
})();
