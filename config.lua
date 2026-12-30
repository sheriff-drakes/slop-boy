Config = {}

Config.Locale = 'en'            -- 'en' or 'he': the console's own words. The games themselves are in Hebrew

-- ways to take it out ---------------------------------------------------------------------------------
Config.Command = 'gameboy'      -- /gameboy. false = no command (then only the item opens it)
Config.Key     = 'F9'           -- each player can change it in GTA settings > Key Bindings > FiveM. '' = no key until they pick one
Config.Item    = 'slop_gameboy' -- usable item (ox_inventory, qb-inventory, Qbox). false = no item. See the install folder
Config.NeedItem = true          -- the command and the key work only with the item in the pocket. false = everybody has one

-- games. The ids are in html/games.js -------------------------------------------------------------------
Config.Allow = {}               -- only these, for example { 'pizzaburger', 'freestyle' }. Empty = all
Config.Deny  = {}               -- all except these, for example { 'killstreamer' } (16+)
Config.Order = {}               -- these first, in this order. Empty = the order in html/games.js
Config.ForceGames = {}          -- 'seedwars', 'elementa', 'bars': switched off until their sites change, see README
Config.Extra = {                -- more games
    -- { id = 'mygame', url = 'https://example.com/', name = { 'My Game', 'המשחק שלי' }, who = { 'Solo', 'לבד' },
    --   line = { 'One short line.', 'שורה אחת קצרה' }, cover = 'img/covers/mygame.webp' },
}

-- the retro games: they live inside this resource, need no internet, and keep one score table per server ---------------
Config.Retro    = true          -- false = only the SLOP games
Config.Announce = 1             -- everybody online is told about a score that reaches this place or better. 1 = a new record only. false = nobody
-- wrong name on the table? In the server console: gameboyscores            shows every table and who is behind each name
--                                                gameboyscores philip 1   takes row 1 off.   gameboyscores philip all   empties the table

-- the screen ---------------------------------------------------------------------------------------------
Config.HoldMs   = 700           -- how long to hold ESC to leave a game (a short ESC belongs to the game)
Config.MaxRatio = 2.5           -- widest shape a game gets (21:9 = 2.33). Wider screens get dark sides
Config.Quick    = false         -- true = skip the start-up screen
Config.Side     = 'right'       -- 'right' or 'left': the corner it sits in while walking

-- the full site: a button on the bar and on the loading screen opens it in the player's own browser, outside the game ----
Config.Site = 'https://slop.grapeseedstudios.com/' -- https only. false = no link

-- inviting: in a game with rooms, the Invite button sends the room to somebody close by ------------------------
Config.Invite     = 25.0        -- how close they have to be, metres. false = no invites
Config.InviteTime = 25          -- seconds the invitation stays on their screen
Config.InviteKey  = 'J'         -- the key that accepts it. Each player can change it in GTA settings

-- shows: in Freestyle King the player can go live. People close by hear the beat, see the words over the player's head and cheer --------
Config.Show      = 20.0         -- how far a show is heard and seen, metres. false = no shows
Config.ShowMic   = true         -- the player's voice is open while the round runs (the game holds the keyboard, so nobody can hold the talk key)
Config.ShowDelay = 250          -- ms the crowd's beat waits for the voice, which arrives late. Each player: /gameboyshow delay 300
Config.ShowKey   = 'Y'          -- the key that cheers. Each player can change it in GTA settings

-- the character ------------------------------------------------------------------------------------------
Config.FreeHands = true         -- comes out only when the hands are empty: no weapon, no phone, nothing carried
Config.Driver    = false        -- can the driver play? Passengers always can
Config.CloseOnDamage = true     -- losing health puts the console away
Config.Distance  = 60.0         -- how far other players see it, metres
Config.Glow      = true         -- a faint light from the screen on the hands, at night only

-- how it is held, with GTA's own phone animations: one hand while walking about, both hands while pressing buttons or in a game.
-- pos / rot = where the console sits in the right hand (bone PH_R_Hand); the same spot fits both. /gameboytune changes them live
Config.Prop = {
    model = 'slop_gameboy_prop', bone = 28422, pos = vec3(-0.0073, -0.0169, 0.0037), rot = vec3(1.47, 2.2, 0.65),
    one  = { 'cellphone@', 'cellphone_text_read_base' },
    two  = { 'amb@code_human_wander_texting@male@base', 'static' },
    wide = { 'amb@code_human_wander_texting_fat@male@base', 'static' }, -- both hands, elbows out, for big characters
}
Config.Wide = {} -- ped models that use "wide", for example { 'a_m_m_fatlatin_01' }
Config.BothHands = 4000         -- both hands stay on it this long after the last button while walking, ms. In a game: always
Config.View = 'gameboyview'     -- /gameboyview: a camera round you, to see what other players see. false = no command
