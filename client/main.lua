-- The console in the player's life. Two modes:
--   'walk'  in one hand, like a phone (both hands while buttons are pressed), and small in the corner of the screen. The player walks, looks around, drives along as a passenger, and picks a game
--   'play'  both hands, a game is open: the mouse and the keyboard belong to it, and the character stands still
local RES = GetCurrentResourceName()
local mode, ready, asked, tidy = nil, false, 0, 0
local bothTill, view = 0, nil
local invited, joining, waiting = nil, nil, {} -- the invitation on the screen, the one accepted, answers on their way

local function notify(text)
    if GetResourceState('qbx_core') == 'started' then exports.qbx_core:Notify(text, 'error')
    elseif GetResourceState('qb-core') == 'started' then TriggerEvent('QBCore:Notify', text, 'error')
    elseif GetResourceState('ox_lib') == 'started' then TriggerEvent('ox_lib:notify', { description = text, type = 'error' })
    else
        BeginTextCommandThefeedPost('STRING')
        AddTextComponentSubstringPlayerName(text)
        EndTextCommandThefeedPostTicker(false, true)
    end
end

-- the frameworks keep a downed player's ped alive, so ask them too
local function down()
    local s, data = LocalPlayer.state
    if s.isDead or s.dead then return true end
    if GetResourceState('qbx_core') == 'started' then data = exports.qbx_core:GetPlayerData()
    elseif GetResourceState('qb-core') == 'started' then data = exports['qb-core']:GetCoreObject().Functions.GetPlayerData() end
    local m = data and data.metadata
    return m and (m.isdead or m.inlaststand or m.ishandcuffed) or false
end

-- why the player can't hold a console now, or nil
local function blocked(ped)
    if IsEntityDead(ped) or IsPedCuffed(ped) or down() then return 'busy' end
    if IsPedRagdoll(ped) or IsPedFalling(ped) or IsPedSwimming(ped) or IsPedClimbing(ped) or IsPedInParachuteFreeFall(ped) then return 'busy' end
    local veh = GetVehiclePedIsIn(ped, false)
    if HandsFull(ped, mode == nil) then return 'hands' end
    if veh ~= 0 and not Config.Driver and GetPedInVehicleSeat(veh, -1) == ped then return 'driving' end
end

-- ---------------------------------------------------------------- the body
local POCKET = 'cellphone@' -- GTA's own way of taking something out of a pocket and putting it back
local function pocket(name, ms)
    if not DoesAnimDictExist(POCKET) then return end
    RequestAnimDict(POCKET)
    local t = GetGameTimer() + 500
    while not HasAnimDictLoaded(POCKET) do if GetGameTimer() > t then return end Wait(10) end
    TaskPlayAnim(PlayerPedId(), POCKET, name, 4.0, 4.0, ms, 48, 0.0, false, false, false) -- upper body only, so the legs keep walking
end

local handsFrom, held = 0, nil -- nothing before the console is out of the pocket
local function hold(ped)
    if GetGameTimer() < handsFrom or GetVehiclePedIsTryingToEnter(ped) ~= 0 then return end -- a hand is needed for the car door
    local dict, name = HoldAnim(ped, mode == 'play' or view ~= nil or GetGameTimer() < bothTill)
    if not dict or IsEntityPlayingAnim(ped, dict, name, 3) then return end
    held = { dict, name }
    TaskPlayAnim(ped, dict, name, 4.0, 4.0, -1, 49, 0.0, false, false, false) -- loop, upper body only
end
local function letGo()
    if held then StopAnimTask(PlayerPedId(), held[1], held[2], 3.0) end
    held = nil
end

-- ---------------------------------------------------------------- away it goes
local function noPause(ms) -- the ESC that left a game must not open the pause menu
    local running = tidy > GetGameTimer()
    tidy = GetGameTimer() + ms
    if running then return end
    CreateThread(function()
        while GetGameTimer() < tidy do
            DisableControlAction(0, 199, true); DisableControlAction(0, 200, true)
            Wait(0)
        end
    end)
end

local function close(fromPage, sudden, why) -- sudden: a fall, a hit, a gun. No time for the pocket
    if not mode then return end
    TriggerServerEvent('slop_gameboy:why', why or 'asked') -- the server console says why it went away
    if mode == 'play' then noPause(500) end
    mode = nil
    if LeaveStage then LeaveStage() end
    bothTill, view = 0, nil
    if not fromPage then SendNUIMessage({ action = 'close' }) end
    SetNuiFocus(false, false)
    letGo()
    if sudden or IsPedInAnyVehicle(PlayerPedId(), false) then return TriggerServerEvent('slop_gameboy:hold', false) end
    CreateThread(function()
        pocket('cellphone_text_out', 700)
        Wait(350)
        if not mode then TriggerServerEvent('slop_gameboy:hold', false) end
    end)
end

-- ---------------------------------------------------------------- while it is out
-- attack, aim, weapon wheel, cover, reload, melee, sprint, jump; the arrows and Enter belong to the console
-- the wheel and the number keys too: the wheel also picks the next weapon in GTA, and a drawn weapon puts the console away
local OFF = { 24, 25, 37, 44, 45, 140, 141, 142, 143, 257, 263, 264, 21, 22, 27, 172, 173, 174, 175, 191, 201,
    14, 15, 16, 17, 99, 100, 157, 158, 159, 160, 161, 162, 163, 164, 165, 241, 242, 261, 262 }
local PAD = { [187] = 'down', [188] = 'up', [189] = 'left', [190] = 'right', [201] = 'ok', [202] = 'close' } -- group 2, inside a game

local function walkKeys(hidden)
    for i = 1, #OFF do DisableControlAction(0, OFF[i], true) end
    if hidden then return end
    local keyboard = IsUsingKeyboard(0)
    local function hit(c) return IsControlJustPressed(0, c) or IsDisabledControlJustPressed(0, c) end
    -- the mouse: the wheel moves between games, a left click plays. GTA also reports the wheel as the up / down arrows, so it is asked first
    local key = keyboard and (hit(241) and 'left' or hit(242) and 'right' or hit(24) and 'ok') or nil
    key = key or hit(175) and 'right' or hit(174) and 'left' or hit(172) and 'up' or hit(173) and 'down'
        or hit(keyboard and 191 or 203) and 'ok' or hit(194) and 'close' -- Enter / X, Backspace / B
    if key == 'close' then close(false, false, 'Backspace') elseif key then bothTill = GetGameTimer() + Config.BothHands; hold(PlayerPedId()); SendNUIMessage({ action = 'pad', key = key, sure = true }) end
end

local back
local function playKeys()
    DisableAllControlActions(0); DisableAllControlActions(2)
    for control, key in pairs(PAD) do
        if IsDisabledControlJustPressed(2, control) then SendNUIMessage({ action = 'pad', key = key }) end
    end
    if IsDisabledControlPressed(2, 217) then -- View / Share button, held
        back = back or GetGameTimer()
        if back > 0 and GetGameTimer() - back > Config.HoldMs then back = -1; SendNUIMessage({ action = 'pad', key = 'exit' }) end
    else back = nil end
end

local function run()
    CreateThread(function()
        local hidden = false
        while mode do
            if mode == 'play' then playKeys()
            else
                local h = (IsPauseMenuActive() or IsNuiFocused() or IsScreenFadedOut() or view) and true or false -- chat, inventory, map: out of the way
                if h ~= hidden then hidden = h; SendNUIMessage({ action = 'hide', on = h }) end
                walkKeys(h)
            end
            Wait(0)
        end
    end)
    CreateThread(function()
        local health, moving = GetEntityHealth(PlayerPedId()), false
        local seen = 0 -- fail-safe: one odd reading never puts it away, the same trouble has to be there twice
        while mode do
            local ped = PlayerPedId()
            local now = GetEntityHealth(ped)
            if Config.CloseOnDamage and now < health - 1 then close(false, true, 'hurt') break end -- a hit counts at once
            local armed = GetSelectedPedWeapon(ped) -- a drawn weapon wins
            local drawn = mode == 'walk' and armed and armed ~= 0 and armed ~= joaat('WEAPON_UNARMED') and GetGameTimer() > handsFrom
            local why = blocked(ped) or (drawn and 'weapon ' .. armed)
            seen = why and seen + 1 or 0
            if seen >= 2 then close(false, true, why) break end
            health = now
            hold(ped)
            local m = mode == 'walk' and GetEntitySpeed(ped) > 0.4 and not IsPedInAnyVehicle(ped, false)
            if m ~= moving then moving = m; SendNUIMessage({ action = 'step', on = m }) end
            Wait(200)
        end
    end)
end

RegisterNetEvent('slop_gameboy:open', function() -- the server said yes
    if mode or GetInvokingResource() then return end
    if not ready or blocked(PlayerPedId()) then TriggerServerEvent('slop_gameboy:hold', false) return end
    mode = 'walk'
    local ped = PlayerPedId()
    handsFrom = GetGameTimer() + (IsPedInAnyVehicle(ped, false) and 0 or 650)
    SendNUIMessage({ action = 'open', config = {
        locale = Config.Locale, allow = Config.Allow, deny = Config.Deny, order = Config.Order, force = Config.ForceGames, extra = Config.Extra,
        holdMs = Config.HoldMs, maxRatio = Config.MaxRatio, quick = Config.Quick, small = true, side = Config.Side, invites = Config.Invite and true or false, shows = Config.Show and true or false, retro = Config.Retro ~= false, site = Config.Site or '', join = joining,
    } })
    joining = nil
    run()
    if handsFrom > GetGameTimer() then pocket('cellphone_text_in', 700) end
end)

RegisterNetEvent('slop_gameboy:refused', function(why) if not GetInvokingResource() then notify(L(why)) end end)
RegisterNetEvent('slop_gameboy:gone', function() if not GetInvokingResource() then close(false, true, 'item gone') end end) -- the item left the pocket

local function toggle()
    if mode then return close(false, false, 'key or item again') end
    if not ready or IsPauseMenuActive() or IsNuiFocused() or GetGameTimer() - asked < 700 then return end
    local why = blocked(PlayerPedId()) or (GetVehiclePedIsTryingToEnter(PlayerPedId()) ~= 0 and 'busy')
    if why then return notify(L(why)) end
    asked = GetGameTimer()
    TriggerServerEvent('slop_gameboy:hold', true)
end

if Config.Command then
    RegisterCommand(Config.Command, toggle, false)
    RegisterKeyMapping(Config.Command, L('key'), 'keyboard', Config.Key or '')
    TriggerEvent('chat:addSuggestion', '/' .. Config.Command, L('help'))
end
-- what the others see: both hands on it, and a camera that goes round
if Config.View then
    RegisterCommand(Config.View, function()
        if view then view = nil return end
        if mode == 'play' then return end
        if not mode then toggle() end
        CreateThread(function()
            local t = GetGameTimer() + 3000
            while (not mode or GetGameTimer() < handsFrom + 300) and GetGameTimer() < t do Wait(50) end
            if mode ~= 'walk' or view then return end
            local cam, from = CreateCam('DEFAULT_SCRIPTED_CAMERA', true), GetGameTimer()
            view = cam
            SetCamFov(cam, 40.0)
            RenderScriptCams(true, true, 400, true, false)
            while view == cam and mode == 'walk' and GetGameTimer() - from < 14000 do
                local a = math.rad((GetGameTimer() - from) / 14000 * 360 + 60)
                local p = GetOffsetFromEntityInWorldCoords(PlayerPedId(), math.cos(a) * 1.7, math.sin(a) * 1.7, 0.55)
                SetCamCoord(cam, p.x, p.y, p.z)
                PointCamAtEntity(cam, PlayerPedId(), 0.0, 0.1, 0.3, true)
                Wait(0)
            end
            RenderScriptCams(false, true, 400, true, false)
            DestroyCam(cam, false)
            if view == cam then view = nil end
        end)
    end, false)
    TriggerEvent('chat:addSuggestion', '/' .. Config.View, L('view'))
end
RegisterCommand('gameboy_close', function() close(false, true, 'gameboy_close'); SetNuiFocus(false, false) end, false) -- F8, if a screen ever gets stuck

-- the item: takes it out, and a second use puts it away. The inventory may still hold the mouse for a moment
RegisterNetEvent('slop_gameboy:use', function()
    CreateThread(function()
        local t = GetGameTimer() + 1500
        while (IsNuiFocused() or LocalPlayer.state.invBusy) and mode ~= 'play' and GetGameTimer() < t do Wait(50) end
        toggle()
    end)
end)

-- ---------------------------------------------------------------- invitations
local function ask(cb, event, ...)
    waiting[#waiting + 1] = cb
    local n = #waiting
    TriggerServerEvent(event, n, ...)
    CreateThread(function() Wait(4000); if waiting[n] then waiting[n] = false; cb({}) end end)
end
RegisterNetEvent('slop_gameboy:answer', function(n, data)
    if GetInvokingResource() or not waiting[n] then return end
    local cb = waiting[n]
    waiting[n] = false
    cb(data)
end)
RegisterNUICallback('near', function(_, cb) ask(cb, 'slop_gameboy:near') end)
RegisterNUICallback('invite', function(d, cb) ask(cb, 'slop_gameboy:invite', d.to, d.game, d.code) end)
for _, name in ipairs({ 'scores', 'run', 'score', 'tops' }) do -- the retro games: the server keeps the tables
    RegisterNUICallback(name, function(d, cb) ask(cb, 'slop_gameboy:' .. name, d.game, d.score, d.name) end)
end
RegisterNetEvent('slop_gameboy:record', function(m)
    if GetInvokingResource() then return end
    m.action, m.locale = 'record', Config.Locale
    SendNUIMessage(m)
end)
RegisterNUICallback('answered', function(_, cb) invited = nil; cb('ok') end)

if Config.Invite then
    local JOIN = 'gameboy_join'
    RegisterNetEvent('slop_gameboy:invited', function(from, id, code)
        if GetInvokingResource() or not ready then return end
        invited = { game = id, code = code, till = GetGameTimer() + Config.InviteTime * 1000 }
        local label = GetControlInstructionalButton(0, joaat('+' .. JOIN) | 0x80000000, true)
        local key = type(label) == 'string' and label:match('^t_(.+)$') or Config.InviteKey -- the player may have picked another key
        SendNUIMessage({ action = 'invite', from = from, game = id, code = code, key = key, ttl = Config.InviteTime, locale = Config.Locale, extra = Config.Extra })
    end)
    RegisterCommand('+' .. JOIN, function()
        local i = invited
        if not i or GetGameTimer() > i.till or IsPauseMenuActive() or IsNuiFocused() then return end
        invited = nil
        if mode then return SendNUIMessage({ action = 'join', game = i.game, code = i.code }) end
        SendNUIMessage({ action = 'hush' })
        joining = { game = i.game, code = i.code }
        toggle()
        CreateThread(function() Wait(3000); joining = nil end) -- refused: not now, not on the next time it comes out
    end, false)
    RegisterCommand('-' .. JOIN, function() end, false)
    RegisterKeyMapping('+' .. JOIN, L('join'), 'keyboard', Config.InviteKey)
end

RegisterNUICallback('ready', function(_, cb) ready = true; cb('ok') end)
RegisterNUICallback('closed', function(_, cb) cb('ok'); close(true, false, 'the screen') end)
RegisterNUICallback('playing', function(data, cb)
    cb('ok')
    if not mode then return end
    mode = 'play'
    hold(PlayerPedId())
    SetNuiFocus(true, true)
    SetCursorLocation(0.5, 0.5)
    TriggerEvent('slop_gameboy:playing', data and data.id)
end)
RegisterNUICallback('stopped', function(_, cb)
    cb('ok')
    TriggerEvent('slop_gameboy:playing', nil)
    if mode ~= 'play' then return end
    mode = 'walk'
    SetNuiFocus(false, false)
    noPause(500)
    hold(PlayerPedId())
end)
RegisterNUICallback('centre', function(_, cb) if mode == 'play' then SetCursorLocation(0.5, 0.5) end cb('ok') end)

exports('open', function() if not mode then toggle() end end)
exports('close', function() close(false, false, 'export from ' .. tostring(GetInvokingResource())) end)
exports('isOpen', function() return mode ~= nil end)
exports('isPlaying', function() return mode == 'play' end)

AddEventHandler('onResourceStop', function(name)
    if name ~= RES then return end
    if mode then SetNuiFocus(false, false); letGo() end
    if view then RenderScriptCams(false, false, 0, true, false); DestroyCam(view, false) end
    DropAllProps()
end)
