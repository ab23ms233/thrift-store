import "./ProductForm.css"
import "../common/Form.css"
import { useEffect, useRef, useState } from "react"

import { Camera } from "@capacitor/camera";
import { getCategories } from "../../services/categories.js";
import CTAButton from "../button/CTAButton.jsx"

import { FormError, FormSuccess } from "../common/FormStatus.jsx";
import "../common/FormStatus.css"
import BackButton from "../button/BackButton.jsx";
import { useLocation } from "react-router-dom";
import { MAX_FILE_SIZE, MAX_FILES } from "../../constants.js";
import { Spinner } from "../common/Spinner.jsx";
import { getImageSelectionKey, requestProductSuggestions } from "../../services/productSuggestions.js";

function ImageFrameIcon() {
    return (
        <svg
            className="image-frame"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect x="3" y="4" width="18" height="16" rx="1" />
            <path d="M3 16.71 7.71 12l8 8H4a1 1 0 0 1-1-1v-2.29Z" />
            <path d="m10.51 14.8 4.78-4.8L21 15.73V19a1 1 0 0 1-1 1h-4.29l-5.2-5.2Z" />
            <path d="M10.08 8.29h.1" />
        </svg>
    )
}

function CameraIcon() {
    return (
        <svg
            className="image-upload-icon camera-icon"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path d="M4 7.5h3l1.5-2h5l1.5 2h3A2 2 0 0 1 20 9.5v8A2 2 0 0 1 18 19.5H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="12" cy="13.5" r="3.25" stroke="currentColor" strokeWidth="1.8" />
        </svg>
    )
}

function GalleryIcon() {
    return (
        <svg
            className="image-upload-icon gallery-icon"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="8.5" cy="9" r="1.5" fill="currentColor" />
            <path d="m4 17 4.5-4.5 3.25 3.25 2.25-2.25L20 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

function RemoveIcon() {
    return (
        <svg className="image-action-icon remove-icon" viewBox="0 -0.5 25 25" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" strokeWidth="0"></g><g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M6.96967 16.4697C6.67678 16.7626 6.67678 17.2374 6.96967 17.5303C7.26256 17.8232 7.73744 17.8232 8.03033 17.5303L6.96967 16.4697ZM13.0303 12.5303C13.3232 12.2374 13.3232 11.7626 13.0303 11.4697C12.7374 11.1768 12.2626 11.1768 11.9697 11.4697L13.0303 12.5303ZM11.9697 11.4697C11.6768 11.7626 11.6768 12.2374 11.9697 12.5303C12.2626 12.8232 12.7374 12.8232 13.0303 12.5303L11.9697 11.4697ZM18.0303 7.53033C18.3232 7.23744 18.3232 6.76256 18.0303 6.46967C17.7374 6.17678 17.2626 6.17678 16.9697 6.46967L18.0303 7.53033ZM13.0303 11.4697C12.7374 11.1768 12.2626 11.1768 11.9697 11.4697C11.6768 11.7626 11.6768 12.2374 11.9697 12.5303L13.0303 11.4697ZM16.9697 17.5303C17.2626 17.8232 17.7374 17.8232 18.0303 17.5303C18.3232 17.2374 18.3232 16.7626 18.0303 16.4697L16.9697 17.5303ZM11.9697 12.5303C12.2626 12.8232 12.7374 12.8232 13.0303 12.5303C13.3232 12.2374 13.3232 11.7626 13.0303 11.4697L11.9697 12.5303ZM8.03033 6.46967C7.73744 6.17678 7.26256 6.17678 6.96967 6.46967C6.67678 6.76256 6.67678 7.23744 6.96967 7.53033L8.03033 6.46967ZM8.03033 17.5303L13.0303 12.5303L11.9697 11.4697L6.96967 16.4697L8.03033 17.5303ZM13.0303 12.5303L18.0303 7.53033L16.9697 6.46967L11.9697 11.4697L13.0303 12.5303ZM11.9697 12.5303L16.9697 17.5303L18.0303 16.4697L13.0303 11.4697L11.9697 12.5303ZM13.0303 11.4697L8.03033 6.46967L6.96967 7.53033L11.9697 12.5303L13.0303 11.4697Z" fill="#000000"></path> </g></svg>
    )
}

function ReplaceIcon() {
    return (
        <svg
            className="image-action-icon replace-icon"
            fill="#000000"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 52 52"
            enableBackground="new 0 0 52 52"
            xmlSpace="preserve"
        >
            <g id="SVGRepo_bgCarrier" strokeWidth="0" />
            <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round" />
            <g id="SVGRepo_iconCarrier">
                <path d="M20,37.5c0-0.8-0.7-1.5-1.5-1.5h-15C2.7,36,2,36.7,2,37.5v11C2,49.3,2.7,50,3.5,50h15c0.8,0,1.5-0.7,1.5-1.5 V37.5z" />
                <path d="M8.1,22H3.2c-1,0-1.5,0.9-0.9,1.4l8,8.3c0.4,0.3,1,0.3,1.4,0l8-8.3c0.6-0.6,0.1-1.4-0.9-1.4h-4.7 c0-5,4.9-10,9.9-10V6C15,6,8.1,13,8.1,22z" />
                <path d="M41.8,20.3c-0.4-0.3-1-0.3-1.4,0l-8,8.3c-0.6,0.6-0.1,1.4,0.9,1.4h4.8c0,6-4.1,10-10.1,10v6 c9,0,16.1-7,16.1-16H49c1,0,1.5-0.9,0.9-1.4L41.8,20.3z" />
                <path d="M50,3.5C50,2.7,49.3,2,48.5,2h-15C32.7,2,32,2.7,32,3.5v11c0,0.8,0.7,1.5,1.5,1.5h15c0.8,0,1.5-0.7,1.5-1.5 V3.5z" />
            </g>
        </svg>
    )
}

function RetakePhotoButton({ handleTakePhoto, index }) {
    return (
        <button
            type="button"
            className="image-action-button retake-photo-button"
            onClick={() => handleTakePhoto(index)}
            aria-label="Take replacement photo"
        >
            <CameraIcon />
        </button>
    )
}

function ReplaceImageButton({ index, openFilePicker }) {
    return (
        <button
            type="button"
            className="image-action-button replace-image-button"
            onClick={() => openFilePicker(index)}
            aria-label="Replace image"
        >
            <ReplaceIcon />
        </button>
    )
}

function RemoveImageButton({ index, removeImage }) {
    return (
        <button
            type="button"
            className="image-action-button remove-image-button"
            onClick={() => removeImage(index)}
            aria-label="Remove image"
        >
            <RemoveIcon />
        </button>
    )
}

function UploadCameraButton({ handleTakePhoto }) {
    return (
        <button
            type="button"
            className="upload-photo-button cta-button"
            onClick={() => handleTakePhoto()}
            aria-label="Take photo from camera"
            title="Take photo from camera"
        >
            <CameraIcon />
            <p className="photo-button-text">
                Upload from camera
            </p>
        </button>
    )
}

function UploadGalleryButton({ galleryInputRef }) {
    return (
        <button
            type="button"
            className="upload-photo-button secondary-button"
            onClick={() => galleryInputRef.current?.click()}
            aria-label="Upload photo from gallery"
            title="Upload photo from gallery"
        >
            <GalleryIcon />
            <p className="photo-button-text">
                Upload from gallery
            </p>
        </button>
    )
}

function ProductForm({
    initialProduct,
    onSubmit,
    submitLabel,
    errorMessage,
    successMessage,
    successActions
}) {
    const [title, setTitle] = useState(initialProduct?.title ?? "");
    const [description, setDescription] = useState(initialProduct?.description ?? "");
    const [price, setPrice] = useState(initialProduct?.price ?? "");
    const [categoryId, setCategoryId] = useState(initialProduct?.category_id ?? "");
    const [imageFiles, setImageFiles] = useState(() => {
        if (initialProduct?.image_urls?.length) {
            return initialProduct.image_urls
        }

        return initialProduct?.image_url ? [initialProduct.image_url] : []
    })

    const [titleError, setTitleError] = useState("")
    const [priceError, setPriceError] = useState("")
    const [categoryError, setCategoryError] = useState("")
    const [imageError, setImageError] = useState("")

    const [formError, setFormError] = useState(false)
    const [formSuccess, setFormSuccess] = useState(false)

    const [categories, setCategories] = useState([])
    const [isCategoriesLoading, setIsCategoriesLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [suggestionStatus, setSuggestionStatus] = useState("idle")
    const [suggestionRetry, setSuggestionRetry] = useState(0)
    const suggestionRequestsRef = useRef(new Map())
    const titleEditedRef = useRef(false)
    const categoryEditedRef = useRef(false)

    const originalImages = initialProduct?.image_urls?.length
        ? initialProduct.image_urls
        : initialProduct?.image_url
            ? [initialProduct.image_url]
            : []

    const imagesAreUnchanged =
        imageFiles.length === originalImages.length &&
        imageFiles.every(
            (image, index) =>
                typeof image === "string" && image === originalImages[index]
        )

    const hasChanges = initialProduct && (
        title !== (initialProduct.title ?? "") ||
        description !== (initialProduct.description ?? "") ||
        String(price) !== String(initialProduct.price ?? "") ||
        String(categoryId) !== String(initialProduct.category_id ?? "") ||
        !imagesAreUnchanged
    )

    const inputRef = useRef(null)
    const galleryInputRef = useRef(null)
    const replaceIndexRef = useRef(null)

    useEffect(() => {
        if (initialProduct) return undefined

        const files = imageFiles.filter(image => typeof image !== "string")
        if (!files.length) {
            setSuggestionStatus("idle")
            return undefined
        }

        const selectionKey = getImageSelectionKey(files)
        let active = true
        setSuggestionStatus("loading")

        let suggestionRequest = suggestionRequestsRef.current.get(selectionKey)
        if (!suggestionRequest) {
            suggestionRequest = requestProductSuggestions(files)
            suggestionRequestsRef.current.set(selectionKey, suggestionRequest)
        }

        suggestionRequest
            .then(suggestion => {
                if (!active) return
                if (!categories.some(category => String(category.id) === suggestion.categoryId)) {
                    throw new Error("The suggested category is no longer available.")
                }

                if (!titleEditedRef.current) setTitle(suggestion.title)
                if (!categoryEditedRef.current) setCategoryId(suggestion.categoryId)
                setSuggestionStatus("success")
            })
            .catch(() => {
                suggestionRequestsRef.current.delete(selectionKey)
                if (active) setSuggestionStatus("error")
            })

        return () => { active = false }
    }, [categories, imageFiles, initialProduct, suggestionRetry])

    const location = useLocation()
    const from = location.state?.from || "/"

    const handleTakePhoto = async(indexToReplace) => {
        try {
            const photo = await Camera.takePhoto({
                quality: 85,
                cameraDirection: "rear"
            })

            if (!photo.webPath) {
                throw new Error("Camera did not return a preview path.")
            }

            const response = await fetch(photo.webPath)
            const blob = await response.blob()

            const file = new File(
                [blob],
                `camera-${crypto.randomUUID()}.jpg`,
                { type: blob.type || "image/jpeg" }
            )

            if (validateImages([file])) {
                return
            }
            
            setImageFiles(previousFiles => {
                if (indexToReplace != null) {
                    return previousFiles.map((image, index) => 
                        index === indexToReplace ? file : image)
                }

                return [...previousFiles, file]
            })
        } catch (error) {
            console.error("Unable to take photo:", error)
        }
    }

    useEffect(() => {
        async function fetchCategories() {
            setIsCategoriesLoading(true)

            try {
                const data = await getCategories()
                setCategories(data)
            } finally {
                setIsCategoriesLoading(false)
            }
        }

        fetchCategories()
    }, []
    )

    function validateTitle(value) {
        const error = value.trim() ? "" : "Please enter a title."
        setTitleError(error)
        return error
    }

    function handleImageChange(event) {
        const selectedFiles = Array.from(event.target.files || [])

        if (validateImages(selectedFiles)) return

        setImageFiles((previousFiles) => {
            const remainingSlots = MAX_FILES - previousFiles.length
            const newFiles = selectedFiles.slice(0, remainingSlots)

            return [...previousFiles, ...newFiles]
        })

        event.target.value = ""
    }

    function removeImage(indexToRemove) {
        setImageFiles((previousFiles) =>
            previousFiles.filter((_, index) => index !== indexToRemove)
        )
    }

    function openFilePicker(index) {
        replaceIndexRef.current = index
        inputRef.current?.click()
    }

    function replaceImage(indexToReplace, replacementFile) {
        setImageFiles((previousFiles) =>
            previousFiles.map((file, i) => i === indexToReplace ? replacementFile : file))
    }

    function validatePrice(value) {
        let error = ""
        const numericPrice = Number(value)

        if (!String(value).trim()) {
            error = "Please enter a price."
        } else if (!Number.isFinite(numericPrice) || numericPrice < 0) {
            error = "Enter a valid price of 0 or more."
        }

        setPriceError(error)
        return error
    }

    function validateCategory(value) {
        const error = value ? "" : "Please select a category."
        setCategoryError(error)
        return error
    }

    function validateImages(files) {
        let error = ""

        if (!files.length && !initialProduct) {
            error = "Please add a product image."
        }

        for (let i = 0; i < files.length; i++) {
            const file = files[i]

            if (typeof file === "string") {
                continue
            }
            else if (file && !file.type.startsWith("image/")) {
                error = "Please choose an image file."
                break
            } else if (file && file.size > MAX_FILE_SIZE * 1024 * 1024) {
                error = `Image must be ${MAX_FILE_SIZE} MB or smaller.`
                break
            }
        }

        setImageError(error)
        return error
    }

    async function handleSubmitForm(event) {
        event.preventDefault()

        const hasErrors = [
            validateTitle(title),
            validatePrice(price),
            validateCategory(categoryId),
            validateImages(imageFiles)
        ].some(Boolean)

        if (hasErrors) {
            return
        }

        if (initialProduct && !hasChanges) return

        setFormError(false)
        setFormSuccess(false)
        setIsSubmitting(true)

        try {
            await onSubmit({
                title,
                description,
                price,
                categoryId,
                images: imageFiles
            })
            setFormSuccess(true)
        } catch (error) {
            console.error("Could not save product:", error)
            setFormError(true)
        } finally {
            setIsSubmitting(false)
        }
    }

    if (isCategoriesLoading) return <Spinner />

    return (
        <form className="form" id="product-form" onSubmit={handleSubmitForm} noValidate>
            <div className="form-field">
                <label htmlFor="product-title">Title*</label>
                <input
                    id="product-title"
                    className={`input-box ${titleError ? "input-box--error" : ""}`}
                    placeholder="e.g. Scientific Calculator"
                    type="text"
                    value={title}
                    onChange={event => {
                        titleEditedRef.current = true
                        setTitle(event.target.value)
                        if (titleError) validateTitle(event.target.value)
                    }}
                    onBlur={event => validateTitle(event.target.value)}
                    aria-invalid={Boolean(titleError)}
                    aria-describedby={titleError ? "title-error" : undefined}
                    required
                />
                {titleError && <span className="field-error" id="title-error">{titleError}</span>}
            </div>

            <div className="form-field">
                <label htmlFor="product-description">Description (optional)</label>
                <textarea
                    id="product-description"
                    placeholder="e.g. Casio fx-991EX, like new. Used for one semester. Includes the cover."
                    className="input-box"
                    value={description}
                    onChange={event => setDescription(event.target.value)}
                />
            </div>

            <div className="form-field">
                <label htmlFor="product-price">Price*</label>
                <input
                    id="product-price"
                    type="number"
                    placeholder="500"
                    min="0"
                    step="1"
                    value={price}
                    className={`input-box ${priceError ? "input-box--error" : ""}`}
                    onChange={event => {
                        setPrice(event.target.value)
                        if (priceError) validatePrice(event.target.value)
                    }}
                    onBlur={event => validatePrice(event.target.value)}
                    aria-invalid={Boolean(priceError)}
                    aria-describedby={priceError ? "price-error" : undefined}
                    required
                />
                {priceError && <span className="field-error" id="price-error">{priceError}</span>}
            </div>

            <div className="form-field">
                <label htmlFor="product-category">Category*</label>
                <select
                    id="product-category"
                    className={`input-box drop-down ${categoryError ? "input-box--error" : ""}`}
                    value={categoryId}
                    onChange={event => {
                        categoryEditedRef.current = true
                        setCategoryId(event.target.value)
                        if (categoryError) validateCategory(event.target.value)
                    }}
                    onBlur={event => validateCategory(event.target.value)}
                    aria-invalid={Boolean(categoryError)}
                    aria-describedby={categoryError ? "category-error" : undefined}
                    required >
                    <option value="">Select a category...</option>
                    {categories.map(category => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>
                {categoryError && <span className="field-error" id="category-error">{categoryError}</span>}
            </div>

            {!initialProduct && suggestionStatus !== "idle" && (
                <div className={`product-suggestion product-suggestion--${suggestionStatus}`} aria-live="polite">
                    {suggestionStatus === "loading" && <><span className="product-suggestion__spinner" aria-hidden="true" /> <span>Suggesting a title and category…</span></>}
                    {suggestionStatus === "success" && <span>Photo suggestions added. You can edit either field.</span>}
                    {suggestionStatus === "error" && (
                        <>
                            <span>Suggestions are unavailable. Enter your title and category manually, or try again.</span>
                            <button
                                className="secondary-button product-suggestion__retry"
                                type="button"
                                onClick={() => {
                                    const files = imageFiles.filter(image => typeof image !== "string")
                                    suggestionRequestsRef.current.delete(getImageSelectionKey(files))
                                    setSuggestionRetry(value => value + 1)
                                }}
                            >
                                Try suggestions again
                            </button>
                        </>
                    )}
                </div>
            )}

            <div className="form-field image-field">
                <label htmlFor="product-image">Image*</label>
                <div className={`image-upload-area ${imageError ? "image-upload-area--error" : ""}`}>
                    <div className="product-images-grid">
                        {
                            Array.from({ length: MAX_FILES }, (_, index) => {
                                const image = imageFiles[index]
                                const imageUrl = typeof image === "string"
                                    ? image
                                    : image
                                        ? URL.createObjectURL(image)
                                        : null

                                return (
                                    <div className={`image-preview${index === 0 ? " cover-image" : ""}`} key={index}>
                                        {imageUrl ? (
                                            <>
                                                <img src={imageUrl} alt={image?.name ?? `Product image ${index + 1}`} />
                                                <RemoveImageButton
                                                    index={index}
                                                    removeImage={removeImage} />
                                                <ReplaceImageButton
                                                    index={index}
                                                    openFilePicker={openFilePicker} />
                                                <RetakePhotoButton
                                                    handleTakePhoto={handleTakePhoto}
                                                    index={index} />
                                            </>
                                        ) : (
                                            <ImageFrameIcon />
                                        )}
                                    </div>
                                )
                            })
                        }
                    </div>

                    <div className="image-upload-info">
                        <div className="image-upload-button-cont">
                            <UploadCameraButton handleTakePhoto={handleTakePhoto} />
                            <UploadGalleryButton galleryInputRef={galleryInputRef} />
                        </div>

                        <span className="upload-hint">
                            JPG/PNG/JPEG · Up to {MAX_FILE_SIZE} MB
                        </span>
                    </div>
                    <input
                        ref={galleryInputRef}
                        id="product-image"
                        hidden
                        className="image-upload"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={event => {
                            handleImageChange(event)
                        }}
                        onBlur={event => validateImages(event.target.files ?? null)}
                        aria-invalid={Boolean(imageError)}
                        aria-describedby={imageError ? "image-error" : undefined}
                        required={!initialProduct} />

                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={event => {
                            const replacementFile = event.target.files?.[0]
                            const index = replaceIndexRef.current

                            if (replacementFile && index !== null && !validateImages([replacementFile])) {
                                replaceImage(index, replacementFile)
                            }

                            event.target.value = ""
                        }} />
                </div>
                {imageError && <span className="field-error" id="image-error">{imageError}</span>}
            </div>

            {
                formError && (
                    <FormError
                        message={errorMessage}
                        description={"Your details are still here."} />
                )
            }

            {
                formSuccess && (
                    <>
                        <FormSuccess
                            message={successMessage}
                            description={"Your product is live on campus!"} />
                        {successActions}
                    </>
                )
            }

            <CTAButton
                type="submit"
                isDisabled={(Boolean(initialProduct) && !hasChanges) || isSubmitting || formSuccess}
                text={submitLabel}
                disabledText={
                    isSubmitting
                        ? "Saving..."
                        : submitLabel
                }
                isSuccess={formSuccess}
                successText={"Saved"} />

            <BackButton navigateTo={from} />
        </form>
    )
}

export default ProductForm
