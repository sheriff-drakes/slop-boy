-- Are the hands free? The console comes out only then, and goes back when something else gets into them.
local PHONE = { -- phones that say so themselves. One that is not here is still seen: its prop is in the hand
    { 'lb-phone', function() return exports['lb-phone']:IsOpen() end },
    { 'npwd', function() return exports.npwd:isPhoneVisible() end },
}
local function phone(ped)
    if IsPedRunningMobilePhoneTask(ped) then return true end
    for _, p in ipairs(PHONE) do
        if GetResourceState(p[1]) == 'started' then
            local ok, open = pcall(p[2])
            if ok and open then return true end
        end
    end
    return false
end

-- Something hanging on this body that moves together with a hand. A holster on the hip or a rifle on the back moves with the hips, so it does not count
local HANDS, HIPS = { 28422, 60309 }, 11816
local function near(ped, obj)
    local at = GetEntityCoords(obj)
    for _, bone in ipairs(HANDS) do if #(at - GetPedBoneCoords(ped, bone, 0.0, 0.0, 0.0)) < 0.45 then return true end end
    return false
end
local function follows(ped, obj, wait)
    local span = {}
    for i = 1, wait and 10 or 1 do
        local at = GetEntityCoords(obj)
        for k, bone in ipairs({ HANDS[1], HANDS[2], HIPS }) do
            local d, s = #(at - GetPedBoneCoords(ped, bone, 0.0, 0.0, 0.0)), span[k] or { 99.0, 0.0 }
            span[k] = { math.min(s[1], d), math.max(s[2], d) }
        end
        if wait then Wait(30) end
        if not DoesEntityExist(obj) then return false end
    end
    local r, l, h = span[1][2] - span[1][1], span[2][2] - span[2][1], span[3][2] - span[3][1]
    return math.min(r, l) < 0.004 and math.min(r, l) < h
end
local function carrying(ped, wait)
    for _, obj in ipairs(GetGamePool('CObject')) do
        if IsEntityAttachedToEntity(obj, ped) and not IsConsole(obj) and near(ped, obj) and follows(ped, obj, wait) then return true end
    end
    for _, other in ipairs(GetGamePool('CPed')) do
        if other ~= ped and IsEntityAttachedToEntity(other, ped) then return true end
    end
    return IsEntityAttachedToAnyPed(ped)
end

-- before: the console is still in the pocket, so there is time (0.3 s) for a good look
function HandsFull(ped, before)
    if not Config.FreeHands then return false end
    if before then
        local gun = GetSelectedPedWeapon(ped)
        if gun and gun ~= 0 and gun ~= joaat('WEAPON_UNARMED') then return true end
        return phone(ped) or carrying(ped, true)
    end
    return phone(ped)
end
