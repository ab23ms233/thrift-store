import { editProduct } from "./products.js"
import { supabase } from "../lib/supabase.js"
import imageCompression from "browser-image-compression"

jest.mock("../lib/supabase.js", () => ({
    supabase: {
        from: jest.fn(),
        storage: {
            from: jest.fn()
        }
    }
}))

jest.mock("browser-image-compression", () => jest.fn())

beforeAll(() => {
    global.crypto = {
        randomUUID: jest.fn(() => "generated-id")
    }
})

function createQuery(singleResults) {
    return {
        select: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn()
            .mockResolvedValueOnce(singleResults[0])
            .mockResolvedValueOnce(singleResults[1])
    }
}

function createStorageBucket({ uploadResult = { error: null }, removeResult = { error: null } } = {}) {
    return {
        upload: jest.fn().mockResolvedValue(uploadResult),
        getPublicUrl: jest.fn((path) => ({
            data: { publicUrl: `https://storage.test/${path}` }
        })),
        remove: jest.fn().mockResolvedValue(removeResult)
    }
}

const existingProduct = {
    image_url: "https://storage.test/user/old.webp",
    image_path: "user/old.webp",
    image_urls: ["https://storage.test/user/old.webp"],
    image_paths: ["user/old.webp"]
}

const fields = {
    title: "Updated title",
    description: "Updated description",
    price: "25",
    categoryId: "category-id"
}

beforeEach(() => {
    jest.clearAllMocks()
})

test("updates a product successfully without uploading a new image", async () => {
    const updatedProduct = { id: "product-id", ...fields }
    const productsQuery = createQuery([
        { data: existingProduct, error: null },
        { data: updatedProduct, error: null }
    ])
    const storageBucket = createStorageBucket()

    supabase.from.mockReturnValue(productsQuery)
    supabase.storage.from.mockReturnValue(storageBucket)

    await expect(editProduct("product-id", {
        ...fields,
        images: [existingProduct.image_url]
    }, "user")).resolves.toEqual(updatedProduct)

    expect(productsQuery.update).toHaveBeenCalledTimes(1)
    expect(storageBucket.upload).not.toHaveBeenCalled()
})

test("propagates a database update failure without a new image", async () => {
    const updateError = new Error("database update failed")
    const productsQuery = createQuery([
        { data: existingProduct, error: null },
        { data: null, error: updateError }
    ])

    supabase.from.mockReturnValue(productsQuery)

    await expect(editProduct("product-id", {
        ...fields,
        images: [existingProduct.image_url]
    }, "user")).rejects.toBe(updateError)
})

test("updates successfully after uploading a new image and cleans up replaced images", async () => {
    const updatedProduct = { id: "product-id", ...fields }
    const productsQuery = createQuery([
        { data: existingProduct, error: null },
        { data: updatedProduct, error: null }
    ])
    const storageBucket = createStorageBucket()
    const compressedFile = { type: "image/webp" }

    imageCompression.mockResolvedValue(compressedFile)
    supabase.from.mockReturnValue(productsQuery)
    supabase.storage.from.mockReturnValue(storageBucket)

    await expect(editProduct("product-id", {
        ...fields,
        images: [{ name: "new-image.jpg", type: "image/jpeg" }]
    }, "user")).resolves.toEqual(updatedProduct)

    expect(storageBucket.upload).toHaveBeenCalledTimes(1)
    expect(storageBucket.remove).toHaveBeenCalledWith(["user/old.webp"])
})

test("propagates an image-upload failure and cleans up prior uploads", async () => {
    const uploadError = new Error("image upload failed")
    const productsQuery = createQuery([
        { data: existingProduct, error: null },
        { data: null, error: null }
    ])
    const storageBucket = createStorageBucket()
    storageBucket.upload
        .mockResolvedValueOnce({ error: null })
        .mockResolvedValueOnce({ error: uploadError })
    storageBucket.remove.mockRejectedValue(new Error("cleanup failed"))

    imageCompression.mockResolvedValue({ type: "image/webp" })
    supabase.from.mockReturnValue(productsQuery)
    supabase.storage.from.mockReturnValue(storageBucket)

    await expect(editProduct("product-id", {
        ...fields,
        images: [
            { name: "first-image.jpg", type: "image/jpeg" },
            { name: "second-image.jpg", type: "image/jpeg" }
        ]
    }, "user")).rejects.toBe(uploadError)

    expect(productsQuery.update).not.toHaveBeenCalled()
    expect(storageBucket.remove).toHaveBeenCalledWith([
        expect.stringMatching(/^user\/.+\.webp$/)
    ])
})
