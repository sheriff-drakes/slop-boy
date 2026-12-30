-- Words the game itself shows. The console's own words are in html/i18n.js
local words = {
    en = {
        key = 'SLOP BOY: take out the console',
        help = 'Take out the SLOP BOY',
        view = 'See yourself playing, the way others see you',
        join = 'SLOP BOY: accept an invitation',
        cheer = 'SLOP BOY: cheer at a show',
        show = 'Shows near you: how loud, and how late the beat is',
        no_item = 'You do not have a SLOP BOY on you',
        driving = 'Not while driving',
        hands = 'Your hands are full',
        busy = 'You cannot play right now',
    },
    he = {
        key = 'סלופ בוי: להוציא את הקונסולה',
        help = 'להוציא את הסלופ בוי',
        view = 'לראות איך אחרים רואים אותך משחק',
        join = 'סלופ בוי: לקבל הזמנה',
        cheer = 'סלופ בוי: לפרגן במופע',
        show = 'מופעים לידך: עוצמה, ואיחור של הביט',
        no_item = 'אין לך סלופ בוי בכיס',
        driving = 'לא בזמן נהיגה',
        hands = 'הידיים שלך תפוסות',
        busy = 'אי אפשר לשחק כרגע',
    },
}

function L(k) return (words[Config.Locale] or words.en)[k] or words.en[k] end
