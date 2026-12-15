import {
    getProductListingUrl,
    getProductShareMessage,
    getWhatsAppShareUrl
} from "./productSharing.js"

describe("product sharing", () => {
    const product = {
        id: "product-123",
        title: "Desk lamp",
        description: "Good condition",
        price: 250,
        image_url: "https://images.example/cover.webp",
        image_urls: [
            "https://images.example/cover.webp",
            "https://images.example/side.webp"
        ]
    }

    test("formats all listing details and photos into a WhatsApp message", () => {
        const message = getProductShareMessage(product)

        expect(message).toContain(product.title)
        expect(message).toContain(product.description)
        expect(message).toContain("Price: ₹250")
        expect(message).toContain(product.image_urls[0])
        expect(message).toContain(product.image_urls[1])
        expect(message).toContain(getProductListingUrl(product.id))
    })

    test("falls back to the single cover image and omits an empty description", () => {
        const message = getProductShareMessage({
            ...product,
            description: "  ",
            image_urls: [],
            image_url: "https://images.example/cover.webp"
        })

        expect(message).not.toContain("Photos:\n\n")
        expect(message).not.toContain("Good condition")
        expect(message).toContain("Photos:\nhttps://images.example/cover.webp")
    })

    test("encodes the message for WhatsApp's share composer", () => {
        const url = getWhatsAppShareUrl(product)
        const sharedText = new URL(url).searchParams.get("text")

        expect(url).toMatch(/^https:\/\/wa\.me\/\?text=/)
        expect(sharedText).toBe(getProductShareMessage(product))
    })
})
