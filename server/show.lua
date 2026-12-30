-- A show: whoever plays Freestyle King may go live. The people around hear the beat, see the words and cheer. The voice itself is the
-- server's own voice chat. What travels: the beat's file name, the words, and when the round began (server clock). Never sound, never an address.
local shows, cheers, stages, told = {}, {}, {}, {} -- stages: the last round that ended at a place, so the next one there is a battle
local STAGE_TIME = 180000

RegisterNetEvent('slop_gameboy:clock', function(n) if type(n) == 'number' then TriggerClientEvent('slop_gameboy:clock', source, n, GetGameTimer()) end end)

local function num(v, lo, hi) return type(v) == 'number' and v == v and v >= lo and v <= hi end
local function text(v, max) return type(v) == 'string' and #v <= max and not v:find('[%c]') end
local function near(src, list) -- everybody close enough to hear
    local at, b = GetEntityCoords(GetPlayerPed(src)), GetPlayerRoutingBucket(src)
    for _, id in ipairs(GetPlayers()) do
        local p = tonumber(id)
        if GetPlayerRoutingBucket(p) == b and #(GetEntityCoords(GetPlayerPed(p)) - at) <= Config.Show + 5.0 then list[#list + 1] = p end
    end
    return list
end
local function put(src, s) Player(src).state:set('slop_show', s or false, true) end

function EndShow(src)
    if not shows[src] then return end
    shows[src] = nil
    put(src, false)
end

local function rowsOk(rows)
    if type(rows) ~= 'table' or #rows > 80 then return end
    local out = {}
    for i = 1, #rows do
        local r = rows[i]
        if type(r) ~= 'table' or not text(r[1], 60) or type(r[2]) ~= 'string' or not r[2]:match('^#%x%x%x%x%x%x$') then return end
        out[i] = { r[1], r[2] }
    end
    return out
end

RegisterNetEvent('slop_gameboy:show', function(d)
    local src, now = source, GetGameTimer()
    if not Config.Show or not Player(src).state.slop_gameboy then return end
    if d == false then return EndShow(src) end
    if type(d) ~= 'table' or now - (told[src] or -1000) < 250 then return end
    local rows = rowsOk(d.rows)
    if not rows or not num(d.bpm, 40, 220) or not num(d.bars, 0, 64) or not num(d.countIn, 0, 32) or not num(d.total, 0, 1000) or not num(d.from, 0, 100000)
        or not text(d.name, 80) or type(d.audio) ~= 'string' or not (d.audio == '' or (#d.audio < 80 and d.audio:match('^audio/[%w_-]+%.mp3$')))
        or not num(d.at, now - 7200000, now + 3000) or type(d.round) ~= 'number' then return end
    told[src] = now
    local s = shows[src]
    if not s or s.round ~= d.round then -- a new round
        s = { round = d.round, score = 0, who = NameOf(src) }
        local here = GetEntityCoords(GetPlayerPed(src))
        for k, g in pairs(stages) do
            if now - g.at > STAGE_TIME then stages[k] = nil
            elseif k ~= src and #(g.pos - here) <= Config.Show then s.vs = { who = g.who, score = g.score } end
        end
        shows[src], cheers[src] = s, {}
    end
    if s.over then return end
    s.at, s.bpm, s.bars, s.countIn, s.total, s.from, s.rows = math.floor(d.at), d.bpm, d.bars, d.countIn, d.total, d.from, rows
    s.name, s.audio, s.paused = d.name, d.audio, d.paused == true
    if d.over == true then
        s.over, s.rows = true, {}
        stages[src] = { who = s.who, score = s.score, pos = GetEntityCoords(GetPlayerPed(src)), at = now }
        SetTimeout(9000, function() if shows[src] == s then EndShow(src) end end)
    end
    s.v = (s.v or 0) + 1
    put(src, s)
end)

RegisterNetEvent('slop_gameboy:cheer', function(to)
    local src, now = source, GetGameTimer()
    local s = type(to) == 'number' and shows[to]
    if not s or s.over or s.paused or to == src or GetPlayerRoutingBucket(src) ~= GetPlayerRoutingBucket(to) then return end
    if #(GetEntityCoords(GetPlayerPed(src)) - GetEntityCoords(GetPlayerPed(to))) > Config.Show + 5.0 then return end
    local mine = cheers[to][src] or { n = 0, at = -1000 }
    if now - mine.at < 700 or mine.n >= 30 then return end -- one hand can not win the round alone
    mine.n, mine.at = mine.n + 1, now
    cheers[to][src] = mine
    s.score = s.score + 1
    for _, p in ipairs(near(to, {})) do TriggerClientEvent('slop_gameboy:cheered', p, to, s.score) end
end)

AddEventHandler('playerDropped', function()
    local src = source
    shows[src], cheers[src], stages[src], told[src] = nil, nil, nil, nil
end)
