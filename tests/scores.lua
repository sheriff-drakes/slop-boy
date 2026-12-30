-- lua5.4 tests/scores.lua : the retro games' tables, with a made-up server around them
local H, state, now, out, kvp = {}, {}, 100000, {}, {}
Config = { Retro = true, Announce = 1 }
-- a small stand-in for json: the tables are only put away and taken back
local store = {}; json = { encode = function(t) store[#store + 1] = t; return '#' .. #store end, decode = function(s) return s == '[]' and {} or store[tonumber(s:sub(2))] end }
function RegisterNetEvent(n, f) H[n] = f end function AddEventHandler() end function RegisterCommand(_, f) H.cmd = f end
function GetGameTimer() return now end function Player(s) state[s] = state[s] or { slop_gameboy = true }; return { state = state[s] } end
function GetResourceState() return 'missing' end function GetPlayerName(s) return 'P' .. s end function GetPlayerIdentifierByType(s) return 'license:' .. s end function NameOf(s) return 'Nick' .. s .. ' Last' end
function GetResourceKvpString(k) return kvp[k] end function SetResourceKvp(k, v) kvp[k] = v end function TriggerClientEvent(n, to, ...) out[#out + 1] = { n, to, ... } end
dofile('server/scores.lua')
local n, bad = 0, 0 local function ok(t, v) n = n + 1 if not v then bad = bad + 1 print('FAIL ' .. t) end end
local function ev(name, src, ...) source = src; out = {}; H['slop_gameboy:' .. name](7, ...); for _, m in ipairs(out) do if m[1] == 'slop_gameboy:answer' then return m[4] end end end
local function told() for _, m in ipairs(out) do if m[1] == 'slop_gameboy:record' then return m[3], m[2] end end end
local function play(src, game, secs, score, name) ev('run', src, game); now = now + secs * 1000; return ev('score', src, game, score, name) end
local r = ev('scores', 1, 'philip'); ok('empty', #r.list == 0 and r.name == 'Nick1' and r.mine == 0)
ok('no run, no score', not ev('score', 1, 'philip', 100, 'A').list)
r = play(1, 'philip', 30, 500, 'Dana'); ok('saved', r.list[1].n == 'Dana' and r.list[1].s == 500 and r.list[1].me and r.mine == 500)
local m, to = told(); ok('everybody hears', m and to == -1 and m.name == 'Dana' and m.score == 500 and not m.old)
ok('once for a run', not ev('score', 1, 'philip', 600, 'Dana').list)
r = play(2, 'philip', 30, 400, 'שרה כהן'); ok('hebrew, second', r.list[2].n == 'שרה כהן' and r.list[2].me and not r.list[1].me); ok('second place is quiet', not told())
r = play(2, 'philip', 30, 700, 'שרה כהן'); m = told(); ok('beats', #r.list == 2 and r.list[1].s == 700 and m.old == 'Dana' and m.was == 500)
r = play(2, 'philip', 20, 800, 'שרה כהן'); ok('again within a minute is quiet', r.list[1].s == 800 and not told())
r = play(1, 'philip', 30, 100, 'Dana'); ok('worse changes nothing', r.mine == 500 and #r.list == 2)
r = play(3, 'philip', 5, 90000, 'x'); ok('too fast', not r.list)
for _, v in ipairs({ 0 / 0, 1 / 0, -5, '900', {}, true }) do ok('bad score ' .. tostring(v), not play(3, 'philip', 30, v, 'x').list) end
ok('no such game', not next(play(3, 'nope', 30, 10, 'x'))); ok('no such game 2', not next(ev('scores', 3, {})))
r = play(3, 'dog', 30, 50, '^1<b>~r~Boss\n{0}"'); ok('clean name ' .. r.list[1].n, r.list[1].n == '1brbBoss0' or not r.list[1].n:match('[%^<>~\n{}"]')); r = play(4, 'dog', 30, 60, '   '); ok('blank name', r.list[1].n == 'Nick4')
r = play(5, 'dog', 30, 70, 'abcdefghijklmnopqrst'); ok('12 letters', r.list[1].n == 'abcdefghijkl'); r = play(6, 'dog', 30, 80, '\xff\xfe'); ok('broken text', r.list[1].n == 'Nick6')
r = play(6, 'dog', 30, 90, 'a\u{202E}b\u{200B}c'); ok('no hidden signs', r.list[1].n == 'abc'); ok('remembers the name', ev('scores', 6, 'stack').name == 'abc')
for i = 10, 130 do play(i, 'stack', 30, i, 'p' .. i) end; r = ev('scores', 130, 'stack'); ok('ten shown', #r.list == 10 and r.list[1].s == 130); r = ev('tops', 1); ok('tops', r.philip.s == 800 and r.stack.s == 130 and not r.jail)
state[1].slop_gameboy = false; ok('no console', not next(ev('scores', 1, 'philip')) and not next(ev('tops', 1))); state[1].slop_gameboy = true
local p = print; print = function() end; H.cmd(0, { 'philip', '1' }); H.cmd(0, {}); H.cmd(0, { 'dog', 'all' }); print = p; ok('row off', ev('scores', 1, 'philip').list[1].n == 'Dana'); ok('emptied', #ev('scores', 1, 'dog').list == 0)
local before = kvp['scores:stack']; dofile('server/scores.lua'); ok('after a restart', ev('scores', 1, 'stack').list[1].s == 130 and kvp['scores:stack'] == before)
print(n .. ' checks, ' .. bad .. ' failed')
