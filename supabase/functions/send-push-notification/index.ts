const jsonHeaders = { "Content-Type": "application/json" }

function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: jsonHeaders })
}

function base64UrlEncode(value: Uint8Array | string) {
    const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value
    let binary = ""
    bytes.forEach(byte => { binary += String.fromCharCode(byte) })
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function pemToArrayBuffer(pem: string) {
    const base64 = pem
        .replace("-----BEGIN PRIVATE KEY-----", "")
        .replace("-----END PRIVATE KEY-----", "")
        .replace(/\s/g, "")
    const binary = atob(base64)
    return Uint8Array.from(binary, character => character.charCodeAt(0)).buffer
}

async function createGoogleAccessToken(serviceAccount: Record<string, string>) {
    const now = Math.floor(Date.now() / 1000)
    const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }))
    const claim = base64UrlEncode(JSON.stringify({
        iss: serviceAccount.client_email,
        scope: "https://www.googleapis.com/auth/firebase.messaging",
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600
    }))
    const unsignedToken = `${header}.${claim}`
    const key = await crypto.subtle.importKey(
        "pkcs8",
        pemToArrayBuffer(serviceAccount.private_key),
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["sign"]
    )
    const signature = await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        key,
        new TextEncoder().encode(unsignedToken)
    )

    const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
            assertion: `${unsignedToken}.${base64UrlEncode(new Uint8Array(signature))}`
        })
    })

    if (!response.ok) throw new Error(`Firebase OAuth token request failed with status ${response.status}.`)
    const data = await response.json()
    if (typeof data.access_token !== "string") throw new Error("Firebase OAuth response did not contain an access token.")
    return data.access_token
}

async function supabaseRequest(path: string, init: RequestInit = {}) {
    const url = Deno.env.get("SUPABASE_URL")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    if (!url || !serviceRoleKey) throw new Error("Supabase function credentials are not configured.")

    return fetch(`${url}/rest/v1/${path}`, {
        ...init,
        headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            ...init.headers
        }
    })
}

async function deleteToken(userId: string, token: string) {
    await supabaseRequest(
        `device_tokens?user_id=eq.${encodeURIComponent(userId)}&token=eq.${encodeURIComponent(token)}`,
        { method: "DELETE" }
    )
}

async function sendToToken(accessToken: string, projectId: string, token: string, notification: Record<string, string>, product: Record<string, unknown> | null) {
    const response = await fetch(
        `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: {
                    token,
                    notification: {
                        title: "New product listed",
                        body: product?.title ? String(product.title) : "A new product is available."
                    },
                    data: {
                        notification_id: notification.id,
                        product_id: product?.id ? String(product.id) : ""
                    }
                }
            })
        }
    )

    if (response.ok) return { delivered: true, stale: false }

    let errorStatus = ""
    try {
        const body = await response.json()
        errorStatus = body?.error?.details?.find((detail: { errorCode?: string }) => detail.errorCode)?.errorCode
            || body?.error?.status
            || ""
    } catch {
        // The response body is not needed for the safe error path.
    }

    return { delivered: false, stale: errorStatus === "UNREGISTERED" || response.status === 404 }
}

Deno.serve(async request => {
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405)

    const webhookSecret = Deno.env.get("NOTIFICATION_WEBHOOK_SECRET")
    if (!webhookSecret || request.headers.get("x-webhook-secret") !== webhookSecret) {
        return json({ error: "Unauthorized." }, 401)
    }

    try {
        const payload = await request.json()
        const notificationId = payload?.record?.id
        if (!notificationId || payload?.type !== "INSERT") {
            return json({ error: "Expected a notification INSERT payload." }, 400)
        }

        const notificationResponse = await supabaseRequest(
            `notifications?id=eq.${encodeURIComponent(notificationId)}&select=id,user_id,product_id,type`
        )
        if (!notificationResponse.ok) return json({ error: "Could not read notification." }, 502)
        const notifications = await notificationResponse.json()
        const notification = notifications[0]
        if (!notification || notification.type !== "NEW_PRODUCT") return json({ delivered: 0 })

        const productResponse = await supabaseRequest(
            `products?id=eq.${encodeURIComponent(notification.product_id)}&select=id,title,price`
        )
        const products = productResponse.ok ? await productResponse.json() : []
        const product = products[0] ?? null

        const tokenResponse = await supabaseRequest(
            `device_tokens?user_id=eq.${encodeURIComponent(notification.user_id)}&select=token`
        )
        if (!tokenResponse.ok) return json({ error: "Could not read device registrations." }, 502)
        const tokenRows = await tokenResponse.json()
        if (!tokenRows.length) return json({ delivered: 0 })

        const serviceAccountJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON")
        if (!serviceAccountJson) return json({ error: "Firebase credentials are not configured." }, 503)
        const serviceAccount = JSON.parse(serviceAccountJson)
        const accessToken = await createGoogleAccessToken(serviceAccount)

        let delivered = 0
        for (const row of tokenRows) {
            const result = await sendToToken(accessToken, serviceAccount.project_id, row.token, notification, product)
            if (result.delivered) delivered += 1
            if (result.stale) await deleteToken(notification.user_id, row.token)
        }

        return json({ delivered })
    } catch (error) {
        console.error("Push notification delivery failed.", error instanceof Error ? error.message : "Unknown error")
        return json({ error: "Push notification delivery failed." }, 500)
    }
})

