// The US pack's own questions (Dec 22): 300, written in American English.
// One a line: see write.ts for the format. The right answer comes first here and is moved before it is shown.
import { QUIZ, GUESS, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT, TF, EMOJI, ODD, ORDER, CROWD } from './content';
import { quiz, truth, emoji, guess, order, crowd } from './write';

// ---------- Easy ----------
quiz('us', QUIZ, `
a|Christmas|What do kids in America usually leave out for Santa?|Milk and cookies|Mince pies|Pancakes|A sandwich
a|Christmas|What are candy canes traditionally flavored with?|Peppermint|Cinnamon|Vanilla|Licorice
t|Christmas|In A Charlie Brown Christmas, what does Charlie Brown bring back for the play?|A tiny, droopy tree|A giant wreath|A live turkey|A snow machine
t|Christmas|In A Christmas Story, what does Ralphie want more than anything?|A Red Ryder BB gun|A bicycle|A train set|A puppy
a|Christmas|New York's most famous Christmas tree stands outside which building?|Rockefeller Center|The Empire State Building|Yankee Stadium|Grand Central Terminal
n|Christmas|Which toy sits on a shelf and reports back to Santa?|The Elf on the Shelf|The Gnome in the Home|The Bear on the Stair|The Mouse in the House
t|Christmas|Who sang the classic "The Christmas Song", about chestnuts roasting on an open fire?|Nat King Cole|Elvis Presley|Dean Martin|Johnny Cash
t|Christmas|Who had a holiday hit in 1958 with "Rockin' Around the Christmas Tree"?|Brenda Lee|Patsy Cline|Dolly Parton|Connie Francis
a|Christmas|What is eggnog mostly made from?|Milk or cream, eggs and sugar|Apple juice and honey|Tea and lemon|Orange juice and ginger
n|Christmas|In Elf, which city does Buddy travel to from the North Pole?|New York|Chicago|Boston|Philadelphia
n|Christmas|In the movie The Santa Clause, which actor becomes Santa?|Tim Allen|Tom Hanks|Bill Murray|Steve Martin
a|Holidays|In which month is Thanksgiving celebrated in the United States?|November|October|September|December
a|Holidays|What do Americans celebrate on the Fourth of July?|Independence Day|Memorial Day|Labor Day|Flag Day
a|Holidays|Which candle holder is lit during Hanukkah?|A menorah|A chandelier|A lantern|A kinara
a|Holidays|On Groundhog Day, what is the groundhog looking for?|Its shadow|Its breakfast|Its mate|Its reflection
a|Holidays|What do kids say at the door on Halloween?|Trick or treat|Boo to you|Candy, please|Happy haunting
n|Holidays|What is the big shopping day after Thanksgiving called?|Black Friday|Super Saturday|Sale Sunday|Big Thursday
a|Places|What is the capital of the United States?|Washington, D.C.|New York|Philadelphia|Boston
a|Places|Which is the largest US state by area?|Alaska|Texas|California|Montana
a|Places|Which state is known as the Sunshine State?|Florida|California|Arizona|Hawaii
a|Places|Which state is known as the Lone Star State?|Texas|Nevada|Oklahoma|New Mexico
a|Places|The Grand Canyon is in which state?|Arizona|Utah|Colorado|Nevada
a|Places|Four presidents' faces are carved into which South Dakota landmark?|Mount Rushmore|Stone Mountain|Pikes Peak|Mount Rainier
a|Places|Which city is nicknamed the Windy City?|Chicago|Denver|Cleveland|Detroit
a|Places|Which city is known for the French Quarter and Mardi Gras?|New Orleans|Miami|Savannah|Memphis
a|Places|Hollywood is part of which city?|Los Angeles|San Diego|San Francisco|Las Vegas
a|Places|Old Faithful, the famous geyser, is in which national park?|Yellowstone|Yosemite|Glacier|Zion
a|Places|Which city is home to the Space Needle?|Seattle|Portland|Houston|San Francisco
t|Places|Which prison sat on an island in San Francisco Bay?|Alcatraz|Sing Sing|San Quentin|Folsom
a|History|Who was the first President of the United States?|George Washington|Thomas Jefferson|Abraham Lincoln|John Adams
a|History|Which president was known as "Honest Abe"?|Abraham Lincoln|Andrew Jackson|Abraham Van Buren|Ulysses S. Grant
t|History|Who gave the "I Have a Dream" speech in 1963?|Martin Luther King Jr.|John F. Kennedy|Malcolm X|Rosa Parks
t|History|Who refused to give up her bus seat in Montgomery, Alabama, in 1955?|Rosa Parks|Harriet Tubman|Coretta Scott King|Maya Angelou
n|History|Who became the first Black President of the United States?|Barack Obama|Colin Powell|Jesse Jackson|Cory Booker
a|History|What did people rush to California to find in 1849?|Gold|Silver|Oil|Diamonds
a|History|Who is said to have flown a kite in a thunderstorm?|Benjamin Franklin|Thomas Edison|Samuel Adams|Alexander Hamilton
t|History|What was thrown into the harbor at the Boston Tea Party?|Tea|Coffee|Sugar|Tobacco
a|Everyday|Whose face is on the one-dollar bill?|George Washington|Abraham Lincoln|Benjamin Franklin|Thomas Jefferson
a|Everyday|How many cents is a quarter worth?|25|10|20|50
a|Everyday|What number do you call for an emergency in the US?|911|999|411|112
a|Everyday|Which bird is the national symbol of the United States?|The bald eagle|The turkey|The hawk|The cardinal
a|Everyday|Which bear tells people that "only you" can prevent wildfires?|Smokey Bear|Yogi Bear|Paddington Bear|Fozzie Bear
t|Everyday|Which company launched the Barbie doll in 1959?|Mattel|Hasbro|Fisher-Price|Lego
a|Food|What is a s'more made with?|Marshmallow, chocolate and graham crackers|Peanut butter and jelly|Ice cream and waffles|Caramel and popcorn
a|Food|What goes with peanut butter in a PB&J?|Jelly|Juice|Jalapeños|Jicama
a|Food|Which city is famous for its deep-dish pizza?|Chicago|Boston|Dallas|Seattle
a|Food|Which city gives its name to a sandwich of thin steak and melted cheese?|Philadelphia|Baltimore|Pittsburgh|Buffalo
a|Food|What are grits made from?|Corn|Oats|Rice|Potatoes
a|Food|Which pie is the classic Thanksgiving dessert?|Pumpkin|Key lime|Banana cream|Lemon meringue
t|Food|"Where's the beef?" was a 1984 catchphrase for which burger chain?|Wendy's|McDonald's|Burger King|White Castle
n|Food|Which coffee chain started in Seattle in 1971?|Starbucks|Dunkin'|Peet's|Tim Hortons
a|Sports|How many points is a touchdown worth in American football, before the extra point?|6|7|3|5
a|Sports|How many players from each team are on the field in American football?|11|9|12|10
a|Sports|How many strikes make an out in baseball?|Three|Two|Four|Five
a|Sports|What is the championship game of the NFL called?|The Super Bowl|The World Series|The Rose Bowl|The Stanley Cup
a|Sports|Which sport do the New York Yankees play?|Baseball|Basketball|Football|Hockey
t|Sports|Michael Jordan won six NBA titles with which team?|Chicago Bulls|Los Angeles Lakers|Boston Celtics|New York Knicks
t|Sports|Which baseball legend was nicknamed "The Bambino"?|Babe Ruth|Joe DiMaggio|Mickey Mantle|Lou Gehrig
n|Sports|Which sisters from Compton, California, became tennis champions?|Venus and Serena Williams|Coco and Naomi Osaka|Chris and Jeanne Evert|Tracy and Pam Austin
n|Sports|Which quarterback won seven Super Bowls?|Tom Brady|Peyton Manning|Joe Montana|Aaron Rodgers
n|Sports|Simone Biles is a star in which sport?|Gymnastics|Swimming|Track|Figure skating
t|Film & TV|In The Brady Bunch, how many children were there altogether?|Six|Five|Seven|Eight
t|Film & TV|Which sitcom was set in a Boston bar "where everybody knows your name"?|Cheers|Taxi|Happy Days|Newhart
t|Film & TV|Who was "The Fonz" on Happy Days?|Henry Winkler|Ron Howard|John Travolta|Robin Williams
t|Film & TV|Which show followed the crew of a mobile army hospital in Korea?|M*A*S*H|Hogan's Heroes|China Beach|Combat!
t|Film & TV|Whose TV show was set in Mayberry, with Barney Fife as his deputy?|Andy Griffith|Dick Van Dyke|Danny Thomas|Red Skelton
t|Film & TV|Lucy Ricardo was the star of which sitcom?|I Love Lucy|The Honeymooners|Bewitched|Father Knows Best
a|Film & TV|On Sesame Street, who lives in a trash can?|Oscar the Grouch|Big Bird|Cookie Monster|Elmo
a|Film & TV|On which game show do you answer in the form of a question?|Jeopardy!|Wheel of Fortune|Family Feud|The Price Is Right
a|Film & TV|On which game show do players buy a vowel?|Wheel of Fortune|Jeopardy!|Password|Let's Make a Deal
n|Film & TV|In SpongeBob SquarePants, what does SpongeBob live in?|A pineapple|A coconut|A shoe|A treasure chest
n|Film & TV|Which show is about Leslie Knope and her colleagues in Pawnee, Indiana?|Parks and Recreation|30 Rock|Community|Veep
n|Film & TV|Which show made stars of the Pearson family, Jack, Rebecca and the "Big Three"?|This Is Us|Modern Family|Parenthood|Brothers & Sisters
t|Music|Who is known as the "Queen of Country" and built a theme park in Tennessee?|Dolly Parton|Loretta Lynn|Reba McEntire|Tammy Wynette
t|Music|Which city gave us the Motown sound?|Detroit|Memphis|Chicago|Nashville
t|Music|Johnny Cash was known as "The Man in ..." what?|Black|White|Boots|Denim
t|Music|Which singer was nicknamed "The Boss"?|Bruce Springsteen|Bob Dylan|Billy Joel|Tom Petty
n|Music|Who sang "Old Town Road" with Billy Ray Cyrus in 2019?|Lil Nas X|Post Malone|Travis Scott|Lil Wayne
n|Music|Which singer won the first season of American Idol in 2002?|Kelly Clarkson|Carrie Underwood|Fantasia|Jennifer Hudson
n|Music|Who sang "Party in the U.S.A."?|Miley Cyrus|Katy Perry|Taylor Swift|Selena Gomez
`);

guess('us', GUESS, `
t|In which year did the United States declare independence?|1776
a|How many US senators are there?|100|senators
a|How many stars are on the American flag?|50|stars
a|How many yards long is a football field, not counting the end zones?|100|yards
t|In which year was President John F. Kennedy assassinated?|1963
n|In which year did Barack Obama first take office as President?|2009
a|How many innings are there in a regular baseball game?|9|innings
t|In which year did Disneyland open in California?|1955
a|How many colonies declared independence from Britain?|13|colonies
t|In which year was the Woodstock festival?|1969
n|In which year did Friends first air on NBC?|1994
a|How many inches are there in a yard?|36|inches
`);

truth('us', TF, `
a|Places|Alaska is the largest state in the US.|T
a|Places|The capital of California is Los Angeles.|F
a|Places|The Statue of Liberty was a gift from France.|T
a|History|George Washington had wooden teeth.|F
a|History|Betsy Ross signed the Declaration of Independence.|F
a|Places|Hawaii does not change its clocks for daylight saving time.|T
a|Food|The fortune cookie was invented in ancient China.|F
a|Sports|A baseball diamond has four bases, counting home plate.|T
t|Film & TV|I Love Lucy was first shown in the 1950s.|T
t|History|Neil Armstrong was born in Ohio.|T
a|Everyday|There is a picture of Benjamin Franklin on the $100 bill.|T
a|Everyday|Benjamin Franklin was once President of the United States.|F
a|Places|Texas was once its own country.|T
a|Places|There is a town called Santa Claus in Indiana.|T
n|Sports|The Super Bowl is always played on a Sunday.|T
a|Christmas|"Jingle Bells" was first published in America as "One Horse Open Sleigh".|T
a|Nature|The bald eagle is actually bald.|F
t|Music|Elvis Presley was born in Memphis, Tennessee.|F
n|Science|Apple, Google and Microsoft all have their headquarters in California.|F
a|History|The White House has always been the home of every US president.|F
`);

emoji('us', EMOJI, `
a|🦃🥧🍂|Thanksgiving|Halloween|The Fourth of July|Labor Day
a|🎆🇺🇸🌭|The Fourth of July|New Year's Eve|Thanksgiving|Super Bowl Sunday
t|⚾🌽👻|Field of Dreams|The Natural|Bull Durham|Children of the Corn
a|🏈🥣🏆|The Super Bowl|The World Series|The Rose Parade|Monday Night Football
n|🕷️👦🗽|Spider-Man|Superman|Batman|Ant-Man
t|🐊🥾🗽|"Crocodile" Dundee|Tarzan|Swamp Thing|Jungle 2 Jungle
a|🍎🗽|The Big Apple|The Windy City|Johnny Appleseed|Apple Valley
a|🤠🐂🎪|A rodeo|A barbecue|A square dance|A state fair pie contest
`);

quiz('us', ODD, `
a|Places|Which of these is NOT a US state?|Puerto Rico|Delaware|Vermont|Idaho
a|Places|Which of these is NOT one of the Great Lakes?|Lake Tahoe|Lake Erie|Lake Huron|Lake Ontario
a|Places|Which of these states does NOT touch the ocean?|Kansas|Oregon|Georgia|Maine
a|Places|Which of these is NOT in California?|Las Vegas|San Diego|Sacramento|Oakland
a|History|Which of these presidents is NOT on Mount Rushmore?|Franklin D. Roosevelt|Theodore Roosevelt|Thomas Jefferson|Abraham Lincoln
a|History|Which of these was NOT a US president?|Alexander Hamilton|James Madison|John Tyler|Franklin Pierce
a|Everyday|Which of these is NOT a US coin?|Farthing|Nickel|Dime|Quarter
a|Food|Which of these is NOT in the seasoning on an everything bagel?|Cinnamon|Poppy seeds|Sesame seeds|Dried onion
a|Sports|Which of these is NOT a baseball team?|Miami Dolphins|Boston Red Sox|Chicago Cubs|St. Louis Cardinals
a|Sports|Which of these is NOT an NFL team?|Orlando Magic|Dallas Cowboys|Green Bay Packers|Denver Broncos
a|Sports|Which of these is NOT a position in American football?|Shortstop|Quarterback|Linebacker|Wide receiver
t|Film & TV|Which of these was NOT one of the Golden Girls?|Phyllis|Blanche|Rose|Sophia
t|Film & TV|Which of these is NOT a castaway on Gilligan's Island?|The Sheriff|The Professor|Mary Ann|The Skipper
n|Film & TV|Which of these is NOT a character on Seinfeld?|Chandler|Kramer|Elaine|George
a|Holidays|Which of these is NOT a US federal holiday?|Halloween|Labor Day|Memorial Day|Thanksgiving
n|Food|Which of these is NOT a Girl Scout cookie?|Oreos|Thin Mints|Samoas|Tagalongs
n|Music|Which of these singers did NOT come from the United States?|Shania Twain|Garth Brooks|Dolly Parton|Willie Nelson
`);

order('us', ORDER, `
Which US president came first?|Earliest|Latest|George Washington|Abraham Lincoln|Franklin D. Roosevelt|Ronald Reagan
Smallest value first|Least|Most|Penny|Nickel|Dime|Quarter
Biggest state by area first|Biggest|Smallest|Alaska|Texas|California|Rhode Island
Which happened first?|Earliest|Latest|Declaration of Independence|Civil War begins|Pearl Harbor|Moon landing
West to east|Furthest west|Furthest east|San Francisco|Denver|Chicago|New York
Which holiday comes first in the year?|First|Last|Martin Luther King Jr. Day|Memorial Day|Labor Day|Thanksgiving
Which TV show started first?|Oldest|Newest|I Love Lucy|M*A*S*H|Seinfeld|Breaking Bad
Which company started first?|Oldest|Newest|Ford Motor Company|McDonald's|Apple|Amazon
Shortest distance first|Shortest|Longest|An inch|A foot|A yard|A mile
Which song came out first?|Oldest|Newest|White Christmas|Jingle Bell Rock|All I Want for Christmas Is You|Christmas Tree Farm
`);

crowd('us', CROWD, `
Best part of Christmas dinner?|Ham|Mashed potatoes|Stuffing|Dessert
Best Christmas cookie?|Sugar cookie|Gingerbread|Snickerdoodle|Chocolate chip
Best Christmas special?|Rudolph|A Charlie Brown Christmas|Frosty the Snowman|The Grinch
Best pie?|Pumpkin|Pecan|Apple|Cherry
Best topping for sweet potatoes?|Marshmallows|Pecans|Just butter|No sweet potatoes for me
Best thing about eggnog?|The nutmeg|The creaminess|The "extra" splash|Nothing at all
Best day for leftovers?|The same night|The next morning|All weekend|There are no leftovers
Best thing to watch over the holidays?|Football|Basketball|A holiday movie|The Yule log channel
Best Christmas lights?|All white|Every color|Blinking like crazy|My neighbor's, for free
Best road trip snack?|Beef jerky|Potato chips|Candy|Trail mix
`);

// ---------- Normal ----------
quiz('us', QUIZ_HARD, `
a|Christmas|Which state grows the most Christmas trees?|Oregon|Texas|Florida|Kansas
t|Christmas|Which department store does the "real" Santa work for in Miracle on 34th Street?|Macy's|Gimbels|Sears|Bloomingdale's
t|Christmas|In It's a Wonderful Life, what is the name of the angel?|Clarence|Gabriel|Harold|Ernie
t|Christmas|Who narrated the 1966 TV cartoon How the Grinch Stole Christmas!?|Boris Karloff|Burl Ives|Vincent Price|Orson Welles
t|Christmas|Who sings as the snowman Sam in the 1964 TV special Rudolph the Red-Nosed Reindeer?|Burl Ives|Bing Crosby|Gene Autry|Andy Williams
n|Christmas|In National Lampoon's Christmas Vacation, what is the family's last name?|Griswold|McCallister|Bailey|Parker
a|Christmas|Which plant was named after Joel Poinsett, a US minister to Mexico?|The poinsettia|The magnolia|The dahlia|The petunia
a|Christmas|Which military command tracks Santa's flight each Christmas Eve?|NORAD|The Pentagon|The Coast Guard|West Point
a|Holidays|How many days does Kwanzaa last?|Seven|Five|Eight|Twelve
a|Holidays|Punxsutawney Phil, the weather-forecasting groundhog, lives in which state?|Pennsylvania|Ohio|New York|Vermont
a|Holidays|On which day of the week is Thanksgiving always held?|Thursday|Friday|Wednesday|Monday
n|Holidays|Which holiday on June 19 marks the end of slavery in the US?|Juneteenth|Emancipation Eve|Liberty Day|Constitution Day
a|Places|What is the capital of Texas?|Austin|Houston|Dallas|San Antonio
a|Places|What is the smallest US state by area?|Rhode Island|Delaware|Connecticut|New Jersey
a|Places|What is the capital of New York State?|Albany|Buffalo|New York City|Rochester
a|Places|The Gateway Arch stands in which city?|St. Louis|Kansas City|Memphis|Cincinnati
a|Places|What is the longest river system in North America?|Mississippi-Missouri|Colorado|Rio Grande|Columbia
a|Places|Which state has the nickname the Aloha State?|Hawaii|California|Florida|Alaska
a|Places|In which state is Mount Rainier?|Washington|Oregon|Colorado|Alaska
a|Places|The Liberty Bell is in which city?|Philadelphia|Boston|Washington, D.C.|Baltimore
a|Places|Which is the deepest of the Great Lakes?|Superior|Michigan|Ontario|Huron
a|History|Who was President during most of the Civil War?|Abraham Lincoln|James Buchanan|Andrew Johnson|Ulysses S. Grant
a|History|Who was the main author of the Declaration of Independence?|Thomas Jefferson|John Adams|Benjamin Franklin|James Madison
a|History|From which country did the US buy Alaska in 1867?|Russia|Canada|Britain|Spain
a|History|The Wright brothers made their first powered flight near Kitty Hawk, in which state?|North Carolina|Ohio|Virginia|Kansas
t|History|Which president resigned in 1974 after Watergate?|Richard Nixon|Gerald Ford|Lyndon Johnson|Jimmy Carter
t|History|In the Civil War, what did the breakaway Southern states call themselves?|The Confederacy|The Federation|The Union|The Commonwealth
t|History|Who was the first American woman in space?|Sally Ride|Mae Jemison|Christa McAuliffe|Valentina Tereshkova
a|History|Harriet Tubman helped people escape slavery on what secret network?|The Underground Railroad|The Oregon Trail|The Freedom Ferry|The Pony Express
a|History|Which 1803 deal roughly doubled the size of the United States?|The Louisiana Purchase|The Gadsden Purchase|The Treaty of Paris|The Florida Exchange
n|History|Who became the first woman Vice President of the United States?|Kamala Harris|Hillary Clinton|Geraldine Ferraro|Nancy Pelosi
a|History|How many years is one term for a US president?|Four|Five|Six|Two
a|History|What are the first ten amendments to the Constitution called?|The Bill of Rights|The Federalist Papers|The Articles|The Preamble
a|Everyday|Which president is on the five-dollar bill?|Abraham Lincoln|Alexander Hamilton|Andrew Jackson|Thomas Jefferson
a|Everyday|How many fluid ounces are in a US pint?|16|12|20|8
a|Books|Who wrote The Adventures of Huckleberry Finn?|Mark Twain|Herman Melville|Jack London|Nathaniel Hawthorne
a|Books|In To Kill a Mockingbird, what is the lawyer father's name?|Atticus Finch|Boo Radley|Tom Robinson|Nick Carraway
a|Books|Who wrote The Great Gatsby?|F. Scott Fitzgerald|Ernest Hemingway|John Steinbeck|William Faulkner
a|Books|In Charlotte's Web, what kind of animal is Wilbur?|A pig|A spider|A goose|A sheep
a|Food|Clam chowder made with cream is named after which region?|New England|The Gulf Coast|The Pacific Northwest|The Midwest
a|Food|Gumbo is a famous dish from which state?|Louisiana|Texas|Georgia|Kentucky
a|Food|Key lime pie comes from which state?|Florida|California|South Carolina|Hawaii
t|Food|Colonel Sanders started his chicken business in which state?|Kentucky|Tennessee|Georgia|Indiana
a|Food|Which city's name goes with spicy chicken wings and blue cheese?|Buffalo|Syracuse|Cleveland|Milwaukee
a|Sports|What do NHL teams play for each year?|The Stanley Cup|The Lombardi Trophy|The Heisman Trophy|The Ryder Cup
a|Sports|The Masters golf tournament is played in which city?|Augusta|Pebble Beach|Charlotte|Orlando
a|Sports|The Indianapolis 500 is a famous race for what?|Cars|Horses|Bicycles|Boats
a|Sports|The first horse race of the Triple Crown is the ...?|Kentucky Derby|Belmont Stakes|Preakness Stakes|Breeders' Cup
t|Sports|Who broke baseball's color barrier in 1947?|Jackie Robinson|Hank Aaron|Willie Mays|Satchel Paige
t|Sports|The "Miracle on Ice" was a 1980 US Olympic win over which country?|The Soviet Union|Canada|Sweden|Finland
t|Sports|Which US swimmer won seven gold medals at the 1972 Olympics?|Mark Spitz|Greg Louganis|Johnny Weissmuller|Matt Biondi
n|Sports|Which basketball star was nicknamed "Black Mamba"?|Kobe Bryant|LeBron James|Shaquille O'Neal|Allen Iverson
n|Sports|Which city's baseball team ended a 108-year wait by winning the 2016 World Series?|Chicago|Boston|Cleveland|Philadelphia
t|Film & TV|Who shot to fame as Mary Richards, a TV news producer in Minneapolis?|Mary Tyler Moore|Carol Burnett|Marlo Thomas|Valerie Harper
t|Film & TV|Who hosted The Tonight Show for 30 years until 1992?|Johnny Carson|Jay Leno|Ed Sullivan|Jack Paar
t|Film & TV|"To boldly go where no man has gone before" opened which 1960s show?|Star Trek|Lost in Space|The Twilight Zone|The Outer Limits
n|Film & TV|In Yellowstone, the Dutton family ranch is in which state?|Montana|Wyoming|Texas|Idaho
n|Film & TV|Who created the musical Hamilton?|Lin-Manuel Miranda|Stephen Sondheim|Trey Parker|Andrew Lloyd Webber
n|Film & TV|In the movie Groundhog Day, who plays the weatherman stuck repeating the same day?|Bill Murray|Steve Martin|Chevy Chase|Dan Aykroyd
t|Music|Which singer was known as the "Godfather of Soul"?|James Brown|Marvin Gaye|Otis Redding|Ray Charles
t|Music|Who wrote and sang "This Land Is Your Land"?|Woody Guthrie|Pete Seeger|Bob Dylan|Hank Williams
t|Music|Which band recorded "Hotel California"?|The Eagles|Fleetwood Mac|The Doors|The Byrds
n|Music|Nirvana and Pearl Jam came out of which city's music scene?|Seattle|Portland|Los Angeles|Austin
n|Music|Which singer performed the Super Bowl halftime show in 2023 while pregnant?|Rihanna|Beyoncé|Shakira|Jennifer Lopez
n|Science|Which US city is home to NASA's Mission Control?|Houston|Orlando|Huntsville|Washington, D.C.
`);

guess('us', GUESS_HARD, `
a|How many members are there in the US House of Representatives with full voting rights?|435|members
a|How many justices sit on the US Supreme Court?|9|justices
a|How tall is the Empire State Building to the roof, in feet?|1250|feet
t|In which year did Hawaii become a state?|1959
a|In which year was the attack on Pearl Harbor?|1941
a|In which year did the American Civil War begin?|1861
t|In which year was the first Super Bowl played?|1967
a|How tall is the Gateway Arch in St. Louis, in feet?|630|feet
n|In which year did Hurricane Katrina hit New Orleans?|2005
a|How many feet is it between the bases in Major League Baseball?|90|feet
`);

// ---------- Hard ----------
quiz('us', QUIZ_EXPERT, `
t|Christmas|Rudolph the Red-Nosed Reindeer was created in 1939 for which store?|Montgomery Ward|Sears|Macy's|J. C. Penney
a|Christmas|Who is usually credited with the poem that begins "'Twas the night before Christmas"?|Clement Clarke Moore|Washington Irving|Henry Wadsworth Longfellow|Edgar Allan Poe
a|Christmas|Which general crossed the Delaware on the night of December 25, 1776?|George Washington|Benedict Arnold|Nathanael Greene|Horatio Gates
t|Christmas|Which Irving Berlin movie first featured the song "White Christmas" in 1942?|Holiday Inn|White Christmas|Easter Parade|Going My Way
t|Christmas|Which singing cowboy had the first hit with "Rudolph the Red-Nosed Reindeer" in 1949?|Gene Autry|Roy Rogers|Tex Ritter|Rex Allen
a|Holidays|Which president made Thanksgiving a national holiday in 1863?|Abraham Lincoln|George Washington|Ulysses S. Grant|Theodore Roosevelt
a|Holidays|Who founded Kwanzaa in 1966?|Maulana Karenga|Malcolm X|Stokely Carmichael|Marcus Garvey
a|Places|What is the capital of South Dakota?|Pierre|Bismarck|Sioux Falls|Rapid City
a|Places|What is the capital of Vermont?|Montpelier|Burlington|Concord|Augusta
a|Places|What is the capital of Kentucky?|Frankfort|Louisville|Lexington|Bowling Green
a|Places|Which state borders only one other state?|Maine|Florida|Washington|Rhode Island
a|Places|What is the highest mountain in the United States?|Denali|Mount Whitney|Mount Elbert|Mount Rainier
a|Places|Which river carved the Grand Canyon?|The Colorado|The Snake|The Green|The Rio Grande
a|Places|Four Corners is where Utah, Colorado, Arizona and which other state meet?|New Mexico|Nevada|Wyoming|Texas
a|Places|Crater Lake, the deepest lake in the US, is in which state?|Oregon|Wyoming|Montana|Idaho
a|Places|Which was the first state to ratify the Constitution?|Delaware|Pennsylvania|Virginia|Massachusetts
a|Places|Which state has a flag that isn't a rectangle?|Ohio|Maryland|Colorado|New Mexico
a|Places|Which is the only state name you can type using just one row of a keyboard?|Alaska|Ohio|Iowa|Utah
a|History|Who was the first president to serve two terms that weren't in a row?|Grover Cleveland|Theodore Roosevelt|John Quincy Adams|Benjamin Harrison
a|History|Who was President when the Louisiana Purchase was made?|Thomas Jefferson|James Madison|John Adams|James Monroe
a|History|Which amendment gave women the right to vote?|19th|15th|21st|13th
a|History|Which amendment ended Prohibition?|21st|18th|19th|22nd
a|History|Where did General Lee surrender to General Grant in 1865?|Appomattox Court House|Gettysburg|Richmond|Antietam
a|History|Who killed Alexander Hamilton in a duel?|Aaron Burr|James Madison|John Jay|Charles Lee
a|History|Who was the youngest person ever to become US president?|Theodore Roosevelt|John F. Kennedy|Bill Clinton|Barack Obama
a|History|Which president served the shortest time in office, about a month?|William Henry Harrison|James Garfield|Zachary Taylor|Warren Harding
t|History|Who was the first US president to appear on television, in 1939?|Franklin D. Roosevelt|Harry Truman|Herbert Hoover|Dwight Eisenhower
a|History|Sacagawea helped guide which explorers?|Lewis and Clark|Burke and Wills|Mason and Dixon|Cook and Peary
t|History|Which Supreme Court case ruled school segregation unconstitutional in 1954?|Brown v. Board of Education|Plessy v. Ferguson|Roe v. Wade|Miranda v. Arizona
t|History|Who was the first Black justice of the US Supreme Court?|Thurgood Marshall|Clarence Thomas|William Hastie|Charles Hamilton Houston
n|History|Who was the first woman on the US Supreme Court?|Sandra Day O'Connor|Ruth Bader Ginsburg|Sonia Sotomayor|Elena Kagan
a|History|In what city was the US Constitution written?|Philadelphia|New York|Boston|Annapolis
a|Everyday|Whose portrait is on the ten-dollar bill?|Alexander Hamilton|Andrew Jackson|Ulysses S. Grant|Thomas Jefferson
a|Everyday|What does the Latin motto "E pluribus unum" mean?|Out of many, one|In God we trust|Liberty for all|Always faithful
a|Everyday|Who wrote the words of "The Star-Spangled Banner"?|Francis Scott Key|John Philip Sousa|Irving Berlin|Julia Ward Howe
a|Books|Who wrote The Grapes of Wrath?|John Steinbeck|Ernest Hemingway|Upton Sinclair|William Faulkner
a|Books|Who wrote the poem "The Road Not Taken"?|Robert Frost|Walt Whitman|Emily Dickinson|Carl Sandburg
a|Books|Who wrote the spooky story "The Tell-Tale Heart"?|Edgar Allan Poe|Nathaniel Hawthorne|H. P. Lovecraft|Washington Irving
a|Books|Toni Morrison won a Pulitzer Prize for which novel?|Beloved|Sula|Jazz|Song of Solomon
a|Art|Who painted American Gothic?|Grant Wood|Edward Hopper|Norman Rockwell|Andrew Wyeth
a|Art|Which artist painted Nighthawks, the late-night diner scene?|Edward Hopper|Grant Wood|Jackson Pollock|Winslow Homer
a|Art|Georgia O'Keeffe is best known for painting close-ups of what?|Flowers|Hands|Cats|Cars
a|Food|What is the main ingredient of traditional succotash, along with lima beans?|Corn|Okra|Squash|Peppers
a|Food|Bananas Foster was invented in which city?|New Orleans|Miami|New York|San Francisco
a|Food|The Reuben sandwich is made with corned beef, Swiss cheese and what?|Sauerkraut|Coleslaw|Pickled beets|Fried onions
a|Sports|Which trophy goes to the best player in college football?|The Heisman Trophy|The Lombardi Trophy|The Vezina Trophy|The Naismith Trophy
t|Sports|Which team won the first Super Bowl?|Green Bay Packers|Kansas City Chiefs|New York Jets|Baltimore Colts
t|Sports|Who hit 61 home runs in 1961?|Roger Maris|Mickey Mantle|Hank Aaron|Harmon Killebrew
t|Sports|Which horse won the 1973 Triple Crown, setting records in all three races?|Secretariat|Seattle Slew|Affirmed|Citation
t|Sports|Wilt Chamberlain scored how many points in one NBA game in 1962?|100|81|92|73
n|Sports|Who coached the New England Patriots to six Super Bowl wins?|Bill Belichick|Bill Parcells|Pete Carroll|Tom Coughlin
t|Film & TV|In Murder, She Wrote, Jessica Fletcher lives in which Maine town?|Cabot Cove|Pine Valley|Castle Rock|Stars Hollow
t|Film & TV|What was the name of the sled in Citizen Kane?|Rosebud|Snowbird|Lightning|Comet
t|Film & TV|The final episode of which show in 1983 drew over 100 million American viewers?|M*A*S*H|Dallas|The Fugitive|All in the Family
n|Film & TV|In The Wire, the drug trade is investigated in which city?|Baltimore|Philadelphia|Washington, D.C.|Newark
n|Film & TV|In Mad Men, what is Don Draper's real name?|Dick Whitman|Roger Sterling|Pete Campbell|Jim Hobart
t|Music|Buddy Holly, Ritchie Valens and the Big Bopper died in a 1959 plane crash in which state?|Iowa|Texas|Minnesota|Nebraska
t|Music|Which jazz trumpeter recorded Kind of Blue?|Miles Davis|Louis Armstrong|Dizzy Gillespie|Chet Baker
n|Music|Which rapper from Compton performed the 2025 Super Bowl halftime show?|Kendrick Lamar|Dr. Dre|The Game|YG
n|Science|Which US space shuttle was the last to fly, in July 2011?|Atlantis|Discovery|Endeavour|Columbia
`);

guess('us', GUESS_EXPERT, `
a|In which year was the US Constitution signed?|1787
a|In which year did the US buy Alaska?|1867
a|How tall is Denali, in feet?|20310|feet
a|How tall is the Washington Monument, in feet, to the nearest foot?|555|feet
t|In which year did US women win the right to vote with the 19th Amendment?|1920
a|How long is the Golden Gate Bridge's main span, in feet?|4200|feet
t|In which year did Prohibition end?|1933
a|How many electoral votes does it take to win the US presidency?|270|votes
`);
