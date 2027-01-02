// Names for Codewords, used only when Names is switched on. `cards` are people and characters that may be dealt, and
// `has` decides which single names a clue may be. Runs after themes.js, and works offline.
globalThis.CodewordsNames = (() => {
  const characters = `Sherlock Holmes|Dr Watson|Robin Hood|Little John|Maid Marian|King Arthur|Merlin|Lancelot|Guinevere|Peter Pan|Captain Hook|Tinker Bell|Long John Silver|Oliver Twist|
    Ebenezer Scrooge|Tiny Tim|Miss Havisham|Artful Dodger|David Copperfield|Alice|Mad Hatter|Cheshire Cat|Queen of Hearts|White Rabbit|Mary Poppins|Paddington|Winnie the Pooh|Tigger|Eeyore|Piglet|
    Peter Rabbit|Mr Toad|Willy Wonka|Matilda|Miss Trunchbull|Gruffalo|Harry Potter|Hermione Granger|Ron Weasley|Dumbledore|Hagrid|Voldemort|Gandalf|Frodo|Bilbo Baggins|Gollum|Aslan|Mr Tumnus|
    Katniss Everdeen|James Bond|Miss Moneypenny|Indiana Jones|Luke Skywalker|Princess Leia|Han Solo|Darth Vader|Yoda|Chewbacca|Captain Kirk|Mr Spock|Doctor Who|Batman|Robin|The Joker|
    Superman|Lois Lane|Lex Luthor|Spider-Man|Wonder Woman|Iron Man|Thor|Loki|Hulk|Black Widow|Captain America|Catwoman|Mickey Mouse|Minnie Mouse|Donald Duck|Goofy|Pluto|Bugs Bunny|Daffy Duck|
    Road Runner|Tom and Jerry|Scooby-Doo|Shaggy|Fred Flintstone|Homer Simpson|Bart Simpson|Lisa Simpson|Popeye|Garfield|Snoopy|Charlie Brown|Asterix|Obelix|Tintin|Shrek|Donkey|Buzz Lightyear|
    Woody|Elsa|Olaf|Moana|Simba|Nemo|Dory|Cinderella|Snow White|Aladdin|Jasmine|Mulan|Pinocchio|Bambi|Dumbo|Baloo|Mowgli|Mario|Luigi|Sonic|Pikachu|Lara Croft|Pac-Man|
    Dracula|Frankenstein|Dr Jekyll|Mr Hyde|Captain Nemo|Captain Ahab|Zorro|Tarzan|D’Artagnan|Don Quixote|Quasimodo|Phantom|Romeo|Juliet|Hamlet|Macbeth|Othello|King Lear|Puck|
    Mr Darcy|Elizabeth Bennet|Heathcliff|Jane Eyre|Hercule Poirot|Miss Marple|Inspector Morse|Columbo|Basil Fawlty|Del Boy|Mr Bean|Blackadder|Wallace|Gromit|Shaun the Sheep|Peppa Pig|Bluey|
    Fireman Sam|Postman Pat|Bob the Builder|Thomas|Noddy|Big Ears|Mr Blobby|Basil Brush|Kermit|Miss Piggy|Big Bird|Elmo|Cookie Monster|Zeus|Hera|Poseidon|Hades|Athena|Apollo|Hercules|Achilles|
    Odysseus|Medusa|Pandora|Icarus|Midas|Cupid|Venus|Odin|Freya|Ra|Anubis|Anansi|Sun Wukong|Baba Yaga|Santa Claus|Jack Frost|Father Time|Mother Nature|Humpty Dumpty|Little Bo Peep|
    Jack and Jill|Goldilocks|Rapunzel|Red Riding Hood|Hansel and Gretel|Rumpelstiltskin|Tom Thumb|Puss in Boots|Adam and Eve|Noah|Moses|Samson|Delilah|Goliath|Solomon|Jonah`;
  const first = `Aaron Abby Abdul Abigail Adam Adrian Ahmed Aidan Aisha Alan Alana Albert Alex Alexa Alexander Alexandra Alexis Alfie Alfred Ali Alicia Alison Alistair Alyssa Amanda Amara Amber Amelia Amelie Amina Amir Amit Amy Ana
    Anastasia Andre Andrea Andrew Andy Angela Angus Anika Anita Anjali Ann Anna Annabel Anne Annie Anthony Antonia Antonio Anya Archie Arjun Arnold Arthur Asha Ashley Ashton Astrid Audrey Aurora Austin Ava Ayesha
    Barbara Barnaby Barney Barry Beatrice Becky Belinda Bella Ben Benjamin Bernard Beth Bethany Betty Beverley Bianca Bill Billy Blake Bob Bobby Brandon Brenda Brendan Brian Bridget Brody Bronwen Brooke Bruce Bryan Bryony
    Caitlin Callum Calvin Cameron Camilla Carl Carla Carlos Carmen Carol Caroline Carolyn Carter Casey Caspar Cassandra Catherine Cathy Catriona Cecilia Cedric Celia Charlene Charles Charlie Charlotte Chelsea Cheryl Chiara Chloe Chris Christian Christina Christine Christopher Ciara Cindy Claire Clara Clare Clarence Claude Claudia Clive Cody Colin Connor Conor Constance Cora Corey Courtney Craig Crystal Curtis Cynthia
    Daisy Dale Damian Damien Dan Daniel Daniela Danielle Danny Daphne Darcy Darren Dave David Dawn Dean Debbie Deborah Debra Declan Dennis Derek Desmond Dexter Diana Diane Diego Dimitri Dina Dominic Donald Donna Doris Dorothy Doug Douglas Duncan Dustin Dwayne Dylan
    Eddie Edith Edmund Edward Edwin Eileen Elaine Eleanor Elena Eli Elias Elijah Elisa Elizabeth Ella Ellen Ellie Elliot Elliott Eloise Elsie Emilia Emily Emma Emmanuel Enzo Eric Erica Erik Erin Ernest Esme Esther Ethan Eugene Eva Evan Eve Evelyn Evie Ewan
    Faith Farah Fatima Felicity Felix Fergus Fernando Finlay Finley Finn Fiona Florence Frances Francesca Francis Francisco Frank Frankie Fraser Fred Freddie Frederick Freya
    Gabriel Gabriella Gareth Gary Gavin Gemma Geoff Geoffrey George Georgia Georgina Gerald Gerard Gillian Gina Giovanni Giulia Glenn Gloria Gordon Grace Graham Greg Gregory Greta Guy Gwen
    Hamish Hana Hannah Harold Harriet Harry Harvey Hassan Hayley Hazel Heather Hector Heidi Helen Helena Henrietta Henry Herbert Hilary Hiroshi Holly Hope Howard Hugh Hugo Hussein
    Ian Ibrahim Ida Imani Imogen Imran Ines Ingrid Irene Iris Isaac Isabel Isabella Isabelle Isla Ivan Ivy Jack Jackie Jackson Jacob Jacqueline Jade Jake James Jamie Jan Jane Janet Janice Jasmine Jason Jasper Javier Jay Jayden Jean Jeff Jeffrey Jemima Jenna Jennifer Jenny Jeremy Jerome Jess Jesse Jessica Jill Jim Jimmy Jo Joan Joanna Joanne Jodie Joe Joel John Johnny Jon Jonah Jonathan Jordan Jorge Jose Joseph Josephine Josh Joshua Joy Joyce Juan Judith Judy Julia Julian Julie Juliet June Justin Justine
    Kai Karen Karim Karl Kate Katherine Kathleen Kathryn Katie Katrina Kay Kayla Keira Keith Kelly Ken Kenneth Kenny Kerry Kevin Khalid Kieran Kim Kimberly Kiran Kirsty Kofi Kurt Kwame Kyle Kylie
    Lachlan Laila Lance Lara Larry Laura Lauren Laurence Lawrence Layla Leah Leanne Lee Leila Lena Leo Leon Leona Leonard Lesley Leslie Lewis Liam Lila Lily Linda Lindsay Lisa Liz Lloyd Logan Lola Lorenzo Lorna Lorraine Louis Louisa Louise Luca Lucas Lucia Lucy Luis Luka Lukas Luke Lydia Lynn
    Mabel Maddie Madeleine Madison Maeve Magnus Maisie Malcolm Malik Marcel Marco Marcus Margaret Maria Marian Marie Marilyn Mario Marion Marisa Mark Marlon Martha Martin Martina Marvin Mary Mason Matilda Matt Matteo Matthew Maureen Maurice Max Maxine Maya Megan Mei Melanie Melissa Mia Michael Michelle Miguel Mike Mila Miles Millie Milly Milo Miranda Miriam Mohammed Molly Monica Morgan Muhammad Myra
    Nadia Nancy Naomi Natalia Natalie Natasha Nathan Nathaniel Neil Nell Nelson Niamh Nicholas Nick Nicola Nicole Nigel Nikhil Nikita Nina Noah Noel Nora Norah Norma Norman Olga Olive Oliver Olivia Ollie Omar Ophelia Orla Oscar Otis Otto Owen
    Pablo Paige Pamela Parker Patricia Patrick Paul Paula Pauline Pedro Penelope Penny Percy Perry Pete Peter Petra Phil Philip Philippa Phoebe Phyllis Pierre Pippa Polly Poppy Priya Quentin Quinn
    Rachel Rafael Raj Rajesh Ralph Raphael Ravi Ray Raymond Rebecca Reece Reggie Reginald Reuben Rex Rhys Ricardo Richard Rick Ricky Riley Rita Robbie Robert Roberta Roberto Robin Rocco Roderick Rodney Roger Rohan Roland Roman Romeo Ronald Ronan Ronnie Rory Rosa Rosalind Rose Rosemary Rosie Ross Rowan Roy Ruby Rufus Rupert Russell Ruth Ryan
    Sabrina Sadie Sally Salma Sam Samantha Samir Samuel Sandra Sanjay Sara Sarah Saskia Scarlett Scott Sean Sebastian Selina Serena Seth Shane Shania Shannon Sharon Shaun Sheila Shelley Shirley Shreya Sian Sidney Sienna Sigrid Silvia Simon Simone Sinead Siobhan Sofia Sonia Sophia Sophie Spencer Stacey Stan Stanley Stella Stephanie Stephen Steve Steven Stewart Stuart Sue Summer Susan Susanna Suzanne Svetlana Sven Sybil Sylvia
    Tabitha Tamara Tamsin Tanya Tara Tariq Taylor Ted Terence Teresa Terry Tess Tessa Thea Theo Theodore Theresa Thomas Tia Tiffany Tim Timothy Tina Tobias Toby Todd Tom Tommy Toni Tony Tracey Tracy Travis Trevor Tricia Tristan Tyler Tyrone
    Uma Ursula Valentina Valerie Vanessa Vera Veronica Vicky Victor Victoria Vijay Vikram Vincent Viola Violet Virginia Vivian Vivienne Wade Wallace Walter Wanda Warren Wayne Wendy Wilfred Will William Willow Winifred Winston Wyatt
    Xander Xavier Yasmin Yasmine Yolanda Yuki Yusuf Yvette Yvonne Zac Zach Zachary Zahra Zain Zainab Zak Zara Zelda Zoe Zoey`;
  const list = text => text.split("|").map(name => name.trim()).filter(Boolean), themes = globalThis.CodewordsThemes.themes;
  const plain = word => String(word ?? "").trim().normalize("NFD").replace(/\p{M}/gu, "").replace(/['’.]/g, "").toLowerCase();
  const met = new Set();
  const cards = [...themes.celebrities.words, ...list(characters)].filter(name => !met.has(plain(name)) && met.add(plain(name)));
  let known = null;
  // First names, and each part of every name in the packs: Potter, Einstein, Paris or Pikachu.
  function has(word) {
    known ||= new Set([...first.split(/\s+/), ...cards, ...Object.values(themes).flatMap(theme => theme.words || [])]
      .flatMap(name => [plain(name), plain(name).replace(/-/g, ""), ...plain(name).split(/[\s-]+/)]).filter(name => /^\p{L}{2,}$/u.test(name)));
    const clean = plain(word);
    return known.has(clean) || known.has(clean.replace(/-/g, "")) || /s$/.test(clean) && /['’]s$/i.test(String(word)) && known.has(clean.slice(0, -1));
  }
  return { cards, has };
})();
