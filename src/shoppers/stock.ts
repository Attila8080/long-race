// The stock: a thousand things, give or take the grand windows, with a real price and a photo each. items.ts explains the columns.
// A line that starts with # is only a heading.

/** small things, guessed in pounds and pence */
export const SMALL_LIST = `
# Well-known names
Marmite|250g jar|🍞|315|mar|marmite
Marmite, the small jar|125g|🍞|230|mar|marmitesmall
Yorkshire Tea|80 bags|🫖|299|tea|tea
Yorkshire Tea, the big box|240 bags|🫖|650|tea|teabig
Yorkshire Gold|80 bags|☕|350|tea|yorkgold
Tetley tea|240 bags|🍵|450|tea|tetley
Heinz Tomato Ketchup|460g, at Morrisons|🍅|300|ket|ketchup
Heinz Tomato Ketchup, the giant|1.35kg bottle|🍅|492|ket|ketchupgiant
Stokes Real Tomato Ketchup|485g, squeezy|🍅|390|ket|stokes
Tesco's own ketchup|555g|🍅|115|ket|ownketchup
Weetabix Banana|12 biscuits|🍌|375|wee|bananacereal
Dairy Milk|180g bar, at Tesco|🍫|275|cad|dairymilk
Dairy Milk, the enormous one|360g bar|🍫|500|cad|dairymilkbig
Dairy Milk Buttons desserts|Pack of 4|🍮|300|cad|buttons
Lindt Extra Creamy|100g bar|🍫|300|cad|lindt
Galaxy|180g block|🍫|225|cad|galaxy
Fairy washing-up liquid, small|320ml|🧽|89|fai|fairysmall
Fairy Non Bio laundry liquid|50 washes|🧺|898|fai|laundry
Tesco's own washing-up liquid|500ml|🫧|60|fai|ownwash
Walkers crisps, 20 bags|Meaty variety, at Tesco|🥔|485|cri|walkers
Walkers Cheese & Onion|6 bags, at Asda|🧀|175|cri|cheeseonion
Monster Munch|12 bags, at Tesco|👹|299|cri|monster
Hula Hoops|12 bags, at Sainsbury's|⭕|350|cri|hulahoops
French Fries|12 bags, at Tesco|🍟|299|cri|frenchfries
Brussels sprouts|500g, at Asda|🥬|89|din|sprouts
Parsnips|500g, at Asda|🥕|74|din|parsnips
Beef-dripping roast potatoes|800g, at Asda|🥔|250|din|roasties
Pigs in blankets|8 of Tesco's Finest|🥓|450|din|pigs
One giant pig in blanket|500g, at Asda|🐷|537|din|giantpig
Yorkshire puddings|Pack of 12, at Asda|🥧|134|din|yorkies
Sage and onion stuffing|110g, at Asda|🌿|212|din|stuffing
Gravy granules|300g, at Aldi|🥘|89|din|gravy
Christmas pudding for two or three|400g, Lidl Deluxe|🍮|449|din|smallpud
Quality Street|550g tub, at Asda|🍬|572|tub|qualitystreet
Cadbury Heroes|475g tub, at Aldi|🍬|495|tub|heroes
# Everyday shopping
One eating apple|Just the one|🍎|36|onJ|apple
A kilo of apples|About six of them|🍏|225|onJ|applesbag
An avocado|Ripe for about four minutes|🥑|88|onJ|avocado
A kilo of back bacon|A lot of sandwiches|🥓|783|onJ|bacon
A kilo of gammon|Pineapple not included|🍖|993|onJ|gammon
Sharing bag of chocolates|90 to 185g|🍫|195|onJ|chocbag
Bag of boiled sweets|100 to 250g|🍬|135|onJ|boiledsweets
Bag of jelly sweets|140 to 250g|🧸|135|onJ|jellysweets
Tin of baked beans|About 400g|🥫|138|onJ|bakedbeans
A kilo of bananas|Six or so|🍌|90|onJ|bananas
Basmati rice|500g to 1kg|🍚|179|onJ|basmati
Bag of frozen berries|Smoothies start here|🫐|300|onJ|frozenberries
Four cans of bitter|440 to 500ml each|🍺|550|onJ|bittercans
Small bottle of water|500ml|💧|33|onJ|waterbottle
Box of breakfast cereal|A big-name one|🥣|285|onJ|cereal
Another box of cereal|The one the children did not want|🥣|250|onJ|granola
Block of butter|200 to 250g|🧈|250|onJ|butter
Tin of tuna|130 to 200g|🐟|80|onJ|tuna
Tin of stewed steak|Grandad's favourite|🥫|360|onJ|stewedsteak
Tin of soup|About 400g|🍲|168|onJ|soup
Tin of sweetcorn|198 to 340g|🌽|100|onJ|sweetcorn
Box of chocolates|150 to 400g|🍫|700|onJ|chocbox
One cereal bar|The bottom of every school bag|🥜|33|onJ|cerealbar
A kilo of Cheddar|A serious wedge|🧀|857|onJ|cheddar
Packet of chewing gum|One, not from under the desk|🫧|90|onJ|gum
Garlic bread|Chilled, straight in the oven|🥖|100|onJ|garlicbread
Chilled pizza|From the supermarket, 300 to 600g|🍕|475|onJ|supermarketpizza
Chilled pot dessert|125 to 200g|🍮|95|onJ|trifle
Fish or veggie ready meal|Chilled, for one|🍲|375|onJ|readyfishpie
Meaty ready meal|Chilled, for one|🍝|375|onJ|readylasagne
One chocolate bar|The kind by the till|🍫|120|onJ|chocbar
Another chocolate bar|Also by the till, somehow cheaper|🍫|89|onJ|choccaramel
Choc ice|Chocolate outside, ice cream inside|🍦|100|onJ|chocice
Bottle of fruity cider|500 to 568ml|🍓|260|onJ|fruitcider
Coffee pods|Pack of 8 to 16|☕|500|onJ|coffeepods
Box of latte sachets|Just add water|☕|200|onJ|coffeesachets
Jar of instant coffee|90 to 100g|☕|425|onJ|instantcoffee
Big bottle of diet cola|1.25 to 2 litres|🥤|214|onJ|dietcola
Big bottle of cola|1.25 to 2 litres|🥤|225|onJ|colabottle
Pack of cola cans|4 to 8 cans|🥤|398|onJ|colacans
Sliced salami|Or something similarly continental|🍖|274|onJ|salami
Jar of pasta sauce|350 to 520g|🍝|238|onJ|pastasauce
Sliced ham|A sandwich packet|🥪|250|onJ|slicedham
Sliced chicken or turkey|A sandwich packet|🥪|225|onJ|turkeyslices
Bag of corn snacks|One small bag|🌽|100|onJ|cornsnack
Packet of couscous|Ready in five minutes|🍚|95|onJ|couscous
Packet of cream crackers|200 to 300g|🧀|138|onJ|crackers
Packet of crumpets|6 to 9|🧇|90|onJ|crumpets
Dried apricots|Or other dried fruit|🍑|260|onJ|apricots
Pot noodle|Just add water and patience|🍜|120|onJ|potnoodle
Packet of spaghetti|500g|🍝|75|onJ|spaghetti
A dozen eggs|Hen's|🥚|360|onJ|eggs
Bottle of fizzy pop|500ml|🥤|195|onJ|fizzybottle
Can of energy drink|250 to 500ml|⚡|185|onJ|energydrink
Flavoured water|900ml to 1.5 litres|🍋|90|onJ|flavouredwater
Box of green tea|15 to 20 bags|🍵|250|onJ|greentea
Self-raising flour|1.5kg|🌾|76|onJ|flour
A kilo of chicken breast|No bones|🍗|810|onJ|chickenbreast
Pot of double cream|About 300ml|🥛|162|onJ|doublecream
A kilo of broccoli|Two or three trees|🥦|230|onJ|broccoli
A whole cabbage|About a kilo|🥬|85|onJ|cabbage
A kilo of carrots|Enough for a snowman army|🥕|70|onJ|carrots
A cauliflower|One head|🥦|119|onJ|cauliflower
A kilo of courgettes|Four or five|🥒|285|onJ|courgettes
A whole cucumber|Cool as you like|🥒|99|onJ|cucumber
An iceberg lettuce|Not a ship in sight|🥬|89|onJ|iceberg
A kilo of mushrooms|A surprisingly big bag|🍄|375|onJ|mushrooms
A kilo of onions|No crying|🧅|99|onJ|onions
A pepper|Any colour|🫑|67|onJ|pepper
A kilo of tomatoes|Fresh|🍅|299|onJ|tomatoes
Carton of orange juice|About a litre|🍊|245|onJ|orangejuice
A whole chicken|Priced by the kilo|🐔|350|onJ|rawchicken
Frozen chicken nuggets|220 to 600g|🍗|300|onJ|nuggets
Veggie burgers|Frozen, 180 to 454g|🌱|249|onJ|vegburger
Four frozen beefburgers|Buns are extra|🍔|400|onJ|beefburgers
Frozen battered fish|400 to 550g|🐟|625|onJ|batteredfish
Bag of frozen chips|900g to 1.5kg|🍟|290|onJ|frozenchips
Fish fingers|8 to 12|🐟|300|onJ|fishfingers
Bag of frozen peas|800g to 1kg|🟢|185|onJ|peas
Bag of prepared frozen veg|No peeling|🥦|144|onJ|frozenveg
Small fruit drinks|Pack of 4 to 8|🧃|235|onJ|squashbottles
Pot of fresh cut fruit|150 to 350g|🍉|250|onJ|fruitpot
Carton of apple juice|1 litre|🧃|160|onJ|applejuice
Bottle of squash|750ml to 1.5 litres|🍊|184|onJ|squash
Bottle of fruit smoothie|Innocent or not|🥤|350|onJ|smoothie
Frozen ready meal|For one, in front of the telly|🥘|200|onJ|frozenmeal
Gluten-free loaf|300 to 550g|🍞|280|onJ|glutenfreebread
A grapefruit|Wakes you up|🍊|49|onJ|grapefruit
A kilo of grapes|For fanning optional|🍇|400|onJ|grapes
A kilo of green beans|Topped and tailed by you|🫛|387|onJ|greenbeans
Jar of dried herbs|3 to 20g|🌿|120|onJ|herbs
A kilo of pork chops|Apple sauce extra|🐖|990|onJ|porkchop
Jar of honey|340 to 454g|🍯|200|onJ|honey
Tub of hot chocolate|Marshmallows are extra|☕|400|onJ|hotchocolate
Box of porridge oats|Goldilocks approved|🥣|230|onJ|porridge
Tub of ice cream|450ml to 1 litre|🍨|374|onJ|icecream
A meat pie|Just for one|🥧|225|onJ|pie
Jar of jam|340 to 454g|🍓|115|onJ|jam
A kiwi fruit|One, and it's furry|🥝|40|onJ|kiwi
Four bottles of posh lager|To go with a curry|🍺|600|onJ|premiumlager
A lemon|One|🍋|35|onJ|lemon
Big bottle of lemonade|2 litres|🍋|85|onJ|lemonade
Uncut white loaf|800g, bring a knife|🍞|155|onJ|whiteloaf
A mango|One|🥭|88|onJ|mango
Pack of sausage rolls or Scotch eggs|Picnic food, up to 400g|🥚|215|onJ|meatsnack
A melon|Honeydew or similar|🍈|187|onJ|melon
Bottle of flavoured milk|180 to 500ml|🥛|150|onJ|milkshake
Two pints of milk|Semi-skimmed|🥛|120|onJ|milk
Big bottle of still water|1.5 to 2 litres|💧|110|onJ|bigwater
Packet of mints|Strong opinions, strong mints|🌿|85|onJ|mints
Bottle of tonic water|1 litre|🫧|138|onJ|tonic
Carton of plant milk|Oat, soya or almond|🌱|180|onJ|oatmilk
Ready-to-use noodles|250 to 300g|🍜|135|onJ|noodles
Bottle of olive oil|500ml to 1 litre|🫒|624|onJ|oliveoil
One orange|For the toe of a stocking|🍊|45|onJ|orange
Ready-made mashed potato|400 to 650g|🥔|100|onJ|mash
Box of little cakes|5 or 6 of them|🧁|200|onJ|cakes
Bag of peanuts|150 to 300g|🥜|140|onJ|peanuts
Jar of peanut butter|Crunchy or wrong|🥜|220|onJ|peanutbutter
A kilo of pears|No partridge|🍐|244|onJ|pears
A pineapple|Not for pizza. Or is it?|🍍|100|onJ|pineapple
Packet of plain biscuits|200 to 300g|🍪|148|onJ|plainbiscuits
Pack of plums|Or a kilo of them|🍑|299|onJ|plums
Multipack of crisps|Everyone fights over one flavour|🥔|185|onJ|crispsmultipack
A kilo of baking potatoes|Three or four|🥔|85|onJ|bakingpotato
A kilo of potatoes|The ordinary sort|🥔|90|onJ|potatoes
A kilo of new potatoes|Jersey, if lucky|🥔|147|onJ|newpotatoes
Can of ready-mixed cocktail|250 to 330ml|🍹|225|onJ|alcopop
Big bag of posh crisps|The kind you put in a bowl|🥔|250|onJ|poshcrisps
Bag of salad|75 to 250g|🥗|117|onJ|saladbag
Pulled pork|Ready cooked|🐖|550|onJ|pulledpork
Tin of chickpeas|Or other beans, about 400g|🫘|65|onJ|chickpeas
A quiche|340 to 450g|🥧|250|onJ|quiche
Bottle of red wine|75cl|🍷|850|onJ|redwine
Microwave rice|One pouch|🍚|100|onJ|microrice
Bottle of rosé|75cl|🌸|699|onJ|rosewine
A kilo of pork sausages|About sixteen|🌭|623|onJ|sausages
Four pints of whole milk|The big blue one|🥛|180|onJ|bigmilk
Six bread rolls|White or brown|🍞|119|onJ|breadrolls
A pack of satsumas|Clementines will do|🍊|248|onJ|satsumas
Smoked salmon|100 to 200g|🐟|479|onJ|smokedsalmon
Bottle of sparkling wine|75cl|🥂|875|onJ|prosecco
Bottle of ale|500ml|🍺|227|onJ|alebottle
Spray cooking oil|190 to 220ml|💨|195|onJ|sprayoil
Tub of spreadable butter|Straight from the fridge|🧈|425|onJ|spreadablebutter
Four cans of stout|Creamy top included|🍺|575|onJ|stout
A kilo of sugar|Granulated|🍚|109|onJ|sugar
Bag of sunflower seeds|Or pumpkin, 100 to 300g|🌻|140|onJ|seeds
A kilo of sweet potatoes|Not actually potatoes|🍠|119|onJ|sweetpotato
Enormous box of tea bags|210 to 240|🫖|509|onJ|teabags
Box of tea bags|80, any make|🍵|300|onJ|tea80
Vegetable crisps|Beetroot and friends|🥕|225|onJ|vegcrisps
Jar of pickle|280 to 520g|🥒|220|onJ|pickle
Bag of stir-fry veg|Add a wok|🥬|180|onJ|stirfry
Sliced white loaf|750g, big brand|🍞|139|onJ|slicedwhite
Bottle of European white wine|75cl|🥂|750|onJ|europeanwine
Bottle of New World white|From rather further away|🥂|825|onJ|newworldwine
A whole sponge cake|From the shelf, not the freezer|🍰|375|onJ|spongecake
Sliced wholemeal loaf|Big brand|🍞|135|onJ|brownloaf
Pack of tortilla wraps|6 to 8|🌯|145|onJ|wraps
One pot of yoghurt|Eaten standing at the fridge|🥛|90|onJ|yoghurt
Pack of little yoghurts|4 to 6 small pots|🍓|150|onJ|yoghurts
Frozen Yorkshire puddings|Any make|🥧|234|onJ|frozenyorkies
Gluten-free cereal|The healthy shelf|🥣|245|onJ|glutenfreecereal
# All over the high street
Ream of printer paper|500 sheets of A4|📄|799|onN|printerpaper
Roll of kitchen foil|For the turkey|🌯|200|onN|foil
Hay fever tablets|One packet|🤧|615|onN|hayfever
Baby's sleepsuit|Long sleeves, tricky poppers|👶|433|onN|sleepsuit
Packet of baby wipes|50 to 85|👶|100|onN|babywipes
A ballpoint pen|Lost by Tuesday|🖊️|50|onN|biro
Body lotion|200 to 400ml|🧴|630|onN|bodylotion
Picture book|For the under-fives|📚|799|onN|picturebook
Little bottle of mixer|In a pub|🫧|195|onN|pubtonic
Bottle of water in a pub|Still or sparkling|💧|260|onN|pubwater
A burger in a bun|To eat in or take away|🍔|530|onN|burger
Car headlight bulb|12 volts|💡|409|onN|carbulb
Two hours in a car park|Town centre|🅿️|290|onN|parking
One pouch of cat food|Refused by the cat|🐈|42|onN|catfood
A Chinese takeaway|One main course|🥡|760|onN|chinesetakeaway
A pint of cider|In a pub|🍎|510|onN|pubcider
Cinema popcorn|Medium|🍿|699|onN|popcorn
A roll of sticky tape|You will lose the end|📎|190|onN|sellotape
Box of hot lemon cold remedy|Sachets|🤒|669|onN|coldremedy
Hair conditioner|One bottle|🧴|400|onN|conditioner
One carnation|A single stem|🌸|50|onN|carnation
One photo print|From the machine in the shop|🖼️|75|onN|photoprint
One dinner plate|Not for throwing|🍽️|399|onN|plate
Dishwasher tablets|Pack of 16 to 45|🧼|760|onN|dishwashertabs
Pack of nappies|20 to 60|👶|600|onN|nappies
Tin of dog food|Wolfed down|🐶|125|onN|dogfood
Bag of dog treats|For a good dog|🦴|150|onN|dogtreats
A pint of bitter|In a pub|🍺|430|onN|draughtbitter
Four AA batteries|The real Christmas essential|🔋|499|onN|batteries
A pair of fashion earrings|Sparkly|✨|699|onN|fashionearrings
Fabric conditioner|500ml to 1.5 litres|🧺|260|onN|fabricconditioner
Fruity soft drink in a pub|275ml or so, for the driver|🍹|320|onN|pubjuice
A single gin|In a pub, tonic is extra|🍸|454|onN|pubgin
Girl's leggings|Ages 5 to 13|👖|480|onN|girlsleggings
Girl's school skirt|Ages 5 to 13|👗|700|onN|girlsskirt
One golf ball|Now in the pond|⛳|79|onN|golfball
A greetings card|A fiver inside is extra|💌|200|onN|greetingscard
Tub of hair gel|150 to 200ml|💇|500|onN|hairgel
A takeaway hot drink|Coffee, usually|☕|320|onN|takeawaycoffee
Kitchen cleaner|Cream or spray|🧽|160|onN|spraycleaner
Indigestion tablets|For about 4pm on Christmas Day|😮‍💨|355|onN|indigestion
Kitchen roll|Pack of 2 to 4|🧻|275|onN|kitchenroll
A ball of wool|Double knitting, 100g|🧶|250|onN|wool
A pint of lager|In a pub|🍺|480|onN|lagerpint
A draught cola in a pub|Or lemonade|🥤|300|onN|pubcola
A light bulb|How many people to change it is up to you|💡|360|onN|lightbulb
A lip gloss|One tube|💄|700|onN|lipgloss
A liqueur in a pub|One small glass|🥃|415|onN|publiqueur
Liquid hand soap|Sing Happy Birthday twice|🧼|165|onN|handsoap
A pair of men's socks|The classic present|🧦|200|onN|menssocks
A toy car|Pocket sized|🏎️|240|onN|toycar
Face moisturiser|50 to 150ml|🧴|568|onN|facecream
Bottle of mouthwash|Minty|🦷|390|onN|mouthwash
A muffin in a cafe|Breakfast, legally|🧁|302|onN|muffin
Multivitamins|From 1 January|💊|499|onN|vitamins
A bottle of nail varnish|6 to 14ml|💅|449|onN|nailvarnish
Packet of painkillers|For the 26th|💊|217|onN|painkillers
A two-inch paintbrush|For the skirting boards|🖌️|409|onN|paintbrush
A collar for a dog or cat|Bell optional|🐕|600|onN|petcollar
A glass tumbler|One|🥛|175|onN|tumbler
Plant food|Tomatoes love it|🌱|499|onN|plantfood
A box of plasters|20 to 40|🩹|200|onN|plasters
A plastic food box|The lid is somewhere|🥡|349|onN|tupperware
A bag of crisps in a pub|Torn open for the table|🥔|150|onN|pubcrisps
A bag of compost|Heavier than it looks|🌱|700|onN|compost
A pint of premium lager|In a pub|🍻|600|onN|premiumpint
A reusable cup or bottle|For virtue|🥤|750|onN|travelmug
One blank CD|For a mixtape|💿|50|onN|blankcd
A pudding in a restaurant|Four spoons, please|🍨|795|onN|pudding
A coffee in a restaurant|After the pudding|☕|350|onN|cafecoffee
A roll of wrapping paper|Always one foot short|🎁|275|onN|wrappingpaper
Kitchen scissors|Last seen in the drawer|✂️|300|onN|scissors
A screwdriver|Never the right one|🪛|350|onN|screwdriver
A secondary school lunch|Pizza again|🍕|290|onN|canteen
A bottle of shampoo|250 to 400ml|🧴|499|onN|shampoo
A swim at the pool|One grown-up|🏊|655|onN|swimming
A hot pasty or sausage roll|From the baker's|🥧|199|onN|pasty
A shop sandwich|Triangles, chilled|🥪|430|onN|sandwich
A can of pop to take away|From the sandwich shop|🥤|215|onN|canpop
A big box of tissues|For the film at four o'clock|🤧|130|onN|tissues
A pack of toilet rolls|Treasure in 2020|🧻|225|onN|toiletroll
A toothbrush|The ordinary kind|🪥|155|onN|toothbrush
A tube of toothpaste|Squeezed from the middle|🦷|233|onN|toothpaste
A single vodka|In a pub, mixer is extra|🍸|465|onN|pubvodka
Washing liquid|800ml to 1.5 litres|🧺|650|onN|washingliquid
Washing-up liquid|Any make|🫧|100|onN|washingup
A single whisky|In a pub|🥃|430|onN|pubwhisky
A bag of bird seed|For the robin|🐦|299|onN|birdseed
A glass of wine in a pub|175 to 250ml|🍷|595|onN|winebar
A pair of women's tights|Laddered by lunch|🧦|300|onN|tights
Women's vest top|Strappy|👚|600|onN|vesttop
Women's plain T-shirt|Basic, in a good way|👕|599|onN|plaintshirt
A pair of women's socks|Fluffy if possible|🧦|160|onN|womenssocks
A packet of wood screws|You need nine. There are eight|🔩|238|onN|screws
# Tools
A garden trowel|Lost by April|🌷|499|ts|trowel
A flexi tub|For weeds, toys or washing the dog|🪣|748|ts|trug
A tape measure|Five metres. Snaps back|📏|699|ts|tape
A pocket spirit level|For shelves on the go|🫧|499|ts|pocketlevel
# Musical instruments
A school recorder|Every parent's favourite sound|🎵|449|no|recorder
A pair of drumsticks|Not the chicken kind|🥢|599|no|drumsticks
A cowbell|You can always have more|🐄|499|no|cowbell
A triangle|Ting|🔺|299|no|triangle
A tambourine|For the one who can't play anything|🎪|649|no|tambourine
# Plants
A begonia|One pot|🌺|499|wg|begonia
A cyclamen|Drinks from the bottom, faints at once|🌷|699|wg|cyclamen
A dahlia|Goes to bed for the winter|🌼|599|wg|dahlia
A pot of pinks|Little carnations that smell of cloves|🌸|639|wg|pinks
A teasel|Goldfinches love them. Jumpers don't|🌿|299|wg|teasel
A holly bush|Decks its own halls|🎄|699|wg|hollybush
A lavender plant|Bees at one end, sleep at the other|💜|799|wg|lavender
An African daisy|Shuts at tea time|🌼|799|wg|osteo
A pot of pansies|Tiny grumpy faces|😠|699|wg|pansy
A geranium|One plant for one windowsill|🌺|699|wg|geranium
A phlox|Impossible to spell, easy to grow|🌸|629|wg|phlox
A rose bush|Bare roots now, thorns forever|🌹|799|wg|rosebush
A fuchsia|Little dancing ladies|🩰|489|wg|fuchsia
A primrose|One pot of early spring|🌼|489|wg|primrose
A viola|Smaller than a pansy and twice as tough|💜|489|wg|viola
A cowslip|Nothing to do with your bathroom floor|🌼|299|wg|cowslip
A pot of chives|An onion with a good haircut|🌱|219|wg|chives
A pot of mint|Will own your garden by June|🌿|559|wg|mint
A pot of sage|Half of a stuffing|🌿|279|wg|sageherb
A pot of thyme|Everybody needs more of it|⏳|559|wg|thyme
A pot of oregano|Smells of pizza|🍕|559|wg|oregano
A rhubarb plant|Custard not included|🌱|499|wg|rhubarb
# Fruit
Three passion fruit|Wrinkly means ready|🟣|160|wx|passionfruit
A pomegranate|Extra large. Wear black|🔴|325|wx|pomegranate
Four figs|A small tray|🟣|245|wx|figs
Three persimmons|Look like tomatoes, taste like honey|🟠|185|wx|persimmon
A box of lychees|Eyeballs, but lovely|⚪|350|wx|lychees
A dragon fruit|All that outfit for so little flavour|🐉|400|wx|dragonfruit
An extra large papaya|About the size of a rugby ball|🧡|435|wx|papaya
A box of kumquats|Eat the skin, bin nothing|🍊|250|oc|kumquats
A pomelo|A grapefruit that lifts weights|🍈|300|oc|pomelo
A box of physalis|The orange one off the top of the pudding|🟠|200|oc|physalis
Four golden kiwis|Posh, ripe and less furry|🥝|340|oc|goldkiwi
Two custard apples|Taste better than they look|🍏|375|oc|cherimoya
# Cakes and bread
Mr Kipling Lemon Slices|A box of six|🍋|125|tb|lemonslices
Soreen mini malt loaves|A pack of five|🍞|175|tb|maltloaf
Mr Kipling French Fancies|Eight, and never enough pink ones|🩷|200|tb|frenchfancies
Warburtons Toastie loaf|White, thick sliced, 800g|🍞|140|tb|toastie
Mr Kipling Viennese Whirls|A box of six|🌀|125|tb|whirls
Warburtons thin bagels|A pack of six|🥯|135|tb|bagels
McVitie's Jamaica Ginger Cake|One sticky loaf|🫚|100|tb|gingercake
# Sweets
Rowntree's Fruit Gums|A 150g bag|🍬|100|tw|fruitgums
Skittles|A 136g pouch|🌈|95|tw|skittles
Swizzels sweet shop tub|650g of 1980s party bag|🍭|350|tw|sweettub
Mentos|Five tubes. Keep away from the cola|🥤|193|tw|mentos
M&M's|The big 200g pouch|🔵|400|tw|mms
Sour Patch Kids|A 120g bag that makes your face shut|😖|150|tw|sourpatch
Fox's Glacier Fruits|200g of handbag sweets|🧊|125|tw|glacier
Smarties|A 105g bag|🌈|175|tw|smarties
# Games, gadgets and toys
A bag of play sand|15kg, half of it bound for the carpet|🏖️|550|agO|playsand
# Dressing up
A toy sword and scabbard|Plastic, thank goodness|⚔️|699|su|sword
A trilby|Tilt to taste|🎩|599|su|trilby
A red clown nose|Fits anyone. Frightens some|🔴|199|su|clownnose
# Fish
A guppy|One small fish with a big tail|🐟|295|wq|stpackguppy
A golden gourami|One pet fish, not a curry|🐠|295|wq|goldgourami
`;

/** everything else, guessed in whole pounds */
export const THINGS_LIST = `
# Well-known names
Large Christmas pudding|800g, Waitrose, matured for a year|🍮|1400|din|xmaspud
Whole duck|About 2kg, Lidl Deluxe|🦆|899|din|duck
Christmas dinner in a box|For four, from Sainsbury's|🍗|5000|din|dinnerbox
Free-range bronze turkey|About 4 to 5kg, Tesco Finest|🦃|3500|din|turkey
Christmas pudding dog biscuits|A gift set for a very good dog|🐶|1099|jl|dogbiscuits
Dog shampoo|By Jo Malone, no less|🐩|1800|jl|dogshampoo
Matching dog Christmas jumper|Dog only. Yours is extra|🐕|4500|jl|dogjumper
Harry Potter scarf kit|Self-striping yarn, you do the knitting|🧣|1500|jl|scarfkit
Ocean paint by numbers|From the Natural History Museum|🎨|2000|jl|paints
Slippers|John Lewis's own|🥿|1600|jl|slippers
Slipper making kit|By Sheepers|🧦|5000|jl|slipperkit
Pyjamas|John Lewis's own|😴|5500|jl|pyjamas
Red Christmas jumper|John Lewis's own|🎅|6900|jl|redjumper
Steel drinks bottle|By Owala|🥤|3200|jl|bottle
Angela Hartnett panettone|The classic one|🍞|2500|jl|panettone
Pasta hamper|From Lina Stores|🍝|8000|jl|pasta
Designer butter dish|Bone china with eyes, Anya Hindmarch|🧈|12500|jl|butterdish
Moka coffee pot|Bialetti, dressed by Dolce & Gabbana|☕|8500|jl|moka
Glass cafetiere|From The Conran Shop|☕|7500|jl|cafetiere
Espresso machine|By De'Longhi|☕|19999|jl|espresso
Smart coffee machine|By Sage, the serious one|☕|119900|jl|sage
Stand mixer|KitchenAid Artisan Plus|🎂|69900|jl|mixer
Sewing machine|John Lewis 110|🧵|14500|jl|sewing
Backgammon set|Après-ski edition, by MaisonGames|🎲|20000|jl|backgammon
Patchwork quilt|Cotton and linen, John Lewis|🛏️|20000|jl|quilt
Travertine table lamp|John Lewis's own|💡|20000|jl|lamp
Scented candle|270g, by Cire Trudon|🕯️|9500|jl|candle
Steel watering can|"Love Thy Plants", by Sowvital|🪴|8500|jl|wateringcan
Suede jacket|By KIN|🧥|29900|jl|suede
Belstaff shirt|Corduroy|👔|22500|jl|shirt
Silk scarf|Hermès, second-hand|🧣|29900|jl|silkscarf
Christmas party heels|John Lewis with Rixo|👠|19500|jl|heels
Paddington doll's house|By Le Toy Van|🏠|29995|jl|dollhouse
Gruffalo scooter|Folding, with light-up wheels|🛴|11695|jl|scooter
Rainbow wings|For flying round the living room|🌈|2800|jl|wings
LEGO Star Wars set|From the gift guide|🧱|8999|jl|lego
Record player|Crosley, groovy floral|🎶|8999|jl|recordplayer
Retro phone handset|Plugs into your mobile, Native Union|☎️|3499|jl|retrophone
Bluetooth headphones|By Nothing|🎧|14900|jl|headphones
Open earbuds|Bose Ultra Open|🎧|29995|jl|earbuds
Smart glasses|Oakley Meta Vanguard|🕶️|49900|jl|smartglasses
Running watch|Garmin Forerunner 570|⌚|45999|jl|watch
Smart ring|Oura Ring 5, the cheapest one|💍|39900|jl|ring
Dyson Airwrap|The ID model, in plum and copper|💨|47900|jl|airwrap
Smart yoga mat|YogiFi, third generation|🧘|24999|jl|yogamat
Fitness mirror|Magic AI|🪞|104900|jl|mirror
Padel racket|By Bullpadel|🎾|17500|jl|padel
Running shoes|Brooks Glycerin|👟|16500|jl|runners
Men's aftershave|Creed Iris Debonaire|🧴|31000|jl|aftershave
Bubble pop keyboard|By Clickeez|⌨️|2999|toy|keyboard
Growing, roaring toy tiger|furReal's Gabby|🐯|8999|toy|toytiger
Badge maker|By Giftie|📛|3499|toy|badges
Hot Wheels T-Rex Garage|The ultimate one|🦖|12999|toy|trexgarage
Singing KPop Demon Hunters doll|From Mattel|🎤|3499|toy|kpopdoll
LEGO Pirate Ship|Creator 3 in 1|🏴‍☠️|8999|toy|legoship
PAW Patrol Megasaurus|The dinosaur truck|🐾|5999|toy|trex
Pokémon Elite Trainer Box|The 30th birthday one|⚡|4999|toy|pokemon
Hatching megalodon|By Primal Hatch|🦈|5499|toy|shark
Squidgy NeeDoh Niceberg|By Bigjigs|🧊|1399|toy|niceberg
Monopoly Junior|The 2-in-1 game|🎩|1600|arM|monopoly
Harry Potter Monopoly|Mayfair, but with broomsticks|⚡|3800|arM|hpmonopoly
Pokémon Monopoly|By Hasbro|🎲|2500|arM|pokemonmonopoly
Dualit kettle|The Architect, stainless steel|🫖|10000|arK|dualit
Tefal kettle|The Sense, navy blue|🫖|4500|arK|tefal
Copper pyramid kettle|By Cookworks|🔺|3500|arK|copperkettle
Camping kettle|2 litres, and it whistles|🏕️|1600|arK|campkettle
Folding bistro set|Metal, for two|🪑|14999|arP|bistro
Rattan garden set|Four pieces, by Artemis Home|🪑|46999|arP|rattan
Corner sofa for the garden|Seats eight, glass table|🛋️|54999|arP|gardensofa
Little summerhouse|6ft by 4ft, by Forest|🛖|56000|arS|shed1
Summerhouse|7ft by 7ft, by Mercia|🏡|87000|arS|shed2
Corner summerhouse with a shed|7ft by 7ft, by Mercia|🏡|140000|arS|shed3
Samsung OLED telly|55 inches|📺|99900|arT|samsungtv
LG OLED telly|55 inches, the C6|📺|129999|arT|lgtv
Pizza oven|Ooni Koda 12, gas|🍕|29900|oon|pizzaoven
Big pizza oven|Ooni Koda 16, gas|🍕|49900|oon|bigpizza
AirPods Pro|Third generation|🎧|21900|app|airpods
iPad|11 inches, the ordinary one|📱|42900|app|ipad
iPad Air|11 inches, 2026|📱|74900|app|ipadair
MacBook Air|13 inches|💻|129900|app|macbook
Four AirTags|For keys, bags and the cat|🔑|9900|app|keys
Harry Potter Studio Tour|Two adults and two children|🪄|18800|pot|hptour
# Everyday shopping
A kilo of roasting beef|For Sunday|🥩|1700|onJ|beefjoint
Bottle of champagne|The real thing, 75cl|🍾|4300|onJ|champagne
Bottle of brandy|70cl|🥃|2050|onJ|brandy
Bottle of port or sherry|70 to 75cl|🍷|1326|onJ|port
A kilo of salmon fillets|Fresh|🐟|1819|onJ|salmon
A kilo of white fish|Cod, haddock or friends|🐟|2479|onJ|cod
A kilo of frozen prawns|Christmas cocktail sorted|🦐|1840|onJ|prawns
Bottle of gin|70cl|🍸|1825|onJ|gin
A kilo of regional cheese|Red Leicester and that crowd|🧀|1136|onJ|hardcheese
A kilo of lamb chops|Mint sauce extra|🍖|1917|onJ|lambchops
A kilo of lean beef mince|A week of bolognese|🥩|1050|onJ|mince
A kilo of rump steak|Four good ones|🥩|2195|onJ|rumpsteak
Case of lager|10 to 24 cans|🍺|1325|onJ|lagercase
Case of lager bottles|10 to 24 small ones|🍻|1500|onJ|lagerbottles
A kilo of Parmesan|Real, and heavy|🧀|2486|onJ|parmesan
Tub of protein powder|900g to 2kg|💪|3000|onJ|proteinpowder
Bottle of white rum|70cl|🏴‍☠️|1850|onJ|rum
A kilo of soft cheese|Brie, Camembert and company|🧀|1327|onJ|brie
A kilo of strawberries|Two or three punnets|🍓|1013|onJ|strawberries
A kilo of raspberries|A small fortune in punnets|🍓|1433|onJ|raspberries
A kilo of blueberries|Several punnets|🫐|1267|onJ|blueberries
Bottle of vodka|70cl|🍸|1750|onJ|vodka
Bottle of whisky|70cl|🥃|1825|onJ|whisky
Tub of baby formula|400 to 900g|🍼|1280|onJ|babyformula
# All over the high street
Action camera|For filming yourself falling over|📹|36400|onN|actioncam
Grown-up's bike|An ordinary pedal one|🚲|33500|onN|bike
Air fryer|The one everybody goes on about|🍟|10000|onN|airfryer
Dog's yearly jab|At the vet's|💉|7500|onN|dogjab
Upholstered armchair|Good for one person or two cats|🪑|64200|onN|armchair
A basic manicure|At a salon|💅|2500|onN|manicure
Having a will written|A simple one, for one person|📜|36000|onN|will
A big bath towel|Fluffy|🛁|1499|onN|bathtowel
A bed|For grown-ups|🛏️|49900|onN|bed
Beginner's guitar|Acoustic, neighbours permitting|🎸|12900|onN|guitar
Black printer ink|One cartridge, somehow this much|🖨️|2799|onN|ink
New hardback novel|A bestseller|📕|1750|onN|hardback
Paperback novel|From the bestseller table|📗|999|onN|paperback
Hardback cookbook or memoir|A non-fiction bestseller|👩‍🍳|1900|onN|cookbook
A bookcase|Books not included|📚|27500|onN|bookcase
Bottle of wine in a restaurant|The house red, or near enough|🍷|2695|onN|pubwine
A board game|Batteries never included|🎲|2099|onN|boardgame
Boy's jumper|Grown out of by Easter|🧥|1000|onN|boysjumper
Boy's shoes|Scuffed in a day|👞|2639|onN|boysshoes
Boy's T-shirt|Ages 3 to 13|👕|1300|onN|boystshirt
An MOT|Fingers crossed|🔧|5000|onN|mot
An hour of a garage's time|A local garage, labour only|🔩|8325|onN|garagehour
Child's car seat|Biscuit crumbs come later|🚗|17999|onN|childseat
A car service|At a local garage|🛠️|22900|onN|carservice
One new car tyre|Fitted|🛞|8924|onN|tyre
A car wash|By hand or by robot|🧽|800|onN|carwash
Carbon fibre fishing rod|Fish not included|🎣|7499|onN|fishingrod
A card game|Shuffle well|🃏|800|onN|cardgame
An hour of a carpenter|Daytime rate|🪚|2650|onN|carpenter
A square metre of carpet|Man-made|🟫|2612|onN|carpet
A square metre of wool carpet|The posh one|🐑|3999|onN|woolcarpet
A chart CD|Yes, they still make them|💿|1299|onN|cd
Pack of wall tiles|Ceramic|🧱|1600|onN|tiles
Chest of drawers|One sock drawer minimum|🗄️|34900|onN|chestdrawers
A baby doll|May cry at 3am|👶|1224|onN|babydoll
A plastic doll|Barbie or a rival|🎀|1000|onN|plasticdoll
A teddy bear|Or another soft friend|🧸|1000|onN|teddy
Child's trainers|They make you run faster|👟|2800|onN|kidstrainers
Child's bicycle|No gears|🚲|13000|onN|kidsbike
A sit-and-ride toy|For the under-fives|🚜|4249|onN|rideon
A climbing wall session|Chalk provided|🧗|1475|onN|climbing
A coffee table|Watch your shins|☕|27950|onN|coffeetable
A Nintendo game|From the top 20|🎮|4299|onN|nintendogame
An Xbox or PlayStation game|From the top 20|🕹️|5999|onN|playstationgame
A game controller|Or another gaming gadget|🎮|6497|onN|gamepad
A construction toy|Painful underfoot|🧱|1799|onN|legokit
Grown-up's craft kit|Knitting, painting or similar|🧶|1650|onN|craftkit
Child's craft kit|Glitter, sorry|✂️|1050|onN|kidscraft
Ready-made curtains|One pair|🪟|4397|onN|curtains
A cushion|Karate chop optional|🛋️|1200|onN|cushion
A bike helmet|Ages 12 and up|⛑️|3000|onN|bikehelmet
Daily contact lenses|One pack|👁️|3600|onN|contactlenses
A dash cam|For the insurance|📷|9999|onN|dashcam
A day of a decorator|Paint and tea extra|🖌️|15000|onN|decorator
Diamond solitaire ring|Going down on one knee is free|💍|135000|onN|diamondring
A digital radio|Radio 4 is pre-installed in spirit|📻|5788|onN|dabradio
Dining table and chairs|Somewhere to put the sprouts|🍽️|82500|onN|diningset
A dishwasher|12 to 15 places|🍽️|39900|onN|dishwasher
A night in kennels|One dog|🐕|2725|onN|kennels
An hour of a cleaner|At home|🧹|1862|onN|cleaner
A door handle|Enough for one door|🚪|1379|onN|doorhandle
Baby's dress|Up to 2 years|👗|1100|onN|babydress
A driving lesson|One hour|🚦|4000|onN|drivinglesson
Dry cleaning a suit|Gravy happens|👔|1795|onN|drycleaning
A duvet cover|Getting it on is your problem|🛏️|1800|onN|duvetcover
A double duvet|10 to 13.5 tog|🛌|2300|onN|duvet
A Blu-ray player|For the box sets|📀|11900|onN|blurayplayer
An electric bike|For hills|🚲|119500|onN|ebike
An electric cooker|Four rings and an oven|🍳|39900|onN|cooker
An electric heater|For the cold room|🔥|3999|onN|heater
An iron|For the brave|👕|3999|onN|iron
An electric kettle|About 1.5 litres|🫖|3000|onN|kettle
An electric razor|Dad, probably|🪒|4000|onN|shaver
An electric toothbrush|Brrrr|🪥|5500|onN|electricbrush
An hour of an electrician|Daytime rate|⚡|4200|onN|electrician
Electronic learning toy|It talks. A lot|🔤|1724|onN|learningtoy
An exercise class|Up to an hour|🤸|877|onN|exerciseclass
An exercise mat|At least 170cm long|🧘|1499|onN|exercisemat
A new exhaust|Fitted while you wait|💨|22015|onN|exhaust
A roller blind|120 to 180cm|🪟|2400|onN|blind
Fish and chips|From the chippy|🐟|1198|onN|fishandchips
A fitted sheet|Impossible to fold|🛏️|975|onN|fittedsheet
A rug|Pulls the room together|🟫|6384|onN|rug
A football|Size 5|⚽|1800|onN|football
A fridge freezer|Leftover turkey headquarters|🧊|39900|onN|fridge
A frying pan|24 to 30cm|🍳|1500|onN|fryingpan
A gas cooker|Blue flames|🔥|37900|onN|gascooker
A gas fire|For the front room|🔥|56500|onN|gasfire
A man's watch|With hands, not apps|⌚|23960|onN|menswatch
Girl's school shoes|Shiny, briefly|👞|2299|onN|girlsshoes
Girl's jacket|Gloves lost separately|🧥|2200|onN|girlsjacket
A pair of hand weights|Good intentions|🏋️|1800|onN|dumbbells
A hat|For a grown-up|🎩|1000|onN|hat
A pair of headphones|Whatever sort|🎧|2799|onN|earphones
A high chair|Spaghetti magnet|👶|5000|onN|highchair
Carpet cleaner hire|One day|🧼|2799|onN|carpetcleaner
A home office desk|Biscuits in the top drawer|🖥️|11700|onN|deskhome
Moving house|One van and its crew|📦|64000|onN|removals
An hour of a solicitor|Letters cost extra|⚖️|34200|onN|solicitor
A house plant|Water it|🪴|800|onN|houseplant
An Indian takeaway|One main course|🍛|1016|onN|indiantakeaway
Baby's jumper|Up to 2 years|🧶|800|onN|infantjumper
Baby's trousers|Up to 2 years|👶|800|onN|infanttrousers
A jigsaw|100 pieces, one missing|🧩|1024|onN|jigsaw
A takeaway kebab|Seems a good idea at the time|🥙|820|onN|kebab
A kitchen base unit|One cupboard, 80cm to 1m|🚪|14439|onN|kitchenunit
A handbag|From the high street|👜|2499|onN|handbag
A woman's scarf|It is December|🧣|1200|onN|womansscarf
A folding umbrella|Good for one gust|☂️|900|onN|umbrella
A leather sofa|Two-seater, squeaks|🛋️|169900|onN|leathersofa
A smart light bulb|Has its own app|💡|900|onN|smartbulb
Liquid foundation|30 to 35ml|💄|1099|onN|foundation
A week's stable for a horse|Horse not included|🐴|12000|onN|livery
A wheeled suitcase|60 to 70cm|🧳|4850|onN|suitcase
A man's haircut|Weekend plans discussed|💈|1800|onN|haircutman
A mascara|One tube|👁️|1000|onN|mascara
A single mattress|3ft wide|🛏️|44900|onN|mattress
A sheet of MDF|The romance of DIY|🪵|2600|onN|mdf
Men's branded sweatshirt|A sporty one|👕|4500|onN|sportsweatshirt
Men's casual trousers|Chinos, say|👖|2600|onN|menschinos
Hiring a wedding suit|You must give it back|🤵|12945|onN|suithire
A pair of football boots|Studs on|⚽|6500|onN|footballboots
Men's smart shirt|Ironing required|👔|1999|onN|formalshirt
Men's sweatshirt|For the sofa|👕|2500|onN|menssweat
Men's knitted jumper|Gran will approve|🧶|2400|onN|mensknit
Men's casual shoes|Not trainers, not smart|👞|5350|onN|mensshoes
A pair of pool sliders|Socks optional, sadly|🩴|2299|onN|sliders
Men's T-shirt|Short sleeves|👕|1000|onN|menstshirt
A tie|Dad's twelfth|👔|999|onN|mentie
Men's joggers|Jogging unlikely|👖|3400|onN|joggers
Men's branded trainers|A sporty pair|👟|5500|onN|menstrainers
Men's walking boots|Muddy within minutes|🥾|9499|onN|walkingboots
Men's long winter coat|Knee length or so|🧥|6800|onN|menslongcoat
Men's thermal top|A layer for the hills|🥶|2500|onN|baselayer
A men's belt|One hole further this week|👖|1999|onN|belt
Men's polo shirt|Collar up or down|👕|1998|onN|poloshirt
Men's casual shirt|Checked, for a barbecue|👔|2299|onN|casualshirt
Men's blazer|One smart jacket|🧥|8000|onN|blazer
Men's casual coat|For the dog walk|🧥|4500|onN|mensjacket
Men's jeans|Blue, usually|👖|2800|onN|mensjeans
An official football shirt|Name on the back extra|⚽|8499|onN|footballshirt
Men's smart shoes|Polish them|👞|4900|onN|smartshoes
A two-mile minicab ride|Chat included|🚕|850|onN|taxi
A phone case|Or another phone accessory|📱|1500|onN|phonecase
A month of self storage|Out of sight|📦|12727|onN|storage
A fashion necklace|About 18 inches|📿|1000|onN|necklace
A visit to a chiropractor|Click|🦴|6800|onN|chiropractor
A physiotherapy session|Do your exercises|🦵|6000|onN|physio
Engine oil|About a litre|🛢️|1699|onN|engineoil
A tin of paint|Gloss or emulsion|🎨|2299|onN|paint
Getting a computer fixed|Have you tried turning it off?|💻|5000|onN|pcrepair
A bottle of perfume|His or hers|🌹|3600|onN|perfume
A dog's haircut|Looking gorgeous|✂️|5500|onN|doggroom
A home phone|Not a mobile|☎️|3300|onN|homephone
A photo frame|Smile|🖼️|995|onN|photoframe
A takeaway pizza|Fold and eat|🍕|1030|onN|pizzatakeaway
An hour of a plumber|Daytime. Christmas Day is more|🔧|5500|onN|plumber
A pocket music player|Like it's 2006|🎵|2995|onN|mp3
A portable speaker|Louder than you think|🔊|9900|onN|speaker
A potted shrub|From a garden centre|🌿|899|onN|shrub
A hammer drill|Sunday morning's favourite sound|🛠️|4299|onN|drill
A film on DVD|Popcorn separate|📀|1099|onN|dvdfilm
A toddler's activity toy|Shape sorters and the like|🔺|1000|onN|shapesorter
A computer printer|Paper jam included|🖨️|8283|onN|printer
A private dental check-up|Open wide|🦷|6250|onN|dentist
A year at a private gym|Used in January|🏋️|46990|onN|gym
A hot meal in a pub|Gravy, usually|🍽️|1374|onN|pubmeal
A pushchair|Off-road wheels, for Tesco|👶|15000|onN|pushchair
Razor blades|One pack of cartridges|🪒|1210|onN|razorblades
A restaurant main course|Knife, fork and all|🍽️|1735|onN|restaurantmain
An SD memory card|Holiday snaps from 2019|💾|2999|onN|sdcard
A day's car hire|The smallest one|🚗|5952|onN|carhire
A day's van hire|Everybody suddenly needs a favour|🚐|7764|onN|vanhire
A fabric sofa|Forty winks included|🛋️|109200|onN|sofa
A shower head|Sing louder|🚿|1499|onN|showerhead
A hamster, gerbil or rabbit|One small furry flatmate|🐹|1600|onN|hamster
A small saucepan|14 to 18cm|🍲|850|onN|saucepan
A big sack of smokeless coal|50 kilos|🪨|3800|onN|coal
A soft play session|Find your child eventually|🤸|895|onN|softplay
A 9 carat gold ring|Plain, no stones|💍|55000|onN|goldring
A soundbar|So you can hear what they mumble|🔊|27300|onN|soundbar
A pair of glasses|Frames and lenses|👓|8500|onN|glasses
A tennis or squash racket|New balls extra|🎾|2999|onN|tennisracket
Stainless steel cutlery set|The teaspoons vanish first|🍴|1600|onN|cutleryset
Sterling silver earrings|One pair|✨|2799|onN|silverearrings
A bottle of sun cream|For next July|🧴|850|onN|suncream
A table lamp|Switch behind the sofa|💡|3350|onN|tablelamp
Chicken and chips|To take away|🍗|800|onN|chickenandchips
A smaller telly|39 inches or less|📺|16999|onN|smalltv
A bigger telly|40 inches or more|📺|44900|onN|bigtv
A game of ten-pin bowling|Bumpers up|🎳|830|onN|bowling
A front stalls theatre ticket|Evening, one seat|🎭|3100|onN|theatre
A USB stick|What is on it? Nobody knows|💾|2000|onN|usbstick
A vacuum cleaner|Scares the dog|🧹|12900|onN|vacuum
A tin of clear varnish|750ml to 1 litre|🪵|1999|onN|varnish
A virtual reality headset|Mind the lamp|🥽|39900|onN|vrheadset
A wall mirror|Who is the fairest?|🪞|4500|onN|wallmirror
One roll of wallpaper|The pattern never lines up|🌼|1499|onN|wallpaper
A washing machine|Eats one sock a week|🌀|7800|onN|washingmachine
A washing machine repair|He sucks his teeth first|🔧|7800|onN|washingrepair
A new watch battery|Fitted|⌚|1199|onN|watchbattery
A week of a nanny|Flying umbrella not included|🧑‍🍼|75000|onN|nanny
A window cleaner's visit|Three-bed semi|🪟|2000|onN|windowcleaner
A windscreen wiper|One blade|🌧️|1099|onN|wipers
Women's boots|Ankle or knee|👢|3999|onN|womensboots
Women's canvas shoes|For sunnier days|👟|1000|onN|canvasshoes
Women's cardigan|Buttons one short|🧶|2000|onN|cardigan
Women's casual jacket|Not a coat, not a cardie|🧥|3999|onN|womensjacket
Women's winter coat|Big pockets, hopefully|🧥|4800|onN|womenscoat
Women's dress|Off the peg|👗|3200|onN|womensdress
Women's smart jacket|For meetings|🧥|3950|onN|womensformaljacket
Women's cut and blow dry|At a salon|💇‍♀️|4472|onN|cutandblowdry
Women's designer jeans|A big name on the label|👖|9000|onN|brandedjeans
Women's high street jeans|The shop's own|👖|2200|onN|womensjeans
Women's sandals|Wrong time of year|👡|2900|onN|sandals
Women's waterproof jacket|Essential since records began|🌧️|6999|onN|raincoat
Women's casual skirt|With or without pockets|👗|1999|onN|casualskirt
Women's smart skirt|For the office|👗|2000|onN|workskirt
Women's sweatshirt|Borrowed permanently|👚|1999|onN|womenssweat
Women's branded trainers|A sporty pair|👟|6000|onN|womenstrainers
Women's blouse|Or a shirt|👚|1999|onN|blouse
A smarter women's dress|For a do|👗|2750|onN|partydress
Women's exercise leggings|Mostly for the sofa|👖|2800|onN|gymleggings
A box of hair dye|Read the label twice|💁‍♀️|865|onN|hairdye
Women's long leggings|Festive elastic|👖|1000|onN|womensleggings
Women's smart top|Short sleeves|👚|1600|onN|smarttop
Women's sports top|For a parkrun|👚|2000|onN|sportstop
Women's sports shorts|Ambitious in December|🩳|1999|onN|sportsshorts
# Days out
Eureka! children's museum|One adult ticket, Halifax|🧪|1695|wh|eureka
Camera Obscura, Edinburgh|One adult ticket to the World of Illusions|🌀|2495|wh|camobscura
Carrick-a-Rede rope bridge|One adult crossing. Coming back is included|🌉|1600|wh|carrick
Jorvik Viking Centre|One adult ticket, smells included|🪓|1750|wh|jorvik
Landmark Forest Park|One adult ticket, Carrbridge in the Highlands|🌲|3300|wh|landmark
Peppa Pig World|One ticket to Paultons Park, home of the pig herself|🐷|4675|wh|paultons
The Beatles Story|One adult ticket, Liverpool|🎸|2000|wh|beatles
National Space Centre|One adult ticket, Leicester|🚀|2200|wh|spacecentre
Sundown Adventureland|One ticket for the under-tens and their grown-ups|🎠|2075|wh|sundown
Crealy Adventure Park|One adult ticket, Devon|🎢|2050|wh|crealy
Spinnaker Tower|One adult ticket to the glass floor, Portsmouth|🗼|1450|wh|spinnaker
The London Eye|One adult ticket, half an hour round|🎡|2900|wh|londoneye
Thorpe Park|One ticket, screaming included|🎢|3700|wh|thorpe
Drayton Manor|One adult ticket, Staffordshire|🚂|2950|wh|drayton
Legoland Windsor|One ticket. Wear shoes you can tread on bricks in|🧱|3900|wh|legoland
Madame Tussauds Blackpool|One adult ticket. They won't blink first|🕯️|1500|wh|tussaudsb
Stockeld Park|One ticket, Yorkshire, famous for its Christmas|🎄|1782|wh|stockeld
The World of Beatrix Potter|One adult ticket, Windermere. No pies|🐇|1260|wh|beatrix
Adventure Island, Southend|One ride-all-day band|🎪|2500|wh|southend
Brighton i360|One adult flight up the pole|🛸|1850|wh|i360
Alton Towers|One ticket, queueing included|🎢|3900|wh|alton
Blackgang Chine|One ticket, Isle of Wight, dinosaurs and all|🦖|1900|wh|blackgang
Gulliver's World|One ticket, Warrington|🗺️|2550|wh|gullivers
M&D's theme park|One ticket, Motherwell|🎡|1995|wh|mandd
Blackpool Tower|One adult ticket to the top|🗼|1500|wh|blackpooltower
Lightwater Valley|One ticket, North Yorkshire|🎠|2200|wh|lightwater
Blackpool Pleasure Beach|One ticket, the Big One included|🎢|3000|wh|bpb
Chessington World of Adventures|One ticket, zoo thrown in|🐯|3200|wh|chessington
Pleasurewood Hills|One ticket, Lowestoft|🐦|1875|wh|pleasurewood
Skegness Pleasure Beach|One ride wristband. So bracing|🌊|1750|wh|skegness
Brighton Palace Pier|One adult ride wristband|🎡|2800|wh|brightonpier
Great Yarmouth Pleasure Beach|One ride wristband|🎢|2400|wh|yarmouth
The View from The Shard|The cheapest adult ticket|🏙️|2900|wh|shard
The London Dungeon|The cheapest adult ticket. Leave Granny outside|💀|2700|wh|dungeon
Shrek's Adventure, London|The cheapest adult ticket|🧅|2100|wh|shrek
Cadbury World|The cheapest adult ticket. Come hungry|🍫|2400|wh|cadburyworld
Madame Tussauds London|The cheapest adult ticket|👑|2700|wh|tussaudsl
Flamingo Land|The cheapest ticket, North Yorkshire. Pink birds included|🦩|4600|wh|flamingoland
Cornish Seal Sanctuary|One adult ticket, Gweek|🦭|1995|wh|seals
A passport|Adult, renewed online|🛂|10200|pp|passport
A child's passport|Online. The photo will be terrible for five years|📸|6650|pp|childpassport
A frequent traveller passport|54 pages for people who are never home|✈️|11600|pp|bigpassport
# Experiences
A hot air balloon flight|One seat in the basket, starting price|🎈|11900|wd|balloon
A supercar drive|A few laps in something loud, starting price|🏎️|3900|wd|supercar
A junior supercar drive|For drivers aged ten and up. Yes, really|🚗|3900|wd|juniorsuper
A spa day|Robes, bubbles and hushed voices, starting price|🧖|7950|wd|spaday
A 12 mile helicopter ride|One seat, starting price|🚁|6400|wd|helicopter
A helicopter flying lesson|Hovering is the hard bit|🚁|23500|wd|helilesson
A puppy cuddling session|One ticket, starting price. You can't keep one|🐶|2999|wd|puppies
Meet a Highland cow|One ticket, starting price. Fringe not trimmed|🐮|2800|wd|highlandcow
A falconry experience|Hold an owl, look wise, starting price|🦉|2900|wd|falconry
Meet the micro pigs|One ticket to Kew Little Pigs, starting price|🐖|1300|wd|minipigs
Meet the donkeys|One ticket, starting price|🫏|2400|wd|donkeys
Meet the pygmy goats|One ticket, starting price. Guard your sleeves|🐐|2000|wd|goats
London Zoo|One ticket, starting price|🦁|2220|wd|londonzoo
Sea Life for two|Two tickets, starting price|🐠|3400|wd|sealife
Indoor skydiving|Two goes in the wind tunnel, starting price|🌬️|2999|wd|indoorsky
A Segway ride|One ticket, starting price. Lean forward|🛴|3116|wd|segway
An escape room for two|An hour, starting price. One of you will sulk|🔐|6600|wd|escaperoom
Zip World Velocity|Face down over a Welsh quarry, starting price|🪂|12000|wd|zipworld
Quarry karting|One ticket down a Welsh slate mountain, starting price|🏁|5600|wd|karts4x4
An axe throwing session|One ticket, starting price. Bring only friends|🪓|1516|wd|axes
Clay pigeon shooting|One ticket, starting price. No pigeons were harmed|🎯|6900|wd|clays
Up at The O2|One ticket to walk over the roof, starting price|🏟️|3800|wd|o2climb
A zombie shooting day|One ticket, starting price. Aim for the head|🧟|4500|wd|zombie
A 4x4 off-road drive|Mud supplied, starting price|🚙|15000|wd|offroad
A Spitfire simulator|One go in the hot seat, starting price|🛩️|6500|wd|spitfire
A jumbo jet simulator|One go in a 747, starting price|🛫|7495|wd|sim747
A flying lesson|In a real little aeroplane, starting price|🛩️|14900|wd|flyinglesson
A paramotor flight|A parachute with a fan on your back, starting price|🪂|13100|wd|paramotor
A drive in an Aston Martin DB5|Ejector seat not included, starting price|🍸|8900|wd|db5
A big rig truck drive|Pull the horn cord, starting price|🚛|14500|wd|bigrig
A rally driving day|Sideways through a forest, starting price|🏁|26500|wd|rally
A Mercedes GT drive|A few laps, starting price|🏎️|6900|wd|mercgt
A drifting lesson|Smoke, noise and somebody else's tyres, starting price|💨|7900|wd|drifting
Drive a tank|One go, starting price. Parking is easy|🪖|12900|wd|tankdrive
A kids' quad biking session|One ticket, starting price|🛞|7900|wd|quads
A pottery class|One place at the wheel, starting price. Ghost moves optional|🏺|2900|wd|potteryclass
A perfume making class|Leave smelling of your own idea, starting price|🌸|4900|wd|perfumeclass
A day as a blacksmith|One place at the forge, starting price|🔨|15000|wd|blacksmith
Forge your own knife|One place, starting price|🔪|14800|wd|knife
A foraging walk|One ticket, starting price. Don't eat the red one|🍄|2900|wd|foraging
A wand making class|One place, starting price. The wand chooses the shopper|🪄|6240|wd|wands
A paint splatter room|One ticket, starting price. Not your kitchen|🎨|2500|wd|paintsplat
A pottery painting session|One place, starting price. It's a mug. It's always a mug|☕|2300|wd|potterypaint
A fused glass workshop|One place, starting price|🪟|1500|wd|fusedglass
An ice cream making kit|To make at home, eat at home and deny at home|🍨|2799|wd|icecreamkit
A Thames speedboat ride|One adult ticket, starting price|🚤|6495|wd|speedboat
White water rafting|One seat in the raft, starting price|🛶|4500|wd|rafting
Canyoning|Jumping off waterfalls on purpose, starting price|🏞️|4500|wd|canyoning
Canoe over an aqueduct|One seat, don't look left, starting price|🛶|5400|wd|aqueduct
A puffin spotting boat trip|One ticket round Skomer, starting price|🐧|6000|wd|skomer
A try scuba dive|One place, starting price|🤿|5000|wd|scuba
Kayaking on Loch Lomond|One place, starting price|🚣|5000|wd|kayak
A Scottish loch cruise|One ticket, starting price. Monster not guaranteed|⛴️|1850|wd|steamer
Sushi and tapas for two|Starting price|🍣|6995|wd|sushi
A cookery class|One place, starting price. Your timer is going off|👩‍🍳|7500|wd|cookery
A jazz dinner cruise|On the Thames, starting price|🎷|11900|wd|jazzcruise
A Thames lunch cruise|One ticket, starting price|🛥️|5600|wd|lunchcruise
A Thames dinner cruise|One ticket, starting price|🌃|8400|wd|dinnercruise
A fish and chip cruise in York|One ticket, starting price|🍟|1900|wd|chipcruise
Afternoon tea at Windermere|For two, starting price|🫖|5500|wd|windermere
The Peppa Pig afternoon tea bus|One ticket, starting price|🚌|6500|wd|peppabus
An Old Trafford tour|One ticket, starting price|⚽|3200|wd|oldtrafford
A bottomless brunch for two|Starting price. Afternoon plans not included|🥂|7000|wd|bottomless
An overnight spa break for two|Starting price|🛁|32900|wd|spanight
Adopt a Highland cow|A certificate and updates. The cow stays in the field|📜|2400|wd|adoptcow
# Weddings, the average bill
A wedding venue|The average across the UK|🏰|604000|br|venue
Food for a wedding reception|The average across the UK|🍽️|540600|br|wedfood
The evening wedding buffet|The average across the UK. Sausage rolls dominate|🥪|200200|br|eveningfood
A wedding marquee|Or a tipi. The average across the UK|⛺|463300|br|marquee
A wedding planner|The average fee across the UK|📋|154300|br|planner
A wedding dress|The average across the UK. Worn once, stored forever|👰|153200|br|weddress
A wedding videographer|The average across the UK|🎥|151400|br|videographer
A wedding photographer|The average across the UK|📷|148400|br|photographer
Wedding decorations|The average across the UK|🎀|140400|br|decor
Wedding flowers|The average across the UK|💐|118700|br|florist
A wedding band|The reception music, on average across the UK|🎺|106100|br|wedmusic
A pair of wedding rings|The average across the UK|💍|105700|br|rings
The groom's lot in suits|Average wedding menswear bill across the UK|🤵|85900|br|menswear
Music for the wedding ceremony|The average across the UK|🎻|84500|br|harpist
Wedding entertainment|The average across the UK. Usually a magician|🎩|84400|br|magician
Wedding cars|The average across the UK|🚘|59300|br|wedcar
A wedding toastmaster|The average fee across the UK. Very loud, very red coat|📣|51400|br|toastmaster
A wedding celebrant|The average fee across the UK|💒|50400|br|celebrant
Bridal accessories|The average across the UK|👑|44900|br|accessories
Bridal hair|The average across the UK. Holds until Tuesday|💇‍♀️|41700|br|bridalhair
Bridal make-up|The average across the UK. Waterproof, hopefully|💄|39400|br|bridalmakeup
Wedding invitations|The average stationery bill across the UK|✉️|37800|br|stationery
A wedding cake|The average across the UK|🎂|36000|br|weddingcake
# Tools
A leaf rake|For moving leaves somewhere they'll blow back from|🍂|1319|ts|rake
A log splitting maul|For logs that answer back|🪵|2249|ts|maul
A big tarpaulin|Every shed needs one|🟦|2599|ts|tarpaulin
A pair of loppers|For branches with ideas above their station|✂️|1749|ts|loppers
A wheelbarrow|Squeak not included. It'll come|🛞|5899|ts|barrow
Hedge shears|By hand, like your grandad|🌿|1549|ts|shears
A hand axe|Small, sharp and serious|🪓|1149|ts|axehand
Secateurs|For roses and the odd fingernail|🌹|1199|ts|secateurs
A digging spade|Yours is under next door's snow|🪏|1799|ts|digspade
A claw hammer|One end puts them in, the other says sorry|🔨|1099|ts|hammer
A saw horse|Doesn't need hay|🪵|2999|ts|sawhorse
Safety boots|Steel toes for stubborn doors|🥾|4499|ts|safetyboots
A toolbox|Mostly for odd screws|🧰|2579|ts|toolbox
Festoon lights|For a building site or a very good party|💡|9999|ts|festoon
A circular saw|Cordless and in a hurry|⚙️|12999|ts|circsaw
An angle grinder|Sparks fly|✨|7499|ts|grinder
A building site radio|Survives rain, dust and Magic FM|📻|18999|ts|sitesradio
A big mitre saw|For joiners and people who've watched one video|🪚|74999|ts|mitre
A cordless lawnmower|For exactly one sunny Saturday|🌱|15999|ts|mower
A cordless strimmer|Terror of the dandelions|🌾|11999|ts|strimmer
A stepladder|Six treads towards the loft|🪜|7599|ts|ladder
A set of screwdrivers|All of them except the one you need|🪛|1599|ts|screwset
# Musical instruments
A trumpet|For beginners and their former friends|🎺|14999|no|trumpet
A cornet|The brass band kind, no flake|🎺|18999|no|cornet
A trombone|Mind the row in front|🎶|19900|no|trombone
A French horn|Miles of tubing, coiled up|📯|84900|no|frenchhorn
A euphonium|Like a tuba that's been to finishing school|🎺|49900|no|euphonium
A tuba|Oompah included|🎼|94500|no|tuba
A flute|For beginners|🎶|13999|no|flute
A clarinet|In a case with a squeak in it|🎵|13999|no|clarinet
An alto saxophone|Careless whispers sold separately|🎷|34999|no|sax
A pack of 40 kazoos|Buy them for someone else's children|🎉|2999|no|kazoos
A violin|For beginners, with ear plugs for the rest|🎻|5999|no|violin
A cello|Needs its own seat on the bus|🎻|47900|no|cello
A double bass|Needs its own bus|🎻|169900|no|doublebass
A small harp|Angels not included|🪽|27900|no|harp
A mandolin|A guitar that shrank in the wash|🎶|10499|no|mandolin
A ukulele|There's a song about cleaning windows in it|🌺|2099|no|ukulele
An electric guitar and amp|A starter pack for the loud years|🎸|13999|no|electricguitar
A bass guitar|Four strings, no solos|🎸|10999|no|bass
A digital piano|With a headphone socket, thank heavens|🎹|27900|no|digitalpiano
A beginner's keyboard|The bossa nova button is the first to go|🎹|5999|no|keyboardm
A junior drum kit|A present from an uncle who lives far away|🥁|9999|no|juniordrums
A djembe|A big hand drum with a big opinion|🪘|8999|no|djembe
A pair of bongos|For jazz, poetry and being asked to stop|🪘|4999|no|bongos
A set of tablas|Two drums, ten very busy fingers|🪘|29900|no|tabla
A harmonium|Half piano, half bellows|🪗|29900|no|harmonium
A dholak|The drum that starts every good wedding|🪘|10000|no|dholak
A concert bass drum|For the very back of the orchestra|🥁|222700|no|bassdrum
A timpani|One great copper kettle of a drum|🥁|246000|no|timpani
A marimba|A xylophone with a mortgage|🎶|360900|no|marimba
A child's xylophone|Every colour, one tune|🌈|1999|no|xylokid
A kalimba|Tiny thumbs, big feelings|🎵|2499|no|kalimba
Sleigh bells|Essential for one month of the year|🔔|1499|no|sleighbells
A set of brass cymbals|For clanging at midnight|💥|34900|no|cymbals
A singing bowl|Hums better than your uncle|🥣|2400|no|singingbowl
# Plants
An agapanthus|Blue pom-poms on sticks|💙|1399|wg|agapanthus
An aeonium|A succulent that looks like a flower|🪴|1349|wg|aeonium
A monkey puzzle tree|Nobody has asked a monkey|🌲|6399|wg|monkeypuzzle
A pot of heather|Lucky if someone presses it on you|💜|899|wg|heather
A camellia|Flowers in winter, drops them on your drive|🌸|2499|wg|camellia
Pampas grass|A big fluffy talking point|🌾|2299|wg|pampas
A California lilac|Bright blue and full of bees|🐝|2499|wg|ceanothus
A clematis|Climbs anything that stands still|🌸|2799|wg|clematis
A cymbidium orchid|The big show-off kind|🌸|4879|wg|cymbidium
A garden fern|Older than the dinosaurs|🌿|999|wg|fern
A sea holly|Blue, spiky and not to be hugged|🔵|909|wg|seaholly
A wallflower|Shy at parties|🌼|809|wg|wallflower
A eucalyptus tree|Koala not included|🐨|3499|wg|eucalyptus
A hosta|Slugs have already booked a table|🐌|999|wg|hosta
A climbing hydrangea|Heading for the bathroom window|🌸|4999|wg|hydrangea
An iris|One plant, about three weeks of glory|💜|2999|wg|iris
Red hot pokers|One plant that looks on fire|🔥|999|wg|pokers
A bay tree|For pots, porches and stew|🌳|2399|wg|baytree
A lemon tree|About three lemons a year. Good ones|🍋|11999|wg|lemontree
A weeping mulberry tree|Cheer up|🌳|18999|wg|mulberry
A banana plant|For the hopeful gardener|🍌|1999|wg|bananaplant
A water lily|Pond not included|🪷|2499|wg|waterlily
A pomegranate tree|Needs sun, so good luck|🌳|2799|wg|pomegranatetree
A rhododendron|Bigger than you planned by Easter|🌺|1999|wg|rhododendron
A passion flower|Looks like it came from space|🛸|1839|wg|passionplant
An amaryllis bulb|Two feet tall by New Year|🌺|899|wg|amaryllis
A moth orchid|In a pot, ready to be overwatered|🦋|1839|wg|mothorchid
An azalea|One pot|🌸|1359|wg|azalea
A tree peony|Flowers the week you're on holiday|🌸|3599|wg|peony
An anthurium|Shiny enough to look plastic|❤️|2399|wg|anthurium
A tea plant|One brew every two years|🫖|1399|wg|teaplant
A blueberry bush|Blackbirds send their thanks|🫐|1359|wg|blueberrybush
An apple tree|Doctors hate it|🍎|3499|wg|appletree
A pear tree|Partridge sold separately|🍐|3499|wg|peartree
A rowan tree|Keeps witches off the lawn|🌳|3999|wg|rowan
A red oak tree|Sit under it in about forty years|🍂|6999|wg|oak
A hellebore|The Christmas rose. Hangs its head|🥀|2799|wg|hellebore
A delphinium|Tall, blue and falls over|💙|2899|wg|delphinium
200 allium bulbs|Purple lollipops, on your knees for hours first|🟣|3495|wg|alliums
# Unusual dinners
Two dozen snails|Frozen, in their shells, with garlic butter|🐌|3495|ff|snails
A kilo of frogs' legs|Frozen|🐸|3395|ff|frogslegs
A suckling pig|About a kilo, cooked, frozen and looking at you|🐖|4995|ff|sucklingpig
A rare Spanish rib steak|A kilo, aged for 45 days. Older than most milk|🥩|8995|ff|galician
# Games, gadgets and toys
An air hockey table|Four and a half feet, with an electric score bar|🏒|15000|agG|tableten
A pub-size football table|Spinning is cheating|⚽|60000|agG|tablefootball
A seven foot pool table|Won't go up the stairs|🎱|65000|agG|pooltable
A folding snooker table|Four and a half feet, fits under a bed|🎱|10000|agG|snookertable
A folding treadmill|By Reebok. Soon a clothes horse|🏃|69900|agX|treadmill
A basic exercise bike|Cycle nowhere, see nothing|🚲|7400|agX|exercisebike
A crosstrainer|Skiing without the snow or the fun|🎿|49900|agX|walkingpad
A garden trampoline|Eight feet wide, with a net|🤸|11500|agO|trampoline
A wooden swing set|Grows with the children|🛝|21000|agO|swingset
A paddling pool|Six feet. Fill it with your own hose|💦|1800|agO|paddlingpool
A pack of water balloons|Lots of tiny ambushes|🎈|1200|agO|waterballoons
A water blaster cannon|For settling family matters|🔫|2000|agO|waterpistol
A skateboard|Knees sold separately|🛹|2000|agK|skateboard
A pair of roller skates|Hold on to the wall|🛼|2500|agK|rollerskates
Inline skates|One pair, no brakes to speak of|🛼|4000|agK|inline
A slow cooker|Crockpot, 6.5 litres of patience|🍲|3199|agC|slowcooker
A microwave|Hisense, 800 watts, one ping|📡|7900|agC|microwave
A Ninja 12-in-1 multi cooker|You'll use two of them|🍳|24490|agC|multicooker
A mini food chopper|Three in one, by Morphy Richards|🧅|5000|agB|chopper
A jug blender|Two litres, one lid. Find the lid|🥤|4499|agB|blender
A sandwich toaster|Two portions of molten cheese|🧀|1500|agT|toastie2
A two slice toaster|Black, basic, does toast|🍞|1400|agT|toaster
A four slice toaster|For families in a hurry|🍞|4500|agT|fourslice
An electric barbecue and smoker|No gas, no charcoal, no eyebrows lost|🍖|40999|agT|ebbq
A racing drone|By Hot Wheels, remote controlled|🚁|3000|agR|rcdrone
A remote control monster truck|Hot Wheels, shark shaped|🦈|6000|agR|rcplane
A remote control forklift|For very small warehouses|🏗️|2000|agR|rcforklift
A child's telescope|With a tripod and a bedtime problem|🌙|3500|agD|kidtelescope
A child's microscope|Everything is worse close up|🔬|2000|agD|microscope
Dressing-up shoes and a tiara|Five pairs. Clip clop on the laminate|👠|1200|agA|glamshoes
A face paint kit|Tigers by lunchtime, smears by tea|🐯|1349|agA|facepaint
A toy wrestling belt|WWE champion of the living room|🏆|2000|agA|wrestlingbelt
A pop fan's light stick|For waving in the front room|🪩|1300|agA|lightsticks
A Spider-Man web blaster|Sticks to grandads|🕷️|2300|agA|webblaster
# Stargazing and spotting
A stargazing telescope|Celestron, with an app that finds the stars|🔭|20900|cu|telescope1
A computerised telescope|Eight inches of mirror. Neighbours will wave|🌌|169900|cu|nexstar
A pair of binoculars|Praktica, 7x50, for birds and nosiness|👀|3999|cu|binoculars
Giant binoculars|20x80. Get a tripod or strong arms|🦅|19900|cu|bigbins
A spotting scope|For telling one brown bird from another|🐦|14900|cu|spottingscope
# Dressing up
A vampire cape|With a hood, for popping to the shops|🧛|1249|su|vampirecape
A cowboy hat|Tan, leather look|🤠|1199|su|cowboyhat
A sombrero|The wide one. Mind the doorframe|👒|1549|su|sombrero
A tiger costume|Orange, black and very warm|🐅|1999|su|tigercostume
A Santa's helper costume|For the office party you'll regret|🎅|1999|su|santacostume
A pirate hat|With hair already attached|🏴‍☠️|1299|su|piratehat
A 1960s hippie kit|Far out|☮️|1749|su|hippiekit
A raven mask|Nevermore|🐦‍⬛|1849|su|ravenmask
A pilot's flying helmet|For cold ears and big dreams|🛩️|1299|su|flyinghelmet
An inflatable swim ring|Shaped like a lifeguard|🛟|1799|su|swimring
# Fish
A tiger pleco|One stripy fish that licks the glass|🐅|3995|wq|pleco
# For the home
An IKEA three-seat sofa|The KIVIK. Has been in every flat you've visited|🛋️|49900|ik|kiviksofa
# New cars, the cheapest version of each
A new Ford|The Puma, the cheapest one|🚙|2524500|a1|puma
A new Kia|The Sportage, the cheapest one|🚙|3139500|a1|sportage
A Nissan Qashqai|New, the cheapest one. Spelling it is free|🚙|3114500|a1|qashqai
A Volkswagen Golf|New, the cheapest one|🚗|2943000|a1|golf
A MINI Cooper|New, the cheapest one. Not as mini as it was|🚗|2473500|a1|mini
A new Tesla|The Model 3, the cheapest one|🔌|3799000|a1|tesla
A new Volvo|The XC40. Flat-pack not required|🚙|3771000|a1|xc40
A Porsche 911|New, the cheapest one. Cheap is a strong word|🏎️|10520000|a2|p911
A BMW M3|New, the cheapest one. Indicators fitted|🏎️|9148500|a2|bmwm2
A Mazda MX-5|New, the cheapest one. Room for two and a sandwich|🚗|2860500|a2|mx5
A new Honda sports car|The Prelude, back from the 1990s|🚗|4159500|a2|prelude
A Ford Mustang|New, the cheapest one. Neighbours will know|🐎|5867000|a2|mustang
A new Ferrari|The Amalfi. Red costs nothing extra|🏎️|20245900|a2|ferrari
A Maserati GranTurismo|New, the cheapest one|🔱|12526500|a2|maserati
A new Lotus|The Emira, built in Norfolk|🏁|7950000|a2|lotus
A Morgan Plus Four|New, the cheapest one. Partly made of trees|🚗|6999500|a2|morgan
A new Aston Martin|The Vanquish Volante, with a roof that comes off|🍸|36100000|a3|aston
A new McLaren|The Artura Spider. Not for speed bumps|🧡|22150000|a3|mclaren
A new Mercedes convertible|The CLE. Bring a hat|🌬️|5500000|a3|clec
A new BMW convertible|The 4 Series, in any colour you like|🌬️|5380000|a3|bmw4
`;
