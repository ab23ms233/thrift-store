import { requestProductSuggestions } from "./productSuggestions.js"
import { supabase } from "../lib/supabase.js"
import imageCompression from "browser-image-compression"

jest.mock("../lib/supabase.js", () => ({
    supabase: { functions: { invoke: jest.fn() } }
}))

jest.mock("browser-image-compression", () => jest.fn())

beforeEach(() => {
    jest.clearAllMocks()
    imageCompression.mockImplementation(file => Promise.resolve(file))
})

function file(name) {
    return new File(["photo-bytes"], name, { type: "image/jpeg", lastModified: 1 })
}

test("compresses and sends multiple selected photos in one invocation", async () => {
    supabase.functions.invoke.mockResolvedValue({
        data: { title: "Blue backpack", categoryId: "accessories" },
        error: null
    })

    await expect(requestProductSuggestions([file("front.jpg"), file("side.jpg")])).resolves.toEqual({
        title: "Blue backpack",
        categoryId: "accessories"
    })

    expect(imageCompression).toHaveBeenCalledTimes(2)
    expect(imageCompression).toHaveBeenCalledWith(expect.any(File), expect.objectContaining({ maxWidthOrHeight: 1024 }))
    expect(supabase.functions.invoke).toHaveBeenCalledTimes(1)
    expect(supabase.functions.invoke.mock.calls[0][1].body.images).toHaveLength(2)
})

test("surfaces provider/API failures to the create form for its manual fallback", async () => {
    supabase.functions.invoke.mockResolvedValue({ data: null, error: new Error("network failure") })
    await expect(requestProductSuggestions([file("front.jpg")])).rejects.toThrow(/enter the details manually/i)
})

test("rejects malformed suggestion responses", async () => {
    supabase.functions.invoke.mockResolvedValue({ data: { title: "", categoryId: "unknown" }, error: null })
    await expect(requestProductSuggestions([file("front.jpg")])).rejects.toThrow(/validated/i)
})

test("does not invoke the Edge Function when image preparation fails", async () => {
    imageCompression.mockRejectedValue(new Error("compression failed"))
    await expect(requestProductSuggestions([file("front.jpg")])).rejects.toThrow("compression failed")
    expect(supabase.functions.invoke).not.toHaveBeenCalled()
})
