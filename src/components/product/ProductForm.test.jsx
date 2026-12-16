import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import ProductForm from "./ProductForm.jsx"
import { getCategories } from "../../services/categories.js"
import { requestProductSuggestions } from "../../services/productSuggestions.js"

jest.mock("../../services/categories.js", () => ({ getCategories: jest.fn() }))
jest.mock("../../services/productSuggestions.js", () => ({
    getImageSelectionKey: files => files.map(file => `${file.name}:${file.size}:${file.type}:${file.lastModified}`).join("|"),
    requestProductSuggestions: jest.fn()
}))
jest.mock("react-router-dom", () => ({ useLocation: () => ({ state: null }) }))
jest.mock("../button/BackButton.jsx", () => () => null)

beforeEach(() => {
    jest.clearAllMocks()
    getCategories.mockResolvedValue([
        { id: "stationery", name: "Stationery" },
        { id: "accessories", name: "Accessories" }
    ])
    URL.createObjectURL = jest.fn(() => "blob:product-photo")
})

test("keeps manual title and category edits after retrying failed suggestions", async () => {
    let rejectFirstRequest
    requestProductSuggestions
        .mockReturnValueOnce(new Promise((_resolve, reject) => { rejectFirstRequest = reject }))
        .mockResolvedValueOnce({ title: "Suggested textbook", categoryId: "stationery" })

    const onSubmit = jest.fn().mockResolvedValue(undefined)
    render(<ProductForm onSubmit={onSubmit} submitLabel="List Product" />)

    const title = await screen.findByLabelText("Title*")
    fireEvent.change(screen.getByLabelText("Image*"), {
        target: { files: [new File(["photo"], "book.jpg", { type: "image/jpeg", lastModified: 1 })] }
    })
    await waitFor(() => expect(requestProductSuggestions).toHaveBeenCalledTimes(1))

    fireEvent.change(title, { target: { value: "My own book title" } })
    fireEvent.change(screen.getByLabelText("Category*"), { target: { value: "accessories" } })
    rejectFirstRequest(new Error("provider unavailable"))

    fireEvent.click(await screen.findByRole("button", { name: "Try suggestions again" }))
    await waitFor(() => expect(requestProductSuggestions).toHaveBeenCalledTimes(2))

    expect(title).toHaveValue("My own book title")
    expect(screen.getByLabelText("Category*")).toHaveValue("accessories")
    expect(await screen.findByText("Photo suggestions added. You can edit either field.")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Price*"), { target: { value: "50" } })
    fireEvent.click(screen.getByRole("button", { name: "List Product" }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
        title: "My own book title",
        categoryId: "accessories",
        price: "50"
    })
})
