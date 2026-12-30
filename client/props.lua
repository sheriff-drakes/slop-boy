-- The console in everyone's hands. The server marks who holds one (state bag); each PC puts a local prop in that player's hand,
-- so nothing is left behind on the map and it also works when the server blocks clients from creating network objects.
local P = Config.Prop
local props = {} -- [player] = { obj, ped }
local model
local loaded = false

local function load(request, has, name, ms)
    request(name)
    local t = GetGameTimer() + ms
    while not has(name) do if GetGameTimer() > t then return false end Wait(20) end
    return true
end

-- the bundled model; if this PC could not load it, the closest thing GTA itself has
CreateThread(function()
    model = joaat(P.model)
    if not (IsModelInCdimage(model) and load(RequestModel, HasModelLoaded, model, 10000)) then
        print(('^3%s did not load, using a GTA prop^0'):format(P.model))
        model = joaat('prop_cs_tablet')
        load(RequestModel, HasModelLoaded, model, 10000)
    end
    for _, k in ipairs({ 'one', 'two', 'wide' }) do
        if not load(RequestAnimDict, HasAnimDictLoaded, P[k][1], 10000) then P[k] = P.one end
    end
    loaded = true
end)

local wide = {}
for _, name in ipairs(Config.Wide) do wide[joaat(name)] = true end
function HoldAnim(ped, both)
    if not loaded then return end
    local a = not both and P.one or wide[GetEntityModel(ped)] and P.wide or P.two
    return a[1], a[2]
end

local function drop(id)
    local e = props[id]
    props[id] = nil
    if e and DoesEntityExist(e.obj) then DetachEntity(e.obj, true, true); SetEntityAsMissionEntity(e.obj, true, true); DeleteEntity(e.obj) end
end

function IsConsole(obj) for _, p in pairs(props) do if p.obj == obj then return true end end return false end
function DropAllProps() for id in pairs(props) do drop(id) end end

local function give(id, ped)
    local c = GetEntityCoords(ped)
    local obj = CreateObjectNoOffset(model, c.x, c.y, c.z - 5.0, false, false, false)
    if obj == 0 then return end
    SetEntityCollision(obj, false, false)
    local pos, rot = P.pos, P.rot
    AttachEntityToEntity(obj, ped, GetPedBoneIndex(ped, P.bone), pos.x, pos.y, pos.z, rot.x, rot.y, rot.z, true, true, false, true, 2, true)
    props[id] = { obj = obj, ped = ped }
end

local function look()
    if not model or not loaded then return end
    local me, seen = GetEntityCoords(PlayerPedId()), {}
    for _, player in ipairs(GetActivePlayers()) do
        local id = GetPlayerServerId(player)
        if Player(id).state.slop_gameboy then
            local ped = GetPlayerPed(player)
            if ped ~= 0 and DoesEntityExist(ped) and IsEntityVisible(ped) and #(GetEntityCoords(ped) - me) < Config.Distance then
                seen[id] = true
                local e = props[id]
                if e and (e.ped ~= ped or not DoesEntityExist(e.obj) or not IsEntityAttachedToEntity(e.obj, ped)) then drop(id); e = nil end
                if not e then give(id, ped) end
            end
        end
    end
    for id in pairs(props) do if not seen[id] then drop(id) end end
end

CreateThread(function() while true do look(); Wait(400) end end)

-- /gameboytune x y z rx ry rz: move it in the hand while looking at it, then copy the numbers to config.lua
RegisterCommand('gameboytune', function(_, a)
    local n = {}
    for i = 1, 6 do n[i] = tonumber(a[i]) end
    if n[6] then P.pos, P.rot = vec3(n[1] + 0.0, n[2] + 0.0, n[3] + 0.0), vec3(n[4] + 0.0, n[5] + 0.0, n[6] + 0.0) end
    DropAllProps(); look()
    print(('pos = %s, rot = %s'):format(P.pos, P.rot))
end, false)
AddStateBagChangeHandler('slop_gameboy', nil, function(bag, _, value)
    if value then return end -- taking out waits for the next look, putting away is at once
    local id = tonumber(bag:match('^player:(%d+)$'))
    if id then drop(id) end
end)

if Config.Glow then
    CreateThread(function()
        while true do
            local wait, h = 500, GetClockHours()
            if next(props) and (h >= 20 or h < 6) then
                local cam = GetGameplayCamCoord()
                for _, e in pairs(props) do
                    if DoesEntityExist(e.obj) then
                        local c = GetOffsetFromEntityInWorldCoords(e.obj, 0.0, -0.12, 0.03) -- just in front of the screen
                        if #(c - cam) < 15.0 then wait = 0; DrawLightWithRange(c.x, c.y, c.z, 190, 170, 255, 0.55, 0.5) end
                    end
                end
            end
            Wait(wait)
        end
    end)
end
