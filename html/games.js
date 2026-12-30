/* The cartridges, best solo games first. This is the only list: config.lua turns games on or off and changes the order.
   name / who / line: [English, Hebrew]. who = how many people it takes.
   mic  = 'need' (no real game without one) | 'nice' (voice makes it better, it works without) | 'type' (talk with a mic, but guesses count only when typed:
         FiveM's browser has no speech recognition)
   room = how the game's own invite link ends, before the room code. A game with it gets the Invite button
   off  = why it can't be played inside FiveM today (README), so it is not in the menu: 'frame' the site refuses to be shown inside another page,
         'speech' it lets nobody play without the browser's speech recognition. Config.ForceGames turns one on after its site was changed. */
window.SLOP_GAMES = [
  { id: 'freestyle', url: 'https://freestyle.grapeseedstudios.com/', name: ['Freestyle King', 'מלך הפריסטייל'], who: ['Solo', 'לבד'], mic: 'nice', line: ['A ball bounces on the beat. You bring the rhyme.', 'כדור קופץ על הביט, ואתם חורזים'] },
  { id: 'pizzaburger', url: 'https://pizzaburger.grapeseedstudios.com/', name: ['Pizza Burger', 'פיצה בורגר'], who: ['Solo', 'לבד'], line: ['First shift. Half pizzeria, half burger joint.', 'משמרת ראשונה, חצי פיצרייה וחצי המבורגרייה'] },
  { id: 'tironut', url: 'https://tironut.grapeseedstudios.com/', room: '?ritok=', name: ['Tironut Ganon', 'טירונות גנון'], who: ['Solo or 2 players', 'לבד או עם חבר'], line: ['Boot camp, from the bus to the last day.', 'מהאוטובוס ועד שבירת דיסטנס'] },
  { id: 'killstreamer', url: 'https://killthestreamer.grapeseedstudios.com/', name: ['Kill the Streamer', 'חסל את הסטרימר'], who: ['Solo', 'לבד'], age: '16+', line: ['You came to visit him in the middle of a live.', 'באתם לבקר אותו באמצע לייב'] },
  { id: 'bubbles', url: 'https://bubbles.grapeseedstudios.com/', room: '?room=', name: ['Slop Bubbles', 'בועות הסלופ'], who: ['1 to 30 players', 'לבד או עד 30'], line: ['Four short, silly 3D games.', 'ארבעה משחקים קצרים וטיפשיים'] },
  { id: 'guesswho', url: 'https://minofel.grapeseedstudios.com/', room: 'r/', name: ['Who Falls?', 'מי נופל?'], who: ['2 players', '2 שחקנים'], mic: 'nice', line: ['Guess the face, one on one.', 'נחש מי, אחד על אחד'] },
  { id: 'paint', url: 'https://paint.grapeseedstudios.com/', room: '?j=', name: ['Slop Paint', 'צייר סלופ'], who: ['2 to 12 players', '2 עד 12'], line: ['Five drawing games for friends.', 'חמישה משחקי ציור לחברים'] },
  { id: 'bars', url: 'https://bars.grapeseedstudios.com/', room: '?room=', name: ['Bars', 'בארים'], who: ['2 to 4 players', '2 עד 4'], mic: 'need', off: 'speech', line: ['A rap battle, and the crowd decides.', 'קרב ראפ, והקהל מחליט'] },
  { id: 'tagid', url: 'https://tagid.grapeseedstudios.com/', room: '?r=', name: ['Tagid Rega', 'תגיד רגע'], who: ['3 to 8 players', '3 עד 8'], mic: 'nice', line: ['Your recordings turn into a silent film.', 'ההקלטות שלכם הופכות לסרט אילם'] },
  { id: 'nichushim', url: 'https://nichushim.grapeseedstudios.com/', room: '?r=', name: ['Guess It', 'ניחושים'], who: ['4 players or more', '4 ומעלה'], mic: 'type', line: ['Explain it without saying the word.', 'להסביר בלי להגיד את המילה'] },
  { id: 'kesher', url: 'https://kesher.grapeseedstudios.com/', room: '?r=', name: ['Kesher', 'קשר'], who: ['4 to 12 players', '4 עד 12'], mic: 'need', line: ['Foxes against owls, one word at a time.', 'שועלים נגד ינשופים, מילה אחת בכל פעם'] },
  { id: 'karton', url: 'https://karton.grapeseedstudios.com/', room: '?r=', name: ['Cardboard City', 'עיר הקרטון'], who: ['3 to 12 players', '3 עד 12'], mic: 'nice', line: ['Mafia and Spy on a cardboard street.', 'מאפיה ומרגל ברחוב מקרטון'] },
  { id: 'seedwars', url: 'https://seedwarsgame.com/', name: ['SeedWars', 'סיד וורס'], who: ['1 to 75 players', 'לבד או עד 75'], off: 'frame', line: ['A land war on one live map.', 'מלחמת שטחים על מפה אחת'] },
  { id: 'elementa', url: 'https://elementa.grapeseedstudios.com/', name: ['Elementa', 'אלמנטה'], who: ['1 to 4 players', 'לבד או עד 4'], off: 'frame', line: ['Fire, water, earth or air.', 'אש, מים, אדמה או אוויר'] },
];
/* The arcade: small games that live inside this resource (html/arcade) and work without any website. Their scores belong to the server you play on. */
window.SLOP_RETRO = [
  { id: 'philip', retro: true, name: ['Philip Runs', 'פיליפ רץ'], who: ['Solo', 'לבד'], line: ['He runs. The desert fights back.', 'פיליפ רץ, והמדבר זורק עליו דברים'] },
  { id: 'stack', retro: true, name: ['Burger Stack', 'מגדל בורגר'], who: ['Solo', 'לבד'], line: ['Falling ingredients. Fill a row, it gets eaten.', 'מצרכים נופלים, ושורה מלאה נאכלת'] },
  { id: 'dog', retro: true, name: ['Long Dog', 'כלב נקניק'], who: ['Solo', 'לבד'], line: ['Every sausage makes him longer.', 'כל נקניקייה מאריכה אותו'] },
  { id: 'jail', retro: true, name: ['Jailbreak', 'בריחה מהכלא'], who: ['Solo', 'לבד'], line: ['Break the wall, free the prisoners.', 'שוברים את הקיר ומשחררים את האסירים'] },
].map((g) => ({ ...g, url: `arcade/index.html?g=${g.id}` }));
