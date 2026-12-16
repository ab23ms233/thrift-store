import imageCompression from "browser-image-compression"
import { supabase } from "../lib/supabase.js"

const MAX_SUGGESTION_IMAGE_BYTES = 250 * 1024
const MAX_SUGGESTION_IMAGES = 5
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])
const fileSelectionIds = new WeakMap()
let nextFileSelectionId = 0

function readAsBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
            const result = reader.result
            if (typeof result !== "string" || !result.includes(",")) {
                reject(new Error("Could not read the selected image."))
                return
            }
            resolve(result.slice(result.indexOf(",") + 1))
        }
        reader.onerror = () => reject(new Error("Could not read the selected image."))
        reader.readAsDataURL(file)
    })
}

async function prepareImage(file) {
    const compressed = await imageCompression(file, {
        maxSizeMB: MAX_SUGGESTION_IMAGE_BYTES / (1024 * 1024),
        maxWidthOrHeight: 1024,
        initialQuality: 0.72,
        fileType: "image/webp",
        useWebWorker: true
    })

    if (!ALLOWED_IMAGE_TYPES.has(compressed.type) || compressed.size > MAX_SUGGESTION_IMAGE_BYTES) {
        throw new Error("This image could not be prepared for suggestions. You can enter the details manually.")
    }

    return { mimeType: compressed.type, data: await readAsBase64(compressed) }
}

export function getImageSelectionKey(files) {
    return files
        .map(file => {
            let id = fileSelectionIds.get(file)
            if (!id) {
                id = String(++nextFileSelectionId)
                fileSelectionIds.set(file, id)
            }
            return id
        })
        .join("|")
}

export async function requestProductSuggestions(files) {
    if (!Array.isArray(files) || files.length < 1 || files.length > MAX_SUGGESTION_IMAGES) {
        throw new Error("Select between one and five product photos.")
    }

    const images = await Promise.all(files.map(prepareImage))
    const { data, error } = await supabase.functions.invoke("suggest-product", {
        body: { images }
    })

    if (error) {
        throw new Error("Suggestions are unavailable right now. You can enter the details manually.")
    }

    if (
        !data ||
        typeof data.title !== "string" ||
        typeof data.categoryId !== "string" ||
        data.title.trim().length === 0
    ) {
        throw new Error("Suggestions could not be validated. You can enter the details manually.")
    }

    return { title: data.title.trim(), categoryId: data.categoryId }
}
