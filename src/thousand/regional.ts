// 1000 to 1: 200 puzzles that belong to one regional pack (Dec 22): 40 UK, 60 US, 100 Global.
// One a line: rung|topic|kind|puzzle|answer|why|the rest, split by ;
// kind: c = choices (the rest are the wrong ones), n = a number, t = typed, x = typed and strict, u = unscramble with letter tiles
//       (for n, t, x and u the rest are other answers to accept)
// Append only: screens remember the puzzles they have shown by their place in the list. The # lines keep count of the regions.

export const UK = `
900|Everyday|c|What colour are London's famous double-decker buses?|Red|Red, since the early 1900s.|Purple;Yellow;Brown
900|Everyday|n|How many pence are there in a pound?|100|Since decimal day in 1971.
800|Geography|c|Which of these cities is not in the United Kingdom?|Dublin|Dublin is the capital of Ireland.|Cardiff;Belfast;Edinburgh
800|Maths|n|A pasty costs £2.40. How many pence change do you get from £3?|60|300 take away 240 is 60.
700|Geography|c|Which is the odd one out?|Leeds|Leeds is a city. The others are counties.|Kent;Essex;Norfolk
700|Words|u|Unscramble this English city: K R O Y|YORK|KROY rearranged is YORK.
600|History|c|Which of these came to the throne first?|Henry VIII|1509, then 1625, 1837 and 1936.|Queen Victoria;Charles I;George VI
600|Maths|n|Big Ben strikes once at 1 o'clock, twice at 2, and so on. How many hour strikes are there from 1 o'clock to 4 o'clock, counting both?|10|1 + 2 + 3 + 4 = 10.
500|Geography|c|Which nation has no part of its own flag in the Union Jack?|Wales|The Union Jack joins the crosses of St George, St Andrew and St Patrick.|Scotland;England;Northern Ireland
500|Maths|n|How many 20p pieces make £3?|15|Five to a pound, times three.
400|Geography|c|Which is the longest river in the UK?|The Severn|The Severn just beats the Thames.|The Thames;The Trent;The Mersey
400|Maths|n|An adult ticket costs £8 and a child pays half. How many pounds do 2 adults and 3 children pay?|28|£16 for the adults and £12 for the children.
300|Words|x|Rearrange the letters of DROVE to name a port in Kent.|DOVER|DROVE and DOVER use the same letters.
300|Geography|n|How many countries make up the United Kingdom?|4|England, Scotland, Wales and Northern Ireland.
200|Everyday|n|How many pounds are there in a stone?|14|14 pounds, about 6.35 kg.
200|Geography|c|Which of these cities is furthest west?|Bristol|Britain leans: Bristol is further west than Newcastle.|London;Cambridge;Newcastle
100|Maths|n|What is the fewest coins you need to make 88p?|6|50p, 20p, 10p, 5p, 2p and 1p: one of each.
100|History|t|Which country in the UK has a patron saint who was born there?|Wales|St David was Welsh. George, Andrew and Patrick all came from somewhere else.
90|Maths|n|Before 1971 there were 12 pence in a shilling and 20 shillings in a pound. How many old pence were there in a pound?|240|12 × 20 = 240.
90|Geography|t|Which river runs through Shakespeare's home town, Stratford?|Avon|Stratford-upon-Avon.|River Avon
80|Sport|n|In darts, what is the fewest darts you need to finish from 501?|9|The nine-dart finish.
70|Geography|t|Which city is nicknamed "Auld Reekie"?|Edinburgh|"Old Smoky", from the days of coal fires.
60|Maths|n|In the Premier League a win is worth 3 points and a draw 1. A team wins 20, draws 10 and loses 8. How many points does it have?|70|60 + 10 = 70.
60|Geography|t|Which London Underground line is yellow on the Tube map?|Circle|The Circle line.|Circle line
50|Nature|t|What is the only venomous snake native to Great Britain?|Adder|The adder, or common European viper.|Viper;Common adder;Common European adder
40|Maths|n|A cricket pitch is 22 yards long. How many feet is that?|66|Three feet to a yard.
40|History|t|Which king was on the throne when Britain lost its American colonies?|George III|He reigned from 1760 to 1820.|George the Third;King George III;George 3
30|Geography|c|Which of these cities is furthest west?|Edinburgh|Edinburgh is further west than Liverpool, Carlisle and Bristol.|Liverpool;Carlisle;Bristol
20|History|t|Who was Britain's youngest ever Prime Minister, at 24?|William Pitt the Younger|He took office in 1783.|William Pitt;Pitt;Pitt the Younger
20|Maths|n|Half a crown was 2 shillings and 6 pence, and a pound was 20 shillings (12 pence each). How many half-crowns made a pound?|8|240 old pence divided by 30.
10|Geography|t|Which UK city has an underground railway, opened in 1896, that runs in a single circle?|Glasgow|The Glasgow Subway.
9|Maths|n|A guinea was 21 shillings, with 12 old pence in each. How many old pence was that?|252|21 × 12 = 252.
8|History|t|Who was known as the "Nine Days' Queen"?|Lady Jane Grey|July 1553, before Mary I took the throne.|Jane Grey;Jane
7|Geography|t|In which place does a British territory share a land border with Spain?|Gibraltar|The border is only about 1.2 km long.
6|Maths|n|What is the fewest coins (1p, 2p, 5p, 10p, 20p, 50p) you must carry to be able to pay any amount from 1p to 99p exactly?|8|1p, 2p, 2p, 5p, 10p, 20p, 20p and 50p.
5|History|t|What papal name did Nicholas Breakspear, the only English pope, take?|Adrian IV|He was pope from 1154 to 1159.|Adrian;Adrian the Fourth;Hadrian IV;Hadrian;Adrian 4
4|Maths|n|In how many different ways can you make 10p, counting a single 10p coin as one way?|11|Using 1p, 2p, 5p and 10p coins there are 11.
3|Words|t|Which is the only London Underground station with no letter in common with the word "mackerel"?|St John's Wood|S, T, J, O, H, N, S, W, O, O, D: none are in MACKEREL.|Saint John's Wood;St Johns Wood
2|History|n|Britain changed its calendar in 1752. The day after Wednesday 2 September was Thursday the what?|14|Eleven days were skipped to catch up with the rest of Europe.|14th
1|Maths|n|In how many ways can you make £2 using any number of 1p, 2p, 5p, 10p, 20p, 50p, £1 and £2 coins?|73682|A famous programming puzzle: 73,682 ways.
`;

export const US = `
900|Everyday|c|What colors are on the American flag?|Red, white and blue|The Stars and Stripes.|Red, white and green;Blue and gold;Red, black and yellow
900|Everyday|n|How many cents is a dime worth?|10|Ten dimes make a dollar.
800|Geography|c|Which is the odd one out?|Chicago|Chicago is a city. The others are states.|Texas;Ohio;Utah
800|Maths|n|There are 4 quarts in a gallon. How many quarts are in 3 gallons?|12|4 × 3 = 12.
800|Food|c|Which of these grows inside a husk?|Corn|You shuck corn by peeling off its husk.|Potatoes;Carrots;Pumpkins
700|Maths|n|You have 3 quarters, 2 dimes and a nickel. How many cents is that?|100|75 + 20 + 5 = 100, exactly a dollar.
700|Everyday|c|Which of these holidays always falls on a Thursday?|Thanksgiving|The fourth Thursday in November.|Labor Day;Halloween;The Fourth of July
700|Words|u|Unscramble this state: X A S E T|TEXAS|TEXAS. (TAXES uses the same letters, but it isn't a state.)
600|Words|c|Which state comes first in alphabetical order?|Alabama|Alabama, Alaska, Arizona, Arkansas.|Alaska;Arizona;Arkansas
600|Maths|n|A football team scores 2 touchdowns (6 points each), 2 extra points (1 each) and a field goal (3). How many points is that?|17|12 + 2 + 3 = 17.
600|Maths|c|Which of these is the longest?|A mile|A mile is 5,280 feet. A football field is 300 feet between the goal lines.|A football field;100 yards;A thousand feet
500|Sports|c|Which is the odd one out?|Quarterback|A quarterback plays football. The others play baseball.|Pitcher;Catcher;Shortstop
500|Maths|n|How many inches are in two and a half feet?|30|12 + 12 + 6 = 30.
500|History|c|Which of these presidents came first?|Thomas Jefferson|He took office in 1801.|Abraham Lincoln;Theodore Roosevelt;John F. Kennedy
400|Geography|c|Which of these states borders Mexico?|Arizona|The four are California, Arizona, New Mexico and Texas.|Nevada;Utah;Oklahoma
400|Maths|n|It is noon in New York. What hour of the morning is it in Los Angeles?|9|The West Coast is three hours behind.|9 am;9:00
400|Everyday|c|Which animal is the symbol of the Republican Party?|Elephant|The elephant for Republicans, the donkey for Democrats.|Donkey;Eagle;Bear
300|Everyday|n|How many of the stripes on the American flag are red?|7|Seven red and six white make 13.
300|Geography|c|Which of these states touches Canada?|Montana|Montana borders three Canadian provinces.|Wyoming;Iowa;Oregon
300|Everyday|c|Which US coin is the smallest in size?|Dime|A dime is smaller than a penny, but worth ten of them.|Penny;Nickel;Quarter
200|Logic|n|Thanksgiving is the fourth Thursday in November. If November 1 is a Thursday, what date is Thanksgiving?|22|Thursdays fall on 1, 8, 15 and 22.
200|Geography|c|Which Great Lake is entirely inside the United States?|Lake Michigan|Canada shares the other four.|Lake Superior;Lake Huron;Lake Erie
100|Geography|t|What is the only US state whose name begins with L?|Louisiana|Louisiana.
100|Maths|n|What is the fewest US coins you need to make 41 cents?|4|A quarter, a dime, a nickel and a penny.
90|Words|t|Which US state comes last in alphabetical order?|Wyoming|After West Virginia and Wisconsin.
90|Maths|n|A dozen donuts costs $9. At the same price each, how many cents is one donut?|75|900 divided by 12.
80|Words|t|Which state's name has the whole of another state's name inside it: Kansas?|Arkansas|ARKANSAS.
80|Geography|n|How many US states have names that begin with "New"?|4|New Hampshire, New Jersey, New Mexico and New York.
70|Everyday|t|Whose portrait is on the US half-dollar coin?|John F. Kennedy|Since 1964, the year after he died.|Kennedy;JFK;John Kennedy;John Fitzgerald Kennedy
70|Geography|n|How many US states touch the Pacific Ocean?|5|California, Oregon, Washington, Alaska and Hawaii.
60|Maths|n|What is the fewest coins you need to make 99 cents, without a half-dollar?|9|Three quarters, two dimes and four pennies.
60|Geography|t|Which is the only US state named after a president?|Washington|It became a territory in 1853 and a state in 1889.|Washington State
50|Geography|c|Not counting Alaska, which of these states reaches furthest north?|Minnesota|The Northwest Angle sticks up above the 49th parallel.|Maine;Washington;Montana
50|History|n|How many amendments does the US Constitution have?|27|The 27th was ratified in 1992.
40|Words|t|Which is the only US state whose name ends in the letter K?|New York|New York.
40|Geography|n|How many time zones do the 48 states between Canada and Mexico use?|4|Eastern, Central, Mountain and Pacific.
30|Words|x|Which US state capital has the word CRAM hidden inside its name?|SACRAMENTO|SA-CRAM-ENTO.
30|Sports|n|In a nine-inning perfect game, how many batters does the winning pitcher face?|27|Three outs in each of nine innings, and nobody reaches base.
20|Geography|n|How many other states does Tennessee border?|8|Kentucky, Virginia, North Carolina, Georgia, Alabama, Mississippi, Arkansas and Missouri.
20|Geography|t|Which state capital on the North American mainland can't be reached by road?|Juneau|You get to Alaska's capital by boat or plane.|Juneau, Alaska
10|Geography|t|Which US state reaches furthest north, furthest west and, by longitude, furthest east?|Alaska|Some of its Aleutian Islands lie past the 180° line, in the Eastern Hemisphere.
10|Maths|n|A team scores only field goals (3 points) and touchdowns with the extra point (7 points). What is the highest score it can never have?|11|12, 13 and 14 all work, and adding threes reaches everything above.
9|History|t|Which state dropped "and Providence Plantations" from its official name in 2020?|Rhode Island|The smallest state had the longest official name.
9|Maths|n|In how many ways can you make 15 cents from pennies, nickels and dimes?|6|Four ways without a dime and two ways with one.
8|History|t|Who is the only US president to have been elected more than twice?|Franklin D. Roosevelt|He won in 1932, 1936, 1940 and 1944.|FDR;Roosevelt;Franklin Roosevelt;Franklin Delano Roosevelt
8|History|n|Lincoln gave the Gettysburg Address in 1863. "Four score and seven years ago" was which year?|1776|A score is 20, so that is 87 years back: the Declaration of Independence.
7|History|t|Who became US president without ever being elected president or vice president?|Gerald Ford|He was appointed vice president in 1973 and took over in 1974.|Ford;Gerald R. Ford
7|Maths|n|In how many ways can you make 25 cents from pennies, nickels and dimes?|12|Six ways with no dime, four with one and two with two.
6|Geography|t|Which is the only US state flag with a different picture on each side?|Oregon|There is a beaver on the back.
6|Sports|n|In a best-of-seven series, in how many different orders of wins and losses can a team win in exactly five games?|4|It must win the last game, so its one loss is in game 1, 2, 3 or 4.
5|History|c|Which islands did the US buy from Denmark in 1917?|The Virgin Islands|They cost 25 million dollars in gold.|Puerto Rico;Guam;Hawaii
5|Maths|n|Add up one of each US bill now printed: 1, 2, 5, 10, 20, 50 and 100 dollars. How many dollars?|188|1 + 2 + 5 + 10 + 20 + 50 + 100 = 188.
4|History|t|Who is the only person to have been both US president and Chief Justice?|William Howard Taft|President from 1909 to 1913, Chief Justice from 1921 to 1930.|Taft;William Taft
4|Maths|n|What is the most money, in cents, you can have in quarters, dimes, nickels and pennies without being able to make exactly a dollar?|119|Three quarters, four dimes and four pennies.
3|History|t|Which city was the first US capital under the Constitution?|New York|George Washington was sworn in there in 1789.|New York City
3|Maths|n|68 teams play in a knockout tournament where one loss sends you home. How many games does it take to find the champion?|67|Every game knocks out one team, and 67 must go.
2|History|t|Which state governed itself as an independent republic for 14 years before joining in 1791?|Vermont|It was the 14th state.
2|Maths|n|In how many ways can you make 50 cents from pennies, nickels, dimes and quarters?|49|49. A half-dollar coin would make it 50.
1|Geography|t|Which is the only US state capital with a three-word name?|Salt Lake City|The capital of Utah.
1|Maths|n|In how many ways can you make one dollar from pennies, nickels, dimes and quarters?|242|242. Half-dollars and dollar coins would add 51 more.
`;

export const GL = `
# south asia
900|Everyday|c|Which of these is worn in India and made from one long piece of cloth?|Sari|A sari is usually more than 4 metres long.|Kilt;Sombrero;Kimono
800|Geography|c|Which mountains lie along the north of India?|The Himalayas|The highest mountains in the world.|The Andes;The Alps;The Rockies
700|Words|u|Unscramble this Indian city: L H I D E|DELHI|LHIDE rearranged is DELHI.
600|Maths|n|A rickshaw ride costs 40 rupees for the first kilometre and 15 for each one after that. How many rupees is a 5 km ride?|100|40 + 4 × 15 = 100.
500|Food|c|Which is the odd one out?|Lassi|Lassi is a yogurt drink. The others are breads.|Naan;Roti;Paratha
400|History|c|What was the Taj Mahal built to be?|A tomb|Shah Jahan built it for his wife, Mumtaz Mahal.|A palace;A fort;A university
300|Maths|n|A cricketer hits three sixes and five fours. How many runs is that?|38|18 + 20 = 38.
200|Language|c|Which river gave India its name?|The Indus|Most of it now runs through Pakistan.|The Ganges;The Brahmaputra;The Yamuna
100|History|c|Where were the digits 1, 2, 3 that most of the world uses first developed?|India|Arab scholars carried them west, which is why they are often called Arabic numerals.|Arabia;Greece;Rome
90|Maths|n|In India a lakh is 100,000 and a crore is 10,000,000. How many lakh make a crore?|100|10,000,000 ÷ 100,000 = 100.
80|Language|t|"Shampoo", "bungalow" and "chutney" came into English from which language?|Hindi|Shampoo comes from a word for massage.|Urdu;Hindustani
60|Food|c|Vindaloo, the hot curry from Goa, grew out of a dish from which country?|Portugal|It began as meat in wine vinegar and garlic: carne de vinha d'alhos.|Spain;Persia;The Netherlands
40|Geography|n|When it is noon in London in January, it is just after 5 pm in Delhi. How many minutes past 5?|30|India is five and a half hours ahead of Greenwich.
20|Geography|c|Which country sets its clocks 5 hours and 45 minutes ahead of Greenwich?|Nepal|That puts it 15 minutes ahead of India.|Sri Lanka;Bhutan;Myanmar
9|Maths|n|In an old Indian tale, one grain of rice goes on the first square of a chessboard, two on the next, then four, and so on. How many go on the 11th square?|1024|Doubling ten times: 2 to the power 10.
7|Geography|t|Adam's Bridge is a line of shoals and islands linking India to which country?|Sri Lanka|It is also called Rama's Bridge.|Lanka
5|Maths|n|Ramanujan studied "partitions". 3 has three: 3, 2+1 and 1+1+1. How many does 5 have?|7|5, 4+1, 3+2, 3+1+1, 2+2+1, 2+1+1+1 and 1+1+1+1+1.
4|Geography|c|Which two countries swapped more than 160 patches of land inside each other in 2015?|India and Bangladesh|One patch was India inside Bangladesh inside India inside Bangladesh.|India and Nepal;Pakistan and Iran;China and Bhutan
3|Maths|n|In India a lakh is 100,000 and a crore is 10,000,000. How many zeros are there in one lakh crore?|12|A lakh crore is a million million.
1|Maths|n|Take a four-digit number such as 3524. Put its digits in order, high to low, and take away the same digits low to high. Keep going. Which number do you get stuck on?|6174|D. R. Kaprekar of India found it. It works for any four digits that aren't all the same.
# asia
900|Nature|c|Which black and white animal from China eats bamboo?|Giant panda|It can eat for 12 hours or more a day.|Zebra;Skunk;Badger
800|Geography|c|Which is the odd one out?|Bangkok|Bangkok is a city. The others are countries.|Japan;China;Vietnam
700|Food|c|Kimchi, spicy pickled cabbage, comes from which country?|Korea|There are hundreds of kinds.|Thailand;Mongolia;India
600|Logic|c|The Chinese zodiac repeats every 12 years. 2024 was a Year of the Dragon. When is the next one?|2036|2024 + 12 = 2036.|2030;2034;2048
500|Maths|n|You fold a square of origami paper in half, then in half again. How many layers thick is it?|4|It doubles each time: 2, then 4.
400|Geography|c|Which country is made up of more than 17,000 islands?|Indonesia|People live on several thousand of them.|Malta;South Korea;Nepal
300|Words|x|Rearrange the letters of RAIN to name a country in Asia.|IRAN|RAIN and IRAN use the same letters.
200|History|c|Which of these was NOT first invented in China?|The telescope|The first telescopes were made in the Netherlands in 1608.|Paper;Gunpowder;The compass
100|Language|n|In Japanese, "ni" is 2, "san" is 3 and "ju" is 10. "Nijusan" is 23. What number is "sanjuni"?|32|Three tens and two.
90|Geography|t|What is the only country in South-East Asia with no coast?|Laos|It is surrounded by China, Vietnam, Cambodia, Thailand and Myanmar.
70|Language|t|"Tsunami", "emoji" and "tycoon" came into English from which language?|Japanese|Emoji means "picture character". It has nothing to do with emotion.|Japan
50|Geography|c|Which of these countries does the equator cross?|Indonesia|Singapore misses it by about 137 km.|Malaysia;Singapore;The Philippines
40|Geography|c|Which country moved its government in 2005 to a newly built capital?|Myanmar|From Yangon to Naypyidaw.|Thailand;Vietnam;Japan
30|Geography|c|Beijing is about as far north as which of these cities?|Madrid|Both are close to 40° north.|London;Moscow;Cairo
20|Geography|t|The Mekong flows through six countries. In which one does it reach the sea?|Vietnam|Through the Mekong Delta, south of Ho Chi Minh City.|Viet Nam
10|Logic|n|By the old Korean way of counting, a baby is 1 at birth and turns a year older every New Year's Day. A baby is born on 31 December. How old is it two days later?|2|One at birth, two on 1 January.
8|Geography|t|Which capital city has the coldest average temperature in the world?|Ulaanbaatar|The capital of Mongolia.|Ulan Bator;Ulaan Baatar
6|Maths|n|A finished sudoku has the digits 1 to 9 in each of its nine rows. What do all 81 numbers add up to?|405|Each row adds up to 45, and 9 × 45 = 405.
4|Maths|n|A 4 by 4 magic square uses 1 to 16 once each, and every row adds up to the same total. What is it?|34|1 to 16 add up to 136, shared between four rows.
2|Maths|n|In the Tower of Hanoi you move a stack of discs one at a time, never putting a larger one on a smaller one. What is the fewest moves for 6 discs?|63|Two to the power 6, take away 1.
# south america
900|Nature|c|Which of these animals carries loads in the Andes?|Llama|People have kept llamas there for thousands of years.|Kangaroo;Hippo;Moose
800|Geography|c|Which of these colours is not on the flag of Brazil?|Red|It is green, yellow, blue and white.|Green;Yellow;Blue
700|Geography|c|Which ocean is on the west side of South America?|The Pacific|The Atlantic is on the east.|The Atlantic;The Indian;The Arctic
600|Geography|c|When it is summer in Canada, what season is it in Argentina?|Winter|The seasons are reversed south of the equator.|Summer;Spring;Autumn
500|Geography|c|Which is the longest mountain range on land?|The Andes|About 7,000 km, through seven countries.|The Himalayas;The Rockies;The Alps
400|Words|x|Rearrange the letters of MAIL to name a South American capital.|LIMA|Lima is the capital of Peru.
300|Geography|c|Which country's name is said to mean "Little Venice"?|Venezuela|Explorers saw houses on stilts over the water.|Colombia;Bolivia;Uruguay
200|Geography|c|Which country is named after the leader who helped free it from Spain?|Bolivia|After Simón Bolívar.|Peru;Paraguay;Chile
100|Geography|c|Which country has coasts on both the Pacific and the Caribbean Sea?|Colombia|The only one in South America with both.|Peru;Venezuela;Ecuador
90|Language|t|Which South American country's name is the Spanish word for "equator"?|Ecuador|The line runs just north of Quito, its capital.
70|Nature|c|An electric eel is not a true eel. Which of these is it most closely related to?|Catfish|It is a kind of knifefish.|Moray eels;Sharks;Sea snakes
60|Geography|n|How many independent countries are there in South America?|12|French Guiana is part of France, so it doesn't count.
50|Geography|t|Only two countries in South America do not touch Brazil. Name one of them.|Chile|Chile and Ecuador.|Ecuador
40|Words|t|Which South American capital has the word VIDEO hidden inside its name?|Montevideo|The capital of Uruguay.
30|Geography|c|Which city is further east: Lima in Peru, or Miami in Florida?|Lima|South America sits further east than most people think.|Miami;They are level;It depends
20|Maths|n|The Inca kept numbers as knots on cords: hundreds at the top, then tens, then ones. A cord has 2 knots, then a gap with none, then 5. What number is it?|205|An empty space meant zero.
9|Geography|t|France's longest border with any one country is with which country?|Brazil|French Guiana, in South America, is part of France.
8|Geography|c|What is Angel Falls, the world's highest waterfall, named after?|A pilot|Jimmie Angel flew over it in 1933.|A saint;A mountain;An explorer's ship
3|Geography|c|The easternmost point of Brazil is closest to which of these?|Africa|It is nearer to Africa than to Brazil's own western border.|Brazil's western border;Chile;Florida
2|History|t|Which city outside Europe was the capital of a European empire from 1808 to 1821?|Rio de Janeiro|The Portuguese royal family moved there to escape Napoleon.|Rio
# world
900|Geography|c|On which continent is Kenya?|Africa|It is in East Africa.|Asia;Europe;South America
900|Nature|c|Which animal is a symbol of Australia?|Kangaroo|It is on the coat of arms, with the emu.|Llama;Panda;Polar bear
800|Geography|c|Which is the odd one out?|Cairo|Cairo is a city. The others are countries.|Kenya;Ghana;Nigeria
800|Geography|c|Which canal joins the Atlantic and Pacific oceans?|The Panama Canal|It opened in 1914.|The Suez Canal;The Grand Canal;The Kiel Canal
700|Maths|n|There are 100 cents in a euro. A coffee costs €1.60. How many cents change do you get from €2?|40|200 take away 160 is 40.
700|Geography|c|Which country has a red maple leaf on its flag?|Canada|The maple leaf flag was first flown in 1965.|New Zealand;Norway;Kenya
600|Language|c|"Gracias", "merci" and "danke" all mean what?|Thank you|In Spanish, French and German.|Hello;Goodbye;Please
600|Everyday|c|Ramadan begins about 11 days earlier each year. Why?|The Islamic calendar follows the Moon|Twelve lunar months are about 354 days.|It follows the tides;It must start on a Friday;Leap years are left out
500|Geography|c|Which is the largest hot desert in the world?|The Sahara|It is about the size of China.|The Gobi;The Kalahari;The Atacama
500|Words|u|Unscramble this African country: N E Y A K|KENYA|NEYAK rearranged is KENYA.
400|Maths|c|In January, Sydney is 10 hours ahead of Paris. When it is 3 pm in Paris, what time is it in Sydney?|1 am the next day|Nine hours to midnight, then one more.|11 pm the same day;5 am the next day;5 am the same day
400|Geography|c|Which country has a whole continent to itself?|Australia|Every other lived-in continent is shared.|Canada;Russia;Brazil
300|Maths|n|At Hanukkah a family lights 1 candle on the first night, 2 on the second, up to 8, plus a helper candle every night. How many candles is that in all?|44|36 candles and 8 helpers.
300|Geography|c|The Gambia is surrounded on land by which country?|Senegal|It follows the Gambia River to the sea.|Ghana;Mali;Nigeria
200|Words|x|Rearrange the letters of REGALIA to name a country.|ALGERIA|The largest country in Africa.
200|Geography|c|Which of these cities is closest to the equator?|Nairobi|About 140 km south of it.|Cairo;Cape Town;Casablanca
100|Geography|t|Which country has three capital cities?|South Africa|Pretoria, Cape Town and Bloemfontein.
100|Language|c|Which two languages are written from right to left?|Hebrew and Arabic|Persian and Urdu are too.|Greek and Russian;Hindi and Thai;Korean and Latin
90|Geography|t|Which is the only country whose English name begins with O?|Oman|Oman.
90|Maths|n|The biggest of a set of Russian dolls is 16 cm tall. Each one inside is half as tall, and the smallest is 1 cm. How many dolls are there?|5|16, 8, 4, 2 and 1.
80|Words|t|Which African country has a four-letter name that is also a man's first name in English?|Chad|It is named after Lake Chad.
80|Maths|n|A Muslim prays five times a day. How many daily prayers is that in a Ramadan of 30 days?|150|5 × 30 = 150.
70|Everyday|t|In which religion does the weekly day of rest begin at sunset on Friday?|Judaism|Shabbat lasts until nightfall on Saturday.|Jewish;The Jewish religion
60|Geography|c|Which of these capitals is furthest north?|Reykjavik|About 64° north.|Oslo;Helsinki;Stockholm
60|Geography|t|Casablanca is the largest city of which country?|Morocco|But the capital is Rabat.
50|History|t|Which country used to be known as Abyssinia?|Ethiopia|One of the oldest countries in the world.
40|Geography|n|How many stars are on the flag of Australia?|6|Five for the Southern Cross and one large one.
40|Everyday|t|Reggae, Usain Bolt and the Blue Mountains all come from which country?|Jamaica|Its coffee is famous too.
30|History|t|Which African country, with its capital at Monrovia, was settled by freed slaves from America?|Liberia|Monrovia is named after US President James Monroe.
20|Geography|t|Mount Ararat, where some say Noah's Ark came to rest, is in which country?|Turkey|It is also a national symbol of Armenia.|Turkiye
10|Geography|t|Which is the smallest island country in the world by area?|Nauru|21 square kilometres, in the Pacific.
9|Geography|c|Which country's flag has a different emblem on each side?|Paraguay|The coat of arms on the front, the treasury seal on the back.|Kenya;Nepal;Brazil
8|Geography|t|Which is the only country in Africa with Spanish as an official national language?|Equatorial Guinea|It was a Spanish colony until 1968.
7|Geography|c|Which two capital cities face each other across a river?|Kinshasa and Brazzaville|They stand on opposite banks of the Congo.|Cairo and Khartoum;Paris and Brussels;Lima and Quito
6|Everyday|t|Which African country's calendar has 13 months in a year?|Ethiopia|Twelve months of 30 days, and a short one of 5 or 6.|Eritrea
5|Geography|c|Point Nemo is the place at sea furthest from any land. Which ocean is it in?|The Pacific|The nearest people are often astronauts passing overhead.|The Atlantic;The Indian;The Arctic
4|Language|c|Which country has 37 official languages?|Bolivia|Spanish and 36 Indigenous languages, some of them no longer spoken.|India;Switzerland;Papua New Guinea
3|Maths|n|An Islamic year is about 354 days long. To the nearest whole number, how many Islamic years pass in 32 ordinary years?|33|32 × 365.24 ÷ 354.37 is almost exactly 33.
2|Geography|c|If you could dig from Spain straight through the middle of the Earth, where would you come out?|New Zealand|Spain and New Zealand are almost exact opposites.|Australia;Japan;Chile
1|Maths|n|The Babylonians counted in 60s, so each place is worth 60 times the next. In their system, what number is written 1, 2, 3?|3723|1 × 3600 + 2 × 60 + 3 = 3723.
`;
