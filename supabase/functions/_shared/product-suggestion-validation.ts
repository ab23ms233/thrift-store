export type ProductImage = { mimeType: string; data: string }

const MAX_IMAGES = 5
const MAX_IMAGE_BYTES = 250 * 1024
const MAX_TOTAL_IMAGE_BYTES = 1_250 * 1024
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])
const MAX_TITLE_LENGTH = 80

function hasValidImageSignature(bytes: Uint8Array, mimeType: string) {
    if (mimeType === "image/jpeg") {
        return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    }
    if (mimeType === "image/png") {
        return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
    }
    if (mimeType === "image/webp") {
        return bytes.length >= 12 &&
            String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
            String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    }
    return false
}

export function validateImages(value: unknown): ProductImage[] | null {
    if (!Array.isArray(value) || value.length < 1 || value.length > MAX_IMAGES) return null
    const images: ProductImage[] = []
    let totalBytes = 0

    for (const item of value) {
        if (!item || typeof item.mimeType !== "string" || typeof item.data !== "string") return null
        if (!ALLOWED_MIME_TYPES.has(item.mimeType)) return null
        if (!item.data || item.data.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(item.data)) return null

        let binary: string
        try {
            binary = atob(item.data)
        } catch {
            return null
        }
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
        if (!bytes.length || bytes.length > MAX_IMAGE_BYTES || !hasValidImageSignature(bytes, item.mimeType)) return null
        totalBytes += bytes.length
        if (totalBytes > MAX_TOTAL_IMAGE_BYTES) return null
        images.push({ mimeType: item.mimeType, data: item.data })
    }

    return images
}

export function validateSuggestion(value: unknown, categoryIds: string[]) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false as const, reason: "invalid" as const }
    const result = value as Record<string, unknown>
    const resultKeys = Object.keys(result)
    if (resultKeys.length !== 3 || !["title", "categoryId", "isConfident"].every(key => resultKeys.includes(key))) {
        return { ok: false as const, reason: "invalid" as const }
    }
    const title = typeof result.title === "string" ? result.title.trim() : ""
    const validTitle = title.length > 0 && [...title].length <= MAX_TITLE_LENGTH && !/[\u0000-\u001f\u007f]/.test(title)

    if (!validTitle || typeof result.categoryId !== "string" || !categoryIds.includes(result.categoryId) || typeof result.isConfident !== "boolean") {
        return { ok: false as const, reason: "invalid" as const }
    }
    if (!result.isConfident) return { ok: false as const, reason: "unclear" as const }
    return { ok: true as const, title, categoryId: result.categoryId }
}

export function parseSuggestionOutput(raw: string, categoryIds: string[]) {
    try {
        return validateSuggestion(JSON.parse(raw), categoryIds)
    } catch {
        return { ok: false as const, reason: "invalid" as const }
    }
}
