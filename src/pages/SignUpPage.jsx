import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

import "../components/common/Form.css"
import "../components/common/PasswordInput.css"
import "../pages/SignUpPage.css"

import { INSTITUTE_EMAIL_DOMAINS, RESEND_TIMER } from "../constants.js"
import CTAButton from "../components/button/CTAButton";

import PageHeader from "../components/common/PageHeader.jsx";
import { FormError, FormStatus, FormSuccess } from "../components/common/FormStatus.jsx";
import BackButton from "../components/button/BackButton.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import ShowPasswordButton from "../components/button/ShowPasswordButton.jsx";
import { getAuthRedirectUrl } from "../lib/authRedirects.js"
import { getInstitutes } from "../services/institutes.js"

function SignUpPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const from = location?.state ?? "/"
    const { user } = useAuth()

    const [name, setName] = useState("")
    const [contactNumber, setContactNumber] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [usesInstituteId, setUsesInstituteId] = useState(true)
    const [institutes, setInstitutes] = useState([])
    const [institutesError, setInstitutesError] = useState("")
    const [selectedInstituteId, setSelectedInstituteId] = useState("")
    const [instituteSelectError, setInstituteSelectError] = useState("")

    const [errorMessage, setErrorMessage] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const [nameError, setNameError] = useState("")
    const [contactNumberError, setContactNumberError] = useState("")
    const [emailError, setEmailError] = useState("")
    const [passwordError, setPasswordError] = useState("")
    const [confirmPasswordError, setConfirmPasswordError] = useState("")

    const [isResending, setIsResending] = useState(false);
    const [resendMessage, setResendMessage] = useState("");
    const [resendError, setResendError] = useState("");

    const [resendCooldownUntil, setResendCooldownUntil] = useState(0);
    const [resendSecondsLeft, setResendSecondsLeft] = useState(0);

    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const resendCooldownKey = email.trim()
        ? `signup-resend-cooldown:${email.trim().toLowerCase()}`
        : null;

    const isEmailVerified =
        user?.email?.toLowerCase() === email.trim().toLowerCase() &&
        Boolean(user.email_confirmed_at)

    const [userExists, setUserExists] = useState(false)

    useEffect(() => {
        let isActive = true

        getInstitutes()
            .then(data => {
                if (isActive) {
                    setInstitutes(data)
                    if (!data.length) {
                        setInstitutesError("No institutes are available to select right now.")
                    }
                }
            })
            .catch(error => {
                console.error("Error loading institutes:", error)
                if (isActive) setInstitutesError("Could not load institutes. Please try again later.")
            })

        return () => { isActive = false }
    }, [])

    /* Restore any existing cooldown for this email address */
    useEffect(() => {
        if (!submitted || !resendCooldownKey) return;

        const savedDeadline = Number(
            localStorage.getItem(resendCooldownKey) || 0
        );

        if (savedDeadline > Date.now()) {
            setResendCooldownUntil(savedDeadline);
        } else {
            localStorage.removeItem(resendCooldownKey);
            setResendCooldownUntil(0);
        }
    }, [submitted, resendCooldownKey]);

    /* Keep the countdown synchronized with the deadline */
    useEffect(() => {
        if (!resendCooldownUntil) {
            setResendSecondsLeft(0);
            return;
        }

        const updateCountdown = () => {
            const remaining = Math.max(
                0,
                Math.ceil((resendCooldownUntil - Date.now()) / 1000)
            );

            setResendSecondsLeft(remaining);

            if (remaining === 0) {
                clearInterval(intervalId)

                if (resendCooldownKey) {
                    localStorage.removeItem(resendCooldownKey);
                }
            }
        };

        const intervalId = setInterval(updateCountdown, 1000);
        updateCountdown();

        return () => clearInterval(intervalId);
    }, [resendCooldownUntil, resendCooldownKey]);

    function startResendCooldown() {
        const deadline =
            Date.now() + RESEND_TIMER * 1000;

        if (resendCooldownKey) {
            localStorage.setItem(
                resendCooldownKey,
                String(deadline)
            );
        }

        setResendCooldownUntil(deadline);
    }

    function validateName(value) {
        setName(value.trim())
        const error = value.trim() ? "" : "Please enter your name."
        setNameError(error)
        return error
    }

    function validateContactNumber(value) {
        const phone = value.trim().replace(/[()\s.-]/g, "")
        const isIndianLocalNumber = /^\d{10}$/.test(phone)
        const isInternationalNumber = /^\+[1-9]\d{7,14}$/.test(phone)

        const error =
            phone && !isIndianLocalNumber && !isInternationalNumber
                ? "Enter a 10-digit number or an international number starting with + and its country code."
                : ""

        setContactNumberError(error)
        return error
    }

    function validateEmail(value, requireInstituteEmail = false) {
        setEmail(value.trim().toLowerCase())

        const domain = value.trim().toLowerCase().split("@").pop()
        let error = ""

        if (!value.trim()) {
            error = "Please enter an email address."
        } else if (requireInstituteEmail && !INSTITUTE_EMAIL_DOMAINS.includes(domain)) {
            error = "Please use your institute email address."
        }

        setEmailError(error)
        return error
    }

    function validatePassword(value) {
        const error = value ? "" : "Please enter a password."
        setPasswordError(error)
        return error
    }

    function validateConfirmPassword(value) {
        const error = value === password ? "" : "Passwords do not match."
        setConfirmPasswordError(error)
        return error
    }

    async function handleSignUp(event) {
        event.preventDefault()
        setErrorMessage("");
        setNameError("");
        setContactNumberError("");
        setEmailError("");
        setPasswordError("");
        setSubmitted(false);
        setConfirmPasswordError("");
        setInstituteSelectError("");

        const validationErrors = [
            validateName(name),
            validateContactNumber(contactNumber),
            validateEmail(email, !usesInstituteId),
            validatePassword(password),
            validateConfirmPassword(confirmPassword)
        ]

        if (usesInstituteId) {
            const selectionError = institutes.some(institute => institute.id === selectedInstituteId)
                ? ""
                : "Please select your institute."
            setInstituteSelectError(selectionError)
            validationErrors.push(selectionError)
        }

        const hasError = validationErrors.some(Boolean)

        if (hasError) {
            return
        }

        setIsSubmitting(true);

        try {
            const selectedInstitute = institutes.find(
                institute => institute.id === selectedInstituteId
            )
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        phone: contactNumber.trim(),
                        ...(usesInstituteId && selectedInstitute
                            ? {
                                institute_id: selectedInstitute.id
                            }
                            : {})
                    },
                    emailRedirectTo: getAuthRedirectUrl("verification")
                }
            })

            if (error) {
                console.error("Error signing up:", error)
                setErrorMessage(error.message)
                setIsSubmitting(false)
                return
            }

            const existingUser =
                data?.user &&
                Array.isArray(data.user.identities) &&
                data.user.identities.length === 0

            if (existingUser) {
                setUserExists(true)
                return
            }

            setSubmitted(true)

        } catch (error) {
            console.error("Error signing up:", {
                message: error.message,
                code: error.code,
                status: error.status,
                details: error
            })
            setIsSubmitting(false)
            setErrorMessage(error.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handleResendConfirmation() {
        if (!email || isResending || resendSecondsLeft > 0) return;

        setIsResending(true);
        setResendMessage("");
        setResendError("");

        try {
            const { error } = await supabase.auth.resend({
                type: "signup",
                email: email.trim().toLowerCase(),
                options: {
                    emailRedirectTo: getAuthRedirectUrl("verification"),
                },
            });

            if (error) {
                setResendError(error.message);
                return;
            }

            startResendCooldown()

            setResendMessage(
                "If this address has an unconfirmed account, a new verification email has been requested. Check your inbox and spam folder."
            );
        } catch (error) {
            console.error("Could not request a verification email:", error);
            setResendError("Could not request a verification email. Please try again later.");
        } finally {
            setIsResending(false);
        }
    }

    return (
        <section className="section" id="signup-page">
            <PageHeader
                header={"Create an account"}
                description={"Sign up to start listing your products."} />

            <form className="form signup-form" onSubmit={handleSignUp}>
                <div className="form-field">
                    <label htmlFor="signup-name-input">
                        Full Name*
                    </label>

                    <input
                        className={`input-box${nameError ? " input-box--error" : ""}`}
                        id="signup-name-input"
                        type="text"
                        placeholder="Your name..."
                        disabled={isSubmitting || submitted}
                        value={name}
                        onChange={(event) => {
                            setName(event.target.value)
                            if (nameError) validateName(event.target.value)
                        }}
                        onBlur={event => validateName(event.target.value)}
                        aria-invalid={Boolean(nameError)}
                        aria-describedby={nameError ? "signup-name-error" : undefined}
                        required />
                    {nameError && (
                        <span className="field-error" id="signup-name-error">
                            {nameError}
                        </span>
                    )}
                </div>

                <div className="form-field">
                    <label htmlFor="signup-email-input">
                        {usesInstituteId ? "Email*" : "Institute Email*"}
                    </label>

                    <input
                        className={`input-box${emailError ? " input-box--error" : ""}`}
                        id="signup-email-input"
                        type="email"
                        disabled={isSubmitting || submitted}
                        value={email}
                        placeholder={!usesInstituteId ? "Enter your institute email..." : "Enter an email address..."}
                        onChange={(event) => {
                            setEmail(event.target.value)
                            if (!usesInstituteId && emailError) {
                                validateEmail(event.target.value, true)
                            }
                        }}
                        onBlur={event => {
                            validateEmail(event.target.value, !usesInstituteId)
                        }}
                        autoComplete="email"
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? "signup-email-error" : undefined}
                        required
                    />
                    {emailError &&
                        <span className="field-error" id="signup-email-error">{emailError}</span>
                    }
                    <button
                        type="button"
                        className="hint-link signup-method-toggle"
                        onClick={() => {
                            setUsesInstituteId(value => !value)
                            setInstituteSelectError("")
                            setEmailError("")
                        }}
                        disabled={isSubmitting || submitted}
                    >
                        {!usesInstituteId ? "Don't have Institute email?" : "Use institute email instead"}
                    </button>
                </div>

                {usesInstituteId && (
                    <div className="signup-verification-panel">
                        <div className="form-field">
                            <label htmlFor="signup-institute-select">Name of the institute*</label>
                            <select
                                className={`input-box drop-down${instituteSelectError ? " input-box--error" : ""}`}
                                id="signup-institute-select"
                                value={selectedInstituteId}
                                disabled={isSubmitting || submitted || institutes.length === 0}
                                onChange={event => {
                                    setSelectedInstituteId(event.target.value)
                                    if (event.target.value) setInstituteSelectError("")
                                }}
                                aria-invalid={Boolean(instituteSelectError)}
                                aria-describedby={instituteSelectError ? "signup-institute-error" : undefined}
                                required
                            >
                                <option value="">Select your institute</option>
                                {institutes.map(institute => (
                                    <option key={institute.id} value={institute.id}>{institute.name}</option>
                                ))}
                            </select>
                            {institutesError && <span className="field-error">{institutesError}</span>}
                            {instituteSelectError && <span className="field-error" id="signup-institute-error">{instituteSelectError}</span>}
                        </div>

                    </div>
                )}

                <div className="form-field">
                    <label htmlFor="signup-contact-number-input">
                        Contact Number (optional)
                    </label>

                    <input
                        className={`input-box${contactNumberError ? " input-box--error" : ""}`}
                        id="signup-contact-number-input"
                        type="tel"
                        placeholder="Enter your contact number..."
                        disabled={isSubmitting || submitted}
                        value={contactNumber}
                        onChange={(event) => {
                            setContactNumber(event.target.value)
                            if (contactNumberError) validateContactNumber(event.target.value)
                        }}
                        onBlur={event => validateContactNumber(event.target.value)}
                        autoComplete="tel"
                        aria-invalid={Boolean(contactNumberError)}
                        aria-describedby={contactNumberError ? "signup-contact-number-error" : undefined}
                    />
                    {contactNumberError && (
                        <span className="field-error" id="signup-contact-number-error">
                            {contactNumberError}
                        </span>
                    )}
                </div>

                <div className="form-field">
                    <label htmlFor="signup-password-input">
                        Set Password*
                    </label>

                    <div className="input-wrapper password-input">
                        <input
                            className={`input-box${passwordError ? " input-box--error" : ""} password-input`}
                            id="signup-password-input"
                            type={showPassword ? "text" : "password"}
                            disabled={isSubmitting || submitted}
                            placeholder="Set your password..."
                            value={password}
                            onChange={(event) => {
                                setPassword(event.target.value)
                                if (passwordError) validatePassword(event.target.value)
                            }}
                            onBlur={event => validatePassword(event.target.value)}
                            autoComplete="new-password"
                            aria-invalid={Boolean(passwordError)}
                            aria-describedby={passwordError ? "signup-password-error" : undefined}
                            required />

                        {
                            password && (
                                <ShowPasswordButton
                                    showPassword={showPassword}
                                    setShowPassword={setShowPassword}
                                />
                            )
                        }
                    </div>

                    {passwordError && (
                        <span className="field-error" id="signup-password-error">
                            {passwordError}
                        </span>
                    )}
                </div>

                <div className="form-field">
                    <label htmlFor="signup-confirm-password-input">
                        Confirm Password*
                    </label>

                    <div className="input-wrapper password-input">
                        <input
                            className={`input-box${confirmPasswordError ? " input-box--error" : ""}`}
                            id="signup-confirm-password-input"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Confirm your password..."
                            disabled={isSubmitting || submitted}
                            value={confirmPassword}
                            onChange={(event) => {
                                setConfirmPassword(event.target.value)
                                validateConfirmPassword(event.target.value)
                            }}
                            onBlur={event => validateConfirmPassword(event.target.value)}
                            autoComplete="new-password"
                            aria-invalid={Boolean(confirmPasswordError)}
                            aria-describedby={confirmPasswordError ? "signup-confirm-password-error" : undefined}
                            required />

                        {
                            confirmPassword && (
                                <ShowPasswordButton
                                    showPassword={showConfirmPassword}
                                    setShowPassword={setShowConfirmPassword} />
                            )
                        }
                    </div>
                    {confirmPasswordError && (
                        <span className="field-error" id="signup-confirm-password-error">
                            {confirmPasswordError}
                        </span>
                    )}

                </div>

                {
                    errorMessage &&
                    <FormError
                        message={"Failed to create account."}
                        description={errorMessage} />
                }
                {
                    submitted
                        ? (
                            <>
                                {
                                    resendError && (
                                        <FormError
                                            message="Could not resend the email."
                                            description={resendError}
                                        />
                                    )
                                }
                                {
                                    resendMessage && (
                                        <FormStatus
                                            message={"Verification email requested."}
                                            description={resendMessage} />
                                    )
                                }
                                {
                                    isEmailVerified && (
                                        <FormSuccess
                                            message={"Email verified!"}
                                            description={"You are officially connected to the campus community! You can now redirect to the homepage."} />
                                    )
                                }
                                {
                                    !resendError && !resendMessage && !isEmailVerified && (
                                        <FormStatus
                                            message={"Check your email."}
                                            description={usesInstituteId
                                                ? "Click the verification link in your email. After signing in, upload your institute ID from your profile. Check your spam folder if needed."
                                                : "Click the verification link in your email. Check your spam folder if you do not find it in your inbox."} />
                                    )
                                }

                                {
                                    isEmailVerified
                                        ? (
                                            <button
                                                type="button"
                                                onClick={() => navigate("/")}
                                                className="cta-button"
                                            >
                                                Back to Home page
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleResendConfirmation}
                                                disabled={isResending || resendSecondsLeft > 0}
                                                className="cta-button"
                                            >
                                                {isResending
                                                    ? "Requesting email..."
                                                    : resendSecondsLeft > 0
                                                        ? `Resend email in ${resendSecondsLeft}s`
                                                        : "Resend verification email"}
                                            </button>
                                        )
                                }
                            </>
                        ) : (
                            <>

                                {
                                    userExists && (
                                        <FormStatus
                                            message={"Account already exists."}
                                            description={"An account with this email already exists. Please login instead."} />

                                    )
                                }

                                <CTAButton
                                    text={"Create account"}
                                    type={"submit"}
                                    isDisabled={isSubmitting || submitted}
                                    disabledText={"Creating account..."}
                                    successText={"Check email"}
                                    isSuccess={submitted} />
                            </>
                        )
                }

                <BackButton navigateTo={from} />
            </form>

            <p className="user-hint" id="signup-login-hint">
                Already have an account? <Link to="/login" className="hint-link">Login</Link>
            </p>
        </section>
    )
}

export default SignUpPage
