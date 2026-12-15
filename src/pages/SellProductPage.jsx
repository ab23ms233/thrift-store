import { useNavigate } from "react-router-dom";

import ProductForm from "../components/product/ProductForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { addProduct } from "../services/products.js";
import { getWhatsAppShareUrl } from "../lib/productSharing.js";

import "./ProductFormPage.css"
import PageHeader from "../components/common/PageHeader.jsx";
import { useState } from "react";

function SellProductPage({ onListProduct }) {
    const navigate = useNavigate()
    const { user } = useAuth()
    const [createdProduct, setCreatedProduct] = useState(null)

    async function handleSubmit(product) {
        if (!product.images) {
            throw new Error("A product image is required.")
        }
        const savedProduct = await addProduct(product, user.id)
        await onListProduct()
        setCreatedProduct(savedProduct)
    }

    return (
        <section className="section" id="sell-product-page">
            <PageHeader
                header={"Sell your product"}
                description={"Give something a new home on campus."} />

            <ProductForm
                onSubmit={handleSubmit}
                submitLabel={"List Product"}
                errorMessage={"Could not list your product."}
                successMessage={"Product listed successfully!"}
                successActions={createdProduct && (
                    <div className="product-form__success-actions">
                        <a
                            className="cta-button product-form__success-action"
                            href={getWhatsAppShareUrl(createdProduct)}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Share on WhatsApp
                        </a>
                        <button
                            className="secondary-button product-form__success-action"
                            type="button"
                            onClick={() => navigate(`/products/${createdProduct.id}`)}
                        >
                            View listing
                        </button>
                    </div>
                )} />
        </section>
    )
}

export default SellProductPage