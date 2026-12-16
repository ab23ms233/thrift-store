import { parseSuggestionOutput, validateImages, validateSuggestion } from "./product-suggestion-validation.ts"

function assert(condition: unknown, message: string) {
    if (!condition) throw new Error(message)
}

function image(mimeType: string, data: string) {
    return { mimeType, data }
}

Deno.test("accepts multiple supported images and rejects over-limit image counts", () => {
    const jpeg = btoa(String.fromCharCode(0xff, 0xd8, 0xff))
    const webp = btoa("RIFF1234WEBP")
    assert(validateImages([image("image/jpeg", jpeg), image("image/webp", webp)])?.length === 2, "expected two valid images")
    assert(validateImages(Array.from({ length: 6 }, () => image("image/jpeg", jpeg))) === null, "expected six images to be rejected")
})

Deno.test("rejects invalid MIME types, malformed base64, and mismatched image signatures", () => {
    assert(validateImages([image("image/svg+xml", btoa("<svg />"))]) === null, "expected unsupported MIME to fail")
    assert(validateImages([image("image/jpeg", "not base64!")]) === null, "expected malformed base64 to fail")
    assert(validateImages([image("image/png", btoa("not a png"))]) === null, "expected MIME/signature mismatch to fail")
})

Deno.test("accepts a valid suggestion with one canonical category", () => {
    const result = validateSuggestion({ title: "Canvas backpack", categoryId: "accessories", isConfident: true }, ["accessories", "other"])
    assert(result.ok && result.title === "Canvas backpack" && result.categoryId === "accessories", "expected valid suggestion")
})

Deno.test("rejects malformed output and categories outside the supplied category list", () => {
    assert(!validateSuggestion("not JSON", ["other"]).ok, "expected non-object response to fail")
    assert(!parseSuggestionOutput("{malformed", ["other"]).ok, "expected malformed JSON text to fail")
    assert(!validateSuggestion({ title: "Lamp", categoryId: "unknown", isConfident: true }, ["other"]).ok, "expected invalid category to fail")
    assert(!validateSuggestion({ title: "", categoryId: "other", isConfident: true }, ["other"]).ok, "expected empty title to fail")
})

Deno.test("returns an unclear result for an unidentified product", () => {
    const result = validateSuggestion({ title: "Item", categoryId: "other", isConfident: false }, ["other"])
    assert(!result.ok && result.reason === "unclear", "expected unclear product result")
})
