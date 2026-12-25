// What is in the shop: real things at real UK prices, with where and when each price was seen.
// Prices move, so the game always says where a price came from. To add something, add a line: name|detail|picture|price|source.
// Prices are in pence. Usual prices are used, not members' prices or sale prices, unless the detail says so.
export interface Source { name: string; when: string; url: string }
export const SOURCES: Record<string, Source> = {
  jl: { name: 'John Lewis gift guide', when: 'Christmas 2026', url: 'https://www.johnlewismediaedit.com/~/media/Files/J/john-lewis-media-edit/corp/documents/John-Lewis-Christmas-Gift-Guide-2026.pdf' },
  toy: { name: 'DreamToys list, recommended price', when: 'November 2026', url: 'https://www.toyretailersassociation.co.uk/wp-content/uploads/2026/11/Toy-Retailers-Association-DreamToys-2026-Announcement-Release-1.pdf' },
  din: { name: 'thinkmoney Christmas dinner survey', when: '17 November 2026', url: 'https://www.thinkmoney.co.uk/blog/cheapest-christmas-dinner-2026-aldi-lidl-tesco-and-more-compared/' },
  tub: { name: 'thinkmoney chocolate tub survey', when: 'September 2026', url: 'https://www.thinkmoney.co.uk/blog/cheapest-quality-street-heroes-roses-celebrations-2026/' },
  mar: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/product/marmite-classic-yeast-extract-spread/VNE092' },
  tea: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/product/yorkshire-tea-bags/ZDN729' },
  ket: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/product/heinz-tomato-ketchup/EQD037' },
  wee: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/product/weetabix/EWP466' },
  cad: { name: 'Trolley.co.uk', when: '15 December 2026', url: 'https://trolley.co.uk/product/cadbury-dairy-milk-chocolate-bar/ISC946' },
  fai: { name: 'Trolley.co.uk', when: '15 December 2026', url: 'https://www.trolley.co.uk/product/fairy-original-washing-up-liquid/RPW946' },
  cri: { name: 'Trolley.co.uk', when: 'October 2026', url: 'https://www.trolley.co.uk/explore/multipack-crisps' },
  arS: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/garden-and-diy/summer-houses-and-log-cabins/c:29495/' },
  arP: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/garden-and-diy/garden-furniture/patio-sets/c:29391/opt/page:2/' },
  arT: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/technology/televisions-and-accessories/televisions/c:30106/screen-size-range-(in):55-%252D-60in/screen-type:oled/' },
  arK: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/appliances/kettles/c:29560/opt/page:2/' },
  arM: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/toys/family-games/board-games/c:30423/brands:monopoly/' },
  oon: { name: 'Ooni, usual price', when: '24 December 2026', url: 'https://uk.ooni.com/collections/ovens' },
  app: { name: "Which?, Apple's own UK price", when: '2 December 2026', url: 'https://www.which.co.uk/news/article/best-apple-deals-agzHM5W4Ad1o' },
  hot: { name: 'Outdoor Living Hot Tubs', when: 'December 2026', url: 'https://www.outdoorlivinghottubs.co.uk/collections/4-person-hot-tubs' },
  car: { name: 'drive.co.uk guide', when: 'July 2026', url: 'https://drive.co.uk/guides/cheapest-new-cars' },
  van: { name: 'North Western Caravans', when: 'October 2026', url: 'https://www.northwesterncaravans.co.uk/swift-challenger-560-2026/' },
  lap: { name: 'Canterbury Travel, two adults', when: 'December 2026', url: 'https://www.canterburytravel.com/lapland-holidays-2026/' },
  cru: { name: 'Cruise1st, two people', when: '25 November 2026', url: 'https://www.cruise1st.co.uk/caribbean-christmas-cruises-2026' },
  mal: { name: 'Super Destinations, two adults', when: 'December 2026', url: 'https://superdestinations.co.uk/maldives-holidays/' },
  pot: { name: 'London For Cheap', when: '12 November 2026', url: 'https://londonforcheap.co.uk/visit-london/harry-potter-studio-tour-london/' },
};
export interface Item { n: string; d: string; e: string; p: number; s: string }
const read = (t: string): Item[] => t.trim().split('\n').map(l => { const [n, d, e, p, s] = l.split('|'); return { n, d, e, p: +p, s }; });

/** the grocery shelf: guessed in pounds and pence */
export const SMALL = read(`
Marmite|250g jar|🍞|315|mar
Marmite, the small jar|125g|🍞|230|mar
Yorkshire Tea|80 bags|🫖|299|tea
Yorkshire Tea, the big box|240 bags|🫖|650|tea
Yorkshire Gold|80 bags|☕|350|tea
Tetley tea|240 bags|🍵|450|tea
Heinz Tomato Ketchup|460g, at Morrisons|🍅|300|ket
Heinz Tomato Ketchup, the giant|1.35kg bottle|🍅|492|ket
Stokes Real Tomato Ketchup|485g, squeezy|🍅|390|ket
Tesco's own ketchup|555g|🍅|115|ket
Heinz Spaghetti Hoops|400g tin|🥫|124|ket
Weetabix|24 biscuits|🥣|348|wee
Weetabix, the family pack|72 biscuits|🥣|675|wee
Weetabix Banana|12 biscuits|🍌|375|wee
Dairy Milk|180g bar, at Tesco|🍫|275|cad
Dairy Milk, the enormous one|360g bar|🍫|500|cad
Dairy Milk Buttons desserts|Pack of 4|🍮|300|cad
Lindt Extra Creamy|100g bar|🍫|300|cad
Galaxy|180g block|🍫|225|cad
Aero Mint|90g bar|🍬|135|cad
Fairy washing-up liquid|1015ml, at Sainsbury's|🧽|300|fai
Fairy washing-up liquid, small|320ml|🧽|89|fai
Fairy Non Bio laundry liquid|50 washes|🧺|898|fai
Ecover washing-up liquid|950ml|🫧|350|fai
Tesco's own washing-up liquid|500ml|🫧|60|fai
Walkers crisps, 20 bags|Meaty variety, at Tesco|🥔|485|cri
Walkers Cheese & Onion|6 bags, at Asda|🧀|175|cri
Monster Munch|12 bags, at Tesco|👹|299|cri
Hula Hoops|12 bags, at Sainsbury's|⭕|350|cri
French Fries|12 bags, at Tesco|🍟|299|cri
Brussels sprouts|500g, at Asda|🥬|89|din
Parsnips|500g, at Asda|🥕|74|din
Beef-dripping roast potatoes|800g, at Asda|🥔|250|din
Pigs in blankets|8 of Tesco's Finest|🥓|450|din
One giant pig in blanket|500g, at Asda|🐷|537|din
Yorkshire puddings|Pack of 12, at Asda|🥧|134|din
Sage and onion stuffing|110g, at Asda|🌿|212|din
Gravy granules|300g, at Aldi|🥘|89|din
Christmas pudding for two or three|400g, Lidl Deluxe|🍮|449|din
Quality Street|550g tub, at Asda|🍬|572|tub
Cadbury Heroes|475g tub, at Aldi|🍬|495|tub
`);

/** presents and other prizes: guessed in whole pounds */
export const THINGS = read(`
Large Christmas pudding|800g, Waitrose, matured for a year|🍮|1400|din
Whole duck|About 2kg, Lidl Deluxe|🦆|899|din
Christmas dinner in a box|For four, from Sainsbury's|🍗|5000|din
Free-range bronze turkey|About 4 to 5kg, Tesco Finest|🦃|3500|din
Christmas pudding dog biscuits|A gift set for a very good dog|🐶|1099|jl
Dog shampoo|By Jo Malone, no less|🐩|1800|jl
Matching dog Christmas jumper|Dog only. Yours is extra|🐕|4500|jl
Hot water bottle|Sun and moon cover, Elizabeth Scarlett|🌙|4000|jl
Harry Potter scarf kit|Self-striping yarn, you do the knitting|🧣|1500|jl
Ocean paint by numbers|From the Natural History Museum|🎨|2000|jl
Slippers|John Lewis's own|🥿|1600|jl
Slipper making kit|By Sheepers|🧦|5000|jl
Pyjamas|John Lewis's own|😴|5500|jl
Red Christmas jumper|John Lewis's own|🎅|6900|jl
Steel drinks bottle|By Owala|🥤|3200|jl
Angela Hartnett panettone|The classic one|🍞|2500|jl
Pasta hamper|From Lina Stores|🍝|8000|jl
Designer butter dish|Bone china with eyes, Anya Hindmarch|🧈|12500|jl
Moka coffee pot|Bialetti, dressed by Dolce & Gabbana|☕|8500|jl
Glass cafetiere|From The Conran Shop|☕|7500|jl
Espresso machine|By De'Longhi|☕|19999|jl
Smart coffee machine|By Sage, the serious one|☕|119900|jl
Stand mixer|KitchenAid Artisan Plus|🎂|69900|jl
Sewing machine|John Lewis 110|🧵|14500|jl
Backgammon set|Après-ski edition, by MaisonGames|🎲|20000|jl
Patchwork quilt|Cotton and linen, John Lewis|🛏️|20000|jl
Travertine table lamp|John Lewis's own|💡|20000|jl
Scented candle|270g, by Cire Trudon|🕯️|9500|jl
Steel watering can|"Love Thy Plants", by Sowvital|🪴|8500|jl
Suede jacket|By KIN|🧥|29900|jl
Belstaff shirt|Corduroy|👔|22500|jl
Silk scarf|Hermès, second-hand|🧣|29900|jl
Christmas party heels|John Lewis with Rixo|👠|19500|jl
Paddington doll's house|By Le Toy Van|🏠|29995|jl
Gruffalo scooter|Folding, with light-up wheels|🛴|11695|jl
Rainbow wings|For flying round the living room|🌈|2800|jl
LEGO Star Wars set|From the gift guide|🧱|8999|jl
Nintendo Switch 2|The console, with Joy-Con 2|🎮|38000|jl
Record player|Crosley, groovy floral|🎶|8999|jl
Retro phone handset|Plugs into your mobile, Native Union|☎️|3499|jl
Bluetooth headphones|By Nothing|🎧|14900|jl
Open earbuds|Bose Ultra Open|🎧|29995|jl
Smart glasses|Oakley Meta Vanguard|🕶️|49900|jl
Running watch|Garmin Forerunner 570|⌚|45999|jl
Smart ring|Oura Ring 5, the cheapest one|💍|39900|jl
Dyson Airwrap|The ID model, in plum and copper|💨|47900|jl
Hair straighteners|ghd Sculpt|💇|36900|jl
Light-up face mask|Shark CryoGlow Plus|🎭|39999|jl
Smart yoga mat|YogiFi, third generation|🧘|24999|jl
Fitness mirror|Magic AI|🪞|104900|jl
Padel racket|By Bullpadel|🎾|17500|jl
Running shoes|Brooks Glycerin|👟|16500|jl
Massage gun|Therabody Mini 3.0|💪|19900|jl
Men's aftershave|Creed Iris Debonaire|🧴|31000|jl
Beyblade battle set|Sneak Attack, by Hasbro|🌀|4499|toy
Bubble pop keyboard|By Clickeez|⌨️|2999|toy
Growing, roaring toy tiger|furReal's Gabby|🐯|8999|toy
Badge maker|By Giftie|📛|3499|toy
Slime haul|Gui Gui, the mega one|🫠|2999|toy
Hot Wheels T-Rex Garage|The ultimate one|🦖|12999|toy
Singing KPop Demon Hunters doll|From Mattel|🎤|3499|toy
LEGO Pirate Ship|Creator 3 in 1|🏴‍☠️|8999|toy
PAW Patrol Megasaurus|The dinosaur truck|🐾|5999|toy
Pokémon Elite Trainer Box|The 30th birthday one|⚡|4999|toy
Hatching megalodon|By Primal Hatch|🦈|5499|toy
Squidgy NeeDoh Niceberg|By Bigjigs|🧊|1399|toy
Monopoly Junior|The 2-in-1 game|🎩|1600|arM
Harry Potter Monopoly|Mayfair, but with broomsticks|⚡|3800|arM
Pokémon Monopoly|By Hasbro|🎲|2500|arM
Dualit kettle|The Architect, stainless steel|🫖|10000|arK
Tefal kettle|The Sense, navy blue|🫖|4500|arK
Copper pyramid kettle|By Cookworks|🔺|3500|arK
Camping kettle|2 litres, and it whistles|🏕️|1600|arK
Folding bistro set|Metal, for two|🪑|14999|arP
Rattan garden set|Four pieces, by Artemis Home|🪑|46999|arP
Corner sofa for the garden|Seats eight, glass table|🛋️|54999|arP
Little summerhouse|6ft by 4ft, by Forest|🛖|56000|arS
Summerhouse|7ft by 7ft, by Mercia|🏡|87000|arS
Corner summerhouse with a shed|7ft by 7ft, by Mercia|🏡|140000|arS
Samsung OLED telly|55 inches|📺|99900|arT
LG OLED telly|55 inches, the C6|📺|129999|arT
Pizza oven|Ooni Koda 12, gas|🍕|29900|oon
Big pizza oven|Ooni Koda 16, gas|🍕|49900|oon
AirPods Pro|Third generation|🎧|21900|app
iPad|11 inches, the ordinary one|📱|42900|app
iPad Air|11 inches, 2026|📱|74900|app
MacBook Air|13 inches|💻|129900|app
Four AirTags|For keys, bags and the cat|🔑|9900|app
Harry Potter Studio Tour|Two adults and two children|🪄|18800|pot
`);

/** the grand windows: three prizes each, guessed as one total */
export const WINDOWS: { name: string; items: Item[] }[] = [
  ['A white Christmas', `New Year in Lapland|Six nights for two, breakfast and dinner|🦌|395000|lap
Suede jacket|By KIN|🧥|29900|jl
Hot water bottle|You will need it|🌙|4000|jl`],
  ['All at sea', `Caribbean cruise|Seven nights for two from Miami, balcony cabin, flights not included|🚢|163600|cru
Open earbuds|Bose Ultra Open|🎧|29995|jl
Smart glasses|Oakley Meta Vanguard|🕶️|49900|jl`],
  ['Desert island', `Dubai and the Maldives|Ten nights for two in a villa over the water, with flights|🏝️|759800|mal
iPad Air|11 inches, 2026|📱|74900|app
Running watch|Garmin Forerunner 570|⌚|45999|jl`],
  ['The garden party', `Hot tub|Seats four, the Outdoor Living Reef|🛁|299900|hot
Premium summerhouse|12ft by 8ft, by Mercia|🏡|155000|arS
Big pizza oven|Ooni Koda 16, gas|🍕|49900|oon`],
  ['Home on wheels', `Touring caravan|Swift Challenger 560, sleeps up to four|🚐|2950000|van
Folding bistro set|Metal, for two|🪑|14999|arP
Camping kettle|2 litres, and it whistles|🏕️|1600|arK`],
  ['The first car', `Dacia Sandero|Brand new, the Essential|🚗|1476500|car
Four AirTags|For the keys|🔑|9900|app
Harry Potter Studio Tour|Somewhere to drive the family|🪄|18800|pot`],
  ['La dolce vita', `Fiat 500|Brand new, the Icon|🚙|1899500|car
Smart coffee machine|By Sage|☕|119900|jl
Pasta hamper|From Lina Stores|🍝|8000|jl`],
  ['Plugged in', `Dacia Spring|Brand new and all electric|🚙|1199000|car
MacBook Air|13 inches|💻|129900|app
Bluetooth headphones|By Nothing|🎧|14900|jl`],
  ['The big night in', `LG OLED telly|55 inches, the C6|📺|129999|arT
Nintendo Switch 2|The console, with Joy-Con 2|🎮|38000|jl
Quality Street|One 550g tub|🍬|572|tub`],
  ['The dream kitchen', `Smart coffee machine|By Sage|☕|119900|jl
Stand mixer|KitchenAid Artisan Plus|🎂|69900|jl
Dualit kettle|The Architect|🫖|10000|arK`],
  ['New year, new you', `Fitness mirror|Magic AI|🪞|104900|jl
Running watch|Garmin Forerunner 570|⌚|45999|jl
Smart yoga mat|YogiFi, third generation|🧘|24999|jl`],
  ['Bubbles, darling', `Jacuzzi hot tub|Seats four, the J-404L|🛁|1399900|hot
Scented candle|270g, by Cire Trudon|🕯️|9500|jl
Men's aftershave|Creed Iris Debonaire|🧴|31000|jl`],
].map(([name, t]) => ({ name, items: read(t) }));

/** everything but the groceries is guessed to the nearest pound, so £89.99 counts as £90 */
export const pounds = (p: number) => Math.round(p / 100) * 100;
export const money = (p: number) => { const n = Math.floor(p / 100), c = p % 100; return '£' + String(n).replace(/\B(?=(\d{3})+$)/g, ',') + (c ? '.' + String(c).padStart(2, '0') : ''); };
