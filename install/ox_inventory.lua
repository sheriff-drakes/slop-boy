-- Paste into ox_inventory/data/items.lua, and copy install/slop_gameboy.png to ox_inventory/web/images
['slop_gameboy'] = {
    label = 'SLOP BOY',
    weight = 300,
    stack = false,
    close = true,
    description = 'A handheld console full of SLOP GAMES',
    client = { event = 'slop_gameboy:use' },
},
