import { useEffect } from "react"
import { Capacitor } from "@capacitor/core"
import { PushNotifications } from "@capacitor/push-notifications"
import { useAuth } from "../context/AuthContext.jsx"
import { registerDeviceToken } from "../services/deviceTokens.js"

export function usePushNotifications(navigate) {
    const { user, loading } = useAuth()

    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return undefined

        let active = true
        let listener

        async function setupActionListener() {
            try {
                const registeredListener = await PushNotifications.addListener(
                    "pushNotificationActionPerformed",
                    ({ notification }) => {
                        if (!active) return
                        const productId = notification?.data?.product_id
                        if (typeof productId === "string" && productId) {
                            navigate(`/products/${encodeURIComponent(productId)}`)
                        }
                    }
                )

                if (!active) {
                    await registeredListener.remove()
                    return
                }

                listener = registeredListener
            } catch {
                if (active) console.error("Push notification actions could not be initialized.")
            }
        }

        void setupActionListener()

        return () => {
            active = false
            void listener?.remove()
        }
    }, [navigate])

    useEffect(() => {
        if (loading || !user?.id || !Capacitor.isNativePlatform()) return undefined

        let active = true
        const listeners = []

        async function setupRegistration() {
            try {
                let permission = await PushNotifications.checkPermissions()
                if (permission.receive === "prompt") {
                    permission = await PushNotifications.requestPermissions()
                }

                if (!active || permission.receive !== "granted") return

                listeners.push(await PushNotifications.addListener("registration", async ({ value }) => {
                    if (!active) return
                    try {
                        await registerDeviceToken(user.id, value, "android")
                    } catch {
                        // Registration failures are surfaced through the app's normal
                        // authenticated flow without logging tokens or credentials.
                        console.error("Could not register this device for notifications.")
                    }
                }))

                listeners.push(await PushNotifications.addListener("registrationError", () => {
                    if (active) console.error("Push notification registration failed.")
                }))

                listeners.push(await PushNotifications.addListener("pushNotificationReceived", () => {
                    // In-app Realtime notifications already update the foreground UI.
                    // Do not create a second local notification here.
                }))

                await PushNotifications.register()
            } catch {
                if (active) console.error("Push notifications could not be initialized.")
            }
        }

        void setupRegistration()

        return () => {
            active = false
            listeners.forEach(listener => void listener.remove())
        }
    }, [loading, user?.id])
}

