-- lua5.4 tests/show.lua : the server side of shows, with a made-up game around it
local H, state, now, pos, out, buckets, later = {}, {}, 100000, {}, {}, {}, {}
local V = {}; V.__sub = function(a, b) return setmetatable({ a[1]-b[1] }, V) end; V.__len = function(a) return math.abs(a[1]) end
Config = { Show = 20.0, Item = 'x', NeedItem = false, Invite = 25.0 }
function RegisterNetEvent(n, f) if f then H[n] = f end end
function AddEventHandler(n, f) H[n] = H[n] and (function(a) return function(...) a(...) f(...) end end)(H[n]) or f end
function GetGameTimer() return now end
function Player(s) state[s] = state[s] or {}; return { state = setmetatable({ set = function(_, k, v) state[s][k] = v end }, { __index = state[s] }) } end
function GetPlayers() local t = {} for k in pairs(pos) do t[#t+1] = tostring(k) end return t end
function GetPlayerPed(s) return s end
function GetEntityCoords(s) return setmetatable({ pos[s] }, V) end
function GetPlayerRoutingBucket(s) return buckets[s] or 0 end
function GetResourceState() return 'missing' end
function GetPlayerName(s) return 'P' .. s end
function GetCurrentResourceName() return 'slop_gameboy' end
function TriggerClientEvent(n, to, ...) out[#out+1] = { n, to, ... } end
function SetTimeout(_, f) later[#later+1] = f end
function CreateThread() end
dofile('server/main.lua'); dofile('server/show.lua')
local n, bad = 0, 0
local function ok(t, v) n = n + 1 if not v then bad = bad + 1 print('FAIL ' .. t) end end
local function ev(name, src, ...) source = src; H['slop_gameboy:' .. name](...) end
local function d(o) local r = { round = 1, name = 'צופית', audio = 'audio/cc-a-v1.mp3', bpm = 90, bars = 16, countIn = 4, total = 16, paused = false, over = false, from = 0, rows = { { 'שלום', '#ef6a3c' } }, at = now - 500 } for k, v in pairs(o or {}) do r[k] = v end return r end
pos = { [1] = 0, [2] = 5, [3] = 100, [4] = 3 }
ev('show', 1, d()); ok('no console, no show', not state[1] or not state[1].slop_show)
for p = 1, 4 do ev('hold', p, true) end
for name, o in pairs({ address = { audio = 'https://evil/a.mp3' }, up = { audio = 'audio/../../a.mp3' }, color = { rows = { { 'a', 'red;x' } } }, long = { rows = { { ('a'):rep(61), '#ffffff' } } }, bpm = { bpm = 0/0 }, fast = { bpm = 9999 }, late = { at = now + 60000 }, rows = { rows = 'x' }, name = { name = {} } }) do
  now = now + 400; ev('show', 1, d(o)); ok('refused ' .. name, not state[1].slop_show) end
now = now + 400; ev('show', 1, d()); ok('live', state[1].slop_show and state[1].slop_show.who == 'P1' and state[1].slop_show.v == 1)
ev('show', 1, d({ paused = true })); ok('not too often', state[1].slop_show.v == 1)
ev('cheer', 2, 1); ok('a cheer', state[1].slop_show.score == 1); ev('cheer', 2, 1); ok('one hand, one cheer', state[1].slop_show.score == 1)
ev('cheer', 1, 1); ok('not for yourself', state[1].slop_show.score == 1); ev('cheer', 3, 1); ok('too far', state[1].slop_show.score == 1)
buckets[4] = 9; ev('cheer', 4, 1); ok('another world', state[1].slop_show.score == 1); buckets[4] = 0
for _ = 1, 60 do now = now + 800; ev('cheer', 2, 1) end; ok('thirty from one person', state[1].slop_show.score == 30)
local far = 0 for _, m in ipairs(out) do if m[1] == 'slop_gameboy:cheered' and m[2] == 3 then far = far + 1 end end; ok('the far one hears nothing', far == 0)
ev('cheer', 2, 'x'); ev('cheer', 2, 77)
ev('show', 1, d({ over = true, rows = {} })); ok('over', state[1].slop_show.over and state[1].slop_show.score == 30); now = now + 800; ev('cheer', 4, 1); ok('no cheers after the end', state[1].slop_show.score == 30)
ev('show', 4, d({ round = 5 })); ok('the next one has something to beat', state[4].slop_show.vs and state[4].slop_show.vs.score == 30 and state[4].slop_show.vs.who == 'P1')
now = now + 300; ev('show', 2, d({ round = 6, audio = '' })); ok('a home made beat', state[2].slop_show and state[2].slop_show.audio == '')
later[1](); ok('the stage empties', state[1].slop_show == false)
ev('hold', 4, false); ok('console away, show over', state[4].slop_show == false)
now = now + 200000; ev('show', 1, d({ round = 9 })); ok('an old round is forgotten', state[1].slop_show.vs == nil)
ev('show', 1, false); ok('off', state[1].slop_show == false)
print(n .. ' checks, ' .. bad .. ' failed'); os.exit(bad == 0)
