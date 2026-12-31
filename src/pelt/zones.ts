import { Build, type Zone } from './track';
/** what a gift holds */
const BELLS = 0, SHIELD = 1, SHOES = 2, MAGNET = 3, GUST = 4;

// The way through each zone, drawn from left to right with the pen in track.ts. The ground goes all the way; ledges (over) are other ways through, usually quicker and always harder to stay on.
// After changing one, run: npm run gametest -- pelt   Computer runners of all three levels have to get home.
function downs(): Zone {
  const z = new Build(0, 0);
  z.flat(900).bells(-420, 5).rise(500, -120).bells(-350, 4).flat(300).hill(800, 150).walk(200, 90).flat(500).bells(-420, 4)
    .rise(700, -260).flat(260).pad(-40).loop(270).flat(420).bells(-300, 3).gift(-60, SHIELD)
    .spring(260, 33).over(420, 430, b => b.flat(700).bells(-620, 6).hill(600, 120).flat(400).gift(-250, SHOES).rise(700, -150).flat(500).bells(-420, 5).ramp(260, 120)).gold(900, 780)
    .flat(700).walk(-150).hill(900, -170).bells(-560, 4, 46, 60).flat(500).pin(-200).flat(500).bells(-350, 4).rise(600, 220).flat(300)
    .pad(-100, 34).ramp(480, 170).arc(40, 640, 140, 7).gap(700, -60).flat(900).walk(-420).walk(-200).bells(-800, 4).slide(1300, -620).bells(-1050, 9, 46, 100).flat(500).pad(-300)
    .loop(300).flat(720).loop(240).flat(500).bells(-350, 4).crate(-60, 2).flat(500).gift(-240, GUST)
    .rise(700, 240).fly(-100).flat(400).fly(-60, 150).step(150).flat(600).bells(-450, 5).spike(-60, 120).flat(500)
    .over(200, 300, b => b.flat(420).bells(-370, 5).gap(260, 130).flat(420).bells(-370, 5).gap(280, 120).flat(500).gift(-240, MAGNET).slide(900, -420).flat(300).ramp(300, 130))
    .flat(400).spring(-500, 30, 12).flat(700).walk(-150).hill(700, 130).hill(700, 170).bells(-560, 6, 46, 80).flat(300).gap(320).flat(960).bells(-800, 6).gap(340).flat(900).pin(-300)
    .rise(500, -200).slide(1500, -760).bells(-1200, 10, 46, 105).hill(900, 260).flat(300).pad(-140).loop(330).flat(700).gift(-300, BELLS).walk(-80)
    .spring(120, 40, 14).gold(780, 1010).over(900, 700, b => b.flat(900).bells(-800, 8).fly(-200).hill(700, -140).flat(600).gift(-200, SHIELD).ramp(300, 140))
    .flat(600).hill(1000, -240).bells(-660, 5, 46, 80).hill(900, -200).flat(500).walk(-200).walk(60).flat(600).crate(-200, 3).flat(500)
    .slide(1100, -560).bells(-900, 7, 46, 110).rise(1000, 520).flat(400).walk(-200).flat(500).spring(-200, 34, 16).over(700, 480, b => b.flat(800).bells(-700, 8).gift(-60, SHOES).hill(700, 150).flat(500).ramp(280, 130))
    .flat(700).pin(-200).hill(900, -240).bells(-650, 5, 46, 80).hill(900, 240).flat(500).walk(-250).gap(340).flat(900).bells(-750, 7).crate(-60, 2).flat(500).fly(-150).rise(700, -200).flat(300).pad(-80, 36).loop(360).flat(600).walk(-150)
    .rise(800, 300).flat(200).pad(-60, 38).ramp(540, 190).arc(80, 900, 190, 9).gap(1100, -120).flat(900).bells(-500, 4).slide(1500, -700).bells(-1200, 9, 46, 110).flat(300)
    .loop(280).flat(720).loop(280).flat(720).loop(280).flat(1300).bells(-1100, 10, 46, 90).flat(1500);
  return z.done({ id: 'downs', name: 'Conker Downs', what: 'Chalk hills, loops and a very long way down', ice: false, par: 48, finish: z.x - 1250 });
}
function pier(): Zone {
  const z = new Build(0, 0);
  z.flat(900).bells(-420, 5).flat(400).bump(-60, 330).walk(-250).flat(500).spring(-200, 31).arc(-150, 500, 260, 6, 200).flat(500).hill(700, 200).flat(300)
    .over(100, 380, b => b.flat(600).bells(-520, 6).slide(700, -200).rise(500, 240).bells(-420, 5).flat(400).gift(-200, SHOES).rise(700, 260).slide(600, -120).flat(300).ramp(300, 150))
    .flat(800).walk(-500).pin(-120).flat(400).gap(330).flat(760).bells(-620, 6).gap(360).flat(600).walk(-200).pad(-60).loop(260).flat(240).gift(-90, SHIELD)
    .flat(400).flat(200).gun(-60, 30, 25).gap(1100, -40).arc(-1000, 900, 330, 8, 60).flat(900).bells(-500, 5).bump(-150, 300, 70).bump(130, 420, 70).bump(400, 300, 70).gold(130, 760).flat(700).fly(-420, 140)
    .rise(800, 420).bells(-640, 7, 46, 80).flat(260).slide(900, -460).rise(700, 330).slide(1100, -560).bells(-900, 8, 46, 100).flat(300).loop(320).flat(720).loop(250).flat(500).crate(-150, 2)
    .flat(400).spike(-160, 120, 2.6).flat(400).spike(-160, 120, 2.6).flat(500).gift(-260, GUST).bells(-180, 3).spring(200, 38).over(340, 640, b => b.flat(600).bells(-520, 6).gap(300, 60).flat(500).fly(-200).gap(300, 60).flat(600).gift(-250, MAGNET).bells(-150, 3).slide(1000, -520).flat(400).ramp(280, 130)).gold(1650, 1080)
    .flat(800).walk(-400).walk(-200).belt(-300, 300, 0).flat(500).gap(380).flat(760).bells(-640, 6).gap(400, 60).flat(760).bells(-640, 6).gap(400, 60).flat(700).pin(-250)
    .rise(600, -160).flat(300).gun(-40, 25, 33).gap(1300, 380).arc(-1200, 1100, 420, 9, 420).flat(700).bells(-480, 5).slide(1600, -820).bells(-1300, 11, 46, 105).hill(900, 280).flat(300).pad(-100)
    .loop(340).flat(600).walk(-200).bump(60, 340).flat(600).gift(-300, SHOES).hill(700, 180).hill(700, 180).bells(-600, 6, 46, 90).flat(400).crate(-120, 3).flat(500).fly(-100, 150)
    .slide(1200, -640).bells(-1000, 8, 46, 110).rise(900, 460).flat(400).bump(0, 330, 65).bump(320, 440, 65).bump(640, 330, 65).flat(900).walk(-500).walk(-150).gun(-20, 32, 27).flat(1200).bells(-700, 6).pin(-120).flat(500)
    .gap(360).flat(860).bells(-700, 6).gap(360).flat(700).gift(-300, SHIELD).hill(900, -260).hill(900, 280).flat(400).spike(-150, 120, 2.4).flat(600)
    .rise(700, 300).flat(260).pad(-80, 38).ramp(540, 190).arc(80, 900, 200, 9).gap(1100, -150).flat(800).bells(-450, 4).slide(1000, -480).flat(200).loop(260).flat(720).loop(300).flat(720).loop(340).flat(2700).bells(-2500, 10, 46, 90);
  return z.done({ id: 'pier', name: 'Penny Pier', what: 'Cannons, bumpers and a roller coaster at dusk', ice: false, par: 50, finish: z.x - 1250 });
}
function pass(): Zone {
  const z = new Build(0, 0);
  z.flat(900).bells(-420, 5).slide(1300, -560).bells(-1050, 9, 46, 100).hill(800, 240).flat(400).walk(-150).flat(400).pin(-100).hill(900, -260).bells(-640, 6, 46, 80).hill(900, -260).flat(400).gift(-200, SHIELD)
    .fan(200, 260, 760).over(330, 620, b => b.flat(700).bells(-600, 7).slide(900, -300).hill(700, 200).flat(400).gift(-200, SHOES).slide(900, -260).ramp(300, 160)).gold(200, 860)
    .flat(800).walk(-250).flat(500).gap(380).flat(500).bells(-400, 4).spike(-40, 110).flat(500).rise(800, 340).fly(-150).flat(200).step(150).flat(500).bells(-420, 5).slide(1700, -900).bells(-1450, 12, 46, 110).flat(300)
    .loop(340).flat(500).bells(-380, 4).crate(-60, 2).flat(500).spike(-150, 120, 2.4).flat(500).spike(-150, 120, 2.4).flat(500).gift(-250, GUST)
    .hill(800, -300).hill(800, 260).hill(800, -300).bells(-560, 5, 46, 70).flat(300).gap(420).flat(500).walk(-150).fan(100, 280, 900).over(280, 760, b => b.flat(500).bells(-420, 5).gap(320, 40).flat(400).fly(-150).gap(320, 40).flat(400).gift(-180, MAGNET).slide(1300, -640).bells(-1000, 8, 46, 100).flat(200).ramp(300, 140))
    .flat(900).pin(-350).flat(600).walk(-300).hill(700, 160).flat(500).gap(400, -60).flat(760).bells(-640, 6).gap(420, -60).flat(700).walk(-250).flat(300).pad(-80).loop(300).flat(720).loop(300).flat(400).gift(-150, BELLS)
    .rise(700, 260).flat(300).slide(2200, -1200).bells(-1900, 16, 46, 105).flat(260).pad(-60, 40).ramp(560, 220).arc(120, 1100, 220, 10).gap(1350, -260).gold(-700, 760).flat(1000).bells(-600, 5).walk(-250)
    .hill(1000, -340).hill(1000, -340).flat(400).crate(-120, 3).flat(500).spring(-100, 36, 12).flat(400).fly(-200, 160).flat(700).pin(-300).spike(40, 120, 2.4).flat(500)
    .hill(900, 340).hill(900, 340).bells(-700, 7, 46, 80).flat(500).crate(-150, 2).flat(500).gift(-200, SHOES).fan(150, 260, 700).over(300, 560, b => b.flat(900).bells(-800, 9).fly(-250).rise(700, 200).flat(500).ramp(300, 140))
    .flat(900).walk(-500).walk(-200).pin(60).flat(600).gap(380).flat(800).bells(-650, 6).gap(380).flat(600).slide(1200, -600).rise(1200, 560).bells(-1000, 8, 46, 100).flat(500).fly(-100, 150)
    .rise(900, 420).flat(300).slide(1800, -950).bells(-1500, 13, 46, 105).flat(200).loop(360).flat(720).loop(280).flat(2700).bells(-2500, 10, 46, 90);
  return z.done({ id: 'pass', name: 'Frostbite Pass', what: 'Ice underfoot and nothing to hold on to', ice: true, par: 46, finish: z.x - 1250 });
}
function works(): Zone {
  const z = new Build(0, 0);
  z.flat(900).bells(-420, 5).flat(500).belt(-450, 700, 7).walk(-100).flat(500).crate(-100, 2).flat(400).step(150).flat(500).bells(-420, 5).spike(-60, 120, 2.2).flat(500).step(150).flat(400).step(-300).flat(500).pad(-60).loop(290).flat(400).gift(-180, SHIELD)
    .fan(150, 260, 800).over(280, 660, b => b.flat(500).belt(-450, 440, 8).bells(-420, 5).gap(300, 50).flat(500).belt(-450, 440, 8).gift(-200, SHOES).gap(300, 50).flat(600).fly(-200).slide(1000, -480).flat(300).ramp(300, 150)).gold(150, 900)
    .flat(900).walk(-500).walk(-250).pin(-20).flat(500).gap(360).flat(820).belt(-700, 500, -4).gap(360).flat(500).bells(-420, 5).belt(-480, 460, 7).gun(-50, 27, 31).gap(1150, 260).arc(-1050, 950, 400, 8, 300).flat(700).bells(-450, 4).fly(-100, 150)
    .slide(1300, -640).bells(-1050, 9, 46, 100).flat(260).loop(310).flat(720).loop(250).flat(500).crate(-150, 3).flat(400).spike(-200, 120, 2).flat(350).spike(-180, 120, 2).flat(350).spike(-180, 120, 2).flat(500).gift(-250, GUST)
    .bump(100, 320, 65).bump(360, 440, 65).bump(620, 320, 65).gold(360, 800).flat(900).walk(-450).walk(-200).rise(700, 280).flat(400).gap(380, 60).flat(800).belt(-600, 500, 7).gap(420, 60).flat(700).bells(-560, 6).pin(-100)
    .slide(1700, -900).bells(-1400, 12, 46, 110).flat(260).pad(-60).loop(350).flat(500).spring(-150, 38, 10).over(300, 620, b => b.flat(800).bells(-700, 8).gift(-60, MAGNET).slide(900, -380).flat(300).ramp(280, 130))
    .flat(900).walk(-300).crate(-60, 2).flat(700).spike(-250, 120, 2.2).step(150).flat(500).fly(-150, 160).flat(400).step(-150).flat(500).rise(700, 300).flat(260).pad(-70, 38).ramp(540, 190).arc(80, 900, 200, 9).gap(1100, -140).flat(900).bells(-500, 5).gift(-60, SHIELD)
    .slide(1000, -480).rise(900, 420).flat(500).belt(-450, 420, 9).crate(60, 3).flat(700).walk(-250).spike(0, 120, 2).flat(500).step(150).flat(500).bells(-420, 5).step(-150).flat(400).gun(-60, 28, 30).gap(1150, 100).flat(800).bells(-650, 6).walk(-150).gift(-40, BELLS)
    .slide(1300, -640).flat(200).loop(280).flat(720).loop(330).flat(900).bells(-700, 8);
  const boss = z.x + 1500; z.flat(4600);
  return z.done({ id: 'works', name: 'The Fur Coat Factory', what: 'Belts, steam and the Baroness herself', ice: false, par: 62, finish: z.x - 1250, boss });
}
let made: Zone[] | null = null;
/** all four, drawn the first time they are asked for */
export const zones = (): Zone[] => made || (made = [downs(), pier(), pass(), works()]);
export const ZONES = ['downs', 'pier', 'pass', 'works'];
export const NAMES = ['Conker Downs', 'Penny Pier', 'Frostbite Pass', 'The Fur Coat Factory'];
