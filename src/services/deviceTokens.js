import { supabase } from "../lib/supabase.js"

const tokenStoragePrefix = "thrift-store:fcm-token:"

function storageKey(userId) {
    return `${tokenStoragePrefix}${userId}`
}

export async function registerDeviceToken(userId, token, platform = "android") {
    if (!userId || !token) throw new Error("A user and device token are required.")

    const key = storageKey(userId)
    const previousToken = window.localStorage.getItem(key)

    if (previousToken && previousToken !== token) {
        const { error: removeError } = await supabase
            .from("device_tokens")
            .delete()
            .eq("user_id", userId)
            .eq("token", previousToken)

        if (removeError) throw removeError
    }

    const { error } = await supabase
        .from("device_tokens")
        .upsert(
            { user_id: userId, token, platform },
            { onConflict: "token" }
        )

    if (error) throw error
    window.localStorage.setItem(key, token)
}

export async function removeRegisteredDeviceToken(userId) {
    if (!userId) return

    const key = storageKey(userId)
    const token = window.localStorage.getItem(key)
    if (!token) return

    const { error } = await supabase
        .from("device_tokens")
        .delete()
        .eq("user_id", userId)
        .eq("token", token)

    if (error) throw error
    window.localStorage.removeItem(key)
}

