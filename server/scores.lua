-- The retro games' tables: one per game, kept with this server (its own key-value store, no database needed).
-- One row per character: the best score, under the name the player typed.
local PACE = { philip = 60, stack = 500, dog = 70, jail = 400 } -- the most points a second anybody could make. More is not believed
local KEEP, SHOW = 100, 10
local tables, runs, last, told = {}, {}, {}, {}

local function rows(game)
    if not tables[game] then
        local ok, t = pcall(json.decode, GetResourceKvpString('scores:' .. game) or '[]')
        tables[game] = ok and type(t) == 'table' and t or {}
    end
    return tables[game]
end
local function save(game) SetResourceKvp('scores:' .. game, json.encode(rows(game))) end

local function who(src)
    local p
    if GetResourceState('qbx_core') == 'started' then p = exports.qbx_core:GetPlayer(src)
    elseif GetResourceState('qb-core') == 'started' then p = exports['qb-core']:GetCoreObject().Functions.GetPlayer(src) end
    return p and p.PlayerData and p.PlayerData.citizenid or GetPlayerIdentifierByType(src, 'license') or ('name:' .. (GetPlayerName(src) or '?'))
end

-- letters of any language, digits, a space and a few signs. No colour codes, no tags, 12 letters
local function clean(name)
    if type(name) ~= 'string' or #name > 80 or not utf8.len(name) then return end
    local out, n = {}, 0
    for _, c in utf8.codes(name) do
        local sign = c < 128 and not string.char(c):match("[%w %-_.!']")
        local hidden = (c >= 0x80 and c < 0xA1) or (c >= 0x200B and c <= 0x200F) or (c >= 0x2028 and c <= 0x202E) or (c >= 0x2060 and c <= 0x206F) or c == 0xFEFF or (c >= 0x0300 and c <= 0x036F)
        if not sign and not hidden and n < 12 then n = n + 1; out[n] = utf8.char(c) end
    end
    local s = table.concat(out):gsub('%s+', ' '):match('^%s*(.-)%s*$')
    if s ~= '' then return s end
end

local function view(src, game)
    local me, list, mine = who(src), {}, 0
    for i, r in ipairs(rows(game)) do
        if r.id == me then mine = r.s end
        if i <= SHOW then list[i] = { n = r.n, s = r.s, me = r.id == me or nil } end
    end
    local first = NameOf(src):match('^%S+') or ''
    return { list = list, mine = mine, name = clean(GetResourceKvpString('nick:' .. me) or first) or '' }
end
local function fine(src, game) return Config.Retro ~= false and type(game) == 'string' and PACE[game] and Player(src).state.slop_gameboy end
local function quick(src, ms) local now = GetGameTimer(); if now - (last[src] or -9999) < ms then return true end last[src] = now end
local function answer(src, n, data) TriggerClientEvent('slop_gameboy:answer', src, n, data) end

RegisterNetEvent('slop_gameboy:tops', function(n)
    local src, out = source, {}
    if Config.Retro ~= false and Player(src).state.slop_gameboy then for game in pairs(PACE) do local r = rows(game)[1]; if r then out[game] = { n = r.n, s = r.s } end end end
    answer(src, n, out)
end)
RegisterNetEvent('slop_gameboy:scores', function(n, game)
    local src = source
    answer(src, n, fine(src, game) and view(src, game) or {})
end)
RegisterNetEvent('slop_gameboy:run', function(n, game)
    local src = source
    if fine(src, game) then runs[src] = { game = game, at = GetGameTimer() } end
    answer(src, n, { ok = true })
end)
RegisterNetEvent('slop_gameboy:score', function(n, game, score, name)
    local src, run = source, runs[source]
    if not fine(src, game) or not run or run.game ~= game or quick(src, 1000) then return answer(src, n, {}) end
    runs[src] = nil -- one score for one run
    if type(score) ~= 'number' or score ~= score or score < 1 or score > 1e8 then return answer(src, n, {}) end
    score = math.floor(score)
    if score > ((GetGameTimer() - run.at) / 1000 + 3) * PACE[game] then
        print(('[slop_gameboy] %s (%d) sent %d in %s, too fast to be true'):format(GetPlayerName(src), src, score, game))
        return answer(src, n, {})
    end
    local me, t, old = who(src), rows(game), nil
    name = clean(name) or clean(NameOf(src):match('^%S+') or '') or '???'
    SetResourceKvp('nick:' .. me, name)
    local top = t[1] and { id = t[1].id, n = t[1].n, s = t[1].s }
    for i, r in ipairs(t) do if r.id == me then old = i break end end
    if old and t[old].s >= score then return answer(src, n, view(src, game)) end
    if old then table.remove(t, old) end
    local place = #t + 1
    for i, r in ipairs(t) do if score > r.s then place = i break end end
    table.insert(t, place, { id = me, n = name, s = score, p = GetPlayerName(src), at = os.time() })
    while #t > KEEP do t[#t] = nil end
    save(game)
    answer(src, n, view(src, game))
    local now, key = GetGameTimer(), me .. game
    if Config.Announce and place <= Config.Announce and now - (told[key] or -60000) >= 60000 then -- somebody on a roll: once a minute is enough
        told[key] = now
        local beat = place == 1 and top and top.id ~= me
        TriggerClientEvent('slop_gameboy:record', -1, { game = game, name = name, score = score, old = beat and top.n or nil, was = beat and top.s or nil })
    end
end)
AddEventHandler('playerDropped', function() local src = source; runs[src], last[src] = nil, nil end)

RegisterCommand('gameboyscores', function(src, args)
    local game, row = args[1], args[2]
    if game and PACE[game] and row == 'all' then tables[game] = {}; save(game); print('[slop_gameboy] ' .. game .. ' is empty')
    elseif game and PACE[game] and tonumber(row) then
        local r = table.remove(rows(game), math.floor(tonumber(row)))
        if r then save(game); print(('[slop_gameboy] took off %s, %d'):format(r.n, r.s)) end
    else
        for name in pairs(PACE) do
            if not game or game == name then
                print('[slop_gameboy] ' .. name)
                for i = 1, math.min(SHOW, #rows(name)) do local r = rows(name)[i]; print(('  %d. %s  %d  (%s, %s)'):format(i, r.n, r.s, r.p or '?', r.id)) end
            end
        end
    end
end, true) -- the server console, or whoever has the ace "command.gameboyscores"
