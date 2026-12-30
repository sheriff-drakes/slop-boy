# SLOP BOY

![SLOP BOY](docs/img/console-he.jpg)

קונסולה ידנית שמשחקים בה את SLOP GAMES מתוך FiveM. הדמות מחזיקה אותה ביד וכולם רואים. כשבוחרים משחק הוא נפתח גדול על המסך.
עובד עם Qbox, עם QBCore וגם בלי framework. כתוב ל-Legacy ול-GTAV Enhanced, ורץ בשרת Qbox על Enhanced.

## התקנה

1. מעתיקים את התיקייה `slop_gameboy` ל-`resources`, בלי לשנות את השם שלה.
2. מוסיפים ל-`server.cfg` את השורה `ensure slop_gameboy`, אחרי ה-framework והאינוונטורי.
3. רוצים אותה כפריט? מדביקים את `install/ox_inventory.lua` (Qbox) או את `install/qb-core.lua` (QBCore), ומעתיקים את `install/slop_gameboy.png` לתיקיית התמונות של האינוונטורי.

מוציאים מהכיס בלחיצה על הפריט באינוונטורי, עם F9 או עם `/gameboy`. צריך שהפריט יהיה עליכם (`NeedItem = false` מבטל את זה).

## איך זה עובד

- **מוציאים**: הדמות שולפת את הקונסולה מהכיס ומחזיקה אותה ביד אחת, כמו טלפון. כשלוחצים על כפתורים או כשנפתח משחק היא מחזיקה בשתי ידיים (אנימציות הטלפון של GTA). על המסך היא קטנה, בפינה.
- **הולכים ובוחרים**: אפשר ללכת, לעמוד, להסתכל מסביב, להיכנס לרכב כנוסע ולדבר ברדיו. בוחרים משחק עם החצים.
- **משחקים**: Enter פותח את המשחק בגדול. הדמות נעצרת, מורידה את הראש ולוחצת, והמקלדת והעכבר שייכים למשחק.
- **מפסיקים**: חוזרים להליכה עם הקונסולה ביד. Backspace, או עוד לחיצה על הפריט, מחזיר אותה לכיס.
- היא נעלמת לבד כשחוטפים מכה, נופלים, שוחים, שולפים נשק, נוהגים, או כשהפריט יוצא מהאינוונטורי.

## קישור לאתר

בשורה שלמעלה ובמסך הטעינה יש קישור לאתר המלא. הוא נפתח בדפדפן של השחקן, מחוץ למשחק (`Config.Site`, `false` מכבה).

## משחקי רטרו ושיאים
- שני מדפים בקונסולה: משחקי סלופ (תמיד ראשון) ורטרו. חץ למעלה או למטה מחליף מדף.
- הרטרו יושב בתוך הסקריפט (`html/arcade`) ועובד בלי אתר: Philip Runs, Burger Stack, Long Dog, Jailbreak.
- טבלת שיאים אחת לכל השרת, שמורה בשרת בלי מסד נתונים. מי שנכנס לעשרת הראשונים כותב שם, ושיא חדש מוצג לכל מי שמחובר (`Config.Announce`).
- שם לא מתאים: בחלון השרת `gameboyscores` מראה מי מאחורי כל שם, ו-`gameboyscores philip 1` מוחק שורה.
- כיבוי: `Config.Retro = false`.
- הקונסולה יוצאת רק כשהידיים פנויות: בלי נשק, בלי טלפון ובלי משהו ביד (`Config.FreeHands`).
- בדיקה: `lua5.4 tests/scores.lua`.
- Philip Runs הוא המשחק של GrapeSeed מתוך Street Rivals. צלילי הקפיצה והמאה הם של Chromium (רישיון BSD), המוזיקה והאפקטים נוצרו ב-ElevenLabs עבור Street Rivals.

## להזמין חבר

במשחק שיש בו חדרים לוחצים על **Invite** בשורה שלמעלה ובוחרים מישהו שעומד קרוב (`Config.Invite`, במטרים) ויש עליו קונסולה. אצלו קופץ כרטיס, ו-J (`InviteKey`) פותח לו את המשחק ישר בחדר שלכם. קוד החדר נלקח מהמשחק לבד. אם הוא לא נמצא, יש מקום להקליד אותו.

## שליטה

| פעולה | מקלדת | שלט |
| --- | --- | --- |
| לבחור משחק | חצים או גלגלת העכבר | צלב |
| להתחיל | Enter או קליק שמאלי | X |
| להחזיר לכיס | Backspace | B |
| לצאת ממשחק | להחזיק ESC, או הכפתור למעלה | להחזיק View |

לחיצה קצרה על ESC בתוך משחק שייכת למשחק. אם משהו נתקע: `gameboy_close` ב-F8.
בזמן משחק המקלדת שייכת למשחק, אז כפתור הדיבור של השרת לא עובד עד שיוצאים.

## הגדרות

הכול ב-`config.lua`, עם הסבר ליד כל שורה:

- `Locale`: `'en'` או `'he'`, רק למילים של הקונסולה. רוב המשחקים בעברית.
- `NeedItem`: האם חייבים את הפריט בכיס. `Side`: באיזו פינה היא יושבת.
- `Allow`, `Deny`, `Order`: אילו משחקים מופיעים ובאיזה סדר.
- `Extra`: להוסיף משחק משלכם.

## משחקים שכבויים כרגע

הם לא מופיעים בתפריט, כדי שאף אחד לא יגיע למסך שלא עובד. אחרי שהאתר של המשחק משתנה, מוסיפים את השם שלו ל-`Config.ForceGames`.

| משחק | למה | מה צריך לשנות באתר שלו |
| --- | --- | --- |
| `seedwars` | האתר לא מרשה להציג אותו בתוך דף אחר | להוריד `X-Frame-Options`, ולשנות `frame-ancestors` |
| `elementa` | אותו דבר | לשנות `frame-ancestors` |
| `bars` | בלי זיהוי דיבור הוא לא נותן לשחק, ובדפדפן של FiveM אין זיהוי דיבור | לתת לשחק גם בלי זיהוי דיבור |

ב`nichushim` מסבירים בקול, אבל ניחוש נספר רק אם מקלידים אותו.

## לסקריפטים אחרים

- `exports.slop_gameboy:open()`, `:close()`, `:isOpen()`, `:isPlaying()`
- אירוע בצד הלקוח: `slop_gameboy:playing` עם שם המשחק, או `nil` כשיוצאים

## לעבוד על העיצוב

פותחים את `html/index.html` בדפדפן רגיל, והקונסולה עולה בלי FiveM. ה-FiveM של Enhanced מריץ Chromium 103, אז לא להשתמש ב-CSS או JS חדשים ממנו.

הדגם, ההחזקה והציורים של הקונסולה נעשו בשביל המשאב הזה. הפונטים Fredoka ו-Rubik ברישיון OFL.

## Shows (מלך הפריסטייל, באנגלית)

In Freestyle King the bar has a **Go live** button. While it is on, people within `Config.Show` metres hear the beat (louder when closer), see the
words over the player's head in time with the beat, and cheer with `Y`. The rap itself is the server's own voice chat: the player's voice is open
from two beats before the first line until the round ends or is paused (`Config.ShowMic`). A round that starts at the same place within three
minutes is a battle: it shows the score to beat, and who took it.

- The words and the beat's file name go through the server, once per round, and every player starts the beat from the server's clock.
- The crowd's beat waits `Config.ShowDelay` ms for the voice. Each player: `/gameboyshow delay 300`, `/gameboyshow volume 60` (0 = no shows).
- A beat the player built or uploaded stays on their side: the crowd sees the words and hears the voice only.
- The round is read from the game's own page (`window.engine` and the rows on the screen, `html/show.js`). If the site changes those, shows stop working and the game goes on.
- Test: `lua5.4 tests/show.lua`.
