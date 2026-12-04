import { useEffect } from "react"
import { Capacitor } from "@capacitor/core"
import { PushNotifications } from "@capacitor/push-notifications"
import { useAuth } from "../context/AuthContext.jsx"
import { registerDeviceToken } from "../services/deviceTokens.js"

export function usePushNotifications(navigate) {
    const { user, loading } = useAuth()

    useEffect(() => {
        if (loading || !user?.id || !Capacitor.isNativePlatform()) return undefined

        let active = true
        const listeners = []

        async function setup() {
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

                listeners.push(await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
                    if (!active) return
                    const productId = notification?.data?.product_id
                    if (productId) navigate(`/products/${productId}`)
                }))

                await PushNotifications.register()
            } catch {
                if (active) console.error("Push notifications could not be initialized.")
            }
        }

        void setup()

        return () => {
            active = false
            listeners.forEach(listener => void listener.remove())
        }
    }, [loading, navigate, user?.id])
}

