fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'slop_gameboy'
description 'SLOP BOY: a handheld console with the SLOP GAMES web games'
author 'SLOP GAMES'
version '1.0.0'

shared_scripts { 'config.lua', 'locales.lua' }
client_scripts { 'client/hands.lua', 'client/main.lua', 'client/props.lua', 'client/show.lua' }
server_scripts { 'server/main.lua', 'server/show.lua', 'server/scores.lua' }

ui_page 'html/index.html'
files {
    'html/index.html',
    'html/*.js',
    'html/style.css',
    'html/fonts/*.woff2',
    'html/arcade/index.html',
    'html/arcade/*.js',
    'html/arcade/arcade.css',
    'html/arcade/img/*.png',
    'html/arcade/snd/*.ogg',
    'html/img/*.webp',
    'html/img/covers/*.webp',
}

-- the console in the hand and the way of holding it. stream = Legacy, stream_enhanced = GTAV Enhanced
data_file 'DLC_ITYP_REQUEST' 'stream/slop_gameboy.ytyp'
