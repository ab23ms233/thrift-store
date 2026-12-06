import { Capacitor } from "@capacitor/core"

const NATIVE_AUTH_CALLBACK = "in.ac.iiserkolkata.thriftstore://auth/callback"
const WEB_APP_ORIGIN = "https://thrift-store-iiserk.vercel.app"

export function getAuthRedirectUrl(flow) {
    const webPath = flow === "reset-password"
        ? "/reset-password"
        : "/email-verified"

    if (Capacitor.isNativePlatform()) {
        return `${NATIVE_AUTH_CALLBACK}?flow=${encodeURIComponent(flow)}`
    }

    const webOrigin = process.env.NODE_ENV === "development"
        ? window.location.origin
        : WEB_APP_ORIGIN

    return `${webOrigin}${webPath}`
}
