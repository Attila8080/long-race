// The UK pack's own questions (Dec 22): 100 more, from all over the UK. See write.ts for the format.
import { QUIZ, GUESS, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT, TF, ODD, ORDER, CROWD } from './content';
import { quiz, truth, guess, order, crowd } from './write';

// ---------- Easy ----------
quiz('uk', QUIZ, `
a|Christmas|What goes on top of a traditional British Christmas cake, under the icing?|Marzipan|Jam|Custard|Chocolate
a|Christmas|What are pigs in blankets?|Sausages wrapped in bacon|Pork pies in pastry|Ham in bread|Meatballs in cabbage
a|Christmas|What do you find inside a mince pie today?|Dried fruit and spice|Minced beef|Apple sauce|Turkey
a|Christmas|What kind of paper hat falls out of a Christmas cracker?|A crown|A top hat|A bowler|A beret
t|Christmas|Which show did Noel Edmonds host on Saturday nights with Mr Blobby?|Noel's House Party|Swap Shop|Telly Addicts|Top of the Pops
n|Christmas|In Gavin & Stacey, which seaside town do Stacey's family live in?|Barry|Tenby|Rhyl|Swansea
n|Film & TV|Which dancing show gives its winners the Glitterball Trophy?|Strictly Come Dancing|Dancing on Ice|The Masked Singer|Come Dancing
t|Film & TV|Which children's show made "sticky-backed plastic" famous?|Blue Peter|Play School|Jackanory|Magpie
t|Film & TV|Postman Pat has a black and white what?|Cat|Dog|Horse|Penguin
n|Film & TV|Which show drops celebrities in the jungle with Ant and Dec?|I'm a Celebrity… Get Me Out of Here!|Big Brother|The Traitors|Survivor
n|Film & TV|Who presents The Traitors in its UK version?|Claudia Winkleman|Tess Daly|Davina McCall|Holly Willoughby
t|Film & TV|What is the name of Wallace's clever dog?|Gromit|Shaun|Preston|Feathers
a|Places|What is the capital of Wales?|Cardiff|Swansea|Newport|Wrexham
a|Places|What is the capital of Northern Ireland?|Belfast|Dublin|Derry|Lisburn
a|Places|Which seaside town has a famous tower, a pleasure beach and illuminations?|Blackpool|Scarborough|Brighton|Skegness
a|Places|Which ancient stone circle stands on Salisbury Plain?|Stonehenge|Avebury|Callanish|The Ring of Brodgar
a|Places|Which loch is said to be home to a monster?|Loch Ness|Loch Lomond|Loch Awe|Loch Fyne
a|Food|What is traditionally wrapped around a Cornish pasty?|Pastry|Bacon|Bread|Cabbage
a|Food|Haggis is a famous dish from which country?|Scotland|Wales|England|Ireland
a|Food|Which town gives its name to a tart, or pudding, of jam and almond?|Bakewell|Eccles|Chorley|Melton Mowbray
a|Everyday|What does the green man mean at a pelican crossing?|You can cross|Stop|The lights are broken|Cyclists only
a|History|Which queen reigned for most of the 1800s?|Victoria|Anne|Elizabeth I|Mary
t|History|What did people need, as well as money, to buy sweets just after the Second World War?|Ration coupons|A doctor's note|A bus pass|A library card
n|Sport|What is the nickname of Leicester City, surprise Premier League winners in 2016?|The Foxes|The Wolves|The Badgers|The Owls
t|Sport|Which horse race do millions of Britons bet on every April at Aintree?|The Grand National|The Derby|The Gold Cup|The St Leger
`);
guess('uk', GUESS, `
t|In which year did Channel 4 start?|1982
n|In which year did the first Harry Potter film come out?|2001
a|How many sides does the newer pound coin have, the one from 2017?|12|sides
`);
truth('uk', TF, `
a|Places|Cardiff was made the capital of Wales in 1955.|T
a|Food|Worcestershire sauce is made with anchovies.|T
a|Places|Edinburgh is further west than Bristol.|T
t|Film & TV|EastEnders began before Coronation Street.|F
a|History|Guy Fawkes was born in York.|T
`);
quiz('uk', ODD, `
a|Places|Which of these is NOT an English county?|Fife|Kent|Devon|Norfolk
a|Places|Which of these is NOT in Wales?|Dundee|Swansea|Bangor|Aberystwyth
a|Food|Which of these is NOT a cheese?|Eccles|Stilton|Wensleydale|Double Gloucester
t|Film & TV|Which of these was NOT one of The Goodies?|Eric Morecambe|Bill Oddie|Tim Brooke-Taylor|Graeme Garden
`);
order('uk', ORDER, `
South to north|Furthest south|Furthest north|Brighton|Birmingham|Newcastle|Inverness
Which UK TV channel started first?|Oldest|Newest|BBC One|ITV|Channel 4|Channel 5
`);
crowd('uk', CROWD, `
Best thing to have on toast?|Butter|Marmalade|Beans|Marmite
Best biscuit to dunk?|Digestive|Hobnob|Rich tea|Custard cream
`);

// ---------- Normal ----------
quiz('uk', QUIZ_HARD, `
t|Christmas|Which band had the 1974 Christmas number one with "Lonely This Christmas"?|Mud|Slade|Showaddywaddy|The Rubettes
n|Christmas|Which protest song beat The X Factor to Christmas number one in 2009?|Killing in the Name|Fight the Power|Common People|Zombie
t|Christmas|Which Thunderbirds toy sold out at Christmas 1992, so Blue Peter showed how to make one?|Tracy Island|Thunderbird 2|The Mole|FAB 1
a|Christmas|Pantomime audiences shout "He's behind you!" and which other favourite?|"Oh no it isn't!"|"Off with his head!"|"Hear, hear!"|"Bravo, sir!"
a|Christmas|In a pantomime, who is traditionally played by a man in a dress?|The Dame|The Fairy Godmother|Cinderella|The Principal Boy
t|Film & TV|What was the name of the drinking club in Minder?|The Winchester Club|The Nag's Head|The Rovers Return|The Queen Vic
t|Film & TV|Who played Victor Meldrew in One Foot in the Grave?|Richard Wilson|Ronnie Barker|Leonard Rossiter|Warren Mitchell
t|Film & TV|In Open All Hours, what does Arkwright run?|A corner shop|A café|A garage|A pub
n|Film & TV|In The Inbetweeners, what is Will's surname?|McKenzie|Cooper|Cartwright|Sutherland
n|Film & TV|Which comedy follows the staff and guests of haunted Button House?|Ghosts|Miranda|Inside No. 9|The Vicar of Dibley
n|Film & TV|Where is Derry Girls set?|Northern Ireland|Scotland|Wales|The Isle of Man
a|Places|What is the largest lake in England?|Windermere|Ullswater|Derwentwater|Coniston Water
a|Places|What is the highest mountain in Wales?|Yr Wyddfa (Snowdon)|Pen y Fan|Tryfan|Cadair Idris
a|Places|The Giant's Causeway is in which county?|Antrim|Down|Armagh|Tyrone
a|Places|Which sea lies between Great Britain and Ireland?|The Irish Sea|The North Sea|The Celtic Sea|The Norwegian Sea
a|Places|Which river does the Clifton Suspension Bridge cross?|The Avon|The Severn|The Wye|The Exe
a|History|In which year was the Battle of Hastings?|1066|1086|1166|1215
a|History|Which king had six wives?|Henry VIII|Henry V|Edward IV|Charles II
a|History|Who led the suffragettes' WSPU?|Emmeline Pankhurst|Florence Nightingale|Millicent Fawcett|Annie Besant
t|History|Which Labour Prime Minister's government created the NHS?|Clement Attlee|Harold Wilson|Ramsay MacDonald|James Callaghan
a|Food|What is Welsh rarebit?|Cheese on toast|Rabbit stew|A fruit loaf|Lamb broth
a|Food|Which Scottish poet is celebrated with haggis on 25 January?|Robert Burns|Walter Scott|Edwin Morgan|William McGonagall
t|Music|Which Welsh singer had a 1965 hit with "It's Not Unusual"?|Tom Jones|Shakin' Stevens|Dave Edmunds|Aled Jones
n|Music|Which brothers fell out in the band Oasis?|Noel and Liam|Damon and Graham|Luke and Matt|Ronnie and Reggie
t|Sport|Which Scottish manager won 13 Premier League titles with Manchester United?|Alex Ferguson|Matt Busby|Kenny Dalglish|Jock Stein
n|Sport|What is the nickname of the England women's football team?|The Lionesses|The Roses|The Reds|The Swans
n|Sport|Which British runner won both the 5,000m and 10,000m at London 2012?|Mo Farah|Seb Coe|Steve Cram|Dwain Chambers
a|Books|Which bear, found at a London station, loves marmalade?|Paddington|Rupert|Pooh|Sooty
`);
guess('uk', GUESS_HARD, `
a|How many counties are there in Northern Ireland?|6|counties
t|In which year did EastEnders begin?|1985
n|In which year did England's women first win the football Euros?|2022
`);

// ---------- Hard ----------
quiz('uk', QUIZ_EXPERT, `
t|Christmas|Which record was the UK Christmas number one of 1975, and again in 1991?|Bohemian Rhapsody|Mull of Kintyre|Another Brick in the Wall|Do They Know It's Christmas?
t|Christmas|Who had a 1975 Christmas hit with an instrumental version of "In Dulci Jubilo"?|Mike Oldfield|Jean-Michel Jarre|Rick Wakeman|Vangelis
n|Film & TV|Which cathedral's cloisters stood in for Hogwarts corridors in the first films?|Gloucester|Exeter|Winchester|Ely
a|Christmas|Which Cambridge college broadcasts A Festival of Nine Lessons and Carols every Christmas Eve?|King's College|Trinity College|St John's College|Queens' College
t|Film & TV|What was the name of the ship in the radio comedy The Navy Lark?|HMS Troutbridge|HMS Pinafore|HMS Compass Rose|HMS Amethyst
t|Film & TV|In Porridge, which prison was Fletcher in?|Slade|Wentworth|Larkhall|Wandsworth
t|Film & TV|Who created Monty Python's animations?|Terry Gilliam|Terry Jones|Eric Idle|Graham Chapman
n|Film & TV|Who created and starred in Fleabag?|Phoebe Waller-Bridge|Michaela Coel|Sharon Horgan|Olivia Colman
a|Places|Which is the largest island in Scotland's Inner Hebrides?|Skye|Mull|Islay|Jura
a|Places|What is the smallest city in the UK by population?|St Davids|Wells|Ely|Truro
a|Places|Which London bridge opens to let ships through?|Tower Bridge|London Bridge|Westminster Bridge|Lambeth Bridge
a|Places|Which county is Land's End in?|Cornwall|Devon|Dorset|Pembrokeshire
a|Places|Portmeirion, where The Prisoner was filmed, is in which country?|Wales|England|Scotland|Northern Ireland
a|History|Which battle of 1746 ended the Jacobite rising?|Culloden|Bannockburn|Falkirk|Prestonpans
a|History|Who was king during the Great Fire of London?|Charles II|James I|Charles I|William III
a|History|Whose expedition reached the South Pole five weeks after Amundsen?|Captain Scott|Ernest Shackleton|James Clark Ross|Edmund Hillary
a|History|Who designed the present St Paul's Cathedral?|Christopher Wren|Inigo Jones|John Nash|Nicholas Hawksmoor
a|History|Which engineer built the SS Great Britain?|Isambard Kingdom Brunel|Thomas Telford|Robert Stephenson|Joseph Bazalgette
t|History|Who was Britain's Prime Minister during the 1956 Suez Crisis?|Anthony Eden|Winston Churchill|Harold Macmillan|Alec Douglas-Home
a|Books|Who wrote Under Milk Wood?|Dylan Thomas|R. S. Thomas|Laurie Lee|Ted Hughes
a|Books|Which Brontë sister wrote The Tenant of Wildfell Hall?|Anne|Emily|Charlotte|Maria
a|Food|What kind of fish is an Arbroath smokie?|Haddock|Salmon|Herring|Mackerel
t|Music|Which band had a hit with "Ghost Town" in 1981?|The Specials|Madness|The Beat|UB40
t|Sport|Who ran the first mile in under four minutes, in Oxford in 1954?|Roger Bannister|Chris Chataway|Gordon Pirie|Chris Brasher
n|Sport|Who won the US Open tennis as a qualifier in 2021?|Emma Raducanu|Johanna Konta|Katie Boulter|Heather Watson
`);
guess('uk', GUESS_EXPERT, `
a|How tall is Ben Nevis, in metres?|1345|metres
a|How tall is The Shard, in metres?|310|metres
t|In which year did the first motorway stretch, the Preston Bypass, open?|1958
`);
