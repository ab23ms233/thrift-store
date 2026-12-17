import { useEffect, useState } from "react"
import { useLocation, useParams } from "react-router-dom"
import { useNavigate } from "react-router-dom"
import "./ProductPage.css"
import "../components/button/CTAButton.css"
import Modal from "../components/common/Modal.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import { deleteProduct, getProduct, markProductAsSold, markProductAsUnsold } from "../services/products.js"
import PageHeader from "../components/common/PageHeader.jsx"
import BackButton from "../components/button/BackButton.jsx"
import { getProfile } from "../services/profile.js"
import { getWhatsAppShareUrl } from "../lib/productSharing.js"
import CTAButton from "../components/button/CTAButton.jsx"
import { FormError, FormSuccess } from "../components/common/FormStatus.jsx"
import { Spinner } from "../components/common/Spinner.jsx"
import { getInstitutes } from "../services/institutes.js"

export function ProductRoute({
    products,
    onProductsChanged,
    isProductsLoading
}) {
    const { productId } = useParams()
    const product = products.find(
        product => productId === String(product.id)
    )
    const [lookup, setLookup] = useState({
        productId: null,
        status: "idle",
        product: null
    })

    useEffect(() => {
        if (product || isProductsLoading) return undefined

        let isCurrent = true
        setLookup({
            productId,
            status: "loading",
            product: null
        })

        getProduct(productId)
            .then(fetchedProduct => {
                if (isCurrent) {
                    setLookup({
                        productId,
                        status: "loaded",
                        product: fetchedProduct
                    })
                }
            })
            .catch(error => {
                console.error("Error loading product:", productId, error)
                if (isCurrent) {
                    setLookup({
                        productId,
                        status: "error",
                        product: null
                    })
                }
            })

        return () => {
            isCurrent = false
        }
    }, [product, productId, isProductsLoading])

    const resolvedProduct = product
        ?? (lookup.productId === productId ? lookup.product : null)

    if (resolvedProduct) {
        return <ProductPage
            product={resolvedProduct}
            onProductsChanged={onProductsChanged}
            isProductsLoading={isProductsLoading} />
    }

    if (isProductsLoading || lookup.productId !== productId || lookup.status === "loading") {
        return <Spinner />
    }

    if (lookup.status === "error") {
        return (
            <section className="section">
                <FormError
                    message="Could not load this product."
                    description="Please try again later." />
            </section>
        )
    }

    return lookup.status === "loaded"
        ? <p>Product not found.</p>
        : <Spinner />
}

function RightArrowIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M5 12h14m-6-6 6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function LeftArrowIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M19 12H5m6 6-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function ShareIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="m8.6 10.7 6.8-4.1M8.6 13.3l6.8 4.1"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="2" />
            <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="2" />
        </svg>
    )
}

function ImageArrowButtons({ images, activeImageIndex, setActiveImageIndex }) {
    return (
        <>
            <button
                className="product-page__change-image next-image"
                type="button"
                aria-label="Show next product image"
                onClick={() => {
                    let index = 0

                    if (activeImageIndex < images.length) {
                        index = activeImageIndex + 1
                    } else {
                        index = 0
                    }

                    setActiveImageIndex(index)
                }}>
                <RightArrowIcon />
            </button>

            <button
                className="product-page__change-image previous-image"
                type="button"
                aria-label="Show previous product image"
                onClick={() => {
                    let index = 0

                    if (activeImageIndex >= 0) {
                        index = activeImageIndex - 1
                    } else {
                        index = 0
                    }

                    setActiveImageIndex(index)
                }}>
                <LeftArrowIcon />
            </button>
        </>
    )
}

function ImageThumbnails({ images, activeImageIndex, setActiveImageIndex }) {
    return (
        <div className="product-page__thumbnails">
            {
                images.map((image, index) => (
                    <button
                        key={`${image} - ${index}`}
                        type="button"
                        onClick={() => setActiveImageIndex(index)}
                        className={`product-page__thumbnail${index === activeImageIndex ? " is-pressed" : ""}`}
                        aria-pressed={index === activeImageIndex}
                        aria-label={`Show product image ${index + 1}`}>

                    </button>
                ))
            }
        </div>
    )
}

function EmailIcon() {
    return (
        <svg
            className="product-page__contact-icon"
            id="product-page__email-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            role="img"
            aria-label="Email"
        >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
        </svg>
    )
}

function PhoneIcon() {
    return (
        <svg
            className="product-page__contact-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            role="img"
            aria-label="Phone"
        >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.29-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
        </svg>
    )
}

function ImageSpinner() {
    return (
        <div
            className="product-page__image-loading"
            role="status"
            aria-label="Loading product image">
            <span className="product-page__spinner" aria-hidden="true" />
        </div>
    )
}

function SuccessMessage({ isProductSold }) {
    return (
        <FormSuccess
            message={
                isProductSold()
                    ? "Product sold!"
                    : "Your product is back!"
            }
            description={
                isProductSold()
                    ? "Your product has been marked as sold."
                    : "Your product is live on campus."
            } />
    )
}

function EnquiryMessage(product, userProfile) {
    return [
        `Hi ${userProfile?.full_name ?? "there"},`,
        `I am interested in your listing "${product.title}".`,
        `Price: ₹${product.price}`,
        `Status: ${product.status}`,
        "Is this item still available?",
        `Listing: https://thrift-store-iiserk.vercel.app/products/${product.id}`,
        "Thanks!"
    ].join("\n\n")
}

function Email(product, userProfile) {
    const emailSubject = `Interest in your listing: ${product.title}`
    const emailBody = EnquiryMessage(product, userProfile)

    return `subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`
}

function ProductPage({
    product,
    onProductsChanged,
    isProductsLoading
}) {
    const navigate = useNavigate()
    const { user } = useAuth()
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const [isMarkingAsSold, setIsMarkingAsSold] = useState(false)
    const [markedAsSold, setMarkedAsSold] = useState(false)

    const [userProfile, setUserProfile] = useState(null)
    const [instituteName, setInstituteName] = useState("")
    const [isProfileLoading, setIsProfileLoading] = useState(true)

    const [errorMessage, setErrorMessage] = useState("")
    const [showMessage, setShowMessage] = useState(false)

    const loading = isProfileLoading || isProductsLoading
    const location = useLocation()
    const from = location.state?.from || "/"

    useEffect(() => {
        let isCurrent = true
        setIsProfileLoading(true)
        setUserProfile(null)
        setInstituteName("")

        async function fetchProfile() {
            try {
                const profile = await getProfile(product.owner_id)
                if (!isCurrent) return

                setUserProfile(profile)

                const institutes = await getInstitutes()
                if (isCurrent) {
                    const institute = institutes.find(
                        item => String(item.id) === String(profile.institute_id)
                    )
                    setInstituteName(institute?.name ?? "")
                }
            } catch (error) {
                console.error("Error loading product owner profile:", product.owner_id, error)
            } finally {
                if (isCurrent) setIsProfileLoading(false)
            }
        }

        fetchProfile()

        return () => {
            isCurrent = false
        }
    }, [product.owner_id]
    )

    const images = product.image_urls?.length
        ? product.image_urls
        : product.image_url
            ? [product.image_url]
            : []

    const [activeImageIndex, setActiveImageIndex] = useState(0)
    const activeImage = images[activeImageIndex] ?? images[0]
    const [resolvedImage, setResolvedImage] = useState(null)
    const isImageLoading = (Boolean(activeImage) && resolvedImage !== activeImage)

    useEffect(() => {
        setActiveImageIndex(0)
    }, [product.id]
    )

    const isOwner = user?.id === product.owner_id
    const isAvailable = product.status === "AVAILABLE"
    const statusLabel = isAvailable
        ? "Available"
        : product.status === "SOLD"
            ? "Sold"
            : product.status
    const ownerEmail = userProfile?.email
    const ownerPhone = userProfile?.phone
    const postedDate = new Date(product.created_at).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "long", year: "numeric" }
    )

    function isProductSold() {
        return product.status === "SOLD"
            ? true
            : false
    }

    async function handleDelete() {
        setShowMessage(false)
        setIsDeleting(true)

        try {
            await deleteProduct(product.id, user.id)
            await onProductsChanged()
            setIsDeleteModalOpen(false)
            navigate(from)
        } catch (error) {
            console.error("Error deleting product:", product.id, error)
            setErrorMessage(error)
        } finally {
            setIsDeleting(false)
        }
    }

    async function handleSold() {
        setShowMessage(false)

        const caller =
            product.status === "AVAILABLE"
                ? markProductAsSold
                : markProductAsUnsold

        setMarkedAsSold(false)
        setIsMarkingAsSold(true)

        try {
            await caller(product.id, user.id)
            setMarkedAsSold(true)
            await onProductsChanged()
        } catch (error) {
            console.error("Error changing product status:", product.id, error)
            setErrorMessage(error)
        } finally {
            setIsMarkingAsSold(false)
            setShowMessage(true)
        }
    }

    if (loading) return <Spinner />

    return (
        <section className="section" id="product-page">
            <PageHeader
                header={"Product details"}
                description={""} />

            <article className="product-page__card">
                <div className="product-page__image-viewer">
                    {
                        activeImage ? (
                            <div className="product-page__main-image-cont">
                                {
                                    isImageLoading && <ImageSpinner />
                                }

                                <img
                                    className="product-page__main-image"
                                    src={activeImage}
                                    alt={`${product.title} - ${activeImageIndex + 1} of ${images.length}`}
                                    onLoad={() => setResolvedImage(activeImage)}
                                    onError={() => setResolvedImage(activeImage)} />
                                {
                                    images.length > 1 &&
                                    <ImageArrowButtons
                                        images={images}
                                        activeImageIndex={activeImageIndex}
                                        setActiveImageIndex={setActiveImageIndex} />
                                }
                            </div>
                        ) : (
                            <p>No product images available.</p>
                        )
                    }

                    {
                        images.length > 1 &&
                        <ImageThumbnails
                            images={images}
                            activeImageIndex={activeImageIndex}
                            setActiveImageIndex={setActiveImageIndex} />
                    }
                </div>

                <div className="product-page__details">
                    <div className="product-page__summary">
                        <div className="product-page__title-row">
                            <h2 className="product-page__title">{product.title}</h2>
                            {instituteName && (
                                <span className="product-page__institute">
                                    {`${instituteName}${product.institute_verification_status === 'unverified'
                                            ? ' (not verified)'
                                            : product.institute_verification_status === 'pending'
                                                ? ' (verification pending)'
                                                : ''
                                        }`}
                                </span>
                            )}
                        </div>
                        <div className="product-page__price-row">
                            <p className="product-page__price">₹{product.price}</p>
                            <span
                                className={`product-page__status${isAvailable ? "" : " is-unavailable"}`}
                                aria-label={`Status: ${product.status}`}
                            >
                                <span className="product-page__status-indicator" />
                                {statusLabel}
                            </span>
                        </div>
                    </div>

                    <section className="product-page__description">
                        <h3 className="product-page__field-label">Description</h3>
                        <p>{product.description}</p>
                    </section>

                    <div className="product-page__posted">
                        <span className="product-page__field-label">Posted On</span>
                        <time dateTime={product.created_at}>{postedDate}</time>
                    </div>

                    <section className="product-page__owner">
                        <div className="product-page__owner-field">
                            <h3 className="product-page__field-label">Owner name</h3>
                            <div className={`product-page__owner-name-row${isOwner ? " has-share" : ""}`}>
                                <p>{userProfile?.full_name ?? "Name currently not available."}</p>
                                {isOwner && (
                                    <a
                                        className="product-page__share-icon"
                                        href={getWhatsAppShareUrl(product)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Share this listing on WhatsApp"
                                        title="Share on WhatsApp"
                                    >
                                        <ShareIcon />
                                    </a>
                                )}
                            </div>
                        </div>
                        <div className="product-page__owner-field">
                            <h3 className="product-page__field-label">Contact owner</h3>
                            <div className="product-page__contacts-cont">
                                <div className="product-page__contact-cont">
                                    <EmailIcon />
                                    {ownerEmail
                                        ? <a href={`mailto:${ownerEmail}?${Email(product, userProfile)}`}>
                                            {ownerEmail}
                                        </a>
                                        : <p className="product-page__email-unavailable">Email unavailable</p>}

                                </div>

                                <div className="product-page__contact-cont">
                                    <PhoneIcon />
                                    {ownerPhone
                                        ? <p className="product-page__phone-number">
                                            {ownerPhone} (
                                            <a href={`tel:${ownerPhone}`}>
                                                Call
                                            </a>
                                            <span> | </span>
                                            <a href={`https://wa.me/${ownerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(EnquiryMessage(product, userProfile))}`} target="_blank" rel="noreferrer">
                                                WhatsApp
                                            </a>
                                            )
                                        </p>
                                        : <p className="product-page__phone-unavailable">
                                            Phone number unavailable
                                        </p>
                                    }
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </article>

            {
                showMessage && <SuccessMessage isProductSold={isProductSold} />
            }

            <div className="product-page__actions">
                {isOwner && (
                    <div className="product-page__owner-actions">
                        <button
                            type="button"
                            className="product-page__button product-page__button--secondary"
                            id="edit-button"
                            onClick={() => {
                                setShowMessage(false)
                                navigate(`/products/${product.id}/edit`, { state: { from: location.pathname } })
                            }}
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            className="product-page__button product-page__button--secondary"
                            id="delete-button"
                            onClick={() => {
                                setShowMessage(false)
                                setIsDeleteModalOpen(true)
                            }}
                        >
                            Delete
                        </button>

                        <CTAButton
                            text={product.status === "AVAILABLE"
                                ? "Mark as sold"
                                : "Mark as unsold"
                            }
                            type={"button"}
                            isDisabled={isMarkingAsSold}
                            disabledText={"Changing status..."}
                            isSuccess={markedAsSold}
                            onClick={handleSold} />
                    </div>
                )}

                <BackButton navigateTo={from} />

                <p className="product-page__guidance">
                    Arrange pickup and payment directly on campus.
                </p>

                {
                    errorMessage && (
                        <FormError
                            message={"An error occurred."}
                            description={"The action could not be completed. Please try again later."} />
                    )
                }
            </div>

            {isDeleteModalOpen && (
                <Modal
                    title="Delete product?"
                    description={(
                        <>
                            This will remove your <strong>{product.title}</strong> listing
                            from the campus marketplace. This cannot be undone.
                        </>
                    )}
                    confirmLabel="Delete Product"
                    onConfirm={handleDelete}
                    onCancel={() => setIsDeleteModalOpen(false)}
                    isSubmitting={isDeleting}
                />
            )}

        </section>
    )
}

export default ProductPage