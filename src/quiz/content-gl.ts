// The Global pack's own questions (Dec 22): 500, from many countries, cultures and faiths.
// The aim: about a fifth each for India and its neighbours, the rest of Asia, and South America, and the rest for
// Africa, the Middle East, Europe, North and Central America and Oceania. The # lines keep count (see test/quiz.ts).
// One a line: see write.ts for the format. The right answer comes first here and is moved before it is shown.
import { QUIZ, GUESS, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT, TF, EMOJI, ODD, ORDER, CROWD } from './content';
import { quiz, truth, emoji, guess, order, crowd } from './write';

// ---------- Easy ----------
export const GL_EASY = `
# south asia
a|Festivals|Which Hindu festival is known as the festival of lights?|Diwali|Holi|Onam|Pongal
a|Festivals|At which Indian festival do people throw coloured powder at each other?|Holi|Diwali|Navratri|Raksha Bandhan
a|Festivals|What small clay lamps are lit at Diwali?|Diyas|Bindis|Saris|Thalis
a|Festivals|On Raksha Bandhan, what does a sister tie on her brother's wrist?|A rakhi thread|A gold watch|A silk scarf|A flower garland
a|Places|The Taj Mahal is in which country?|India|Pakistan|Iran|Bangladesh
a|Places|What is the capital of India?|New Delhi|Mumbai|Kolkata|Bengaluru
a|Places|What is the capital of Nepal?|Kathmandu|Thimphu|Pokhara|Dhaka
a|Places|Which island nation lies just off the southern tip of India?|Sri Lanka|Mauritius|Madagascar|Singapore
a|Places|Which river is sacred to Hindus and flows through Varanasi?|The Ganges|The Indus|The Brahmaputra|The Godavari
a|Places|Which Indian city is the home of Bollywood?|Mumbai|Chennai|Jaipur|Hyderabad
a|Everyday|What is the currency of India?|Rupee|Taka|Rial|Baht
a|Everyday|"Namaste" is a greeting often made with the hands in which position?|Palms pressed together|Waving|Crossed over the chest|Thumbs up
a|Everyday|What is a sari?|A long draped dress|A kind of hat|A sweet drink|A musical drum
a|Food|What shape is a classic samosa?|A triangle|A circle|A square|A star
a|Food|What is naan?|A flatbread|A lentil soup|A yogurt drink|A rice pudding
a|Food|What is the main ingredient of dal?|Lentils|Rice|Potatoes|Chicken
a|Food|What is a lassi made from?|Yogurt|Coconut water|Tea|Sugar cane
a|Food|Which country is famous for its Ceylon tea?|Sri Lanka|Nepal|Kenya|Turkey
a|Nature|What is the national animal of India?|The Bengal tiger|The Asian elephant|The lion|The leopard
a|Nature|What is the national bird of India?|The peacock|The parrot|The eagle|The crane
t|History|Which leader led peaceful protests for Indian independence and was called Mahatma?|Gandhi|Nehru|Bose|Patel
t|Sport|Which country won the 1983 Cricket World Cup, led by Kapil Dev?|India|West Indies|Australia|Pakistan
n|Sport|Which Indian batter is known as "King Kohli"?|Virat Kohli|Rohit Sharma|MS Dhoni|Shubman Gill
n|Sport|What does IPL stand for in cricket?|Indian Premier League|International Players League|Indian Pitch League|Inter-Provincial League
n|Film & TV|In the film RRR, which dance song won an Oscar?|Naatu Naatu|Jai Ho|Chaiyya Chaiyya|Jhoome Jo Pathaan
n|Film & TV|Which actor is known as "King Khan" of Bollywood?|Shah Rukh Khan|Irrfan Khan|Imran Khan|Zakir Khan
# asia
a|Festivals|Which festival is celebrated with red envelopes, dragon dances and fireworks?|Lunar New Year|Mid-Autumn Festival|Songkran|Golden Week
a|Festivals|Songkran, Thailand's New Year, is famous for what?|Water fights|Kite battles|Silent days|Snow sculptures
a|Festivals|What round treats are eaten at the Mid-Autumn Festival?|Mooncakes|Doughnuts|Pancakes|Rice crackers
a|Christmas|In Japan, which fast food is a popular Christmas meal?|Fried chicken|Pizza|Burgers|Tacos
a|Christmas|Which Asian country is known for starting its Christmas season in September?|The Philippines|Vietnam|Japan|Mongolia
a|Places|What is the capital of Japan?|Tokyo|Kyoto|Osaka|Nagoya
a|Places|What is the capital of China?|Beijing|Shanghai|Hong Kong|Guangzhou
a|Places|What is the capital of South Korea?|Seoul|Busan|Pyongyang|Incheon
a|Places|What is the capital of Thailand?|Bangkok|Phuket|Hanoi|Manila
a|Places|Mount Fuji is in which country?|Japan|China|Indonesia|South Korea
a|Places|Angkor Wat is a famous temple in which country?|Cambodia|Vietnam|Laos|Myanmar
a|Places|Bali is an island in which country?|Indonesia|Malaysia|The Philippines|Thailand
a|Places|Which city-state has a statue called the Merlion?|Singapore|Hong Kong|Macau|Dubai
a|Everyday|What is the traditional Japanese robe called?|A kimono|A hanbok|A sarong|A cheongsam
a|Everyday|What is the Japanese art of folding paper called?|Origami|Ikebana|Karaoke|Haiku
a|Food|Pho is a noodle soup from which country?|Vietnam|Japan|Thailand|China
a|Food|Pad Thai is made mainly with what?|Noodles|Rice|Potatoes|Bread
a|Food|What do people traditionally use to eat noodles in China, Japan and Korea?|Chopsticks|Forks|Skewers|Spoons only
a|Food|What is wasabi best known for being?|Hot and green|Sweet and pink|Salty and black|Sour and yellow
a|Nature|What do giant pandas mainly eat?|Bamboo|Fish|Honey|Rice
a|Nature|Orangutans live in the wild on Sumatra and which other island?|Borneo|Java|Taiwan|Luzon
t|Film & TV|Bruce Lee was famous for which kind of film?|Martial arts|Musicals|Westerns|Horror
t|Film & TV|Which giant Japanese film monster first stomped on Tokyo in 1954?|Godzilla|Mothra|Gamera|King Kong
n|Film & TV|Which Japanese studio made My Neighbour Totoro and Spirited Away?|Studio Ghibli|Toei|Madhouse|Kyoto Animation
n|Games|Pikachu is a character from which Japanese series?|Pokémon|Digimon|Dragon Ball|Naruto
a|Sport|Sumo is the national sport of which country?|Japan|Mongolia|China|South Korea
# south america
a|Festivals|Which city is famous for the world's biggest Carnival, with samba parades?|Rio de Janeiro|Buenos Aires|Lima|Santiago
a|Festivals|Inti Raymi, the Inca festival of the Sun, is held in which country?|Peru|Uruguay|Brazil|Venezuela
a|Christmas|In Brazil, what season is it at Christmas?|Summer|Winter|Spring|Autumn
a|Places|What is the largest country in South America?|Brazil|Argentina|Colombia|Peru
a|Places|What is the capital of Argentina?|Buenos Aires|Córdoba|Montevideo|Rosario
a|Places|What is the capital of Peru?|Lima|Cusco|Quito|Arequipa
a|Places|What is the capital of Chile?|Santiago|Valparaíso|La Paz|Asunción
a|Places|Which statue looks over Rio de Janeiro?|Christ the Redeemer|The Angel of Independence|The Statue of Liberty|The Motherland
a|Places|Which mountain range runs down the west side of South America?|The Andes|The Rockies|The Alps|The Urals
a|Places|Which huge rainforest covers much of northern Brazil?|The Amazon|The Congo|The Daintree|The Black Forest
a|Places|The Galápagos Islands belong to which country?|Ecuador|Peru|Chile|Colombia
a|Places|Which very long, thin country runs down the Pacific coast of South America?|Chile|Bolivia|Paraguay|Uruguay
a|Everyday|Which language do most people speak in Brazil?|Portuguese|Spanish|French|English
a|Everyday|Which language do most people speak in Argentina?|Spanish|Portuguese|Italian|German
a|Food|Which country is famous for its coffee and the character Juan Valdez?|Colombia|Chile|Bolivia|Uruguay
a|Food|What is ceviche?|Raw fish cured in citrus juice|A corn pancake|A beef stew|A caramel pudding
a|Food|Which spread made from caramelised milk is loved in Argentina and Uruguay?|Dulce de leche|Guacamole|Chimichurri|Tahini
a|Food|What is an empanada?|A stuffed pastry|A fruit salad|A cold soup|A cheese
a|Nature|Which woolly animal carries loads in the Andes?|The llama|The camel|The yak|The reindeer
a|Nature|What is a piranha?|A fish with sharp teeth|A tree frog|A giant spider|A river bird
a|Music|The tango comes from which country, along with Uruguay?|Argentina|Peru|Chile|Venezuela
n|Music|Shakira comes from which country?|Colombia|Mexico|Venezuela|Spain
t|Sport|Which Brazilian football star won three World Cups?|Pelé|Zico|Garrincha|Ronaldo
t|Sport|Which Argentine scored the "Hand of God" goal in 1986?|Diego Maradona|Mario Kempes|Gabriel Batistuta|Daniel Passarella
n|Sport|Lionel Messi plays for which national team?|Argentina|Spain|Uruguay|Portugal
n|Sport|Which South American city hosted the 2016 Olympic Games?|Rio de Janeiro|São Paulo|Buenos Aires|Bogotá
# world
a|Festivals|What is the month of fasting in Islam called?|Ramadan|Hajj|Muharram|Shawwal
a|Festivals|Which festival marks the end of Ramadan?|Eid al-Fitr|Ashura|Purim|Vesak
a|Festivals|How many candles does a full Hanukkah menorah hold, helper candle included?|Nine|Seven|Eight|Twelve
a|Festivals|Mexico's Day of the Dead is known for which decorations?|Sugar skulls and marigolds|Snowmen|Red lanterns|Painted eggs
a|Christmas|In Australia, many families spend Christmas Day where?|At the beach|At a ski lodge|In an igloo|At the cinema
a|Christmas|In Italy, who brings children presents on the eve of Epiphany?|La Befana, a kind witch|A goat|The Easter Bunny|Three owls
a|Christmas|In Iceland, how many Yule Lads visit children before Christmas?|13|7|10|24
a|Christmas|In Mexico, children break open what at Christmas parties to get sweets?|A piñata|A cracker|A stocking|A drum
a|Christmas|In which town do Christians believe Jesus was born?|Bethlehem|Nazareth|Jericho|Damascus
a|Faiths|The holy book of Islam is called what?|The Quran|The Torah|The Vedas|The Tripitaka
a|Faiths|What is a Jewish place of worship called?|A synagogue|A mosque|A pagoda|A gurdwara
a|Faiths|Which city do Muslims face when they pray?|Mecca|Medina|Jerusalem|Cairo
a|Places|The Great Pyramid of Giza is in which country?|Egypt|Sudan|Libya|Jordan
a|Places|Which is the longest river in Africa?|The Nile|The Congo|The Niger|The Zambezi
a|Places|What is the capital of Kenya?|Nairobi|Mombasa|Kampala|Lagos
a|Places|What is the capital of Egypt?|Cairo|Alexandria|Luxor|Khartoum
a|Places|In which country is Table Mountain?|South Africa|Namibia|Zimbabwe|Kenya
a|Places|Victoria Falls lies between Zambia and which other country?|Zimbabwe|Tanzania|Angola|Malawi
a|Places|The Burj Khalifa stands in which country?|The United Arab Emirates|Qatar|Saudi Arabia|Kuwait
a|Places|Petra, the rose-red city carved in rock, is in which country?|Jordan|Israel|Syria|Oman
a|Places|What is the capital of France?|Paris|Lyon|Marseille|Nice
a|Places|What is the capital of Greece?|Athens|Sparta|Thessaloniki|Rhodes
a|Places|What is the capital of Mexico?|Mexico City|Cancún|Guadalajara|Tijuana
a|Places|Uluru is a giant red rock in which country?|Australia|New Zealand|Botswana|Mongolia
a|Places|Which city is home to the Kremlin and Red Square?|Moscow|Saint Petersburg|Warsaw|Minsk
a|Places|Which canal links the Red Sea to the Mediterranean?|The Suez Canal|The Panama Canal|The Corinth Canal|The Kiel Canal
a|Places|Havana is the capital of which island nation?|Cuba|Jamaica|Haiti|Barbados
a|Everyday|"Bonjour" means hello in which language?|French|Italian|Spanish|Romanian
a|Everyday|"Hakuna matata" comes from which language?|Swahili|Zulu|Arabic|Hausa
a|Everyday|Which currency is used in France, Germany and Italy?|The euro|The franc|The pound|The krone
a|Food|Tacos come from which country?|Mexico|Cuba|Portugal|Morocco
a|Food|Couscous is a staple food of which region?|North Africa|Scandinavia|Polynesia|Siberia
a|Food|Feta cheese comes from which country?|Greece|Italy|Turkey|Spain
a|Food|What is falafel usually made from?|Chickpeas or fava beans|Lamb|Rice|Cheese
a|Food|Croissants are a famous breakfast in which country?|France|Poland|Ireland|Russia
a|Food|Jollof rice is a favourite in which part of the world?|West Africa|East Asia|Central Europe|The Andes
a|Nature|Which is the tallest animal in the world?|The giraffe|The elephant|The ostrich|The moose
a|Nature|Lemurs live in the wild only on which island?|Madagascar|Borneo|Tasmania|Cuba
a|Nature|Which is the largest coral reef system in the world?|The Great Barrier Reef|The Red Sea Reef|The Belize Barrier Reef|The Florida Reef
a|Nature|The kiwi is a bird from which country?|New Zealand|Australia|Fiji|Papua New Guinea
t|History|Who was freed from prison in 1990 and became South Africa's first Black president?|Nelson Mandela|Desmond Tutu|Steve Biko|Thabo Mbeki
a|History|Which Egyptian queen was linked to Julius Caesar and Mark Antony?|Cleopatra|Nefertiti|Hatshepsut|Isis
a|History|Tutankhamun was a ruler of which ancient land?|Egypt|Greece|Persia|Rome
t|History|Which country did Yuri Gagarin, the first person in space, come from?|The Soviet Union|The USA|Poland|East Germany
t|Music|Bob Marley came from which country?|Jamaica|Trinidad and Tobago|Barbados|Cuba
n|Music|Rihanna was born on which island?|Barbados|Jamaica|Bermuda|Saint Lucia
t|Music|ABBA came from which country?|Sweden|Norway|Denmark|Finland
n|Film & TV|Wakanda is the home of which Marvel superhero?|Black Panther|Thor|Doctor Strange|Hawkeye
n|Film & TV|Disney's Moana sails across which ocean?|The Pacific|The Atlantic|The Indian|The Arctic
n|Film & TV|The Pixar film Coco is about which Mexican holiday?|Day of the Dead|Cinco de Mayo|Carnival|Three Kings' Day
a|Sport|What is New Zealand's national rugby team called?|The All Blacks|The Wallabies|The Springboks|The Pumas
n|Sport|Which country won the 2018 men's football World Cup?|France|Croatia|Germany|Belgium
`;
quiz('gl', QUIZ, GL_EASY);

export const GL_GUESS_EASY = `
# south asia
t|In which year did India become independent?|1947
a|How many balls are there in a standard cricket over?|6|balls
n|In which year did India win the first men's T20 World Cup?|2007
a|How many states does India have (in 2025)?|28|states
# asia
a|How tall is Mount Fuji, in metres?|3776|metres
a|How many animals are in the Chinese zodiac?|12|animals
n|In which year was PSY's "Gangnam Style" released?|2012
t|In which year did Tokyo first host the Olympic Games?|1964
# south america
a|How many countries in South America have Spanish as their main official language?|9|countries
n|In which year did Lionel Messi's Argentina win the World Cup in Qatar?|2022
t|In which year did Brazil win the World Cup in Mexico, with Pelé in the team?|1970
a|How tall is the Christ the Redeemer statue without its base, in metres?|30|metres
# world
a|How many days are there in the Islamic month of Ramadan at most?|30|days
t|In which year did Nelson Mandela walk free from prison?|1990
a|How many stars are on the flag of the European Union?|12|stars
a|How many official languages does the United Nations have?|6|languages
a|How many rings are there in the Olympic symbol?|5|rings
a|How many members does the African Union have?|55|members
t|In which year did the Suez Canal open?|1869
a|How many hours is the longest time difference ahead of Greenwich, in Kiribati?|14|hours
`;
guess('gl', GUESS, GL_GUESS_EASY);

// ---------- Any level ----------
export const GL_TF = `
# south asia
a|Places|India is the largest country in the world by area.|F
a|Food|Chilli peppers first came to India from the Americas.|T
a|Places|Nepal's flag is not a rectangle.|T
a|History|The game of chess has its roots in ancient India.|T
a|Places|Bangladesh used to be called East Pakistan.|T
a|Nature|Lions live in the wild in India as well as in Africa.|T
n|Science|India has landed a spacecraft on the Moon.|T
# asia
a|Places|Indonesia has more than 10,000 islands.|T
a|Food|Fortune cookies are a traditional end to a meal in China.|F
a|Places|Japan is made up of just one island.|F
a|Nature|Giant pandas live in the wild only in China.|T
a|Everyday|In Japan, slurping your noodles is considered very rude.|F
a|Places|Russia is partly in Asia.|T
a|History|Paper was invented in China.|T
# south america
a|Places|The Amazon rainforest is spread over more than one country.|T
a|Places|Machu Picchu was built by the Aztecs.|F
a|Food|Potatoes were first grown in the Andes.|T
a|Places|Brazil and Chile share a border.|F
a|Places|Bolivia has a navy even though it has no coast.|T
a|Nature|Penguins live in the wild in South America.|T
t|Sport|Brazil has played in every men's football World Cup.|T
# world
a|Places|Africa is a country.|F
a|Places|Istanbul is in both Europe and Asia.|T
a|Places|The capital of Turkey is Istanbul.|F
a|Places|Egypt has more pyramids than Sudan.|F
a|Nature|There are wild polar bears in Antarctica.|F
a|Festivals|Ramadan is on the same dates every year in the January to December calendar.|F
a|Festivals|Ethiopia celebrates Christmas in January.|T
a|Places|Greenland is part of the Kingdom of Denmark.|T
a|Places|Australia is wider than the Moon.|T
a|Places|The shore of the Dead Sea is the lowest dry land on Earth.|T
a|Food|Croissants were first sold in ancient Rome.|F
a|Places|Canada has two official languages.|T
a|Places|New Zealand's capital is Auckland.|F
a|Everyday|In Bulgaria, a shake of the head can mean yes.|T
`;
truth('gl', TF, GL_TF);

export const GL_EMOJI = `
# south asia
n|🐯🚣🌊|Life of Pi|The Jungle Book|Moana|Jumanji
n|💰❓🇮🇳📺|Slumdog Millionaire|The Lunchbox|Lagaan|Monsoon Wedding
# asia
a|🧧🐉🎆|Lunar New Year|Halloween|Diwali|Carnival
n|👻🛁🐉👧|Spirited Away|Kung Fu Panda|Frozen|Coco
# south america
a|⚽🇧🇷👑|Pelé|Messi|Maradona|Ronaldinho
a|🦙⛰️🇵🇪|Machu Picchu|The Eiffel Tower|The Great Wall|Table Mountain
# world
a|🌙🤲🍽️|Eid after Ramadan|A midnight feast|Easter|Oktoberfest
n|💀🎸🌼|Coco|Encanto|Corpse Bride|Soul
a|🐪🐪🐪⭐👑|The Three Wise Men|Aladdin|Lawrence of Arabia|A desert safari
a|🗼🥐🎨|Paris|Pisa|Tokyo|Blackpool
`;
emoji('gl', EMOJI, GL_EMOJI);

export const GL_ODD = `
# south asia
a|Places|Which of these is NOT a city in India?|Lahore|Jaipur|Chennai|Pune
a|Food|Which of these is NOT an Indian bread?|Raita|Naan|Roti|Paratha
a|Festivals|Which of these is NOT a festival celebrated in India?|Songkran|Onam|Pongal|Holi
a|Places|Which of these countries does NOT share a border with India?|Sri Lanka|Nepal|Bhutan|Bangladesh
n|Sport|Which of these is NOT an IPL cricket team?|Lahore Qalandars|Mumbai Indians|Chennai Super Kings|Rajasthan Royals
a|Music|Which of these is NOT an Indian musical instrument?|Balalaika|Sitar|Tabla|Sarod
# asia
a|Places|Which of these is NOT in Japan?|Busan|Osaka|Kyoto|Sapporo
a|Food|Which of these is NOT a Japanese dish?|Bibimbap|Tempura|Ramen|Teriyaki
a|Animals|Which of these animals is NOT in the Chinese zodiac?|Cat|Rat|Rooster|Goat
a|Places|Which of these countries is NOT in South-East Asia?|Mongolia|Laos|Vietnam|Malaysia
n|Music|Which of these is NOT a member of BLACKPINK?|Nayeon|Jennie|Rosé|Lisa
a|Sport|Which of these is NOT a martial art from Asia?|Capoeira|Judo|Taekwondo|Karate
# south america
a|Places|Which of these does NOT share a border with Argentina?|Peru|Chile|Uruguay|Paraguay
a|Places|Which of these is NOT a city in Brazil?|Medellín|São Paulo|Salvador|Brasília
a|Music|Which of these is NOT a dance or music style from South America?|Flamenco|Samba|Cumbia|Tango
a|Animals|Which of these does NOT live wild in South America?|Kangaroo|Capybara|Jaguar|Sloth
t|Sport|Which of these footballers was NOT Brazilian?|Alfredo Di Stéfano|Sócrates|Zico|Romário
a|Places|Which of these South American countries does NOT have a coast?|Paraguay|Ecuador|Colombia|Uruguay
# world
a|Places|Which of these is NOT a country in Africa?|Yemen|Ghana|Chad|Rwanda
a|Places|Which of these is NOT a Scandinavian capital?|Vienna|Oslo|Stockholm|Copenhagen
a|Places|Which of these is NOT in the Caribbean?|Fiji|Jamaica|Barbados|Cuba
a|Faiths|Which of these is NOT a building for worship?|A bazaar|A mosque|A synagogue|A gurdwara
a|Food|Which of these is NOT a Middle Eastern dish or dip?|Gazpacho|Hummus|Tabbouleh|Baba ganoush
a|Food|Which of these is NOT an Italian cheese?|Gruyère|Parmesan|Mozzarella|Gorgonzola
a|Everyday|Which of these is NOT a word for hello?|Arigato|Hola|Ciao|Salaam
a|Everyday|Which of these is NOT a currency?|Dirndl|Dinar|Peso|Krona
a|Animals|Which of these is NOT one of Africa's "Big Five" animals?|Giraffe|Lion|Rhino|Buffalo
a|Nature|Which of these is NOT a desert?|The Pampas|The Sahara|The Gobi|The Kalahari
n|Music|Which of these is NOT an African music star?|Bad Bunny|Burna Boy|Wizkid|Tyla
a|Christmas|Which of these does NOT bring presents in some country's Christmas tradition?|The Tooth Fairy|The Three Kings|Baby Jesus|Saint Nicholas
`;
quiz('gl', ODD, GL_ODD);

export const GL_ORDER = `
# south asia
Most people first|Most|Fewest|India|Pakistan|Nepal|Bhutan
Which came first in Indian history?|Earliest|Latest|Emperor Ashoka|The Taj Mahal is built|Independence|First IPL season
North to south|Furthest north|Furthest south|Delhi|Mumbai|Chennai|Colombo
Which Indian leader was Prime Minister first?|Earliest|Latest|Jawaharlal Nehru|Indira Gandhi|Rajiv Gandhi|Narendra Modi
# asia
Biggest country by area first|Biggest|Smallest|China|Indonesia|Japan|Singapore
In Chinese zodiac order|First|Later|Rat|Tiger|Dragon|Monkey
Which city hosted the Olympics first?|Earliest|Latest|Tokyo's first Games|Seoul|Nagano|Beijing's first Games
North to south|Furthest north|Furthest south|Tokyo|Hong Kong|Bangkok|Jakarta
# south america
North to south|Furthest north|Furthest south|Caracas|Lima|Santiago|Ushuaia
Biggest country by area first|Biggest|Smallest|Brazil|Argentina|Peru|Uruguay
Which football World Cup came first?|Earliest|Latest|Uruguay 1930|Brazil's first host year|Argentina's first win|Messi's win
Highest first|Highest|Lowest|Aconcagua|La Paz|Machu Picchu|Rio de Janeiro
# world
Biggest continent first|Biggest|Smallest|Asia|Africa|Antarctica|Europe
Biggest by area first|Biggest|Smallest|Algeria|Egypt|Kenya|Rwanda
West to east|Furthest west|Furthest east|Lisbon|Paris|Berlin|Moscow
Which began first?|Earliest|Latest|The Great Pyramid|The Colosseum in Rome|The Renaissance|The French Revolution
Which came first?|Earliest|Latest|Buddhism|Christianity|Islam|Sikhism
In the year, starting in January|First|Last|Ethiopian Christmas|Valentine's Day|Bastille Day|Christmas Eve
Which African nation became independent first?|Earliest|Latest|Ghana|Kenya|Zimbabwe|South Sudan
Coldest first, on a normal January day|Coldest|Hottest|Yakutsk in Siberia|Moscow|Rome|Darwin
`;
order('gl', ORDER, GL_ORDER);

export const GL_CROWD = `
# south asia
Best Indian snack?|Samosa|Pakora|Pani puri|Bhaji
Best way to enjoy Diwali?|The sweets|The lights|The family visits|The fireworks
Best way to drink tea?|Masala chai|Black with lemon|Green|With plenty of milk
# asia
Best noodle dish?|Ramen|Pad Thai|Pho|Chow mein
Best thing about Lunar New Year?|Red envelopes|The food|Dragon dances|Seeing everyone
Best karaoke style?|Big ballad|Pop hit|Old classic|I only clap
# south america
Which South American trip would you choose?|Machu Picchu|The Amazon|Rio Carnival|Patagonia
Best dance to learn?|Samba|Tango|Salsa|I'm happy watching
Best street food?|Empanadas|Arepas|Tacos|Dumplings
# world
Best festival food?|Something fried|Something sweet|Something spicy|All of it
Best Christmas weather?|Hot and at the beach|Snowy|Cool and sunny|Whatever we get
Best Christmas main dish?|A roast|Fish or seafood|Curry and rice|Tamales
Where should the family fly next?|Asia|Africa|Europe|The Americas
Best way to say goodbye after a family party?|One quick wave|Hugs all round|A 40-minute chat at the door|Sneak out
Who is the best cook in the family?|Grandma|Mum or Dad|Me|The takeaway
`;
crowd('gl', CROWD, GL_CROWD);

// ---------- Normal ----------
export const GL_NORMAL = `
# south asia
a|Festivals|Which Sikh festival in April marks the founding of the Khalsa?|Vaisakhi|Lohri|Hola Mohalla|Bandi Chhor Divas
a|Festivals|Vesak celebrates the birth, enlightenment and death of whom?|The Buddha|Krishna|Guru Nanak|Mahavira
a|Festivals|Kolkata is famous for its huge celebrations of which goddess, in Durga Puja?|Durga|Lakshmi|Saraswati|Kali
a|Faiths|The Golden Temple in Amritsar is the holiest place of which religion?|Sikhism|Jainism|Hinduism|Buddhism
a|Faiths|Which elephant-headed Hindu god is prayed to for good luck and new beginnings?|Ganesha|Hanuman|Vishnu|Indra
a|Faiths|Who founded Sikhism?|Guru Nanak|Guru Gobind Singh|Kabir|Mahavira
a|Places|Jaipur is known by which colour nickname?|The Pink City|The Blue City|The White City|The Golden City
a|Places|What is the capital of Bangladesh?|Dhaka|Chittagong|Sylhet|Khulna
a|Places|What is the capital of Pakistan?|Islamabad|Karachi|Lahore|Peshawar
a|Places|Which Indian state is known for its backwaters and houseboats?|Kerala|Punjab|Rajasthan|Gujarat
a|Places|Darjeeling is famous for growing what?|Tea|Coffee|Mangoes|Cotton
a|Places|The Maldives lie in which ocean?|The Indian Ocean|The Pacific Ocean|The Atlantic Ocean|The Southern Ocean
a|History|Which emperor built the Taj Mahal in memory of his wife?|Shah Jahan|Akbar|Babur|Aurangzeb
a|History|What was Gandhi protesting about on his famous march to the sea?|A tax on salt|A tax on tea|A ban on cotton|The price of rice
t|History|Who was the first Prime Minister of independent India?|Jawaharlal Nehru|Mahatma Gandhi|Indira Gandhi|Vallabhbhai Patel
a|Books|Which Indian writer won the Nobel Prize in Literature in 1913?|Rabindranath Tagore|R. K. Narayan|Premchand|Arundhati Roy
a|Food|What is paneer?|A fresh cheese|A flatbread|A spice mix|A pickle
a|Food|A dosa, a thin crisp pancake, is made from fermented rice and what?|Lentils|Wheat|Potato|Coconut
t|Sport|Sachin Tendulkar was a star of which sport?|Cricket|Hockey|Badminton|Tennis
n|Sport|Neeraj Chopra won Olympic gold for India in 2021 in which event?|Javelin|Shot put|Long jump|High jump
n|Music|Who composed the music for Slumdog Millionaire, including "Jai Ho"?|A. R. Rahman|Ravi Shankar|Pritam|Lata Mangeshkar
t|Music|Ravi Shankar was a master of which instrument?|The sitar|The tabla|The flute|The harmonium
# asia
a|Festivals|Obon, a summer festival for honouring ancestors, is held in which country?|Japan|Vietnam|Thailand|Indonesia
a|Festivals|Chuseok is a harvest holiday in which country?|South Korea|Japan|Malaysia|Mongolia
a|Festivals|The Dragon Boat Festival is linked with which food wrapped in leaves?|Sticky rice dumplings|Mooncakes|Spring rolls|Hotpot
a|Places|What is the capital of Vietnam?|Hanoi|Ho Chi Minh City|Da Nang|Hue
a|Places|What is the capital of the Philippines?|Manila|Cebu City|Davao|Quezon City
a|Places|What is the capital of Mongolia?|Ulaanbaatar|Astana|Bishkek|Tashkent
a|Places|The Petronas Towers stand in which city?|Kuala Lumpur|Jakarta|Singapore|Bangkok
a|Places|Which river is the longest in Asia?|The Yangtze|The Mekong|The Ganges|The Yellow River
a|Places|The Terracotta Army was found near which Chinese city?|Xi'an|Beijing|Shanghai|Chengdu
a|Places|Halong Bay, with its limestone islands, is in which country?|Vietnam|Thailand|The Philippines|Cambodia
a|Places|Borobudur, the world's largest Buddhist temple, is on which island?|Java|Bali|Borneo|Sumatra
a|History|Which leader founded the Mongol Empire?|Genghis Khan|Kublai Khan|Tamerlane|Attila
a|History|Which trade route linked China to the Mediterranean?|The Silk Road|The Spice Canal|The Amber Road|The Tea Trail
a|History|What were the warriors of old Japan called?|Samurai|Sumo|Geisha|Sensei
a|Everyday|Feng shui is about arranging what?|Your surroundings|Your diary|Your hair|Your meals
a|Food|Nasi goreng, a favourite in Indonesia, is what?|Fried rice|Grilled fish|Noodle soup|Coconut pudding
a|Food|Laksa is a spicy dish of what kind?|Noodle soup|Grilled meat|Steamed bun|Cold salad
a|Food|Adobo is a favourite dish of which country?|The Philippines|Japan|South Korea|Mongolia
n|Film & TV|Parasite, the 2020 Oscar winner, was directed by whom?|Bong Joon-ho|Park Chan-wook|Ang Lee|Akira Kurosawa
t|Film & TV|Akira Kurosawa directed which 1954 classic?|Seven Samurai|Godzilla|Tokyo Story|Ran
n|Music|Which K-pop group released "Kill This Love"?|BLACKPINK|BTS|TWICE|Red Velvet
n|Games|Which game maker, based in Kyoto, created Super Mario?|Nintendo|Sega|Sony|Capcom
# south america
a|Places|What is the capital of Colombia?|Bogotá|Medellín|Cali|Cartagena
a|Places|What is the capital of Venezuela?|Caracas|Maracaibo|Bogotá|Valencia
a|Places|What is the capital of Uruguay?|Montevideo|Asunción|Punta del Este|Salto
a|Places|What is the capital of Ecuador?|Quito|Guayaquil|Cuenca|Lima
a|Places|Which is the highest mountain in South America?|Aconcagua|Cotopaxi|Chimborazo|Huascarán
a|Places|Lake Titicaca lies between Peru and which country?|Bolivia|Chile|Ecuador|Brazil
a|Places|Iguazu Falls lies between Brazil and which country?|Argentina|Uruguay|Bolivia|Colombia
a|Places|Angel Falls, the world's highest waterfall, is in which country?|Venezuela|Guyana|Brazil|Peru
a|Places|The Atacama Desert is mainly in which country?|Chile|Argentina|Bolivia|Peru
a|Places|Easter Island belongs to which country?|Chile|Peru|Ecuador|Colombia
a|Places|What is the largest city in Brazil?|São Paulo|Rio de Janeiro|Brasília|Salvador
a|History|Which people built Machu Picchu?|The Inca|The Maya|The Aztecs|The Olmecs
a|History|Which leader helped free Venezuela, Colombia and other countries from Spain?|Simón Bolívar|Che Guevara|Pancho Villa|Eva Perón
t|History|What was Eva Perón, First Lady of Argentina, known as?|Evita|Frida|Isabelita|La Reina
a|Nature|What is the world's largest rodent, found in South America?|The capybara|The guinea pig|The chinchilla|The beaver
a|Nature|Which huge snake lives in the rivers of the Amazon?|The green anaconda|The king cobra|The black mamba|The reticulated python
a|Food|Feijoada, a black bean and pork stew, is a famous dish of which country?|Brazil|Chile|Colombia|Ecuador
a|Food|What is chimichurri?|A green herb sauce|A corn drink|A chocolate cake|A goat's cheese
a|Food|Yerba mate, drunk through a metal straw, is what kind of drink?|A herbal tea|A corn beer|A coffee|A fruit juice
a|Food|Arepas, eaten in Colombia and Venezuela, are made from what?|Corn|Wheat|Cassava leaves|Rice
t|Music|"The Girl from Ipanema" belongs to which music style?|Bossa nova|Tango|Cumbia|Reggae
n|Film & TV|Disney's Encanto is set in which country?|Colombia|Mexico|Peru|Cuba
# world
a|Festivals|Rosh Hashanah is the New Year in which religion?|Judaism|Islam|Hinduism|Buddhism
a|Festivals|Eid al-Adha comes at the end of which journey?|The Hajj to Mecca|The walk to Santiago|The Kumbh Mela|The Silk Road
a|Festivals|Nowruz, the Persian New Year, begins with which season?|Spring|Summer|Autumn|Winter
a|Festivals|Matariki, the Māori New Year, is named after which stars?|The Pleiades|Orion|The Southern Cross|The Plough
a|Christmas|In Ethiopia, Christmas is called what?|Ganna|Timkat|Meskel|Enkutatash
a|Christmas|In which country does Saint Lucy's Day bring crowns of candles each 13 December?|Sweden|Portugal|Greece|Turkey
a|Christmas|What is Krampus, from Alpine Christmas stories?|A horned monster|A kind baker|A flying goose|A singing star
a|Christmas|What is lebkuchen, sold at German Christmas markets?|Gingerbread|Mulled wine|A wooden toy|A sausage
a|Christmas|Polish families leave what at the Christmas Eve table for an unexpected guest?|An empty place|A pair of boots|A gold coin|A lit pipe
a|Christmas|Orthodox Christians in Russia celebrate Christmas on which date?|7 January|24 December|1 January|19 January
a|Faiths|What is the holy book of Judaism called?|The Torah|The Quran|The Vedas|The Guru Granth Sahib
a|Faiths|Which city is holy to Jews, Christians and Muslims?|Jerusalem|Mecca|Rome|Istanbul
a|Faiths|How many times a day do Muslims traditionally pray?|Five|Three|Seven|Ten
a|Places|What is the largest country in Africa by area?|Algeria|Nigeria|Sudan|Egypt
a|Places|Which African country has the most people?|Nigeria|Ethiopia|Egypt|South Africa
a|Places|What is the capital of Ethiopia?|Addis Ababa|Asmara|Kampala|Djibouti
a|Places|What is the capital of Ghana?|Accra|Kumasi|Abuja|Lomé
a|Places|What is the capital of Iran?|Tehran|Isfahan|Shiraz|Baghdad
a|Places|What is the capital of Portugal?|Lisbon|Porto|Faro|Braga
a|Places|What is the capital of Jamaica?|Kingston|Montego Bay|Nassau|Bridgetown
a|Places|The Serengeti is a national park in which country?|Tanzania|Kenya|Zambia|Botswana
a|Places|Timbuktu is a real place in which country?|Mali|Niger|Senegal|Morocco
a|Places|Dubrovnik is a walled city in which country?|Croatia|Greece|Montenegro|Italy
a|Places|Chichén Itzá was built by which people?|The Maya|The Inca|The Aztecs|The Olmecs
a|Places|The Acropolis overlooks which city?|Athens|Rome|Istanbul|Cairo
a|History|What helped people read Egyptian hieroglyphs again?|The Rosetta Stone|The Dead Sea Scrolls|The Book of Kells|The Sutton Hoo ship
a|History|Which ancient empire was ruled by Cyrus the Great?|Persia|Rome|Carthage|Egypt
t|History|Which system of racial separation ended in South Africa in the early 1990s?|Apartheid|Glasnost|Feudalism|Prohibition
a|Nature|Which is the fastest land animal?|The cheetah|The lion|The ostrich|The gazelle
a|Nature|The Great Migration of the Serengeti is mostly made up of which animals?|Wildebeest|Elephants|Lions|Flamingos
a|Nature|A Tasmanian devil is what kind of animal?|A marsupial|A reptile|A bird|A rodent
a|Food|What is injera, eaten in Ethiopia?|A spongy flatbread|A lamb stew|A honey wine|A coffee pot
a|Food|What is a tagine named after?|The clay pot it's cooked in|A Moroccan city|A desert wind|A type of lamb
a|Food|Baklava is made from layers of pastry with what?|Nuts and syrup|Cheese and ham|Rice and fish|Apples and cream
a|Food|Borscht gets its deep red colour from what?|Beetroot|Tomato|Red cabbage|Paprika
a|Food|Pierogi are dumplings from which country?|Poland|Portugal|Norway|Ireland
t|Music|Which South African singer was known as "Mama Africa"?|Miriam Makeba|Angélique Kidjo|Cesária Évora|Brenda Fassie
n|Books|Who wrote Half of a Yellow Sun and Americanah?|Chimamanda Ngozi Adichie|Chinua Achebe|Wole Soyinka|Zadie Smith
n|Sport|Eliud Kipchoge, the marathon great, comes from which country?|Kenya|Ethiopia|Uganda|Morocco
n|Sport|Which country hosted Africa's first men's football World Cup, in 2010?|South Africa|Egypt|Nigeria|Morocco
a|Places|What is the capital of Tanzania?|Dodoma|Dar es Salaam|Arusha|Zanzibar City
a|Places|Which sea is known for being so salty that swimmers float easily?|The Dead Sea|The Black Sea|The Red Sea|The Coral Sea
a|Everyday|Which alphabet is used to write Russian and Bulgarian?|Cyrillic|Greek|Latin|Arabic
t|Film & TV|Which Swedish-born star played Ilsa in Casablanca?|Ingrid Bergman|Greta Garbo|Marlene Dietrich|Sophia Loren
`;
quiz('gl', QUIZ_HARD, GL_NORMAL);

export const GL_GUESS_NORMAL = `
# south asia
a|In which year did Gandhi lead the Salt March?|1930
t|In which year did Bangladesh become an independent country?|1971
n|In which year did Chandrayaan-3 land on the Moon?|2023
# asia
a|How many islands does Indonesia have, to the nearest thousand?|17000|islands
t|In which year did Singapore become an independent country?|1965
n|In which year did Beijing first host the Summer Olympics?|2008
# south america
a|Roughly how long is Chile from north to south, in kilometres?|4300|km
a|How high above sea level is Machu Picchu, in metres?|2430|metres
t|In which year did Brasília become the capital of Brazil?|1960
# world
a|In which year did the French Revolution begin?|1789
a|How tall is Mount Kilimanjaro, in metres?|5895|metres
a|How many countries border Germany?|9|countries
t|In which year did Kenya become independent?|1963
a|How many letters are in the Arabic alphabet?|28|letters
n|In which year did Kenya's Wangari Maathai win the Nobel Peace Prize?|2004
`;
guess('gl', GUESS_HARD, GL_GUESS_NORMAL);

// ---------- Hard ----------
export const GL_HARD = `
# south asia
a|Festivals|Onam is a harvest festival of which Indian state?|Kerala|Punjab|Assam|Bihar
a|Festivals|The Kumbh Mela, one of the largest gatherings of people on Earth, belongs to which religion?|Hinduism|Jainism|Sikhism|Islam
a|Faiths|Which Indian religion is best known for non-violence to all living things, and was taught by Mahavira?|Jainism|Zoroastrianism|Sikhism|Bahá'í
a|Faiths|Under which kind of tree is the Buddha said to have reached enlightenment?|A Bodhi (fig) tree|A mango tree|A banyan tree|A cedar tree
a|Places|Which is the largest Indian state by area?|Rajasthan|Uttar Pradesh|Maharashtra|Madhya Pradesh
a|Places|Which mountain is the highest that lies partly in India?|Kangchenjunga|Everest|Nanga Parbat|Annapurna
a|Places|K2 lies on the border between China and which country?|Pakistan|India|Nepal|Tajikistan
a|Places|Which is Sri Lanka's official capital city?|Sri Jayawardenepura Kotte|Kandy|Galle|Jaffna
a|History|Which emperor turned to Buddhism after the war in Kalinga?|Ashoka|Chandragupta|Akbar|Harsha
a|History|Mohenjo-daro was a great city of which ancient civilisation?|The Indus Valley|Mesopotamia|The Shang|The Khmer
a|History|Who founded the Mughal Empire?|Babur|Humayun|Akbar|Shah Jahan
t|History|Who became the world's first woman prime minister, in Ceylon in 1960?|Sirimavo Bandaranaike|Indira Gandhi|Benazir Bhutto|Khaleda Zia
t|History|Who was the first Indian in space, in 1984?|Rakesh Sharma|Kalpana Chawla|Ravish Malhotra|Sunita Williams
a|Science|Which Indian physicist won the 1930 Nobel Prize for work on the scattering of light?|C. V. Raman|Homi Bhabha|Satyendra Nath Bose|Jagadish Chandra Bose
a|Science|Srinivasa Ramanujan was a genius in which subject?|Mathematics|Chemistry|Music|Medicine
n|Books|Which Arundhati Roy novel won the Booker Prize in 1997?|The God of Small Things|The White Tiger|Midnight's Children|The Inheritance of Loss
t|Film & TV|Satyajit Ray made his name with which 1955 film?|Pather Panchali|Mother India|Sholay|Awaara
a|Food|Which spice is the most expensive in the world by weight, and is grown in Kashmir?|Saffron|Cardamom|Turmeric|Cinnamon
t|Sport|Dhyan Chand was a legend of which sport?|Field hockey|Cricket|Wrestling|Football
n|Places|What is the Statue of Unity in Gujarat, at 182 metres?|The world's tallest statue|The world's oldest statue|A statue made of ice|A twin of the Statue of Liberty
# asia
a|Places|Which is the largest island in Asia?|Borneo|Sumatra|Honshu|Luzon
a|Places|What is the capital of Laos?|Vientiane|Luang Prabang|Phnom Penh|Yangon
a|Places|What is the capital of Uzbekistan?|Tashkent|Samarkand|Bukhara|Dushanbe
a|Places|What is the capital city of Myanmar?|Naypyidaw|Yangon|Mandalay|Bago
a|Places|Which is the largest of Japan's main islands?|Honshu|Hokkaido|Kyushu|Shikoku
a|Places|Which South-East Asian country was never colonised by a European power?|Thailand|Vietnam|Malaysia|Cambodia
a|History|Which dynasty built most of the Great Wall that people visit today?|The Ming|The Tang|The Han|The Qing
a|History|Who was the first emperor of a united China?|Qin Shi Huang|Kublai Khan|Puyi|Confucius
a|History|What was the old name of Tokyo?|Edo|Nara|Kyoto|Heian
a|History|Which Chinese admiral led huge treasure fleets in the early 1400s?|Zheng He|Sun Tzu|Marco Polo|Li Bai
a|Everyday|What is the Korean alphabet called?|Hangul|Kanji|Hanbok|Katakana
a|Books|Who wrote The Tale of Genji, around the year 1000?|Murasaki Shikibu|Sei Shōnagon|Matsuo Bashō|Yukio Mishima
a|Books|The Monkey King is a hero of which Chinese classic?|Journey to the West|Dream of the Red Chamber|Water Margin|The Art of War
a|Art|Who made the woodblock print The Great Wave off Kanagawa?|Hokusai|Hiroshige|Utamaro|Kusama
n|Art|Yayoi Kusama is famous for covering things with what?|Polka dots|Gold leaf|Feathers|Newspapers
a|Music|What is a gamelan, from Indonesia?|An orchestra of mostly gongs and metal chimes|A shadow puppet|A bamboo flute|A wedding dance
a|Faiths|What are the shrine gates of Japan's Shinto religion called?|Torii|Pagoda|Stupa|Tatami
n|Science|Which Chinese scientist won a Nobel Prize in 2015 for a malaria treatment?|Tu Youyou|Chien-Shiung Wu|Yang Liwei|Yuan Longping
t|Sport|Which Asian country finished fourth in the 2002 men's football World Cup?|South Korea|Japan|China|Saudi Arabia
n|Film & TV|Which film won Michelle Yeoh the Best Actress Oscar in 2023?|Everything Everywhere All at Once|Crazy Rich Asians|Memoirs of a Geisha|Crouching Tiger, Hidden Dragon
# south america
a|Places|What is the capital of Paraguay?|Asunción|Montevideo|Sucre|Encarnación
a|Places|What is the capital of Suriname?|Paramaribo|Georgetown|Cayenne|Port of Spain
a|Places|Which language is official in Suriname?|Dutch|English|French|Spanish
a|Places|Which city is Bolivia's constitutional capital, while La Paz is the seat of government?|Sucre|Potosí|Cochabamba|Santa Cruz
a|Places|Which strait lies between mainland South America and Tierra del Fuego?|The Strait of Magellan|The Bering Strait|The Cook Strait|The Palk Strait
a|Places|The Salar de Uyuni in Bolivia is the world's largest what?|Salt flat|Glacier|Canyon|Swamp
a|Places|Huge pictures drawn in the desert at Nazca are in which country?|Peru|Chile|Ecuador|Bolivia
a|History|Who led the Spanish conquest of the Inca Empire?|Francisco Pizarro|Hernán Cortés|Vasco da Gama|Pedro Álvares Cabral
a|History|What was the capital of the Inca Empire?|Cusco|Lima|Quito|Tiwanaku
a|History|Which South American country was once ruled by its own emperor, Pedro II?|Brazil|Argentina|Chile|Colombia
a|History|What was a quipu used for by the Inca?|Keeping records with knotted cords|Hunting birds|Roofing houses|Making beer
a|Books|Which Chilean poet won the Nobel Prize in Literature in 1971?|Pablo Neruda|Gabriela Mistral|Jorge Luis Borges|Isabel Allende
a|Books|Who wrote The House of the Spirits?|Isabel Allende|Clarice Lispector|Gabriela Mistral|Laura Esquivel
a|Books|Which Argentine writer is famous for stories such as "The Library of Babel"?|Jorge Luis Borges|Julio Cortázar|Mario Vargas Llosa|Paulo Coelho
n|Books|Which Brazilian wrote The Alchemist?|Paulo Coelho|Jorge Amado|Machado de Assis|Clarice Lispector
a|Nature|Which bird of the Andes has one of the largest wingspans of any land bird?|The Andean condor|The harpy eagle|The toucan|The hoatzin
a|Nature|Which South American animal has the longest claws of any living mammal?|The giant armadillo|The jaguar|The three-toed sloth|The harpy eagle
a|Food|Quinoa was first grown in which mountains?|The Andes|The Himalayas|The Atlas|The Alps
t|Music|Which Argentine composer created "nuevo tango", including Libertango?|Astor Piazzolla|Carlos Gardel|Heitor Villa-Lobos|Tom Jobim
n|Everyday|Pope Francis was born in which city?|Buenos Aires|Rio de Janeiro|Santiago|Montevideo
# world
a|Festivals|What does the Jewish festival of Passover remember?|The exodus from Egypt|The creation of the world|The rebuilding of the Temple|The story of Esther
a|Festivals|Which festival tells the story of Queen Esther, with costumes and noisemakers?|Purim|Sukkot|Shavuot|Yom Kippur
a|Festivals|Timkat, celebrated in January, is a great festival of which country?|Ethiopia|Egypt|Ghana|Armenia
a|Christmas|In Catalonia, what do children hit with sticks so that it drops presents?|A log called Caga Tió|A straw goat|A paper star|A clay witch
a|Christmas|In Venezuela's capital, people famously travel to early Christmas Mass how?|On roller skates|By horse|By boat|On stilts
a|Christmas|What animal is made of straw in the Swedish town of Gävle each Christmas?|A giant goat|A giant reindeer|A giant bear|A giant pig
a|Christmas|Which country was the first to make Christianity its state religion, around the year 301?|Armenia|Italy|Greece|Georgia
a|Christmas|"Feliz Navidad" was a 1970 hit for José Feliciano, from which island?|Puerto Rico|Cuba|Tenerife|Hispaniola
a|Faiths|Zoroastrianism began in which ancient land?|Persia|Egypt|Greece|China
a|Faiths|What is the Kaaba in Mecca?|A cube-shaped building|A sacred well|A mountain|A library
a|Places|What is the capital of Morocco?|Rabat|Casablanca|Marrakech|Fez
a|Places|What is the capital of Nigeria?|Abuja|Lagos|Kano|Ibadan
a|Places|What is the capital of Senegal?|Dakar|Bamako|Banjul|Conakry
a|Places|What is the capital of Slovenia?|Ljubljana|Bratislava|Zagreb|Maribor
a|Places|What is the capital of Fiji?|Suva|Nadi|Apia|Honiara
a|Places|The Geirangerfjord, a World Heritage site, is in which country?|Norway|Iceland|Finland|Denmark
a|Places|Lesotho is completely surrounded by which country?|South Africa|Botswana|Namibia|Mozambique
a|Places|Which is the largest lake in Africa?|Lake Victoria|Lake Tanganyika|Lake Chad|Lake Malawi
a|Places|Which European capital stands on 14 islands?|Stockholm|Helsinki|Copenhagen|Amsterdam
a|Places|Which country was once called the Gold Coast?|Ghana|Togo|Benin|Senegal
a|History|Which king of Mali was one of the richest people in history?|Mansa Musa|Shaka|Haile Selassie|Ramesses II
a|History|Which stone city gave its name to a modern African country?|Great Zimbabwe|Timbuktu|Aksum|Kilwa
a|History|Which was the last Aztec capital, where Mexico City stands now?|Tenochtitlan|Teotihuacan|Tikal|Palenque
a|History|Who sailed the first fleet from Europe around Africa to India in 1498?|Vasco da Gama|Christopher Columbus|Ferdinand Magellan|James Cook
a|History|Which island nation won its freedom in 1804 after a revolution by enslaved people?|Haiti|Cuba|Jamaica|Trinidad
a|History|The Treaty of Waitangi was signed in which country?|New Zealand|Australia|Samoa|Tonga
t|History|Which Nigerian writer won the Nobel Prize in Literature in 1986?|Wole Soyinka|Ben Okri|Buchi Emecheta|Chinua Achebe
a|Science|Al-Khwarizmi, from the Baghdad House of Wisdom, gave his name to which word?|Algorithm|Alcohol|Almanac|Alkaline
a|Science|Which Persian poet was also a mathematician and astronomer?|Omar Khayyam|Rumi|Hafez|Saadi
a|Books|Who wrote Things Fall Apart?|Chinua Achebe|Ngũgĩ wa Thiong'o|Wole Soyinka|Ben Okri
a|Books|Who wrote War and Peace?|Leo Tolstoy|Fyodor Dostoevsky|Anton Chekhov|Nikolai Gogol
a|Books|Don Quixote was written by which Spanish author?|Miguel de Cervantes|Federico García Lorca|Lope de Vega|Pedro Calderón
a|Art|Which Mexican artist, husband of Frida Kahlo, painted giant murals?|Diego Rivera|José Orozco|Rufino Tamayo|David Siqueiros
a|Food|Biltong is a dried meat snack from which country?|South Africa|Mongolia|Turkey|Australia
a|Food|Which country drinks the most coffee per person, by most counts?|Finland|Italy|Brazil|Turkey
a|Nature|Which is the world's largest living lizard?|The Komodo dragon|The Nile monitor|The iguana|The gila monster
t|Sport|Which Ethiopian ran barefoot to win the 1960 Olympic marathon?|Abebe Bikila|Haile Gebrselassie|Mamo Wolde|Kenenisa Bekele
n|Sport|In 2022, which country became the first from Africa to reach a men's football World Cup semi-final?|Morocco|Senegal|Ghana|Cameroon
t|Music|Fela Kuti pioneered which style of music?|Afrobeat|Reggae|Soca|Raï
n|Music|Which language is spoken in most songs by the Belgian star Stromae?|French|Dutch|German|English
`;
quiz('gl', QUIZ_EXPERT, GL_HARD);

export const GL_GUESS_HARD = `
# south asia
a|In which year did the Mughal Empire begin, with the First Battle of Panipat?|1526
a|How tall is the Qutb Minar in Delhi, in metres?|73|metres
t|In which year was the first Bollywood talking film, Alam Ara, released?|1931
# asia
a|How long is the Yangtze River, in kilometres?|6300|km
a|In which year did the Mongols' Genghis Khan take that title?|1206
n|How tall is the Shanghai Tower, in metres?|632|metres
# south america
a|How tall is Angel Falls, in metres?|979|metres
a|In which year did Brazil declare independence from Portugal?|1822
a|How tall is Aconcagua, in metres?|6961|metres
# world
a|In which year did Constantinople fall to the Ottomans?|1453
a|How deep is Lake Baikal at its deepest, in metres?|1642|metres
a|How long is the Suez Canal, in kilometres?|193|km
a|In which year did Haiti become independent?|1804
t|In which year did Ghana become independent?|1957
a|In which year did Mansa Musa of Mali set out on his famous journey to Mecca?|1324
`;
guess('gl', GUESS_EXPERT, GL_GUESS_HARD);
