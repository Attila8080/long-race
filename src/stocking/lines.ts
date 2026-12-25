// Stocking Fillers: every line in the game, all written for it. Add your own: one line each, _ is the blank.
//   line | the answers people are likeliest to give, likeliest first | daft ones
// Commas between answers; = joins different ways of saying the same thing. The answers are for the computer players, for
// "Give me choices" and for judging matches; people can write anything they like. Keep the longest answer under 24 letters.
export interface Line { t: string; likely: string[][]; daft: string[][] }
const read = (s: string): Line[] => s.trim().split('\n').map(l => { const [t, a, b = ''] = l.split('|'), list = (x: string) => x.split(',').map(y => y.split('=').map(z => z.trim()).filter(Boolean)).filter(y => y.length); return { t: t.trim(), likely: list(a), daft: list(b) }; });
export const shown = (a: string[]) => a[0];

/** the big chair: one or two answers most people would think of, and room to be silly */
export const CHAIR = read(`
Gran has knitted Grandad a woolly _ and he has to wear it to the pub. | hat=bobble hat, jumper=sweater, scarf, vest, swimsuit=swimming trunks=bikini | beard, moustache, traffic cone, wig
Santa got stuck in our chimney, so we pulled him out by his _. | boots=boot, beard, legs=leg, belt, feet=foot, trousers | nostrils, eyebrows, sausage roll, underpants
The dog has eaten the whole turkey. All that's left is the _. | bones=bone, wishbone, legs=leg, stuffing, wings=wing | burp, smell, apology, evidence
Uncle Bob won't come to the table until somebody finds his _. | teeth=false teeth, glasses, trousers, slippers, hat=paper hat | ferret, dignity, invisible friend, other leg
Rudolph has a cold, so tonight the sleigh is being pulled by a _. | donkey, cow, horse, dog, camel, goat | very cross goose, vicar, bus, team of hamsters
The snowman came to life, walked into the kitchen and asked for a _. | carrot, cup of tea=tea, drink, scarf, ice cream, ice lolly | hot bath, new bottom, lawyer, hair dryer
Mum said no phones at the table, so Dad brought his _ instead. | newspaper=paper, laptop=computer, book, tablet=ipad, telly=television | trombone, lawnmower, carrier pigeon, imaginary phone
The vicar opened his Christmas present and it was a giant _. | bible, candle, cross, sock, teddy=teddy bear, toblerone | whoopee cushion, slug, inflatable flamingo, pair of pants
I looked under the Christmas tree and found Auntie Jean's _. | present=presents, handbag, slippers=slipper, glasses, cat, teeth=false teeth | snoring, spare bottom, pet lobster, old boyfriend
The elves are on strike. They want longer lunches and shorter _. | hours=shifts=days, legs=trousers, hats=hat, socks, breaks, santas | reindeer, songs, elves, bosses
Our cat has asked Santa for a _ this year. | mouse=mice, fish, dog, scratching post, bed, tuna | butler, flamethrower, divorce, ladder
Nobody at the nativity noticed that baby Jesus was really a _. | doll, teddy=teddy bear, cabbage, potato, turkey, cat | sausage, rugby ball, loaf of bread, very small plumber
Grandad fell asleep after lunch and somebody drew a _ on his forehead. | moustache, face=smiley face, reindeer, christmas tree=tree, heart, star | map, barcode, third eye, sleeping grandad
The new carol goes, "We wish you a merry _". | christmas, new year, birthday, meal=dinner, goodbye, kiss=kissmas | hippo, wobble, bin day, wednesday
Dad cooked the sprouts in _, and now nobody will go in the kitchen. | bacon, butter, garlic, beer, vinegar, oil | his socks, bath water, toothpaste, the washing machine
Santa's sleigh failed its MOT because of a wobbly _. | wheel, reindeer, seat, runner, santa, bell | elf, bottom, jelly, antler
I'd know Grandma's cooking anywhere. It always smells of _. | burning=smoke, cabbage, sprouts=brussels sprouts, garlic, gravy, onions=onion | wet dog, victory, lavender and fear, feet
The queue in the post office was so long that I grew a _. | beard, moustache, tail, plant=flower, tree, foot | second head, pumpkin, family, moss
Mrs Claus has finally told Santa to get rid of his _. | beard, belly=tummy, reindeer, red suit=suit, boots, elves | motorbike, secret skateboard, tattoo, collection of sprouts
Our Christmas lights are so bright that you can see them from _. | space, the moon=moon, australia, the north pole=north pole, france, next door | tuesday, under the bed, inside a cow, the past
I pulled a cracker, and out fell a tiny _. | toy, screwdriver=screwdriver set, hat, car, joke, comb | grandad, accountant, invoice, turkey
The best thing about snow is that it covers up the _. | grass, mess=rubbish, mud, dog poo=poo, road, car | neighbours, gnomes' secrets, wheelie bins, bad parking
Granny got a drone for Christmas and flew it straight into the _. | tree=christmas tree, window, neighbour, tv=telly=television, wall, pond | trifle, vicar, prime minister, turkey
If I were a reindeer, my name would be _. | rudolph, dasher, dave, bob, prancer, blitzen | sir trots a lot, gravy, colin the unready, dinner
Dad says he isn't lost. He's just taking the scenic route to the _. | pub, toilet=loo=bathroom, shops=shop=supermarket, airport, kitchen, tip=dump | wrong wedding, moon, bottom of the sea, divorce
There's something moving in the Christmas pudding. I think it's a _. | mouse, raisin=currant=sultana, spider, sixpence=coin, worm, fly | small uncle, sock, submarine, dancing prune
The school play was going well until the donkey _. | fell over, sneezed, pooed=did a poo, fell asleep, cried, ran away=ran off | proposed, exploded, forgot his lines, joined the army
On Christmas morning, our whole street was woken up by a _. | dog, cockerel=rooster, carol singer=carol singers, child=kid=baby, bang=explosion, car alarm | yodelling plumber, runaway trifle, brass band, singing fish
The Three Wise Men brought gold, frankincense and _. | myrrh, chocolate=chocolates, socks, beer, cheese, a teddy | batteries, a parking ticket, crisps, wifi
Never trust a snowman with a _. | carrot, hat, gun, hairdryer, shovel=spade, broom | mortgage, tan, business plan, hot water bottle
Auntie Carol only comes for Christmas because of our _. | food=dinner, chocolate=chocolates, dog, turkey, wine=sherry=gin, tv=telly=television | dad, toilet, broadband, good looks
Gran beat everybody at charades with her brilliant _. | impression=impressions, titanic, elephant, dancing=dance, king kong, chicken | kung fu, moonwalk, silence, washing machine
The turkey was so big we had to cook it in the _. | garage, bath=bathtub, garden, shed, bathroom, barn | volcano, back of the car, church, tumble dryer
Santa doesn't need a sat nav. He just follows the _. | stars=star, reindeer, rudolph, moon, road, map | smell of mince pies, bin lorry, ducks, crying
I asked for a pony, but all I got was a _. | horse, dog, toy pony=toy, donkey, sock=socks, card | very hairy man, coupon, stern look, tortoise
The robin on our Christmas card looks like it's about to _. | sing, fly=fly off=fly away, poo, eat, tweet, sneeze | sue us, rob a bank, cry, start a fight
Every family has one person who hides the _. | chocolate=chocolates, remote=remote control, presents=present, sprouts=brussels sprouts, biscuits, truth | evidence, uncle, last potato, toilet roll
Uncle Terry's new aftershave smells like _. | cheese, feet, wet dog, petrol, fish, pine | regret, a goat's holiday, tax, hot tuna
The North Pole has just opened its very first _. | shop=supermarket, pub, mcdonald's=mcdonalds, school, hotel, cafe | tanning salon, llama hospital, embassy, roundabout
You know it's Christmas when Grandad starts _. | snoring, singing, drinking, dancing, farting, moaning=complaining | wrestling, glowing, moulting, talking to the sprouts
Our tree is so small that instead of a star, we put a _ on top. | bauble, button, bell, angel=fairy, sweet, coin | crisp, pea, stamp, nervous ant
The penguins took one look at Santa and started to _. | laugh, dance, run=run away, waddle, cry, sing | invoice him, moult, clap slowly, form a queue
I've wrapped Mum's present, but you can still tell it's a _. | bike=bicycle, book, football=ball, bottle=bottle of wine, saucepan=frying pan=pan, plant | goat, canoe, small man called keith, ladder
Christmas dinner isn't Christmas dinner without a bit of _. | turkey, gravy, stuffing, sprouts=sprout, cranberry sauce, arguing=an argument | crying, crowd control, jazz, custard
The elf on the shelf saw everything. It's now writing a _. | book, letter, list, diary, report, song | ransom note, bad review, musical, will
Dad's new Christmas jumper lights up and plays _. | jingle bells, music, carols=christmas carols, last christmas, songs, mariah carey | the bagpipes, football results, dad jokes, chess
Grandma has started going to the gym so she can beat _. | grandad, dad, santa, mum, the cat, everyone=everybody | a kangaroo, the vicar, time itself, traffic
Please leave a mince pie for Santa and a _ for the reindeer. | carrot, apple, sprout, biscuit=cookie, drink, bucket of water=water | steak, sleeping bag, crossword, nose hanky
`);

/** the daft round: nothing to match, only a laugh to win */
export const DAFT = read(`
The worst thing Santa ever found at the bottom of a chimney: _. | a fire, a cat, a dog, a burglar | another santa, his own bottom, a planning officer, thursday
A rejected name for one of Santa's reindeer: _. | dave, bob, steve, fluffy | gristle, kevin the destroyer, sir limps a lot, lunch
What the turkey was thinking on Christmas Eve: "_". | help, run, oh no, not again | is it warm in here, i identify as a sprout, nice oven, ask the ham
The first rule of our family Christmas is: never mention _. | politics, money, uncle bob, the turkey | the trifle incident, the caravan, dad's hair, belgium
The King's Speech has been replaced this year by _. | a quiz, a film, football, a song | a duck, gran on the kazoo, two hours of bins, shouting
A terrible thing to hear Grandad shout from the bathroom: "_". | help, no paper, oops, it's blocked | bring the big spoon, it's a girl, timber, fetch the vicar
The world's least popular Christmas cracker joke ends with the word _. | bottom, sprout, turkey, dad | mortgage, moist, drainage, sorry
Instead of a star, the Three Wise Men accidentally followed a _. | plane, bus, cow, torch | kebab van, disco ball, man called gary, lost duck
This year's most disappointing present: a second-hand _. | toothbrush, sock, jumper, book | sandwich, bath sponge, candle, tissue
Santa's secret hobby, now that the children are asleep: _. | sleeping, dancing, fishing, knitting | competitive ironing, arm wrestling, moonlighting as a bin man, tap dancing
A new Olympic sport, invented at our house on Boxing Day: _. | sleeping, eating, burping, snoring | synchronised snoring, sofa diving, sprout putting, competitive sighing
Mum opened the oven, screamed, and said, "Who put the _ in here?" | cat, presents, phone, dog | snowman, grandad, wifi, neighbours
The secret ingredient in Gran's gravy is _. | love, wine, salt, marmite | spite, more gravy, pond, a tiny bit of dave
A sign you should never see at Santa's grotto: "_". | closed, no children, beware of the santa, sold out | santa bites, all sales final, wet elf, please wipe your reindeer
The snowman's dating profile says he's looking for someone _. | cold, cool, warm, nice | with a freezer, who won't melt under pressure, chilly but solvent, with arms
What the fairy on top of the tree is really thinking: "_". | ouch, help, i'm bored, get me down | this is not in my contract, i can see your bald spot, that's a big needle, wheee
Next door's Christmas lights are so tacky, they now include a flashing _. | santa, reindeer, bum, elvis | toilet, nativity, prime minister, sausage
The new smell of Christmas, now sold as a candle: _. | sprouts, turkey, feet, farts | uncle, warm batteries, damp carol singer, panic
Something you should never say while opening a present: "_". | i hate it, how much was it, i've got one, is that it | who died, did you keep the receipt, my dog has this, get out
The choir sang beautifully until the man at the back began to _. | cough, cry, laugh, snore | yodel, unwrap a pie, slowly deflate, beatbox
Dad's New Year's resolution is to finally stop _. | snoring, drinking, farting, eating | fighting the hoover, wearing capes, being a goose, barking
Santa's little helpers have been replaced by a cheaper team of _. | robots, monkeys, dogs, children | wasps, uncles, nine confused hens, estate agents
`);

/** the big board: a short phrase and its three top answers. The rest still count for a little */
export const BOARD = read(`
Christmas _ | tree, day, dinner, pudding, cracker=crackers, card=cards, eve, carol=carols, jumper, cake | sprout
Snow _ | man, ball, flake=flakes, white, drop, storm, board, plough, shoe=shoes | goose
Father _ | christmas, ted, time, figure, in law, hood, land | brown
Mince _ | pie=pies, meat, words, and tatties=and potatoes, beef | off
Hot _ | dog=dogs, chocolate, water bottle, water, potato, tub, cross bun=cross buns, air balloon | mess
Party _ | hat=hats, popper=poppers, time, games=game, food, animal, bag=bags, dress | pooper
Winter _ | wonderland, olympics, coat, sun, solstice, sports, tyres | knickers
Jingle _ | bells=bell, all the way, bell rock | bum
Roast _ | potatoes=potato, beef, chicken, dinner, turkey, lamb, parsnips | uncle
Boxing _ | day, gloves=glove, ring, match, kangaroo | hare
Paper _ | plane=aeroplane, hat=hats, clip, chain=chains, bag, plate, round, boy, cut | badger
Chocolate _ | cake, bar, orange, biscuit, button=buttons, egg, coin=coins, log, milk | teapot
Secret _ | santa, agent, garden, service, admirer, recipe, weapon | sprout
Red _ | nose, wine, squirrel, card, carpet, cabbage, bull, hot, robin | pants
Dressing _ | gown, up, table, room, down | goose
Board _ | game=games, room, walk, meeting, of directors, stiff | granny
Ice _ | cream, cube=cubes, skating=skate=skates, age, lolly, berg, bucket, rink, cap | badger
Candle _ | light, stick, wax, in the wind, wick | sandwich
Santa _ | claus, hat, baby, clause, fe, monica, suit | pants
Cold _ | feet, turkey, war, play, sore, shoulder, water, weather | bottom
Family _ | tree, fortunes, guy, game=games, dinner, car, photo, reunion, feud | hamster
Bath _ | room, tub, time, mat, robe, water, bomb, towel | otter
Football _ | match, boots, pitch, team, club, player, shirt | nun
Cheese _ | board, cake, burger, toastie, and wine, and onion, and pickle, cracker=crackers, grater, sandwich | trousers
`);

/** double or nothing: a very short phrase to match with one other person */
export const PAIR = read(`
Silent _ | night, but deadly, movie=film, witness, disco |
Salt and _ | pepper, vinegar | 
Fish and _ | chips, custard |
Merry _ | christmas, go round, men, wives |
Jack _ | frost, and jill, and the beanstalk, in the box, sparrow, pot |
Turkey _ | dinner, sandwich=sandwiches, twizzlers, leg, curry |
Reindeer _ | games, antlers, food, poo, sleigh |
Gingerbread _ | man=men, house, latte |
Brussels _ | sprouts=sprout, belgium, airport |
Stocking _ | filler=fillers, up, foot |
Snowed _ | in, under, on |
Mulled _ | wine, cider, over |
Sleigh _ | bells=bell, ride, me |
Wrapping _ | paper, up, present=presents |
Fairy _ | lights, tale, godmother, liquid, cake=cakes, dust |
Happy _ | new year, birthday, days, christmas, feet, families, hour |
Bread and _ | butter, water, jam, cheese |
Tea _ | time, pot, bag, towel, cake, party, spoon |
Dad _ | joke=jokes, dancing, bod |
Pantomime _ | dame, horse, cow, villain |
Cheeky _ | monkey, chops, devil |
Best _ | friend=friends, man, before, wishes, of luck, in show |
Remote _ | control, island, working |
Old _ | man, age, macdonald, lady, school, trafford, news |
`);
/** the same thing in other words, wherever it turns up */
export const ALIKE = ['bum bottom backside bott behind botty derriere rear', 'toilet loo bathroom lavatory lav bog wc', 'dad daddy father papa', 'mum mummy mother mam mom mama', 'gran granny grandma nan nana nanna nanny grandmother', 'grandad grandpa granddad gramps grandfather', 'tv telly television', 'sweets sweeties candy', 'christmas xmas crimbo', 'pants underpants knickers undies boxers underwear', 'fart trump wind guff', 'farting trumping', 'poo poop dung', 'phone mobile iphone', 'santa santaclaus fatherchristmas', 'jumper sweater pullover', 'tummy belly stomach', 'mouse mice', 'cup mug', 'dog puppy doggy', 'cat kitten kitty', 'car motor', 'laptop computer pc', 'beer lager ale', 'nose conk hooter', 'baby infant', 'child kid', 'children kids', 'false teeth dentures', 'sofa settee couch', 'rubbish trash garbage', 'bin dustbin wheeliebin', 'biscuit cookie', 'biscuits cookies'].map(l => l.split(' '));
