import { supabase } from "../lib/supabase.js"

const notificationColumns = "id, user_id, product_id, is_read, created_at"

function notificationError(error) {
    return error instanceof Error ? error : new Error(error?.message || "Could not load notifications.")
}

async function attachProducts(notifications) {
    const productIds = [...new Set(notifications.map(notification => notification.product_id).filter(Boolean))]

    if (!productIds.length) {
        return notifications.map(notification => ({ ...notification, product: null }))
    }

    const { data: products, error } = await supabase
        .from("products")
        .select("id, title, price, image_url, image_urls, status")
        .in("id", productIds)

    if (error) throw notificationError(error)

    const productsById = new Map((products ?? []).map(product => [product.id, product]))
    return notifications.map(notification => ({
        ...notification,
        product: productsById.get(notification.product_id) ?? null
    }))
}

export async function getNotifications(userId) {
    if (!userId) return []

    const { data, error } = await supabase
        .from("notifications")
        .select(notificationColumns)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

    if (error) throw notificationError(error)
    return attachProducts(data ?? [])
}

export async function markNotificationRead(notificationId, userId) {
    if (!notificationId || !userId) throw new Error("A notification and user are required.")

    const { data, error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("user_id", userId)
        .eq("is_read", false)
        .select(notificationColumns)
        .maybeSingle()

    if (error) throw notificationError(error)
    return data
}

export async function markAllNotificationsRead(userId) {
    if (!userId) throw new Error("A user is required.")

    const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false)

    if (error) throw notificationError(error)
}

export function subscribeToNotifications(userId, handlers) {
    if (!userId) return () => {}

    const channel = supabase
        .channel(`notifications:${userId}`)
        .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
            handlers.onInsert
        )
        .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
            handlers.onUpdate
        )
        .subscribe()

    return () => {
        void supabase.removeChannel(channel)
    }
}

