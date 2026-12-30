-- Shows (Freestyle King): going live, and watching somebody who is. See server/show.lua
if not Config.Show then return end

-- ---------------------------------------------------------------- the server's clock, so everybody hears the same beat at the same moment
local offset, best = nil, 1e9
RegisterNetEvent('slop_gameboy:clock', function(sent, theirs)
    if GetInvokingResource() then return end
    local now = GetGameTimer()
    local trip = now - sent
    if trip >= 0 and trip < best then best = trip; offset = theirs + trip / 2 - now end -- the quickest answer is the most exact
end)
local function clock()
    CreateThread(function() for _ = 1, 6 do TriggerServerEvent('slop_gameboy:clock', GetGameTimer()); Wait(300) end end)
end
CreateThread(function() Wait(2000); while true do best = best + 20; clock(); Wait(600000) end end)
local function serverTime() return GetGameTimer() + (offset or 0) end

-- ---------------------------------------------------------------- on stage
local live, mic = nil, false
local function crowd()
    local me, n = GetEntityCoords(PlayerPedId()), 0
    for _, p in ipairs(GetActivePlayers()) do
        if p ~= PlayerId() and #(GetEntityCoords(GetPlayerPed(p)) - me) <= Config.Show then n = n + 1 end
    end
    return n
end

-- the round as the page reads it from the game. d = nothing: not live (any more)
RegisterNUICallback('show', function(d, cb)
    if not offset or not d or not d.rows then
        if live then live = nil; TriggerServerEvent('slop_gameboy:show', false) end
        return cb({ ok = offset ~= nil, crowd = 0 })
    end
    d.at = serverTime() - d.ms
    d.ms = nil
    live = d
    if not d.over and not d.paused and Config.ShowMic and not mic then
        mic = true
        CreateThread(function() -- the mouse and keyboard belong to the game, so the talk key can't be held: the round holds it
            while live and not live.over and not live.paused do
                local beat = (serverTime() - live.at) / 60000 * live.bpm
                if beat >= live.countIn * 4 - 2 then
                    for pad = 0, 2 do EnableControlAction(pad, 249, true); SetControlNormal(pad, 249, 1.0) end
                end
                Wait(0)
            end
            mic = false
        end)
    end
    TriggerServerEvent('slop_gameboy:show', d)
    cb({ ok = true, crowd = crowd() })
end)
function LeaveStage() live = nil end -- the console went away: the microphone closes with it (the server ends the show by itself)
RegisterNUICallback('crowd', function(_, cb) cb({ crowd = crowd() }) end)

-- ---------------------------------------------------------------- in the crowd
local KVP = 'slop_gameboy_show_'
local volume, delay = GetResourceKvpInt(KVP .. 'vol'), GetResourceKvpInt(KVP .. 'delay') -- both kept + 1, 0 = never set
volume = volume > 0 and volume - 1 or 70
delay = delay > 0 and delay - 1 or Config.ShowDelay
local watching, version = nil, nil

local function best4me()
    if volume == 0 or IsPauseMenuActive() or IsScreenFadedOut() or exports[GetCurrentResourceName()]:isPlaying() then return end
    local me, found, dist = GetEntityCoords(PlayerPedId()), nil, Config.Show
    for _, p in ipairs(GetActivePlayers()) do
        if p ~= PlayerId() then
            local id = GetPlayerServerId(p)
            local s = Player(id).state.slop_show
            if s then
                local d = #(GetEntityCoords(GetPlayerPed(p)) - me)
                if watching and watching.id == id then d = d - 2.0 end -- two shows side by side: no jumping between them
                if d < dist then found, dist = { id = id, player = p, s = s }, d end
            end
        end
    end
    return found
end

local function follow()
    CreateThread(function()
        local lx, ly, lv = -1, -1, -1
        while watching do
            local ped = GetPlayerPed(watching.player)
            if ped ~= 0 then
                local head = GetPedBoneCoords(ped, 31086, 0.0, 0.0, 0.0)
                local d = #(GetEntityCoords(PlayerPedId()) - head)
                local on, x, y = GetScreenCoordFromWorldCoord(head.x, head.y, head.z + 0.38)
                if not on then x, y = -1, -1 end
                local v = math.max(0.0, 1.0 - d / Config.Show) ^ 1.4 * volume / 100
                if math.abs(x - lx) > 0.0004 or math.abs(y - ly) > 0.0004 or math.abs(v - lv) > 0.01 then
                    lx, ly, lv = x, y, v
                    SendNUIMessage({ action = 'stageAt', x = x, y = y, near = math.max(0.5, math.min(1.0, 1.15 - d / Config.Show * 0.7)), vol = v })
                end
            end
            Wait(0)
        end
    end)
end

CreateThread(function()
    local CHEER = 'gameboy_cheer'
    RegisterCommand('+' .. CHEER, function()
        if watching and not watching.s.over and not IsNuiFocused() then TriggerServerEvent('slop_gameboy:cheer', watching.id) end
    end, false)
    RegisterCommand('-' .. CHEER, function() end, false)
    RegisterKeyMapping('+' .. CHEER, L('cheer'), 'keyboard', Config.ShowKey)
    while true do
        Wait(watching and 250 or 700)
        local f = offset and best4me()
        if not f then
            if watching then watching, version = nil, nil; SendNUIMessage({ action = 'stage' }) end
        else
            local fresh = not watching
            local v = f.id .. ':' .. f.s.round .. ':' .. f.s.v
            watching = f
            if v ~= version then
                version = v
                local label = GetControlInstructionalButton(0, joaat('+' .. CHEER) | 0x80000000, true)
                local key = type(label) == 'string' and label:match('^t_(.+)$') or Config.ShowKey
                SendNUIMessage({ action = 'stage', id = f.id, s = f.s, ms = serverTime() - f.s.at - delay, key = key, locale = Config.Locale })
            end
            if fresh then follow() end
        end
    end
end)
RegisterNetEvent('slop_gameboy:cheered', function(id, score)
    if GetInvokingResource() then return end
    SendNUIMessage({ action = 'cheer', id = id, score = score, mine = id == GetPlayerServerId(PlayerId()) })
end)

RegisterCommand('gameboyshow', function(_, a)
    local v = tonumber(a[2])
    if a[1] == 'volume' and v then volume = math.floor(math.max(0, math.min(100, v))); SetResourceKvpInt(KVP .. 'vol', volume + 1)
    elseif a[1] == 'delay' and v then delay = math.floor(math.max(0, math.min(1500, v))); SetResourceKvpInt(KVP .. 'delay', delay + 1); version = nil end
    TriggerEvent('chat:addMessage', { args = { 'SLOP BOY', ('volume %d, delay %d ms'):format(volume, delay) } })
end, false)
TriggerEvent('chat:addSuggestion', '/gameboyshow', L('show'), { { name = 'volume / delay', help = '0-100 / ms' }, { name = '', help = '' } })
