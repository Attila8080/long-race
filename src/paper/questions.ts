// Paper Chain's own questions: short enough to answer against the clock. One a line: question | right | wrong | wrong
// EASY is also what anyone who asks for easier questions gets. Add your own anywhere; the game shuffles the answers.
import '../quiz/bank';
import { QUIZ, QUIZ_HARD } from '../quiz/content';
export interface Q { q: string; right: string; wrong: string[] }
const read = (t: string): Q[] => t.trim().split('\n').map(l => { const [q, right, ...wrong] = l.split('|').map(x => x.trim()); return { q, right, wrong }; });

export const EASY = read(`
How many legs does a spider have?|Eight|Six|Ten
What colour do you get from blue and yellow?|Green|Purple|Orange
What do bees make?|Honey|Milk|Silk
How many days are there in a week?|Seven|Five|Ten
Which animal says "moo"?|Cow|Sheep|Duck
What is frozen water called?|Ice|Steam|Slush
How many wheels has a tricycle?|Three|Two|Four
What is a baby dog called?|Puppy|Kitten|Cub
Which season comes after winter?|Spring|Summer|Autumn
What is 5 plus 4?|Nine|Eight|Ten
What colour is a ripe banana?|Yellow|Blue|Red
Who pulls Santa's sleigh?|Reindeer|Penguins|Huskies
What does a snowman usually have for a nose?|A carrot|A button|A potato
How many sides has a triangle?|Three|Four|Five
What is a baby cat called?|Kitten|Calf|Chick
Which bird is famous for hooting?|Owl|Robin|Swan
What do caterpillars turn into?|Butterflies|Beetles|Spiders
What goes on top of the Christmas tree?|A star|A sock|A spoon
What is the opposite of hot?|Cold|Wet|Loud
How many fingers are on two hands, thumbs included?|Ten|Eight|Twelve
Where do fish live?|In water|In trees|In caves
Which meal comes first in the day?|Breakfast|Lunch|Supper
What do you use to cut paper?|Scissors|A spoon|A ruler
Which animal has a trunk?|Elephant|Giraffe|Horse
What does Santa come down?|The chimney|The drainpipe|The stairs
Which is the biggest?|An elephant|A mouse|A rabbit
How many months are there in a year?|Twelve|Ten|Eleven
What colour is Santa's suit?|Red|Green|Blue
What is 10 take away 3?|Seven|Six|Eight
Which animal hops and has a pouch?|Kangaroo|Hedgehog|Camel
What do you hang up for Santa to fill?|A stocking|A hat|A coat
Which fruit do you need to make a banana split?|Banana|Apple|Lemon
What do cows drink?|Water|Milk|Tea
What is the first letter of the alphabet?|A|B|Z
Which animal has black and white stripes?|Zebra|Lion|Bear
What do you wear on your feet?|Shoes|Gloves|Scarves
Which month is Christmas in?|December|January|November
What is a group of sheep called?|A flock|A pack|A shoal
How many wheels does a car usually have?|Four|Three|Six
What does a clock tell you?|The time|The weather|The news
Which shape is round?|A circle|A square|A triangle
What does a cat say?|Miaow|Woof|Quack
What is 3 times 2?|Six|Five|Eight
Which planet do we live on?|Earth|Mars|Venus
What colour is grass?|Green|Pink|Black
What do you pull at Christmas dinner that goes bang?|A cracker|A napkin|A chair
What do birds lay?|Eggs|Bricks|Beans
Who lives at the North Pole and gives out presents?|Santa|The Tooth Fairy|The Easter Bunny
What do you put on toast?|Butter|Shampoo|Glue
Which one can fly?|A robin|A pig|A snail
What is a baby sheep called?|Lamb|Foal|Piglet
How many eyes do most people have?|Two|One|Three
What falls from the sky when it is very cold?|Snow|Sand|Leaves
Which animal is the king of the jungle, they say?|Lion|Monkey|Parrot
What is the opposite of up?|Down|Left|Over
Which day comes after Monday?|Tuesday|Friday|Sunday
What do you use to brush your teeth?|A toothbrush|A comb|A fork
What do rabbits love to munch in stories?|Carrots|Sausages|Cheese
How many legs has a horse?|Four|Two|Six
Which of these is a vegetable?|Carrot|Orange|Grape
What colour is the sky on a sunny day?|Blue|Brown|Green
What do you blow out on a birthday cake?|Candles|Balloons|Bubbles
What is half of ten?|Five|Four|Two
What is the name of the snowman in Frozen?|Olaf|Sven|Hans
Which toy bear lives in the Hundred Acre Wood?|Winnie-the-Pooh|Paddington|Rupert
Where does Paddington Bear come from?|Peru|Spain|Canada
What does Paddington like in his sandwiches?|Marmalade|Honey|Ham
How many dwarfs did Snow White meet?|Seven|Five|Nine
What did Cinderella leave at the ball?|A shoe|A glove|A crown
Who grew longer hair than anyone in a tower?|Rapunzel|Belle|Ariel
Whose nose grew when he told a lie?|Pinocchio|Peter Pan|Shrek
What did Jack climb?|A beanstalk|A ladder|A drainpipe
How many bears did Goldilocks meet?|Three|Two|Four
What is Peppa Pig's little brother called?|George|Harry|Freddy
What kind of animal is Bluey?|A dog|A cat|A koala
What does the Gruffalo have in his terrible jaws?|Terrible teeth|Terrible sweets|A terrible sock
What colour is Thomas the Tank Engine?|Blue|Green|Red
Who is the boy who never grew up?|Peter Pan|Aladdin|Tarzan
What is Harry Potter's owl called?|Hedwig|Errol|Crookshanks
Which toy cowboy is friends with Buzz Lightyear?|Woody|Rex|Slinky
What is Rudolph famous for?|His red nose|His blue hat|His green tail
What is the last day of December called?|New Year's Eve|Boxing Day|Bonfire Night
What day comes right after Christmas Day?|Boxing Day|Christmas Eve|New Year's Day
What are paper chains usually made of?|Loops|Squares|Stars
What does a baker make?|Bread|Shoes|Chairs
Who puts out fires?|Firefighters|Dentists|Farmers
What do you call a house made of snow blocks?|An igloo|A tent|A cabin
How many minutes are there in an hour?|Sixty|Thirty|One hundred
Which is the hottest?|The Sun|The Moon|A kettle
What do pandas mostly eat?|Bamboo|Fish|Honey
How many legs has an insect?|Six|Eight|Four
Which animal has the longest neck?|Giraffe|Ostrich|Camel
What is a frog's baby called?|Tadpole|Gosling|Joey
What do we call a baby goose?|Gosling|Duckling|Cygnet
Which sea creature has eight arms?|Octopus|Crab|Shark
What colour is an emerald?|Green|Red|Blue
Which is a musical instrument?|Violin|Hammer|Kettle
What do you use an umbrella for?|Rain|Snoring|Cooking
How many pence are there in a pound?|One hundred|Fifty|Ten
`);

export const MIDDLE = read(`
What is the capital of France?|Paris|Lyon|Nice
What is the capital of Italy?|Rome|Milan|Venice
What is the capital of Spain?|Madrid|Barcelona|Seville
What is the capital of Germany?|Berlin|Munich|Hamburg
What is the capital of Scotland?|Edinburgh|Glasgow|Aberdeen
What is the capital of Wales?|Cardiff|Swansea|Newport
What is the capital of Ireland?|Dublin|Cork|Galway
What is the capital of Greece?|Athens|Sparta|Corinth
What is the capital of Japan?|Tokyo|Kyoto|Osaka
What is the capital of Egypt?|Cairo|Luxor|Giza
What is the capital of the USA?|Washington DC|New York|Los Angeles
What is the capital of Norway?|Oslo|Bergen|Stockholm
Which planet is known as the Red Planet?|Mars|Jupiter|Venus
Which is the largest planet in our solar system?|Jupiter|Saturn|Neptune
Which planet is closest to the Sun?|Mercury|Venus|Mars
Which gas do we need to breathe to live?|Oxygen|Helium|Neon
What is H2O better known as?|Water|Salt|Sugar
How many bones has an adult human, roughly?|206|106|406
Which organ pumps blood around the body?|Heart|Liver|Lungs
What is the largest organ of the human body?|Skin|Brain|Liver
What is the largest animal alive?|Blue whale|Elephant|Giant squid
What is the fastest land animal?|Cheetah|Lion|Greyhound
Which mammal can truly fly?|Bat|Squirrel|Lemur
What is a female fox called?|Vixen|Sow|Doe
What is a male duck called?|Drake|Gander|Cob
What is a male goose called?|Gander|Drake|Stag
What is a group of lions called?|A pride|A herd|A school
What is a group of crows called?|A murder|A gang|A choir
Which ocean lies between Britain and America?|Atlantic|Pacific|Indian
Which is the largest ocean?|Pacific|Atlantic|Arctic
Which is the longest river in Africa?|Nile|Congo|Zambezi
Which is the world's highest mountain?|Everest|K2|Mont Blanc
Which is the highest mountain in the UK?|Ben Nevis|Snowdon|Scafell Pike
Which river runs through London?|Thames|Severn|Mersey
Which river runs through Paris?|Seine|Rhine|Loire
Which country gave the USA the Statue of Liberty?|France|Britain|Italy
Which country is shaped like a boot?|Italy|Portugal|Greece
In which country are the pyramids of Giza?|Egypt|Mexico|Sudan
Which city has the Colosseum?|Rome|Athens|Istanbul
On which continent is Brazil?|South America|Africa|Asia
On which continent is Kenya?|Africa|Asia|Europe
Which is the smallest continent?|Australia|Europe|Antarctica
Which country has a maple leaf on its flag?|Canada|Austria|Finland
What currency is used in Japan?|Yen|Won|Dollar
What currency do most EU countries use?|Euro|Franc|Pound
Who wrote Romeo and Juliet?|Shakespeare|Dickens|Chaucer
Who wrote Oliver Twist?|Charles Dickens|Mark Twain|Thomas Hardy
Who wrote Pride and Prejudice?|Jane Austen|Emily Brontë|George Eliot
Who wrote Matilda?|Roald Dahl|Enid Blyton|David Walliams
Who created Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Ian Fleming
Who wrote the Harry Potter books?|J. K. Rowling|Philip Pullman|C. S. Lewis
Which bear came to London with a suitcase and a hat?|Paddington|Baloo|Rupert
In which city did the Great Fire start on Pudding Lane?|London|York|Bath
In which year was the Battle of Hastings?|1066|1166|1266
In which year did the Second World War end?|1945|1939|1918
In which year did the First World War begin?|1914|1918|1900
Which ship sank after hitting an iceberg in 1912?|Titanic|Lusitania|Mary Rose
Who was the first person on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin
How many wives did Henry VIII have?|Six|Four|Eight
Which queen reigned for 70 years?|Elizabeth II|Victoria|Anne
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael
Which artist painted Sunflowers and Starry Night?|Van Gogh|Picasso|Monet
Which band sang "Hey Jude"?|The Beatles|Queen|Oasis
Which band sang "Dancing Queen"?|ABBA|Queen|Steps
Who sang "Rolling in the Deep"?|Adele|Dido|Duffy
Which singer was known as Ziggy Stardust?|David Bowie|Elton John|Freddie Mercury
Which instrument has black and white keys?|Piano|Trumpet|Harp
How many strings has a standard violin?|Four|Five|Six
How many strings has a standard guitar?|Six|Four|Eight
Which film has a hero called Simba?|The Lion King|Jungle Book|Madagascar
Who is Batman's sidekick?|Robin|Alfred|Joker
Which spy has the number 007?|James Bond|Jason Bourne|Johnny English
In which film does a boy see off two burglars at Christmas?|Home Alone|Elf|Arthur Christmas
In Elf, what is the hero's name?|Buddy|Bernard|Bob
Which character says "Bah! Humbug!"?|Scrooge|The Grinch|Fagin
How many ghosts and spirits visit Scrooge, Marley included?|Four|Three|Five
What was the first gift on the first day of Christmas?|A partridge|A gold ring|A drummer
How many lords are a-leaping in the song?|Ten|Eight|Twelve
What are there eight of in The Twelve Days of Christmas?|Maids a-milking|Swans a-swimming|Pipers piping
Which plant do people kiss under at Christmas?|Mistletoe|Holly|Ivy
Which spice gives gingerbread its name?|Ginger|Saffron|Mustard
What is marzipan made from?|Almonds|Walnuts|Coconut
What is the main ingredient of an omelette?|Eggs|Potatoes|Oats
What is hummus made from?|Chickpeas|Lentils|Aubergines
What is tofu made from?|Soya beans|Rice|Milk
Which country did pizza come from?|Italy|Greece|USA
Which country did sushi come from?|Japan|China|Thailand
Which fruit is dried to make a raisin?|Grape|Plum|Fig
Which fruit is dried to make a prune?|Plum|Cherry|Date
Which cheese is famous for its holes?|Emmental|Cheddar|Feta
How many players has a football team on the pitch?|Eleven|Nine|Thirteen
How many players has a netball team on court?|Seven|Five|Nine
What sport is played at Wimbledon?|Tennis|Cricket|Golf
In which sport do you score a try?|Rugby|Hockey|Tennis
In which sport would you use a shuttlecock?|Badminton|Squash|Croquet
How many rings are on the Olympic flag?|Five|Four|Six
How often are the Summer Olympics held?|Every 4 years|Every 2 years|Every 5 years
How many squares are on a chessboard?|64|49|81
Which chess piece moves only diagonally?|Bishop|Rook|Knight
What is the top score with one dart?|60|50|100
How many cards are in a pack, without jokers?|52|48|54
How many dots are on a normal die altogether?|21|18|24
What is 12 times 12?|144|124|132
What is 7 times 8?|56|54|63
What is a quarter of 100?|25|20|40
How many sides has a hexagon?|Six|Five|Eight
How many sides has an octagon?|Eight|Seven|Ten
How many degrees are in a right angle?|90|45|180
What is the Roman numeral for ten?|X|V|C
What is the Roman numeral for fifty?|L|C|D
How many seconds are in two minutes?|120|100|200
How many days are there in a leap year?|366|365|364
Which month has the fewest days?|February|April|June
How many years are in a century?|100|10|1,000
How many years are in a decade?|Ten|Five|Twenty
Which metal is liquid at room temperature?|Mercury|Lead|Tin
What do you call a scientist who studies stars?|Astronomer|Geologist|Botanist
What force keeps us on the ground?|Gravity|Magnetism|Friction
What do plants take in from the air?|Carbon dioxide|Helium|Hydrogen
What is the hardest natural material?|Diamond|Granite|Iron
At what temperature does water boil, in Celsius?|100|90|212
What does a thermometer measure?|Temperature|Speed|Weight
What does a seismograph record?|Earthquakes|Rainfall|Heartbeats
Which tree do acorns come from?|Oak|Ash|Beech
Which tree do conkers come from?|Horse chestnut|Sycamore|Oak
What is the national flower of Wales?|Daffodil|Thistle|Rose
What is the national animal of Scotland?|Unicorn|Lion|Stag
What is the opposite of "ancient"?|Modern|Broken|Quiet
What is a word that means the same as another word?|Synonym|Antonym|Pronoun
Which word reads the same backwards?|Level|Later|Lemon
What does "bonjour" mean?|Hello|Goodbye|Please
What does "gracias" mean?|Thank you|Good night|Sorry
What do Australians call flip-flops?|Thongs|Togs|Runners
What is a sweet biscuit called in America?|Cookie|Cracker|Scone
Who lives at 10 Downing Street?|The Prime Minister|The King|The Lord Mayor
What is the art of folding paper called?|Origami|Karaoke|Ikebana
Which country invented paper?|China|Egypt|Italy
What is a cygnet?|A baby swan|A small ring|A young seal
What is a badger's home called?|A sett|A drey|A holt
What is a squirrel's nest called?|A drey|A sett|A lodge
Which bird lays the largest egg?|Ostrich|Emu|Albatross
Which birds stand on one leg and are pink?|Flamingos|Herons|Storks
Which penguin is the tallest?|Emperor|King|Rockhopper
`);

export const HARD = read(`
What is the capital of Australia?|Canberra|Sydney|Melbourne
What is the capital of Canada?|Ottawa|Toronto|Vancouver
What is the capital of Turkey?|Ankara|Istanbul|Izmir
What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo
What is the capital of New Zealand?|Wellington|Auckland|Christchurch
What is the capital of Switzerland?|Bern|Zurich|Geneva
What is the capital of Morocco?|Rabat|Marrakesh|Casablanca
What is the capital of Hungary?|Budapest|Bucharest|Belgrade
What is the capital of Vietnam?|Hanoi|Saigon|Hue
What is the capital of Slovenia?|Ljubljana|Bratislava|Zagreb
What is the chemical symbol for gold?|Au|Ag|Go
What is the chemical symbol for silver?|Ag|Si|Au
What is the chemical symbol for iron?|Fe|Ir|In
What is the chemical symbol for potassium?|K|P|Po
Which gas makes up most of the air?|Nitrogen|Oxygen|Argon
Which element has the atomic number 1?|Hydrogen|Helium|Carbon
Which planet has a moon called Titan?|Saturn|Jupiter|Uranus
Which planet spins on its side?|Uranus|Neptune|Mars
What is the smallest bone in the body?|Stapes|Patella|Ulna
Where in the body is the femur?|Thigh|Arm|Skull
Which part of the body has the cornea?|Eye|Ear|Knee
Which vitamin do we get from sunlight?|D|C|B12
What is the study of fungi called?|Mycology|Entomology|Phycology
What does an ornithologist study?|Birds|Insects|Fossils
What is the longest river in Europe?|Volga|Danube|Rhine
Which is the largest desert that is hot?|Sahara|Gobi|Kalahari
Which country has the most people?|India|China|USA
What is the smallest country in the world?|Vatican City|Monaco|Malta
Which strait separates Spain and Morocco?|Gibraltar|Bosphorus|Dover
Which sea is so salty that people float in it?|Dead Sea|Red Sea|Black Sea
Which two countries share the longest border?|Canada and the USA|Chile and Argentina|India and China
On which island is Palermo?|Sicily|Sardinia|Corsica
Which US state is the largest?|Alaska|Texas|California
Which city was once called Constantinople?|Istanbul|Athens|Cairo
Who was the first Roman emperor?|Augustus|Julius Caesar|Nero
Who was king during the Gunpowder Plot?|James I|Charles I|Henry VIII
In which year was the Gunpowder Plot?|1605|1666|1588
In which year was the Great Fire of London?|1666|1605|1707
In which year was Magna Carta sealed?|1215|1066|1415
In which year did the Berlin Wall come down?|1989|1979|1991
Who was Prime Minister on D-Day?|Winston Churchill|Clement Attlee|Neville Chamberlain
Who was the first woman to be UK Prime Minister?|Margaret Thatcher|Theresa May|Barbara Castle
Who was the second person on the Moon?|Buzz Aldrin|Michael Collins|John Glenn
Which Tudor ship was raised in 1982?|Mary Rose|Golden Hind|Victory
Which queen had a husband called Albert?|Victoria|Anne|Mary I
Which English king was the last to die in battle?|Richard III|Harold II|Henry V
Who wrote Frankenstein?|Mary Shelley|Bram Stoker|Jane Austen
Who wrote Wuthering Heights?|Emily Brontë|Charlotte Brontë|Jane Austen
Who wrote Nineteen Eighty-Four?|George Orwell|Aldous Huxley|H. G. Wells
Who wrote Treasure Island?|Robert Louis Stevenson|Jules Verne|Daniel Defoe
Who wrote The Snow Queen?|Hans Christian Andersen|The Brothers Grimm|Lewis Carroll
In which Shakespeare play is Prospero?|The Tempest|Macbeth|Othello
In which Shakespeare play is Shylock?|The Merchant of Venice|Hamlet|King Lear
What is the name of Scrooge's clerk?|Bob Cratchit|Jacob Marley|Mr Fezziwig
Who wrote the ballet The Nutcracker?|Tchaikovsky|Mozart|Chopin
Who composed The Four Seasons?|Vivaldi|Bach|Handel
Who composed Messiah, with its Hallelujah chorus?|Handel|Haydn|Mozart
Which composer went deaf but kept composing?|Beethoven|Mozart|Verdi
Which artist cut a lot of his late work out of paper?|Matisse|Rembrandt|Turner
Who painted The Scream?|Edvard Munch|Gustav Klimt|Paul Klee
Who painted Girl with a Pearl Earring?|Vermeer|Rembrandt|Rubens
Who sculpted David, now in Florence?|Michelangelo|Rodin|Bernini
Who directed Jaws?|Steven Spielberg|George Lucas|Ridley Scott
Which film won eleven Oscars in 1998?|Titanic|Gladiator|Braveheart
Who sang "Son of a Preacher Man"?|Dusty Springfield|Cilla Black|Lulu
Which country hosted the 1966 World Cup?|England|Mexico|West Germany
Which country won the first football World Cup?|Uruguay|Brazil|Italy
How long is a marathon, roughly, in miles?|26|22|30
How many points is the black ball in snooker?|7|6|8
How many points is a drop goal in rugby union?|3|2|5
In golf, what is one under par?|Birdie|Eagle|Bogey
What is 15 squared?|225|215|250
What is the square root of 169?|13|14|17
What is the next prime number after 7?|11|9|13
How many sides has a dodecagon?|Twelve|Ten|Twenty
What is the Roman numeral for 500?|D|M|L
How many pints are in a gallon?|Eight|Six|Ten
What is a group of owls called?|A parliament|A council|A wisdom
What is a group of flamingos called?|A flamboyance|A blush|A ballet
What is an otter's home called?|A holt|A form|A sett
What is a hare's resting place called?|A form|A fold|A drey
How many hearts has an octopus?|Three|One|Eight
What is a baby hare called?|Leveret|Kid|Fawn
Which animal's fingerprints look very like ours?|Koala|Raccoon|Otter
What is the main ingredient of guacamole?|Avocado|Lime|Pea
Which spice comes from crocus flowers?|Saffron|Turmeric|Paprika
What is the main spirit in a mojito?|Rum|Gin|Vodka
What is sauerkraut made from?|Cabbage|Beetroot|Onion
Which pasta's name means "little worms"?|Vermicelli|Linguine|Penne
What is the German word for Christmas?|Weihnachten|Geburtstag|Feiertag
What is "Merry Christmas" in Spanish?|Feliz Navidad|Joyeux Noël|Buon Natale
Which country started the custom of the Christmas tree?|Germany|Norway|Russia
Who is said to have invented the Christmas cracker?|Tom Smith|Henry Cole|Prince Albert
What is frankincense made from?|Tree resin|Flowers|Seashells
Which reindeer is named after the German for lightning?|Blitzen|Dancer|Comet
What does a lepidopterist study?|Butterflies|Lizards|Leaves
What does "carpe diem" mean?|Seize the day|Fish of the day|Time flies
What is a palindrome?|A word the same backwards|A type of racetrack|A two-humped camel
Which paper size is twice as big as A4?|A3|A5|A2
What is the paper called that ancient Egyptians wrote on?|Papyrus|Vellum|Parchment
`);
/** short ones from Xmas Quiz's bank, for when a screen has used up all of ours */
const lent = (l: typeof QUIZ): Q[] => l.filter(x => x.q.length <= 62 && x.a.length > 2 && x.a.every(a => a.length <= 22)).map(x => ({ q: x.q, right: x.a[x.ok], wrong: x.a.filter((_, i) => i !== x.ok) }));
export const BANK = { easy: EASY, middle: MIDDLE, hard: HARD };
export const SPARE: Record<Level, Q[]> = { easy: [], middle: lent(QUIZ), hard: lent(QUIZ_HARD) };
export type Level = keyof typeof BANK;
