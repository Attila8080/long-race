// Top of the Tree: the lists. Each was checked against the source named on it (December 2026). Lists that move, such as
// populations and box office, carry their date, which the TV shows with the list: check those again now and then.
// A list is written as: pack | category | question | source and date, then ten lines of  answer | fact | other ways to say it,
// (a way that starts with = must be the whole answer, so that "spaniel" fits but "King Charles spaniel" doesn't),
// then five wrong answers, which computer players and "Give me choices" use. A wrong one never counts, even if it looks close.
export interface Item { t: string; fact: string; says: string[] }
export interface List { pack: 'xmas' | 'any'; cat: string; q: string; src: string; items: Item[]; wrong: string[] }

const RAW = `
xmas | Seventies Christmas number ones | Who had the UK Christmas number one each year from 1970 to 1979? | Wikipedia, in year order
Dave Edmunds | 1970 | edmunds
Benny Hill | 1971 | ernie; fastest milkman
Jimmy Osmond | 1972 | little jimmy osmond; =osmond
Slade | 1973 | noddy holder
Mud | 1974 |
Queen | 1975 | freddie mercury
Johnny Mathis | 1976 | mathis
Wings | 1977 | paul mccartney; mccartney; paul mccartney and wings
Boney M | 1978 | bony m
Pink Floyd | 1979 | floyd
- ABBA; Wizzard; Elton John; T. Rex; The Bee Gees

xmas | Eighties Christmas number ones | Who had the UK Christmas number one each year from 1980 to 1989? | Wikipedia, in year order
St Winifred's School Choir | 1980 | st winifreds; school choir; saint winifreds school choir
The Human League | 1981 | human league
Renée and Renato | 1982 | renato; renee
The Flying Pickets | 1983 | flying pickets
Band Aid | 1984 | bob geldof
Shakin' Stevens | 1985 | shaky; shaking stevens
Jackie Wilson | 1986 |
Pet Shop Boys | 1987 |
Cliff Richard | 1988 | cliff
Band Aid II | 1989 | band aid 2; =band aid
- Wham!; The Pogues; Madonna; Paul McCartney; Duran Duran

xmas | Noughties Christmas number ones | Name the songs that were UK Christmas number one from 2000 to 2009. | Wikipedia, in year order
Can We Fix It? | 2000 | bob the builder
Somethin' Stupid | 2001 | something stupid
Sound of the Underground | 2002 |
Mad World | 2003 |
Do They Know It's Christmas? | 2004 | band aid 20
That's My Goal | 2005 |
A Moment Like This | 2006 | moment like this
When You Believe | 2007 |
Hallelujah | 2008 |
Killing in the Name | 2009 | killing in the name of
- All I Want for Christmas Is You; Fairytale of New York; Crazy Frog; Proper Crimbo; The Climb

xmas | The Twelve Days of Christmas | What did my true love send to me, from the third day to the twelfth? | The usual words, in day order
French hens | Day 3 | three french hens; hens
Calling birds | Day 4 | four calling birds; colly birds
Gold rings | Day 5 | five gold rings; golden rings; five golden rings; rings
Geese a-laying | Day 6 | geese; six geese a laying; geese laying
Swans a-swimming | Day 7 | swans; seven swans a swimming; swans swimming
Maids a-milking | Day 8 | maids; eight maids a milking; milkmaids; maids milking
Ladies dancing | Day 9 | ladies; nine ladies dancing; dancing ladies
Lords a-leaping | Day 10 | lords; ten lords a leaping; lords leaping; leaping lords
Pipers piping | Day 11 | pipers; eleven pipers piping
Drummers drumming | Day 12 | drummers; twelve drummers drumming
- Reindeer running; Turtle doves; A partridge; Bakers baking; Knights a-knitting

xmas | Favourite carols | What are the nation's ten favourite Christmas carols? | Classic FM poll, 2025
O Holy Night | 1st | holy night
In the Bleak Midwinter (Holst) | 2nd | in the bleak midwinter; in the bleak mid winter; bleak midwinter
Carol of the Bells | 3rd |
Silent Night | 4th |
Hark! The Herald Angels Sing | 5th | hark the herald; herald angels
In the Bleak Midwinter (Darke) | 6th | in the bleak midwinter; in the bleak mid winter; bleak midwinter
O Come All Ye Faithful | 7th | oh come all ye faithful; come all ye faithful; adeste fideles
O Come, O Come Emmanuel | 8th | oh come oh come emmanuel; o come emmanuel; emmanuel
Candlelight Carol | 9th |
O Little Town of Bethlehem | 10th | oh little town of bethlehem; little town of bethlehem
- Away in a Manger; Good King Wenceslas; Joy to the World; We Three Kings; The Holly and the Ivy

xmas | Christmas blockbusters | Which ten Christmas films have made the most money at the cinema? | Wikipedia, December 2026, worldwide
The Grinch (2018) | $553m | the grinch; grinch
Home Alone | $477m | home alone 1
Alvin and the Chipmunks | $365m | the chipmunks
Home Alone 2: Lost in New York | $359m | home alone 2; lost in new york
How the Grinch Stole Christmas (2000) | $350m | the grinch; grinch; how the grinch stole christmas; jim carrey grinch
The Polar Express | $329m | polar express
A Christmas Carol (2009) | $325m | =a christmas carol; =christmas carol; jim carrey christmas carol
Batman Returns | $267m | =batman
Love Actually | $245m |
Die Hard 2 | $240m |
- Elf; It's a Wonderful Life; The Holiday; The Santa Clause; The Muppet Christmas Carol

xmas | Favourite Christmas films | Which ten films do Britons most often name as their favourite Christmas film? | YouGov, December 2020 (a few tied)
Elf | 15% | buddy the elf
Home Alone | 12% |
Love Actually | 8% |
Die Hard | 8% |
It's a Wonderful Life | 6% | wonderful life
The Grinch | 5% | how the grinch stole christmas; grinch
The Muppet Christmas Carol | 5% | muppets christmas carol; the muppets; muppets; muppet
White Christmas | 3% |
Scrooge | 3% |
The Polar Express | 3% | polar express
- Miracle on 34th Street; The Holiday; The Snowman; Gremlins; Nativity!

xmas | Most-streamed Christmas songs | What are the UK's ten most-streamed Christmas songs of all time? | Official Charts, December 2024
All I Want for Christmas Is You | Mariah Carey | all i want for christmas; mariah carey
Last Christmas | Wham! | wham
Fairytale of New York | The Pogues | the pogues; pogues; fairy tale of new york
Merry Christmas Everyone | Shakin' Stevens | shakin stevens; shaking stevens
Rockin' Around the Christmas Tree | Brenda Lee | rocking around the christmas tree; brenda lee
It's Beginning to Look a Lot Like Christmas | Michael Bublé | beginning to look a lot like christmas; michael buble
Do They Know It's Christmas? | Band Aid | band aid
Santa Tell Me | Ariana Grande | ariana grande
Step into Christmas | Elton John | elton john
I Wish It Could Be Christmas Everyday | Wizzard | i wish it could be christmas; wizzard; wizard; wish it could be christmas everyday
- Driving Home for Christmas; Merry Xmas Everybody; Stay Another Day; White Christmas; Mistletoe and Wine

xmas | On the Christmas dinner plate | What are the ten things Britons are most likely to have with their Christmas dinner? | YouGov, December 2020
Roast potatoes | 88% | roasties; =potatoes; roast spuds; roast potato
Gravy | 80% |
Carrots | 74% |
Brussels sprouts | 66% | sprouts; brussel sprouts
Parsnips | 59% | roast parsnips
Turkey | 54% |
Yorkshire puddings | 50% | yorkshires; yorkshire pudding; yorkies
Broccoli | 44% |
Cranberry sauce | 41% | cranberry; cranberries
Peas | 38% | garden peas
- Bread sauce; Mashed potatoes; Chicken; Red cabbage; Goose

xmas | Winter Olympic winners | Which ten countries have won the most Winter Olympic gold medals? | Wikipedia, to 2026. The Soviet Union counts separately
Norway | 166 |
United States | 126 | usa; america; us
Germany | 113 |
Canada | 82 |
Soviet Union | 78 | ussr; soviets
Austria | 76 |
Sweden | 73 |
Switzerland | 69 |
Netherlands | 63 | holland; the netherlands
Italy | 52 |
- France; Finland; Russia; Japan; Great Britain

xmas | Winter Olympic cities | Name the last ten places to host the Winter Olympics. | Wikipedia, newest first
Milan and Cortina | 2026 | milan; cortina; milan cortina; milano cortina; cortina d'ampezzo
Beijing | 2022 | peking
Pyeongchang | 2018 | pyongchang; pyeong chang
Sochi | 2014 |
Vancouver | 2010 |
Turin | 2006 | torino
Salt Lake City | 2002 | salt lake
Nagano | 1998 |
Lillehammer | 1994 |
Albertville | 1992 |
- Calgary; Oslo; Innsbruck; Sarajevo; Grenoble

any | The biggest countries | Which ten countries are the biggest by area? | Wikipedia, total area
Russia | 17.1m km² |
Canada | 10.0m km² |
China | 9.6m km² |
United States | 9.5m km² | usa; america; us; united states of america
Brazil | 8.5m km² |
Australia | 7.7m km² |
India | 3.3m km² |
Argentina | 2.8m km² |
Kazakhstan | 2.7m km² | kazakstan
Algeria | 2.4m km² |
- Greenland; Saudi Arabia; Mexico; Mongolia; Sudan

any | The most people | Which ten countries have the most people? | Wikipedia, December 2026
India | 1,429m |
China | 1,405m |
United States | 342m | usa; america; us; united states of america
Indonesia | 288m |
Pakistan | 241m |
Nigeria | 224m |
Brazil | 214m |
Bangladesh | 170m |
Russia | 146m |
Mexico | 131m |
- Japan; Germany; Egypt; Ethiopia; New Mexico

any | Big islands | Which are the ten biggest islands in the world? (Australia is a continent.) | Wikipedia
Greenland | 2.1m km² |
New Guinea | 774,000 km² | papua new guinea; papua
Borneo | 723,000 km² |
Madagascar | 593,000 km² |
Baffin Island | 507,000 km² | baffin
Sumatra | 428,000 km² |
Honshu | 228,000 km² | japan's main island
Victoria Island | 219,000 km² | victoria
Great Britain | 219,000 km² | britain; uk
Ellesmere Island | 198,000 km² | ellesmere
- Iceland; Cuba; Ireland; Java; Sri Lanka

any | Big US states | Which are the ten biggest US states by area? | Wikipedia, total area
Alaska | 665,000 sq mi |
Texas | 269,000 sq mi |
California | 164,000 sq mi |
Montana | 147,000 sq mi |
New Mexico | 122,000 sq mi |
Arizona | 114,000 sq mi |
Nevada | 111,000 sq mi |
Colorado | 104,000 sq mi |
Oregon | 98,400 sq mi |
Wyoming | 97,800 sq mi |
- Florida; New York; Utah; Kansas; Michigan

any | Africa | Which are the ten biggest countries in Africa by area? | Wikipedia
Algeria | 2.38m km² |
DR Congo | 2.34m km² | democratic republic of the congo; congo; drc; democratic republic of congo; zaire
Sudan | 1.86m km² |
Libya | 1.76m km² | lybia
Chad | 1.28m km² |
Niger | 1.27m km² |
Angola | 1.25m km² |
Mali | 1.24m km² |
South Africa | 1.22m km² |
Ethiopia | 1.10m km² |
- Egypt; Nigeria; Kenya; Tanzania; South Sudan

any | High mountains | Name the ten highest mountains in the world. | Wikipedia
Everest | 8,849 m | mount everest
K2 | 8,611 m | k 2
Kangchenjunga | 8,586 m | kanchenjunga; kangchenjunga
Lhotse | 8,516 m |
Makalu | 8,485 m |
Cho Oyu | 8,188 m |
Dhaulagiri | 8,167 m |
Manaslu | 8,163 m |
Nanga Parbat | 8,126 m |
Annapurna | 8,091 m | anapurna
- Kilimanjaro; Mont Blanc; Denali; Ben Nevis; Aconcagua

any | Four-letter countries | Ten countries have names of exactly four letters. What are they? | United Nations members, A to Z
Chad | A to Z |
Cuba | A to Z |
Fiji | A to Z |
Iran | A to Z |
Iraq | A to Z |
Laos | A to Z |
Mali | A to Z |
Oman | A to Z |
Peru | A to Z |
Togo | A to Z |
- Guam; Bali; Goa; Wales; Java

any | Brazil's neighbours | Which ten countries and territories share a border with Brazil? | Wikipedia, longest border first
Bolivia | 3,423 km |
Peru | 2,995 km |
Venezuela | 2,200 km |
Colombia | 1,644 km | columbia
Guyana | 1,606 km |
Paraguay | 1,365 km |
Argentina | 1,261 km |
Uruguay | 1,068 km |
French Guiana (France) | 730 km | french guiana; france; french guyana
Suriname | 593 km | surinam
- Chile; Ecuador; Panama; Mexico; Costa Rica

any | Canada's provinces | Name the ten provinces of Canada. | Statistics Canada, most people first, 2026
Ontario | 16.1m |
Quebec | 9.0m |
British Columbia | 5.7m | bc
Alberta | 5.0m |
Manitoba | 1.5m |
Saskatchewan | 1.3m |
Nova Scotia | 1.1m |
New Brunswick | 0.9m |
Newfoundland and Labrador | 0.5m | newfoundland; labrador
Prince Edward Island | 0.2m | pei
- Toronto; Yukon; Vancouver; Nunavut; Montreal

any | Holiday hot spots | Which ten countries get the most visitors from abroad? | UN Tourism figures for 2024
France | 102m |
Spain | 94m |
United States | 72m | usa; america; us
Turkey | 61m | turkiye
Italy | 58m |
Mexico | 45m |
United Kingdom | 42m | uk; britain; great britain; england
Germany | 38m |
Japan | 37m |
Greece | 36m |
- China; Thailand; Portugal; Australia; Croatia

any | Languages | Which ten languages have the most speakers in the world? | Ethnologue 2026, including second-language speakers
English | 1,493m |
Mandarin Chinese | 1,183m | mandarin; chinese
Hindi | 611m |
Spanish | 561m |
Arabic | 335m | standard arabic
French | 334m |
Bengali | 274m | bangla
Portuguese | 269m |
Indonesian | 255m | bahasa indonesia
Urdu | 246m |
- German; Russian; Japanese; Italian; Punjabi

any | Olympic cities | Name the last ten cities to host the Summer Olympics. | Wikipedia, newest first, to 2024
Paris | 2024 |
Tokyo | 2020 |
Rio de Janeiro | 2016 | rio
London | 2012 |
Beijing | 2008 | peking
Athens | 2004 |
Sydney | 2000 |
Atlanta | 1996 |
Barcelona | 1992 |
Seoul | 1988 |
- Los Angeles; Moscow; Madrid; Rome; Melbourne

any | Olympic gold | Which ten countries have won the most Summer Olympic gold medals? | Wikipedia, to 2024. The Soviet Union counts separately
United States | 1,106 | usa; america; us
Soviet Union | 395 | ussr; soviets
Great Britain | 303 | britain; uk; united kingdom; gb; team gb
China | 303 |
France | 243 |
Italy | 229 |
Germany | 214 |
Japan | 189 |
Hungary | 187 |
Australia | 180 |
- Russia; East Germany; Kenya; Jamaica; Spain

any | Football champions | Which ten clubs have been champions of England the most times? | Wikipedia, to 2025-26
Liverpool | 20 |
Manchester United | 20 | man united; man utd; man u; =united
Arsenal | 14 |
Manchester City | 10 | man city; =city
Everton | 9 |
Aston Villa | 7 | villa
Sunderland | 6 |
Chelsea | 6 |
Sheffield Wednesday | 4 | sheff wed; wednesday
Newcastle United | 4 | newcastle
- Tottenham Hotspur; Leeds United; Nottingham Forest; Blackburn Rovers; West Ham

any | Premier League goals | Who are the ten top scorers in Premier League history? | Wikipedia, September 2026
Alan Shearer | 260 | shearer
Harry Kane | 213 | kane
Wayne Rooney | 208 | rooney
Mohamed Salah | 193 | mo salah; salah
Andy Cole | 187 | andrew cole; =cole
Sergio Agüero | 184 | aguero
Frank Lampard | 177 | lampard
Thierry Henry | 175 | henry
Robbie Fowler | 163 | fowler
Jermain Defoe | 162 | defoe
- Michael Owen; Cristiano Ronaldo; Didier Drogba; Erling Haaland; Eric Cantona

any | Football grounds | Which are the ten biggest football stadiums in England? | Wikipedia, December 2026, by capacity
Wembley | 90,000 | wembley stadium
Old Trafford | 74,244 | manchester united; man united
Tottenham Hotspur Stadium | 62,850 | tottenham; spurs; white hart lane; tottenham stadium
London Stadium | 62,500 | west ham; olympic stadium
Anfield | 61,276 | liverpool
Etihad Stadium | 61,038 | etihad; manchester city; man city
Emirates Stadium | 60,704 | emirates; arsenal
Hill Dickinson Stadium | 52,769 | everton; bramley moore dock; bramley moore; hill dickinson
St James' Park | 52,719 | newcastle; saint james park
Stadium of Light | 48,095 | sunderland
- Stamford Bridge; Villa Park; Elland Road; Goodison Park; Hillsborough

any | The decathlon | What are the ten events in the men's decathlon? | World Athletics, in the order they are held
100 metres | Day 1 | 100m; 100
Long jump | Day 1 |
Shot put | Day 1 | shot; shotput
High jump | Day 1 |
400 metres | Day 1 | 400m; 400
110 metres hurdles | Day 2 | hurdles; 110m hurdles; 110 hurdles; 110
Discus | Day 2 | discus throw
Pole vault | Day 2 |
Javelin | Day 2 | javelin throw
1500 metres | Day 2 | 1500m; 1500
- Triple jump; Hammer; 200 metres; Marathon; Swimming

any | Prime ministers | Name the ten most recent UK prime ministers. | Wikipedia, December 2026, newest first
Andy Burnham | 2026 | burnham
Keir Starmer | 2024 | starmer; kier starmer
Rishi Sunak | 2022 | sunak
Liz Truss | 2022 | truss
Boris Johnson | 2019 | boris; johnson
Theresa May | 2016 | may
David Cameron | 2010 | cameron
Gordon Brown | 2007 | brown
Tony Blair | 1997 | blair
John Major | 1990 | major
- Margaret Thatcher; Ed Miliband; Nick Clegg; James Callaghan; Neil Kinnock

any | US presidents | Name the ten most recent US presidents. | Wikipedia, December 2026, newest first
Donald Trump | 2025, 2017 | trump
Joe Biden | 2021 | biden
Barack Obama | 2009 | obama
George W. Bush | 2001 | =bush; =george bush; george bush junior; dubya
Bill Clinton | 1993 | =clinton
George H. W. Bush | 1989 | =bush; =george bush; george bush senior; hw bush
Ronald Reagan | 1981 | reagan; regan
Jimmy Carter | 1977 | carter
Gerald Ford | 1974 | ford
Richard Nixon | 1969 | nixon
- John F. Kennedy; Lyndon Johnson; Al Gore; Hillary Clinton; Dwight Eisenhower

any | Kings and queens | Name the ten most recent British monarchs, with their numbers. | Wikipedia, newest first
Charles III | 2022 | king charles; charles; charles 3; charles the third; king charles iii
Elizabeth II | 1952 | elizabeth; queen elizabeth; elizabeth 2; elizabeth the second; queen elizabeth ii
George VI | 1936 | george 6; george the sixth; king george vi
Edward VIII | 1936 | edward 8; edward the eighth; king edward viii
George V | 1910 | george 5; george the fifth; king george v
Edward VII | 1901 | edward 7; edward the seventh; king edward vii
Victoria | 1837 | queen victoria
William IV | 1830 | william 4; william the fourth; king william iv
George IV | 1820 | george 4; george the fourth; king george iv
George III | 1760 | george 3; george the third; king george iii
- George II; Queen Anne; Henry VIII; James I; Elizabeth I

any | Great Britons | Who were the top ten in the BBC's vote for the Greatest Briton? | BBC viewers' poll, 2002
Winston Churchill | 1st | churchill
Isambard Kingdom Brunel | 2nd | brunel
Princess Diana | 3rd | diana; diana princess of wales; lady diana
Charles Darwin | 4th | darwin
William Shakespeare | 5th | shakespeare
Isaac Newton | 6th | newton
Elizabeth I | 7th | queen elizabeth i; elizabeth 1; elizabeth the first; queen elizabeth the first; =queen elizabeth
John Lennon | 8th | lennon
Horatio Nelson | 9th | nelson; lord nelson; admiral nelson
Oliver Cromwell | 10th | cromwell
- Queen Victoria; Florence Nightingale; David Beckham; Captain Cook; Margaret Thatcher

any | Box office | Which ten films have made the most money at the cinema, worldwide? | Wikipedia, September 2026, not adjusted for inflation
Avatar | $2.92bn |
Avengers: Endgame | $2.88bn | endgame; avengers end game
Spider-Man: Brand New Day | $2.50bn | brand new day; spiderman brand new day; =spiderman
Avatar: The Way of Water | $2.33bn | way of water; avatar 2; avatar way of water
Titanic | $2.26bn |
Ne Zha 2 | $2.22bn | nezha 2; ne zha; nezha
Star Wars: The Force Awakens | $2.07bn | the force awakens; =star wars; force awakens
Avengers: Infinity War | $2.05bn | infinity war
Spider-Man: No Way Home | $1.92bn | no way home; spiderman no way home; =spiderman
Zootropolis 2 | $1.87bn | zootopia 2; zootropolis; zootopia
- Jurassic Park; Frozen; Barbie; The Lion King; E.T.

any | James Bond | Name the first ten films in the main James Bond series. | Wikipedia, in order of release
Dr. No | 1962 | doctor no
From Russia with Love | 1963 |
Goldfinger | 1964 |
Thunderball | 1965 |
You Only Live Twice | 1967 |
On Her Majesty's Secret Service | 1969 |
Diamonds Are Forever | 1971 |
Live and Let Die | 1973 |
The Man with the Golden Gun | 1974 |
The Spy Who Loved Me | 1977 |
- Moonraker; Octopussy; GoldenEye; Casino Royale; A View to a Kill

any | Pixar | Name the first ten Pixar films. | Wikipedia, in order of release
Toy Story | 1995 | toy story 1
A Bug's Life | 1998 | bugs life
Toy Story 2 | 1999 |
Monsters, Inc. | 2001 | monsters inc; monsters incorporated; monsters ink
Finding Nemo | 2003 | nemo
The Incredibles | 2004 | incredibles
Cars | 2006 |
Ratatouille | 2007 | ratatouile; ratatoille
WALL-E | 2008 | walle; wall e
Up | 2009 |
- Shrek; Toy Story 3; Brave; Ice Age; Frozen

any | Marvel | Name the first ten films in the Marvel Cinematic Universe. | Wikipedia, in order of release
Iron Man | 2008 | iron man 1
The Incredible Hulk | 2008 | hulk; incredible hulk
Iron Man 2 | 2010 |
Thor | 2011 |
Captain America: The First Avenger | 2011 | =captain america; the first avenger
The Avengers | 2012 | avengers assemble; =avengers
Iron Man 3 | 2013 |
Thor: The Dark World | 2013 | thor 2; the dark world
Captain America: The Winter Soldier | 2014 | captain america 2; winter soldier; the winter soldier
Guardians of the Galaxy | 2014 |
- Black Panther; Spider-Man; Ant-Man; X-Men; Doctor Strange

any | Doctor Who | Name the first ten actors to play the Doctor in Doctor Who, in the main series. | Wikipedia, in order
William Hartnell | 1st Doctor | hartnell
Patrick Troughton | 2nd Doctor | troughton
Jon Pertwee | 3rd Doctor | pertwee; john pertwee
Tom Baker | 4th Doctor | =baker
Peter Davison | 5th Doctor | davison; peter davidson; davidson
Colin Baker | 6th Doctor | =baker
Sylvester McCoy | 7th Doctor | mccoy
Paul McGann | 8th Doctor | mcgann
Christopher Eccleston | 9th Doctor | eccleston
David Tennant | 10th Doctor | tennant
- Matt Smith; Peter Capaldi; Jodie Whittaker; Peter Cushing; Ncuti Gatwa

any | Strictly winners | Name the first ten celebrities to win Strictly Come Dancing. | Wikipedia, in series order
Natasha Kaplinsky | Series 1 | kaplinsky
Jill Halfpenny | Series 2 | halfpenny
Darren Gough | Series 3 | gough
Mark Ramprakash | Series 4 | ramprakash
Alesha Dixon | Series 5 | alesha; alicia dixon
Tom Chambers | Series 6 | chambers
Chris Hollins | Series 7 | hollins
Kara Tointon | Series 8 | tointon
Harry Judd | Series 9 | judd
Louis Smith | Series 10 |
- Abbey Clancy; Ann Widdecombe; Ore Oduba; Caroline Flack; Denise Van Outen

any | Kings and queens of the jungle | Name the first ten winners of I'm a Celebrity. | Wikipedia, in series order
Tony Blackburn | Series 1 | blackburn
Phil Tufnell | Series 2 | tufnell
Kerry Katona | Series 3 | kerry mcfadden; katona
Joe Pasquale | Series 4 | pasquale
Carol Thatcher | Series 5 | thatcher
Matt Willis | Series 6 | matt from busted; willis
Christopher Biggins | Series 7 | biggins
Joe Swash | Series 8 | swash
Gino D'Acampo | Series 9 | gino; dacampo
Stacey Solomon | Series 10 | stacey; solomon
- Peter Andre; Harry Redknapp; Vicky Pattison; Jordan; David Gest

any | Great sitcoms | What were the top ten in the BBC's vote for Britain's best sitcom? | BBC viewers' poll, 2004
Only Fools and Horses | 1st | only fools; del boy
Blackadder | 2nd | black adder
The Vicar of Dibley | 3rd | vicar of dibley
Dad's Army | 4th |
Fawlty Towers | 5th | faulty towers
Yes Minister | 6th | yes prime minister
Porridge | 7th |
Open All Hours | 8th |
The Good Life | 9th | good life
One Foot in the Grave | 10th |
- Father Ted; The Office; Friends; Red Dwarf; Mr Bean

any | The Big Read | Which ten books came top of the BBC's Big Read? | BBC poll, 2003
The Lord of the Rings | 1st | lord of the rings; lotr
Pride and Prejudice | 2nd |
His Dark Materials | 3rd | northern lights
The Hitchhiker's Guide to the Galaxy | 4th | hitchhikers guide; hitchhikers; hitch hikers guide to the galaxy
Harry Potter and the Goblet of Fire | 5th | goblet of fire; =harry potter
To Kill a Mockingbird | 6th |
Winnie-the-Pooh | 7th | winnie the pooh; pooh bear
Nineteen Eighty-Four | 8th | 1984
The Lion, the Witch and the Wardrobe | 9th | lion witch and the wardrobe; narnia
Jane Eyre | 10th |
- Wuthering Heights; Great Expectations; The Hobbit; Little Women; Dracula

any | Mr. Men | Name the first ten Mr. Men. | Wikipedia, in book order
Mr. Tickle | Book 1 | tickle
Mr. Greedy | Book 2 | greedy
Mr. Happy | Book 3 | happy
Mr. Nosey | Book 4 | nosey; nosy
Mr. Sneeze | Book 5 | sneeze
Mr. Bump | Book 6 | bump
Mr. Snow | Book 7 | snow
Mr. Messy | Book 8 | messy
Mr. Topsy-Turvy | Book 9 | topsy turvy; topsy
Mr. Silly | Book 10 | silly
- Mr. Strong; Mr. Grumpy; Mr. Lazy; Mr. Funny; Mr. Tall

any | Baby girls | What were the ten most popular names for baby girls in England and Wales? | Office for National Statistics, 2024
Olivia | 2,761 |
Amelia | 2,448 |
Lily | 2,185 | lilly
Isla | 2,056 |
Ivy | 1,956 |
Florence | 1,936 |
Freya | 1,929 | freyja
Poppy | 1,888 |
Ava | 1,774 |
Elsie | 1,727 |
- Emily; Sophie; Jessica; Charlotte; Grace

any | Baby boys | What were the ten most popular names for baby boys in England and Wales? | Office for National Statistics, 2024
Muhammad | 5,721 | mohammed; mohammad; mohamed
Noah | 4,139 |
Oliver | 3,492 |
Arthur | 3,368 |
Leo | 3,324 |
George | 3,257 |
Luca | 2,814 |
Theodore | 2,761 | theo
Oscar | 2,747 |
Archie | 2,575 |
- Harry; Jack; James; William; Thomas

any | Top dogs | Which ten dog breeds are registered most often in the UK? | Kennel Club, 2024 registrations
Labrador | 34,141 | labrador retriever; lab
Cocker Spaniel | 23,177 | cocker; =spaniel
French Bulldog | 13,789 | frenchie
Miniature Dachshund | 11,664 | dachshund; sausage dog; smooth haired dachshund
Golden Retriever | 10,201 | =retriever
Springer Spaniel | 6,527 | english springer spaniel; springer; =spaniel
Staffordshire Bull Terrier | 5,447 | staffie; staffy; staffordshire
German Shepherd | 4,817 | alsatian
Bulldog | 3,865 | english bulldog; british bulldog
Miniature Schnauzer | 3,695 | schnauzer
- Poodle; Border Collie; Chihuahua; Beagle; Pug

any | Supermarkets | Which ten shops sell the most groceries in the UK? | Market shares at the start of 2025, via Wikipedia
Tesco | 28.5% | tescos
Sainsbury's | 15.9% |
Asda | 12.6% |
Aldi | 10.8% |
Morrisons | 8.6% |
Lidl | 8.2% | lidel
Co-op | 5.2% | coop; the co op; co operative
Waitrose | 4.6% |
M&S | 4.2% | marks and spencer; marks and sparks; marks; m and s
Iceland | 2.4% |
- Ocado; Spar; Farmfoods; Costco; Boots

any | Airports | Which are the UK's ten busiest airports? | Civil Aviation Authority, 2025
Heathrow | 84.5m | london heathrow
Gatwick | 42.8m | london gatwick
Manchester | 32.1m |
Stansted | 29.8m | london stansted; standsted
Luton | 17.8m | london luton
Edinburgh | 17.0m |
Birmingham | 13.7m |
Bristol | 10.8m |
Glasgow | 8.2m |
Belfast International | 6.7m | belfast
- Liverpool; Newcastle; London City; Cardiff; Leeds Bradford

any | Tube stations | Which were the ten busiest stations on the London Underground? | Transport for London, 2024
Waterloo | 77.4m |
King's Cross St Pancras | 77.1m | kings cross; st pancras
Victoria | 62.7m |
Tottenham Court Road | 62.1m |
Liverpool Street | 61.2m |
London Bridge | 57.9m |
Paddington | 56.4m |
Stratford | 55.7m |
Oxford Circus | 53.2m |
Farringdon | 41.3m | faringdon
- Piccadilly Circus; Euston; Bank; Leicester Square; Covent Garden

any | Cheap streets | Which are the ten cheapest streets on the London Monopoly board? | The standard London board
Old Kent Road | £60 |
Whitechapel Road | £60 | whitechapel
The Angel, Islington | £100 | angel islington; angel; islington
Euston Road | £100 | euston
Pentonville Road | £120 | pentonville
Pall Mall | £140 |
Whitehall | £140 |
Northumberland Avenue | £160 | northumberland
Bow Street | £180 | =bow
Marlborough Street | £180 | great marlborough street; marlborough
- Vine Street; The Strand; Fleet Street; Mayfair; Regent Street

any | Games consoles | Which ten games consoles have sold the most? | Wikipedia, November 2026
PlayStation 2 | 160m | ps2
Nintendo Switch | 157m | switch
Nintendo DS | 154m | ds
Game Boy | 119m | =gameboy; gameboy color; game boy colour
PlayStation 4 | 117m | ps4
PlayStation | 102m | ps1; playstation 1
Nintendo Wii | 102m | wii
PlayStation 5 | 95m | ps5
PlayStation 3 | 87m | ps3
Xbox 360 | 84m |
- Nintendo 64; Xbox One; Sega Mega Drive; Game Boy Advance; Super Nintendo

any | The first ten elements | Name the first ten elements in the periodic table. | In order of atomic number
Hydrogen | H |
Helium | He |
Lithium | Li |
Beryllium | Be |
Boron | B |
Carbon | C |
Nitrogen | N |
Oxygen | O |
Fluorine | F | flourine
Neon | Ne |
- Sodium; Iron; Gold; Chlorine; Argon

any | The solar system | After the Sun, what are the ten biggest things in the solar system? | Wikipedia, average radius
Jupiter | 69,886 km |
Saturn | 58,232 km |
Uranus | 25,362 km |
Neptune | 24,622 km |
Earth | 6,371 km |
Venus | 6,052 km |
Mars | 3,390 km |
Ganymede | 2,632 km |
Titan | 2,575 km |
Mercury | 2,439 km |
- Pluto; The Moon; Europa; Halley's Comet; Ceres

any | The plagues of Egypt | What were the ten plagues of Egypt in the Bible? | The Book of Exodus, in order
Blood | 1st | water into blood; river of blood; water turned to blood; nile turned to blood
Frogs | 2nd |
Gnats or lice | 3rd | gnats; lice
Flies | 4th | fly
Diseased livestock | 5th | livestock; cattle; dead cattle; death of livestock; dead animals; pestilence
Boils | 6th |
Hail | 7th | hailstones; hailstorm; storm; storms
Locusts | 8th |
Darkness | 9th | dark
Death of the firstborn | 10th | firstborn; first born; death of the first born; death
- Flood; Rats; Earthquake; Spiders; Fire
`;
const cells = (l: string) => l.split('|').map(x => x.trim());
export const LISTS: List[] = RAW.trim().split(/\n\s*\n/).map(b => {
  const rows = b.trim().split('\n'), [pack, cat, q, src] = cells(rows[0]);
  return { pack: pack as List['pack'], cat, q, src, wrong: rows[11].slice(2).split(';').map(x => x.trim()), items: rows.slice(1, 11).map(r => { const [t, fact, more] = cells(r); return { t, fact, says: [t].concat((more || '').split(';').map(x => x.trim()).filter(Boolean)) }; }) };
});
