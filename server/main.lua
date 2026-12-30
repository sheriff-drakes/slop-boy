-- Who may take a console out, and who is holding one
local ox = function() return GetResourceState('ox_inventory') == 'started' end
local asked = {}

local function hasItem(src)
    if not Config.Item then return true end
    if ox() then return (exports.ox_inventory:GetItemCount(src, Config.Item) or 0) > 0 end
    if GetResourceState('qb-inventory') == 'started' then return exports['qb-inventory']:HasItem(src, Config.Item) and true or false end
    if GetResourceState('qb-core') == 'started' then
        local player = exports['qb-core']:GetCoreObject().Functions.GetPlayer(src)
        return player ~= nil and player.Functions.GetItemByName(Config.Item) ~= nil
    end
    return true -- no inventory on this server
end

local function mark(src, on)
    local state = Player(src).state
    if (state.slop_gameboy or false) ~= on then state:set('slop_gameboy', on, true) end
    if not on then EndShow(src) end
end

-- one line per putting away, so a console that closes by itself can be traced
RegisterNetEvent('slop_gameboy:why', function(why)
    if type(why) == 'string' then print(('[slop_gameboy] put away (%s): %s'):format(GetPlayerName(source) or '?', why:sub(1, 80):gsub('[^%w%s%-_:%.]', ''))) end
end)

RegisterNetEvent('slop_gameboy:hold', function(on)
    local src = source
    if on ~= true then return mark(src, false) end
    local now = GetGameTimer()
    if asked[src] and now - asked[src] < 500 then return end
    asked[src] = now
    if Config.NeedItem and not hasItem(src) then return TriggerClientEvent('slop_gameboy:refused', src, 'no_item') end
    mark(src, true)
    TriggerClientEvent('slop_gameboy:open', src)
end)

-- ---------------------------------------------------------------- invitations
-- Only a game's id and a room code travel, never an address: the other side builds the link from its own list of games.
function NameOf(src)
    local p
    if GetResourceState('qbx_core') == 'started' then p = exports.qbx_core:GetPlayer(src)
    elseif GetResourceState('qb-core') == 'started' then p = exports['qb-core']:GetCoreObject().Functions.GetPlayer(src) end
    local c = p and p.PlayerData and p.PlayerData.charinfo
    return c and c.firstname and (c.firstname .. ' ' .. (c.lastname or '')) or GetPlayerName(src) or '?'
end
local function close(a, b) return #(GetEntityCoords(GetPlayerPed(a)) - GetEntityCoords(GetPlayerPed(b))) <= Config.Invite and GetPlayerRoutingBucket(a) == GetPlayerRoutingBucket(b) end
local sent, looked = {}, {}

RegisterNetEvent('slop_gameboy:near', function(n)
    local src, now, list = source, GetGameTimer(), {}
    if not Config.Invite or not Player(src).state.slop_gameboy or now - (looked[src] or -1000) < 400 then return TriggerClientEvent('slop_gameboy:answer', src, n, { list = list }) end
    looked[src] = now
    for _, id in ipairs(GetPlayers()) do
        local p = tonumber(id)
        if p ~= src and close(src, p) then list[#list + 1] = { id = p, name = NameOf(p), has = not Config.NeedItem or hasItem(p) } end
        if #list >= 24 then break end
    end
    TriggerClientEvent('slop_gameboy:answer', src, n, { list = list })
end)

RegisterNetEvent('slop_gameboy:invite', function(n, to, id, code)
    local src, now = source, GetGameTimer()
    local ok = Config.Invite and Player(src).state.slop_gameboy and type(to) == 'number' and to ~= src and GetPlayerName(to) ~= nil
        and type(id) == 'string' and #id <= 40 and id:match('^[%w_-]+$') and type(code) == 'string' and #code >= 3 and #code <= 12 and code:match('^[%w-]+$')
    local pair = src .. '>' .. tostring(to)
    if ok and now - (sent[pair] or -10000) < 5000 then ok = false end -- no ringing at somebody without a pause
    if ok and (not close(src, to) or (Config.NeedItem and not hasItem(to))) then ok = false end
    if ok then sent[pair] = now; TriggerClientEvent('slop_gameboy:invited', to, NameOf(src), id, code) end
    TriggerClientEvent('slop_gameboy:answer', src, n, { ok = ok and true or false })
end)

-- sold, dropped or taken away while it is in the hands
if Config.NeedItem and Config.Item then
    CreateThread(function()
        while true do
            Wait(2500)
            for _, id in ipairs(GetPlayers()) do
                local src = tonumber(id)
                if Player(src).state.slop_gameboy and not hasItem(src) then mark(src, false); TriggerClientEvent('slop_gameboy:gone', src) end
            end
        end
    end)
end

AddEventHandler('playerDropped', function()
    local src = source
    asked[src], looked[src] = nil, nil
    for k in pairs(sent) do if k:match('^' .. src .. '>') or k:match('>' .. src .. '$') then sent[k] = nil end end
end)

-- the item, on Qbox and QBCore. (ox_inventory without either of them: install/ox_inventory.lua is enough)
local function use(src) TriggerClientEvent('slop_gameboy:use', src) end
local function register(name)
    if not Config.Item then return end
    if name == 'qbx_core' then exports.qbx_core:CreateUseableItem(Config.Item, use)
    elseif name == 'qb-core' then exports['qb-core']:GetCoreObject().Functions.CreateUseableItem(Config.Item, use) end
end

AddEventHandler('onResourceStart', function(name)
    if name ~= GetCurrentResourceName() then
        if name == 'qbx_core' or name == 'qb-core' then register(name) end
        return
    end
    -- qbx_core also answers to the name qb-core, so only one of them
    if GetResourceState('qbx_core') == 'started' then register('qbx_core') elseif GetResourceState('qb-core') == 'started' then register('qb-core') end
end)

AddEventHandler('onResourceStop', function(name)
    if name ~= GetCurrentResourceName() then return end
    for _, id in ipairs(GetPlayers()) do mark(tonumber(id), false) end
end)
