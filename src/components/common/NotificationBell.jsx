import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { formatTime } from "../../utils/formatTime"
import {
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    subscribeToNotifications
} from "../../services/notifications"
import "./NotificationBell.css"

function BellIcon() {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
}

function NotificationBell() {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [notifications, setNotifications] = useState([])
    const [isOpen, setIsOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState("")
    const [actionError, setActionError] = useState("")
    const [isMarkingAll, setIsMarkingAll] = useState(false)
    const containerRef = useRef(null)

    const unreadCount = useMemo(
        () => notifications.filter(notification => !notification.is_read).length,
        [notifications]
    )

    useEffect(() => {
        if (!isOpen) return undefined
        function closeOnOutsideClick(event) {
            if (!containerRef.current?.contains(event.target)) setIsOpen(false)
        }
        document.addEventListener("pointerdown", closeOnOutsideClick)
        return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
    }, [isOpen])

    useEffect(() => {
        setNotifications([])
        setError("")
        setActionError("")
        setIsOpen(false)
        if (!user?.id) return undefined

        let active = true
        setIsLoading(true)

        const mergeNotification = notification => {
            if (!active || !notification?.id) return
            setNotifications(current => {
                const withoutDuplicate = current.filter(item => item.id !== notification.id)
                return [notification, ...withoutDuplicate].sort(
                    (a, b) => new Date(b.created_at) - new Date(a.created_at)
                )
            })
        }

        const unsubscribe = subscribeToNotifications(user.id, {
            onInsert: async payload => {
                try {
                    const latest = await getNotifications(user.id)
                    const inserted = latest.find(item => item.id === payload.new.id)
                    if (inserted) mergeNotification(inserted)
                } catch (loadError) {
                    if (active) setError("New notifications could not be loaded.")
                }
            },
            onUpdate: payload => {
                if (!active) return
                setNotifications(current => current.map(item =>
                    item.id === payload.new.id ? { ...item, ...payload.new } : item
                ))
            }
        })

        getNotifications(user.id)
            .then(data => {
                if (active) setNotifications(data)
            })
            .catch(() => {
                if (active) setError("Notifications could not be loaded. Please try again.")
            })
            .finally(() => {
                if (active) setIsLoading(false)
            })

        return () => {
            active = false
            unsubscribe()
        }
    }, [user?.id])

    if (!user?.id) return null

    const visibleCount = unreadCount > 99 ? "99+" : unreadCount

    async function openNotification(notification) {
        setActionError("")
        if (!notification.is_read) {
            try {
                await markNotificationRead(notification.id, user.id)
                setNotifications(current => current.map(item =>
                    item.id === notification.id ? { ...item, is_read: true } : item
                ))
            } catch {
                setActionError("This notification could not be marked as read.")
                return
            }
        }

        if (notification.product?.id) {
            setIsOpen(false)
            navigate(`/products/${notification.product.id}`)
        } else {
            setActionError("This listing is no longer available.")
        }
    }

    async function markAllRead() {
        if (!unreadCount || isMarkingAll) return
        setIsMarkingAll(true)
        setActionError("")
        try {
            await markAllNotificationsRead(user.id)
            setNotifications(current => current.map(item => ({ ...item, is_read: true })))
        } catch {
            setActionError("Notifications could not be marked as read.")
        } finally {
            setIsMarkingAll(false)
        }
    }

    return (
        <div className="notification-bell" ref={containerRef}>
            <button
                type="button"
                className="notification-bell__button"
                onClick={() => setIsOpen(open => !open)}
                aria-expanded={isOpen}
                aria-controls="notification-panel"
                aria-label={unreadCount ? `${visibleCount} unread notifications` : "Notifications"}
            >
                <BellIcon />
                {unreadCount > 0 && <span className="notification-bell__badge" aria-hidden="true">{visibleCount}</span>}
            </button>

            {isOpen && (
                <section className="notification-panel" id="notification-panel" aria-label="Notifications">
                    <div className="notification-panel__header">
                        <h2>Notifications</h2>
                        <button type="button" onClick={markAllRead} disabled={!unreadCount || isMarkingAll}>
                            {isMarkingAll ? "Marking..." : "Mark all as read"}
                        </button>
                    </div>
                    {actionError && <p className="notification-panel__error">{actionError}</p>}
                    {isLoading && <p className="notification-panel__state">Loading notifications...</p>}
                    {!isLoading && error && <p className="notification-panel__error">{error}</p>}
                    {!isLoading && !error && !notifications.length && <p className="notification-panel__state">You have no notifications yet.</p>}
                    {!isLoading && !error && notifications.length > 0 && (
                        <ul className="notification-panel__list">
                            {notifications.map(notification => {
                                const product = notification.product
                                const image = product?.image_urls?.[0] || product?.image_url
                                return <li key={notification.id}>
                                    <button
                                        type="button"
                                        className={`notification-item${notification.is_read ? " is-read" : " is-unread"}`}
                                        onClick={() => openNotification(notification)}
                                    >
                                        {image ? <img src={image} alt="" /> : <span className="notification-item__image-placeholder" aria-hidden="true" />}
                                        <span className="notification-item__content">
                                            <strong>{product ? "New listing" : "Listing unavailable"}</strong>
                                            <span>{product ? `${product.title} · ₹${product.price}` : "This product is no longer available."}</span>
                                            <time dateTime={notification.created_at}>{formatTime(notification.created_at)}</time>
                                        </span>
                                    </button>
                                </li>
                            })}
                        </ul>
                    )}
                </section>
            )}
        </div>
    )
}

export default NotificationBell

