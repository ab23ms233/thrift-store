const PRODUCT_LISTING_BASE_URL = "https://thrift-store-iiserk.vercel.app/products/"

export function getProductListingUrl(productId) {
    return `${PRODUCT_LISTING_BASE_URL}${encodeURIComponent(productId)}`
}

export function getProductShareMessage(product) {
    const storedImageUrls = Array.isArray(product.image_urls)
        ? product.image_urls
            .filter(url => typeof url === "string" && url.trim())
            .map(url => url.trim())
        : []
    const imageUrls = storedImageUrls.length
        ? storedImageUrls
        : typeof product.image_url === "string" && product.image_url.trim()
            ? [product.image_url.trim()]
            : []
    const description = typeof product.description === "string"
        ? product.description.trim()
        : ""

    return [
        product.title,
        description,
        `Price: ₹${product.price}`,
        imageUrls.length ? `Photos:\n${imageUrls.join("\n")}` : "",
        `Listing: ${getProductListingUrl(product.id)}`
    ].filter(Boolean).join("\n\n")
}

export function getWhatsAppShareUrl(product) {
    return `https://wa.me/?text=${encodeURIComponent(getProductShareMessage(product))}`
}
