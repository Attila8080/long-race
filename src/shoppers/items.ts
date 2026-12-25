// What is in the shop: real things at real UK prices, with where and when each price was seen.
// Prices move, so the game always says where a price came from. To add something, add a line to stock.ts: name|detail|emoji|price|source|photo.
// The photo is public/pics/<photo>.jpg. It shows the kind of thing, not always the exact make. The emoji stands in if it can't load.
// Prices are in pence. Usual prices are used, not members' prices or sale prices, unless the detail says so.
import { SMALL_LIST, THINGS_LIST } from './stock';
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
  onJ: { name: 'Office for National Statistics, usual UK price', when: 'January 2026', url: 'https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/consumerpriceindicescpiandretailpricesindexrpiitemindicesandpricequotes' },
  onN: { name: 'Office for National Statistics, usual UK price', when: 'November 2026', url: 'https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/consumerpriceindicescpiandretailpricesindexrpiitemindicesandpricequotes' },
  wh: { name: 'Which? guide to days out', when: 'May 2026', url: 'https://www.which.co.uk/reviews/uk-destinations/article/best-theme-parks-and-other-attractions-aRM4V1N78N4r' },
  pp: { name: 'GOV.UK passport fees', when: 'December 2026', url: 'https://www.gov.uk/passport-fees' },
  wd: { name: 'WonderDays', when: 'December 2026', url: 'https://www.wonderdays.co.uk/top-25-gift-experiences' },
  br: { name: 'Bridebook wedding survey', when: '17 December 2026', url: 'https://bridebook.com/uk/article/how-much-does-a-wedding-cost-the-2025-uk-average' },
  ts: { name: 'Toolstation', when: 'December 2026', url: 'https://www.toolstation.com/landscaping/garden-hand-tools/c688' },
  no: { name: 'Normans Musical Instruments', when: 'December 2026', url: 'https://www.normans.co.uk/' },
  wg: { name: 'Waitrose Garden', when: 'December 2026', url: 'https://www.waitrosegarden.com/plants/_/vid.189/vid.4/numitems.700/sort.2' },
  wx: { name: 'Waitrose', when: 'December 2026', url: 'https://www.waitrose.com/ecom/shop/browse/groceries/fresh_and_chilled/fresh_fruit/mangos_melons_and_exotic_fruit/exotic_fruit' },
  oc: { name: 'Ocado', when: 'December 2026', url: 'https://www.ocado.com/categories/fresh-chilled-food/fruit/exotic-fruit/956df119-3210-488b-a7e9-470fd6d7816c' },
  tb: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/browse/bakery' },
  tw: { name: 'Trolley.co.uk', when: 'December 2026', url: 'https://www.trolley.co.uk/explore/sweets' },
  ff: { name: 'Fine Food Specialist', when: 'December 2026', url: 'https://www.finefoodspecialist.co.uk/groceries/fruit-vegetables/exotic-fruits' },
  agG: { name: 'Argos', when: 'October 2026', url: 'https://www.argos.co.uk/browse/sports-and-leisure/games-tables/c:30475/' },
  agX: { name: 'Argos', when: 'October 2026', url: 'https://www.argos.co.uk/browse/sports-and-leisure/exercise-machines/c:30473/' },
  agO: { name: 'Argos', when: 'October 2026', url: 'https://www.argos.co.uk/browse/toys/outdoor-toys-and-activities/c:30300/' },
  agK: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/toys/skateboards-and-skating/c:812345/' },
  agC: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/appliances/small-cooking-appliances/c:788334/' },
  agB: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/appliances/blenders-and-food-processing/c:788335/' },
  agT: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/appliances/grilling-and-toasting/c:788336/' },
  agR: { name: 'Argos', when: 'October 2026', url: 'https://www.argos.co.uk/browse/toys/toy-vehicles-and-sets/remote-control-vehicles/c:30426/' },
  agD: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/toys/discovery-and-science-toys/c:30377/' },
  agA: { name: 'Argos', when: 'December 2026', url: 'https://www.argos.co.uk/browse/toys/kids-fancy-dress/c:30410/' },
  cu: { name: 'Currys', when: 'October 2026', url: 'https://www.currys.co.uk/home-and-outdoor/hobbies-and-toys/binoculars-and-telescopes' },
  su: { name: 'Superdrug, by Smiffys', when: 'December 2026', url: 'https://www.superdrug.com/smiffys/b/9999245?currentPage=4' },
  wq: { name: 'Warehouse Aquatics', when: 'December 2026', url: 'https://warehouse-aquatics.co.uk/collections/freshwater-fish/Freshwater-Fish?page=2' },
  ik: { name: 'IKEA', when: 'December 2026', url: 'https://www.ikea.com/gb/en/cat/living-room-seating-700640/' },
  a1: { name: 'Auto Express', when: 'December 2026', url: 'https://www.autoexpress.co.uk/best-cars-vans/94280/best-selling-cars-2025-years-10-most-popular-models' },
  a2: { name: 'Auto Express', when: 'July 2026', url: 'https://www.autoexpress.co.uk/best/sports-cars' },
  a3: { name: 'Auto Express', when: 'December 2026', url: 'https://www.autoexpress.co.uk/best/best-convertible-cars' },
};
export interface Item { n: string; d: string; e: string; p: number; s: string; f: string }
const read = (t: string): Item[] => t.trim().split('\n').filter(l => l[0] !== '#').map(l => { const [n, d, e, p, s, f] = l.split('|'); return { n, d, e, p: +p, s, f }; });

export const photoUrl = (f: string) => `pics/${encodeURIComponent(f)}.jpg`;

/** the little things: guessed in pounds and pence */
export const SMALL = read(SMALL_LIST);
/** the prizes: guessed in whole pounds */
export const THINGS = read(THINGS_LIST);

/** the grand windows: three prizes each, guessed as one total */
export const WINDOWS: { name: string; items: Item[] }[] = [
  ['A white Christmas', `New Year in Lapland|Six nights for two, breakfast and dinner|🦌|395000|lap|lapland
Suede jacket|By KIN|🧥|29900|jl|suede
Sleigh bells|Essential for one month of the year|🔔|1499|no|sleighbells`],
  ['All at sea', `Caribbean cruise|Seven nights for two from Miami, balcony cabin, flights not included|🚢|163600|cru|cruise
Open earbuds|Bose Ultra Open|🎧|29995|jl|earbuds
Smart glasses|Oakley Meta Vanguard|🕶️|49900|jl|smartglasses`],
  ['Desert island', `Dubai and the Maldives|Ten nights for two in a villa over the water, with flights|🏝️|759800|mal|maldives
iPad Air|11 inches, 2026|📱|74900|app|ipadair
Running watch|Garmin Forerunner 570|⌚|45999|jl|watch`],
  ['The garden party', `Hot tub|Seats four, the Outdoor Living Reef|🛁|299900|hot|hottub
Premium summerhouse|12ft by 8ft, by Mercia|🏡|155000|arS|summerhouse
Big pizza oven|Ooni Koda 16, gas|🍕|49900|oon|bigpizza`],
  ['Home on wheels', `Touring caravan|Swift Challenger 560, sleeps up to four|🚐|2950000|van|caravan
Folding bistro set|Metal, for two|🪑|14999|arP|bistro
Camping kettle|2 litres, and it whistles|🏕️|1600|arK|campkettle`],
  ['The first car', `Dacia Sandero|Brand new, the Essential|🚗|1476500|car|sandero
Four AirTags|For the keys|🔑|9900|app|keys
Harry Potter Studio Tour|Somewhere to drive the family|🪄|18800|pot|hptour`],
  ['La dolce vita', `Fiat 500|Brand new, the Icon|🚙|1899500|car|fiat500
Smart coffee machine|By Sage|☕|119900|jl|sage
Pasta hamper|From Lina Stores|🍝|8000|jl|pasta`],
  ['Plugged in', `A new Tesla|The Model 3, the cheapest one|🔌|3799000|a1|tesla
MacBook Air|13 inches|💻|129900|app|macbook
Bluetooth headphones|By Nothing|🎧|14900|jl|headphones`],
  ['The big night in', `LG OLED telly|55 inches, the C6|📺|129999|arT|lgtv
An IKEA three-seat sofa|The KIVIK. Has been in every flat you've visited|🛋️|49900|ik|kiviksofa
Quality Street|One 550g tub|🍬|572|tub|qualitystreet`],
  ['The dream kitchen', `Smart coffee machine|By Sage|☕|119900|jl|sage
Stand mixer|KitchenAid Artisan Plus|🎂|69900|jl|mixer
Dualit kettle|The Architect|🫖|10000|arK|dualit`],
  ['New year, new you', `Fitness mirror|Magic AI|🪞|104900|jl|mirror
Running watch|Garmin Forerunner 570|⌚|45999|jl|watch
Smart yoga mat|YogiFi, third generation|🧘|24999|jl|yogamat`],
  ['Bubbles, darling', `Jacuzzi hot tub|Seats four, the J-404L|🛁|1399900|hot|jacuzzi
Scented candle|270g, by Cire Trudon|🕯️|9500|jl|candle
Men's aftershave|Creed Iris Debonaire|🧴|31000|jl|aftershave`],
  ['Here comes the bride', `A wedding dress|The average across the UK. Worn once, stored forever|👰|153200|br|weddress
A wedding cake|The average across the UK|🎂|36000|br|weddingcake
A pair of wedding rings|The average across the UK|💍|105700|br|rings`],
  ['The big reception', `A wedding marquee|Or a tipi. The average across the UK|⛺|463300|br|marquee
Wedding entertainment|The average across the UK. Usually a magician|🎩|84400|br|magician
A wedding toastmaster|The average fee across the UK. Very loud, very red coat|📣|51400|br|toastmaster`],
  ['The midlife crisis', `A Porsche 911|New, the cheapest one. Cheap is a strong word|🏎️|10520000|a2|p911
An electric guitar and amp|A starter pack for the loud years|🎸|13999|no|electricguitar
Suede jacket|By KIN|🧥|29900|jl|suede`],
  ['Spy film', `A new Aston Martin|The Vanquish Volante, with a roof that comes off|🍸|36100000|a3|aston
A pair of binoculars|Praktica, 7x50, for birds and nosiness|👀|3999|cu|binoculars
A man's watch|With hands, not apps|⌚|23960|onN|menswatch`],
  ['Rock and roll', `A bass guitar|Four strings, no solos|🎸|10999|no|bass
An electric guitar and amp|A starter pack for the loud years|🎸|13999|no|electricguitar
A junior drum kit|A present from an uncle who lives far away|🥁|9999|no|juniordrums`],
  ['The posh orchestra', `A timpani|One great copper kettle of a drum|🥁|246000|no|timpani
A marimba|A xylophone with a mortgage|🎶|360900|no|marimba
A tuba|Oompah included|🎼|94500|no|tuba`],
  ['Racing driver', `A new McLaren|The Artura Spider. Not for speed bumps|🧡|22150000|a3|mclaren
A rally driving day|Sideways through a forest, starting price|🏁|26500|wd|rally
A remote control monster truck|Hot Wheels, shark shaped|🦈|6000|agR|rcplane`],
  ['The indoor arcade', `A pub-size football table|Spinning is cheating|⚽|60000|agG|tablefootball
A seven foot pool table|Won't go up the stairs|🎱|65000|agG|pooltable
An air hockey table|Four and a half feet, with an electric score bar|🏒|15000|agG|tableten`],
  ['Up, up and away', `A hot air balloon flight|One seat in the basket, starting price|🎈|11900|wd|balloon
A 12 mile helicopter ride|One seat, starting price|🚁|6400|wd|helicopter
A flying lesson|In a real little aeroplane, starting price|🛩️|14900|wd|flyinglesson`],
  ['The great unwashed', `A washing machine|Eats one sock a week|🌀|7800|onN|washingmachine
A dishwasher|12 to 15 places|🍽️|39900|onN|dishwasher
A big bath towel|Fluffy|🛁|1499|onN|bathtowel`],
  ['Wheels for two', `A Mazda MX-5|New, the cheapest one. Room for two and a sandwich|🚗|2860500|a2|mx5
An electric bike|For hills|🚲|119500|onN|ebike
A bike helmet|Ages 12 and up|⛑️|3000|onN|bikehelmet`],
  ['The night sky', `A computerised telescope|Eight inches of mirror. Neighbours will wave|🌌|169900|cu|nexstar
New Year in Lapland|Six nights for two, breakfast and dinner|🦌|395000|lap|lapland
A child's telescope|With a tripod and a bedtime problem|🌙|3500|agD|kidtelescope`],
].map(([name, t]) => ({ name, items: read(t) }));

/** everything but the groceries is guessed to the nearest pound, so £89.99 counts as £90 */
export const pounds = (p: number) => Math.round(p / 100) * 100;
export const money = (p: number) => { const n = Math.floor(p / 100), c = p % 100; return '£' + String(n).replace(/\B(?=(\d{3})+$)/g, ',') + (c ? '.' + String(c).padStart(2, '0') : ''); };
