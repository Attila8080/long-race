// The questions: short, so they can be read at a run. Each has one right answer and two wrong ones.
// One line each: question | right | wrong | wrong. A heading gives the level (1 easy, 2 medium, 3 hard), the subject and
// pages to check the answers against (en.wikipedia.org/wiki/...). README.md lists which pages have been. test/getaway.ts checks
// the shape. A screen remembers what it has asked by the words, so new ones can go anywhere.
export interface Q { q: string; a: string; no: [string, string]; level: number; cat: string }
const TEXT = `
# 1 | Christmas | Christmas_carol, The_Twelve_Days_of_Christmas_(song), Rudolph_the_Red-Nosed_Reindeer, A_Christmas_Carol
What colour is Rudolph's nose?|Red|Blue|Green
What sits in the pear tree in the carol?|A partridge|A turtle dove|A robin
How many swans a-swimming are there?|Seven|Six|Eight
How many lords a-leaping are there?|Ten|Nine|Eleven
How many maids a-milking are there?|Eight|Seven|Nine
What are there three of in The Twelve Days?|French hens|Turtle doves|Calling birds
Which miser is visited by three spirits?|Scrooge|Fagin|Mr Bumble
Who wrote A Christmas Carol?|Charles Dickens|Roald Dahl|Lewis Carroll
Who is Bob Cratchit's youngest son?|Tiny Tim|Little Jack|Small Sam
Finish the carol: Silent night, holy...|Night|Light|Sight
# 2 | Christmas | The_Nutcracker, Christmas_tree, Silent_Night, A_Visit_from_St._Nicholas, Good_King_Wenceslas, The_Snowman, Boxing_Day, Christmas_cracker, Trafalgar_Square_Christmas_tree
Who composed The Nutcracker?|Tchaikovsky|Mozart|Beethoven
Which country gives London its big Christmas tree?|Norway|Finland|Canada
In which country was Silent Night first sung?|Austria|Italy|France
Good King Wenceslas looked out on whose feast?|Stephen|Nicholas|Andrew
Who wrote The Snowman?|Raymond Briggs|Quentin Blake|Eric Carle
What date is Boxing Day?|26 December|27 December|24 December
Which Sugar Plum character is in The Nutcracker?|Fairy|Queen|Elf
Who is said to have invented the cracker?|Tom Smith|John Lewis|George Cadbury
Not a creature was stirring, not even a...|Mouse|Cat|Louse
In The Nutcracker, who leads the mice?|The Mouse King|The Rat Prince|The Mouse Duke
# 3 | Christmas | Epiphany_(holiday), Biblical_Magi, Saint_Nicholas, White_Christmas_(song), Yule_log_(cake), Christmas_Island, Panettone, Stollen, Jacob_Marley
Which song did Irving Berlin write?|White Christmas|Jingle Bells|Last Christmas
Which gift of the Magi is a tree resin?|Myrrh|Gold|Silver
What date is Epiphany?|6 January|1 January|12 January
Panettone comes from which country?|Italy|Spain|Portugal
Stollen comes from which country?|Germany|Sweden|Belgium
Which country does Christmas Island belong to?|Australia|New Zealand|Indonesia
Who was Scrooge's dead business partner?|Jacob Marley|Bob Cratchit|Mr Fezziwig
Which French cake looks like a log?|Bûche de Noël|Tarte Tatin|Madeleine
Saint Nicholas was bishop of where?|Myra|Rome|Athens
# 1 | Animals | List_of_animal_names
What is a baby sheep called?|Lamb|Calf|Kid
What is a baby goat called?|Kid|Lamb|Foal
What is a baby kangaroo called?|Joey|Cub|Pup
What is a baby swan called?|Cygnet|Gosling|Duckling
What is a baby horse called?|Foal|Calf|Fawn
What is a baby frog called?|Tadpole|Fry|Grub
What is a female fox called?|Vixen|Sow|Doe
What is a male deer called?|Stag|Ram|Boar
What is a group of lions called?|Pride|Pack|Herd
What is a group of wolves called?|Pack|Flock|Gaggle
# 2 | Animals | List_of_animal_names
What is a baby hare called?|Leveret|Kitten|Whelp
What is a baby eel called?|Elver|Smolt|Spat
What is a group of crows called?|Murder|Parliament|Pride
What is a group of owls called?|Parliament|Murder|Congress
What is a female sheep called?|Ewe|Nanny|Hind
What is a male swan called?|Cob|Pen|Drake
What is a male duck called?|Drake|Gander|Cob
What is a male goose called?|Gander|Drake|Cock
What word describes something cat-like?|Feline|Canine|Bovine
What word describes something cow-like?|Bovine|Ovine|Equine
What word describes something bear-like?|Ursine|Porcine|Lupine
# 1 | Animals | Giraffe, Cheetah, Spider, Octopus, Blue_whale, Ostrich, Giant_panda, Bat, Hummingbird, Insect, Camel
What is the tallest living animal?|Giraffe|Elephant|Camel
What is the fastest land animal?|Cheetah|Lion|Greyhound
How many legs does a spider have?|Eight|Six|Ten
How many arms does an octopus have?|Eight|Ten|Six
What is the largest animal ever known?|Blue whale|Sperm whale|Elephant
What is the largest living bird?|Ostrich|Emu|Eagle
What do giant pandas mostly eat?|Bamboo|Fish|Honey
Which mammal can truly fly?|Bat|Flying squirrel|Sugar glider
How many legs does an insect have?|Six|Eight|Four
How many humps has a Bactrian camel?|Two|One|Three
# 2 | Animals | Octopus, Platypus, Koala, Sloth, Seahorse, Komodo_dragon, Emperor_penguin, Hedgehog, Badger, Squirrel, Axolotl, Reindeer
How many hearts has an octopus?|Three|One|Two
Which mammal lays eggs?|Platypus|Koala|Beaver
What do koalas mostly eat?|Eucalyptus leaves|Bamboo|Ants
Which seahorse parent carries the young?|The father|The mother|Neither
What sort of animal is a Komodo dragon?|Lizard|Snake|Crocodile
Which is the tallest penguin?|Emperor|King|Gentoo
What is a badger's home called?|Sett|Drey|Holt
What is a squirrel's nest called?|Drey|Sett|Lodge
What is a reindeer called in North America?|Caribou|Moose|Elk
What sort of animal is an axolotl?|Salamander|Fish|Lizard
# 1 | Places | List_of_national_capitals
What is the capital of France?|Paris|Lyon|Nice
What is the capital of Italy?|Rome|Milan|Venice
What is the capital of Spain?|Madrid|Barcelona|Seville
What is the capital of Germany?|Berlin|Munich|Hamburg
What is the capital of Ireland?|Dublin|Cork|Galway
What is the capital of Japan?|Tokyo|Kyoto|Osaka
What is the capital of Greece?|Athens|Sparta|Corinth
What is the capital of Egypt?|Cairo|Luxor|Alexandria
What is the capital of Russia?|Moscow|Saint Petersburg|Sochi
What is the capital of Hungary?|Budapest|Bucharest|Debrecen
# 2 | Places | List_of_national_capitals
What is the capital of Australia?|Canberra|Sydney|Melbourne
What is the capital of Canada?|Ottawa|Toronto|Vancouver
What is the capital of Turkey?|Ankara|Istanbul|Izmir
What is the capital of New Zealand?|Wellington|Auckland|Christchurch
What is the capital of Norway?|Oslo|Bergen|Trondheim
What is the capital of Finland?|Helsinki|Turku|Tampere
What is the capital of Portugal?|Lisbon|Porto|Faro
What is the capital of Poland?|Warsaw|Krakow|Gdansk
What is the capital of Romania?|Bucharest|Budapest|Sofia
What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo
What is the capital of Iceland?|Reykjavik|Akureyri|Keflavik
What is the capital of Kenya?|Nairobi|Mombasa|Kampala
# 3 | Places | List_of_national_capitals
What is the capital of Slovenia?|Ljubljana|Bratislava|Zagreb
What is the capital of Slovakia?|Bratislava|Ljubljana|Brno
What is the capital of Morocco?|Rabat|Casablanca|Marrakesh
What is the capital of Vietnam?|Hanoi|Ho Chi Minh City|Da Nang
What is the capital of Mongolia?|Ulaanbaatar|Astana|Bishkek
What is the capital of Bhutan?|Thimphu|Kathmandu|Paro
What is the capital of Pakistan?|Islamabad|Karachi|Lahore
What is the capital of Uruguay?|Montevideo|Asunción|Punta del Este
What is the capital of Senegal?|Dakar|Accra|Bamako
What is the capital of Latvia?|Riga|Vilnius|Tallinn
# 1 | Places | Continent, River_Thames, Eiffel_Tower, Mount_Everest, Sahara, Pacific_Ocean, Statue_of_Liberty, Leaning_Tower_of_Pisa, Big_Ben, Great_Pyramid_of_Giza, Stonehenge
Which is the largest continent?|Asia|Africa|Europe
Which is the largest ocean?|Pacific|Atlantic|Indian
Which river flows through London?|Thames|Severn|Mersey
In which city is the Eiffel Tower?|Paris|Brussels|Lyon
What is the highest mountain above sea level?|Everest|K2|Kilimanjaro
On which continent is the Sahara?|Africa|Asia|Australia
Which city has the Statue of Liberty?|New York|Boston|Chicago
Which Italian city has a famous leaning tower?|Pisa|Florence|Naples
Which country has the Great Pyramid of Giza?|Egypt|Mexico|Sudan
In which county is Stonehenge?|Wiltshire|Dorset|Kent
# 2 | Places | Ben_Nevis, Scafell_Pike, Snowdon, Lake_Windermere, Loch_Ness, Vatican_City, Lake_Superior, Danube, Suez_Canal, Bosphorus, Machu_Picchu, Taj_Mahal, Colosseum, Sagrada_Família
What is the highest mountain in the UK?|Ben Nevis|Snowdon|Scafell Pike
What is the highest mountain in Wales?|Snowdon|Cadair Idris|Pen y Fan
What is the smallest country in the world?|Vatican City|Monaco|Malta
Which is England's largest natural lake?|Windermere|Ullswater|Coniston Water
In which country is Machu Picchu?|Peru|Chile|Bolivia
In which city is the Taj Mahal?|Agra|Delhi|Mumbai
In which city is the Sagrada Família?|Barcelona|Madrid|Valencia
Into which sea does the Danube flow?|Black Sea|Red Sea|Baltic Sea
Which canal joins the Mediterranean and Red Sea?|Suez|Panama|Corinth
Which strait runs through Istanbul?|Bosphorus|Gibraltar|Hormuz
Which is North America's largest Great Lake?|Superior|Michigan|Erie
# 2 | Money | List_of_circulating_currencies
What currency is used in Japan?|Yen|Yuan|Won
What currency is used in India?|Rupee|Rupiah|Baht
What currency is used in Poland?|Zloty|Koruna|Forint
What currency is used in Switzerland?|Franc|Euro|Mark
What currency is used in Thailand?|Baht|Dong|Ringgit
What currency is used in South Africa?|Rand|Naira|Shilling
What currency is used in Hungary?|Forint|Leu|Lev
What currency is used in Denmark?|Krone|Euro|Guilder
What currency is used in Turkey?|Lira|Dinar|Drachma
# 2 | Science | List_of_chemical_elements
Which element has the symbol O?|Oxygen|Gold|Osmium
Which element has the symbol H?|Hydrogen|Helium|Mercury
Which element has the symbol C?|Carbon|Copper|Calcium
Which element has the symbol Fe?|Iron|Lead|Fluorine
Which element has the symbol Au?|Gold|Silver|Aluminium
Which element has the symbol He?|Helium|Hydrogen|Mercury
Which element has the symbol Ca?|Calcium|Carbon|Cadmium
# 3 | Science | List_of_chemical_elements
Which element has the symbol Na?|Sodium|Nickel|Nitrogen
Which element has the symbol K?|Potassium|Krypton|Calcium
Which element has the symbol Pb?|Lead|Tin|Platinum
Which element has the symbol Ag?|Silver|Gold|Argon
Which element has the symbol W?|Tungsten|Vanadium|Zinc
Which element has the symbol Sn?|Tin|Antimony|Strontium
Which element has the atomic number 1?|Hydrogen|Helium|Oxygen
Which element has the symbol Hg?|Mercury|Hydrogen|Hafnium
# 1 | Space | Solar_System, Moon, Neil_Armstrong
Which planet is nearest the Sun?|Mercury|Venus|Mars
Which is the largest planet?|Jupiter|Saturn|Neptune
Which planet is called the Red Planet?|Mars|Venus|Jupiter
How many planets are in the Solar System?|Eight|Nine|Seven
What is at the centre of the Solar System?|The Sun|The Earth|The Moon
Who first walked on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin
Which planet do we live on?|Earth|Mars|Saturn
# 2 | Space | Solar_System, Apollo_11, Yuri_Gagarin, Uranus, Titan_(moon), Venus, Pluto, Valentina_Tereshkova
Which planet is farthest from the Sun?|Neptune|Uranus|Saturn
Which is the hottest planet?|Venus|Mercury|Mars
In which year did people first land on the Moon?|1969|1959|1979
Who was the first human in space?|Yuri Gagarin|Neil Armstrong|John Glenn
Who was the first woman in space?|Valentina Tereshkova|Sally Ride|Helen Sharman
Titan is a moon of which planet?|Saturn|Jupiter|Neptune
Which planet comes between Earth and Jupiter?|Mars|Venus|Saturn
What sort of object is Pluto now called?|Dwarf planet|Comet|Moon
# 1 | Science | Human_body, Heart, Water, Skeleton, Tooth, Photosynthesis, Rainbow, Diamond, Thermometer
Which organ pumps blood round the body?|Heart|Liver|Lung
At what temperature does water freeze?|0 °C|10 °C|−10 °C
At sea level, water boils at what temperature?|100 °C|90 °C|120 °C
What is H2O?|Water|Salt|Sugar
What is frozen water called?|Ice|Steam|Slush
Which gas do plants take in to make food?|Carbon dioxide|Helium|Neon
What does a thermometer measure?|Temperature|Weight|Speed
How many colours are usually listed in a rainbow?|Seven|Six|Eight
# 2 | Science | Femur, Skin, Stapes, Human_skeleton, Atmosphere_of_Earth, Diamond, Mohs_scale, Penicillin, Seismometer, Botany, Patella, Clavicle, Speed_of_light, Vitamin_C
What is the longest bone in the body?|Femur|Tibia|Humerus
How many bones has a typical adult?|206|186|256
Which gas makes up most of the air?|Nitrogen|Oxygen|Carbon dioxide
Diamond is made of which element?|Carbon|Silicon|Quartz
Who discovered penicillin?|Alexander Fleming|Louis Pasteur|Marie Curie
What is the patella?|Kneecap|Elbow|Collarbone
What is the clavicle?|Collarbone|Shin bone|Kneecap
What does a botanist study?|Plants|Insects|Rocks
Which is hardest?|Diamond|Quartz|Talc
A lack of which vitamin causes scurvy?|Vitamin C|Vitamin A|Vitamin K
Where is the smallest bone in the body?|The ear|The nose|The toe
# 2 | Books | William_Shakespeare, Romeo_and_Juliet, Hamlet, Macbeth, The_Merchant_of_Venice, Othello, A_Midsummer_Night's_Dream, Twelfth_Night, King_Lear, The_Tempest
In which play is Shylock?|The Merchant of Venice|Othello|Macbeth
In which play is Puck?|A Midsummer Night's Dream|The Tempest|Twelfth Night
In which play are Goneril and Regan?|King Lear|Hamlet|Othello
Hamlet is prince of which country?|Denmark|Norway|Scotland
In which city is Romeo and Juliet mainly set?|Verona|Venice|Rome
What is Romeo's family name?|Montague|Capulet|Escalus
Where was Shakespeare born?|Stratford-upon-Avon|London|Oxford
Which play has three witches?|Macbeth|Hamlet|King Lear
In which play is Prospero?|The Tempest|Othello|Macbeth
# 1 | Books | Harry_Potter, Matilda_(novel), Charlie_and_the_Chocolate_Factory, The_Gruffalo, Peter_Pan, Winnie-the-Pooh, Alice's_Adventures_in_Wonderland, The_Very_Hungry_Caterpillar, The_Tale_of_Peter_Rabbit, Paddington_Bear, The_Cat_in_the_Hat, The_Lion,_the_Witch_and_the_Wardrobe
Which school does Harry Potter go to?|Hogwarts|Beauxbatons|Durmstrang
Who owns the chocolate factory?|Willy Wonka|Charlie Bucket|Augustus Gloop
Which author wrote Matilda?|Roald Dahl|Enid Blyton|Jacqueline Wilson
Who wrote The Gruffalo?|Julia Donaldson|Jill Murphy|Lauren Child
Which boy never grows up?|Peter Pan|Oliver Twist|Tom Sawyer
What does Winnie-the-Pooh love to eat?|Honey|Haycorns|Thistles
Who did Alice follow down a hole?|The White Rabbit|The March Hare|The Dormouse
Where does Paddington Bear come from?|Peru|Brazil|Canada
What does Paddington love in his sandwiches?|Marmalade|Honey|Peanut butter
Which house at Hogwarts is Harry in?|Gryffindor|Slytherin|Ravenclaw
Who wrote the Peter Rabbit books?|Beatrix Potter|A. A. Milne|Eric Carle
Which land is through C. S. Lewis's wardrobe?|Narnia|Neverland|Wonderland
# 2 | Books | Frankenstein, Dracula, Pride_and_Prejudice, Treasure_Island, Nineteen_Eighty-Four, Jane_Eyre, Wuthering_Heights, Moby-Dick, The_Hobbit, Hercule_Poirot, Sherlock_Holmes, Around_the_World_in_Eighty_Days
Who wrote Frankenstein?|Mary Shelley|Bram Stoker|Jane Austen
Who wrote Dracula?|Bram Stoker|Mary Shelley|Oscar Wilde
Who wrote Pride and Prejudice?|Jane Austen|Charlotte Brontë|George Eliot
Who wrote Treasure Island?|Robert Louis Stevenson|Daniel Defoe|Jules Verne
Who wrote Nineteen Eighty-Four?|George Orwell|Aldous Huxley|H. G. Wells
Who wrote Jane Eyre?|Charlotte Brontë|Emily Brontë|Anne Brontë
Who wrote Wuthering Heights?|Emily Brontë|Charlotte Brontë|Jane Austen
What is Moby-Dick?|A whale|A shark|A ship
Who wrote The Hobbit?|J. R. R. Tolkien|C. S. Lewis|Philip Pullman
Who created Hercule Poirot?|Agatha Christie|Arthur Conan Doyle|Dorothy L. Sayers
In which street did Sherlock Holmes live?|Baker Street|Fleet Street|Oxford Street
Who set out to go round the world in 80 days?|Phileas Fogg|Captain Nemo|Robinson Crusoe
# 1 | Films | Frozen_(2013_film), Toy_Story, Finding_Nemo, The_Lion_King, Shrek, Home_Alone, Elf_(film), The_Wizard_of_Oz, Up_(2009_film), Moana_(2016_film), The_Jungle_Book, Ratatouille_(film)
What is the snowman in Frozen called?|Olaf|Sven|Hans
Who is Elsa's sister?|Anna|Ariel|Belle
What sort of toy is Woody in Toy Story?|A cowboy|A spaceman|A dinosaur
What sort of fish is Nemo?|Clownfish|Goldfish|Swordfish
Who is Simba's father?|Mufasa|Scar|Zazu
What sort of creature is Shrek?|Ogre|Troll|Goblin
Which boy is left behind in Home Alone?|Kevin|Buzz|Marv
What is the name of Will Ferrell's elf?|Buddy|Jingle|Bernard
What is Dorothy's dog called?|Toto|Rex|Scamp
In Up, what lifts Carl's house?|Balloons|Birds|Wings
What sort of animal is Baloo?|Bear|Panther|Tiger
What sort of animal is Remy in Ratatouille?|Rat|Mouse|Cat
# 2 | Films | List_of_James_Bond_films, Jaws_(film), Titanic_(1997_film), Jurassic_Park_(film), Star_Wars, Mary_Poppins_(film), The_Sound_of_Music_(film), E.T._the_Extra-Terrestrial, Back_to_the_Future, It's_a_Wonderful_Life, The_Muppet_Christmas_Carol, Die_Hard
Who directed Jaws?|Steven Spielberg|George Lucas|Ridley Scott
Who directed Titanic?|James Cameron|Steven Spielberg|Peter Jackson
Who is Luke Skywalker's father?|Darth Vader|Obi-Wan Kenobi|Han Solo
Who played Mary Poppins in 1964?|Julie Andrews|Audrey Hepburn|Angela Lansbury
Which car is the time machine in Back to the Future?|DeLorean|Mustang|Beetle
What is James Bond's code number?|007|009|001
Who was the first Bond in the Eon films?|Sean Connery|Roger Moore|George Lazenby
In which country is The Sound of Music set?|Austria|Switzerland|Germany
Which Muppet plays Bob Cratchit?|Kermit|Gonzo|Fozzie Bear
Who played Scrooge with the Muppets?|Michael Caine|Patrick Stewart|Bill Murray
In which building is most of Die Hard set?|Nakatomi Plaza|Trump Tower|Stark Tower
Who stars in It's a Wonderful Life?|James Stewart|Cary Grant|Bing Crosby
# 2 | Music | The_Beatles, ABBA, Queen_(band), Freddie_Mercury, Last_Christmas, Merry_Xmas_Everybody, All_I_Want_for_Christmas_Is_You, Fairytale_of_New_York, Ed_Sheeran, Adele, Spice_Girls, Elton_John, I_Wish_It_Could_Be_Christmas_Everyday
Which city did the Beatles come from?|Liverpool|Manchester|London
Which country did ABBA come from?|Sweden|Norway|Denmark
Which band did Freddie Mercury sing with?|Queen|Genesis|The Who
Who first released Last Christmas?|Wham!|Take That|Slade
Who released Merry Xmas Everybody?|Slade|Wizzard|Mud
Who sings All I Want for Christmas Is You?|Mariah Carey|Whitney Houston|Celine Dion
Who recorded Fairytale of New York?|The Pogues|The Clash|U2
How many Spice Girls were there at first?|Five|Four|Six
Which Spice Girl was Geri?|Ginger|Scary|Sporty
Who was the drummer in the Beatles?|Ringo Starr|Pete Townshend|George Harrison
Which band wished it could be Christmas every day?|Wizzard|Slade|Mud
# 1 | Music | Piano, Violin, Guitar, Drum, Orchestra, Trumpet
How many strings has a violin?|Four|Six|Five
How many strings has a standard guitar?|Six|Four|Eight
How many keys has a standard piano?|88|66|100
Which of these is a brass instrument?|Trumpet|Flute|Violin
Which of these is a percussion instrument?|Drum|Cello|Oboe
Which is the lowest of these?|Double bass|Violin|Viola
# 1 | Numbers | Dozen, Polygon, Roman_numerals, Minute, Leap_year, Chess, Dice
How many are in a dozen?|12|10|20
How many sides has a hexagon?|Six|Five|Eight
How many sides has a pentagon?|Five|Six|Seven
How many sides has an octagon?|Eight|Nine|Seven
How many minutes in an hour?|60|100|30
How many days in a leap year?|366|365|364
What is the Roman numeral V?|Five|Ten|One
What is the Roman numeral X?|Ten|Five|Fifty
What is half of 50?|25|20|30
What is 7 times 8?|56|54|64
What is 9 times 6?|54|56|45
What is 12 times 12?|144|124|142
How many weeks are in a year, near enough?|52|48|60
How many months have 31 days?|Seven|Six|Five
Opposite faces of a die add up to what?|Seven|Six|Eight
# 2 | Numbers | Polygon, Roman_numerals, Prime_number, Chessboard, Cube, Triangle, Gross_(unit), Pi
What is the Roman numeral L?|50|100|500
What is the Roman numeral C?|100|50|1,000
What is the Roman numeral D?|500|50|1,000
How many squares on a chessboard?|64|56|72
How many faces has a cube?|Six|Eight|Four
A triangle's angles add up to what?|180°|90°|360°
Which is a prime number?|17|15|21
What is a gross?|144|100|120
Pi starts with which numbers?|3.14|3.41|3.12
What is the square root of 81?|Nine|Eight|Seven
What is 15% of 200?|30|15|35
What is the only even prime number?|Two|Four|Six
# 2 | History | List_of_English_monarchs, Wives_of_Henry_VIII, Battle_of_Hastings, Great_Fire_of_London, World_War_I, World_War_II, Gunpowder_Plot, RMS_Titanic, Magna_Carta, Queen_Victoria, Elizabeth_II, Berlin_Wall
How many wives did Henry VIII have?|Six|Seven|Five
In which year was the Battle of Hastings?|1066|1166|1099
In which year was the Great Fire of London?|1666|1566|1766
In which year did World War I begin?|1914|1918|1912
In which year did World War II end?|1945|1944|1939
What did Guy Fawkes try to blow up?|Parliament|The Tower of London|St Paul's
In which year did the Titanic sink?|1912|1902|1922
Who was queen before Edward VII?|Victoria|Anne|Mary II
Who was Elizabeth II's father?|George VI|George V|Edward VIII
In which year did the Berlin Wall fall?|1989|1979|1999
Who won the Battle of Hastings?|William of Normandy|Harold Godwinson|Harald Hardrada
Who was Henry VIII's first wife?|Catherine of Aragon|Anne Boleyn|Jane Seymour
# 3 | History | List_of_presidents_of_the_United_States, List_of_prime_ministers_of_the_United_Kingdom, Magna_Carta, Wives_of_Henry_VIII, Battle_of_Trafalgar, Battle_of_Waterloo, French_Revolution, Tutankhamun, Pompeii, Rosetta_Stone
Who was the first US president?|George Washington|Thomas Jefferson|Abraham Lincoln
Which king agreed to Magna Carta?|John|Richard I|Henry III
Which wife outlived Henry VIII?|Catherine Parr|Jane Seymour|Anne Boleyn
In which year was the Battle of Waterloo?|1815|1805|1825
In which year was the Battle of Trafalgar?|1805|1815|1795
Who found Tutankhamun's tomb?|Howard Carter|Arthur Evans|Indiana Jones
Which volcano buried Pompeii?|Vesuvius|Etna|Stromboli
Who was Britain's first woman prime minister?|Margaret Thatcher|Theresa May|Liz Truss
Who was Britain's prime minister on D-Day?|Winston Churchill|Clement Attlee|Neville Chamberlain
Which prison was stormed in Paris in 1789?|The Bastille|Alcatraz|Newgate
Which stone helped people read hieroglyphs?|Rosetta Stone|Blarney Stone|Stone of Scone
# 2 | Sport | FIFA_World_Cup, Wimbledon_Championships, Olympic_Games, Snooker, Darts, Rugby_union, Basketball, Marathon, Tour_de_France, Cricket, Golf
Who won the men's football World Cup in 1966?|England|Brazil|West Germany
On what surface is Wimbledon played?|Grass|Clay|Carpet
How many rings are on the Olympic flag?|Five|Six|Four
How many points is the black in snooker?|Seven|Six|Eight
What is the highest score with one dart?|60|50|57
How many players has a rugby union side on the pitch?|15|13|11
How many players has a basketball team on court?|Five|Six|Seven
Which country is the Tour de France named after?|France|Belgium|Spain
How many players are in a cricket side?|11|12|9
Which jersey does the Tour de France leader wear?|Yellow|Red|Blue
In golf, what is one under par?|Birdie|Eagle|Bogey
Which country has won most men's World Cups?|Brazil|Germany|Italy
# 1 | Sport | Association_football, Tennis, Ten-pin_bowling, Snooker, Archery, Chess
How many players has a football team on the pitch?|11|10|12
In tennis, what is a score of zero called?|Love|Nil|Duck
How many pins are there in ten-pin bowling?|Ten|Nine|Twelve
In which sport might you score a hole in one?|Golf|Snooker|Cricket
In which game do you checkmate a king?|Chess|Draughts|Backgammon
What do archers shoot?|Arrows|Darts|Javelins
In which sport do you use a shuttlecock?|Badminton|Squash|Tennis
# 1 | Food | Gingerbread, Hummus, Guacamole, Raisin, Omelette, Prune, Honey, Sushi, Chocolate
Which spice gives gingerbread its name?|Ginger|Cinnamon|Nutmeg
What is hummus mainly made from?|Chickpeas|Lentils|Potatoes
What is guacamole made from?|Avocado|Peas|Cucumber
Raisins are dried what?|Grapes|Plums|Cherries
What is the main thing in an omelette?|Eggs|Flour|Cheese
Prunes are dried what?|Plums|Grapes|Figs
What do bees make?|Honey|Syrup|Jam
Which country does sushi come from?|Japan|Thailand|India
Chocolate is made from which beans?|Cocoa|Coffee|Kidney
# 2 | Food | Marzipan, Paella, Feta, Saffron, Tofu, Borscht, Goulash, Haggis, Pesto, Vanilla, Tzatziki, Gouda_cheese, Brie, Chutney
Which nut is in marzipan?|Almond|Walnut|Cashew
Which country does paella come from?|Spain|Italy|Mexico
Which country does feta come from?|Greece|France|Italy
Which flower does saffron come from?|Crocus|Tulip|Daisy
What is tofu made from?|Soya beans|Milk|Rice
Which vegetable makes borscht red?|Beetroot|Tomato|Radish
Which country is home to goulash?|Hungary|Sweden|Greece
Which herb is in classic pesto?|Basil|Mint|Parsley
Which country does Gouda cheese come from?|The Netherlands|Belgium|Switzerland
Which country does Brie come from?|France|Italy|Germany
Vanilla comes from what sort of plant?|Orchid|Cactus|Palm
Which salad vegetable is in tzatziki?|Cucumber|Lettuce|Celery
# 1 | Mixed | Traffic_light, Primary_color, Flag_of_Japan, Santa_Claus, Season, Alphabet, Union_Jack, Snowflake, Compass, Nursery_rhyme
What colour do blue and yellow paint make?|Green|Purple|Orange
What colour do red and yellow paint make?|Orange|Green|Purple
How many letters are in our alphabet?|26|24|28
What colour is the circle on Japan's flag?|Red|Blue|Yellow
Which season comes after summer?|Autumn|Winter|Spring
Who fell down and broke his crown?|Jack|Humpty Dumpty|Georgie Porgie
What did the cow jump over?|The Moon|The gate|The dish
Who sat on a wall?|Humpty Dumpty|Little Bo-Peep|Jack Horner
What did Little Bo-Peep lose?|Her sheep|Her shoe|Her mittens
How many sides has a typical snowflake?|Six|Five|Eight
Which way does a compass needle point?|North|East|Whichever way you run
Who couldn't put Humpty together again?|All the king's men|The three bears|The Owl and Pussycat
Whose porridge was just right?|Baby Bear's|Mummy Bear's|Daddy Bear's
What colour are emeralds?|Green|Blue|Red
What colour are sapphires best known for?|Blue|Green|Yellow
# 2 | Mixed | Wedding_anniversary, Birthstone, Greek_alphabet, Alexander_Graham_Bell, Mona_Lisa, Vincent_van_Gogh, NATO_phonetic_alphabet, Zodiac, Flag_of_Canada, Banksy, Origami, Vexillology, Greek_mythology
Which anniversary is 25 years?|Silver|Pearl|Gold
Which anniversary is 50 years?|Gold|Ruby|Diamond
Which anniversary is 40 years?|Ruby|Pearl|Silver
What is the first letter of the Greek alphabet?|Alpha|Beta|Omega
What is the last letter of the Greek alphabet?|Omega|Zeta|Alpha
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael
Who painted Sunflowers and The Starry Night?|Vincent van Gogh|Claude Monet|Paul Cézanne
In radio code, what does Z stand for?|Zulu|Zebra|Zero
In radio code, what does F stand for?|Foxtrot|Freddie|Fox
Which leaf is on Canada's flag?|Maple|Oak|Ash
What is origami?|Paper folding|Flower arranging|Handwriting
Which star sign is a crab?|Cancer|Leo|Scorpio
Which star sign is a set of scales?|Libra|Gemini|Aries
Who was king of the Greek gods?|Zeus|Apollo|Poseidon
Who got the first US patent for the telephone?|Alexander Graham Bell|Thomas Edison|Guglielmo Marconi
`;
export const QUESTIONS: Q[] = [];
let level = 1, cat = '';
for (const l of TEXT.trim().split('\n')) {
  if (l[0] === '#') { const [n, c] = l.slice(1).split('|').map(x => x.trim()); level = +n; cat = c; continue; }
  const [q, a, x, y] = l.split('|'); QUESTIONS.push({ q, a, no: [x, y], level, cat });
}
