'use client'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '../../lib/api'
import styles from './detail.module.css'

export default function ListingDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const [listing, setListing] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState({ from: '', to: '', guests: 1 })
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [nights, setNights] = useState(0)

  useEffect(() => {
    fetchListing()
    fetchReviews()
  }, [id])

  useEffect(() => {
    if (booking.from && booking.to) {
      const diff = (new Date(booking.to) - new Date(booking.from)) / (1000 * 60 * 60 * 24)
      setNights(diff > 0 ? diff : 0)
    }
  }, [booking.from, booking.to])

  const fetchListing = async () => {
    try {
      const { data } = await api.get(`/listings/${id}`)
      setListing(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchReviews = async () => {
    try {
      const { data } = await api.get(`/reviews/${id}`)
      setReviews(data)
    } catch (err) {}
  }

  const handleBook = async () => {
    const token = localStorage.getItem('token')
    if (!token) return router.push('/auth/login')
    if (!booking.from || !booking.to) return setBookingError('Please select dates')
    if (nights <= 0) return setBookingError('Check-out must be after check-in')

    setBookingLoading(true)
    setBookingError('')
    try {
      const { data } = await api.post('/bookings', {
        listingId: id,
        fromDate: booking.from,
        toDate: booking.to,
        guests: booking.guests,
      })
      setBookingSuccess(true)
      setTimeout(() => router.push('/bookings'), 2000)
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Booking failed. Try again.')
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) return (
    <div className={styles.loadingPage}>
      <div className={styles.loadingSpinner} />
      <p>Loading listing...</p>
    </div>
  )

  if (!listing) return (
    <div className={styles.loadingPage}>
      <h2>Listing not found</h2>
      <Link href="/listings">← Back to listings</Link>
    </div>
  )

  const isVehicle = listing.type === 'vehicle'
  const priceLabel = isVehicle ? '/day' : '/night'
  const total = nights * (listing.pricePerNight || 0)
  const serviceFee = Math.round(total * 0.05)

  return (
    <div className={styles.page}>
      {/* Navbar */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/listings" className={styles.brand}>
            <span>⬡</span> STAY<em>&</em>RIDE
          </Link>
          <Link href="/listings" className={styles.backBtn}>← All listings</Link>
        </div>
      </nav>

      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.headerTags}>
              <span className={styles.typeTag}>{isVehicle ? '🚗 Vehicle' : '🏠 Stay'}</span>
              {listing.isTopPick && <span className={styles.topPick}>⭐ Top Pick</span>}
            </div>
            <h1>{listing.title}</h1>
            <div className={styles.headerMeta}>
              {listing.rating > 0 && (
                <span className={styles.rating}>★ {listing.rating.toFixed(1)} <em>({listing.reviewCount} reviews)</em></span>
              )}
              {listing.location?.city && (
                <span className={styles.location}>📍 {listing.location.city}, {listing.location.state}</span>
              )}
              {isVehicle && listing.vehicle && (
                <span className={styles.location}>🚗 {listing.vehicle.make} · {listing.vehicle.transmission} · {listing.vehicle.fuelType}</span>
              )}
            </div>
          </div>
          <div className={styles.headerRight}>
            <div className={styles.priceDisplay}>
              <strong>₹{listing.pricePerNight?.toLocaleString()}</strong>
              <span>{priceLabel}</span>
            </div>
          </div>
        </div>

        {/* Image gallery */}
        <div className={styles.gallery}>
          <div className={styles.galleryMain}>
            {listing.images?.[0]
              ? <img src={listing.images[0]} alt={listing.title} />
              : <div className={styles.galleryPlaceholder}>{isVehicle ? '🚗' : '🏠'}</div>
            }
          </div>
          <div className={styles.gallerySide}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={styles.galleryThumb}>
                {listing.images?.[i]
                  ? <img src={listing.images[i]} alt="" />
                  : <div className={styles.galleryPlaceholder} style={{fontSize: '24px'}}>{isVehicle ? '🚗' : '🏠'}</div>
                }
              </div>
            ))}
          </div>
        </div>

        {/* Content + Booking widget */}
        <div className={styles.content}>
          {/* Left: details */}
          <div className={styles.details}>
            {/* Host */}
            <div className={styles.hostCard}>
              <div className={styles.hostAvatar}>{listing.host?.name?.[0]?.toUpperCase()}</div>
              <div>
                <p className={styles.hostedBy}>Hosted by</p>
                <p className={styles.hostName}>{listing.host?.name}</p>
              </div>
              {listing.host?.badges?.length > 0 && (
                <div className={styles.hostBadges}>
                  {listing.host.badges.slice(0, 2).map(b => (
                    <span key={b.name} className={styles.badge}>🏅 {b.name}</span>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.divider} />

            {/* Description */}
            {listing.description && (
              <>
                <div className={styles.section}>
                  <h3>About this {isVehicle ? 'vehicle' : 'place'}</h3>
                  <p>{listing.description}</p>
                </div>
                <div className={styles.divider} />
              </>
            )}

            {/* Details grid */}
            <div className={styles.section}>
              <h3>Details</h3>
              <div className={styles.detailGrid}>
                {!isVehicle && listing.maxGuests && (
                  <div className={styles.detailItem}><span>👥</span><div><strong>{listing.maxGuests}</strong><small>Guests</small></div></div>
                )}
                {isVehicle && listing.vehicle?.year && (
                  <div className={styles.detailItem}><span>📅</span><div><strong>{listing.vehicle.year}</strong><small>Year</small></div></div>
                )}
                {isVehicle && listing.vehicle?.transmission && (
                  <div className={styles.detailItem}><span>⚙️</span><div><strong>{listing.vehicle.transmission}</strong><small>Transmission</small></div></div>
                )}
                {isVehicle && listing.vehicle?.fuelType && (
                  <div className={styles.detailItem}><span>⛽</span><div><strong>{listing.vehicle.fuelType}</strong><small>Fuel</small></div></div>
                )}
                <div className={styles.detailItem}><span>💰</span><div><strong>₹{listing.pricePerNight?.toLocaleString()}</strong><small>Per {isVehicle ? 'day' : 'night'}</small></div></div>
              </div>
            </div>

            {/* Amenities */}
            {listing.amenities?.length > 0 && (
              <>
                <div className={styles.divider} />
                <div className={styles.section}>
                  <h3>Amenities</h3>
                  <div className={styles.amenitiesGrid}>
                    {listing.amenities.map(a => (
                      <div key={a} className={styles.amenityItem}>✓ {a}</div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Reviews */}
            <div className={styles.divider} />
            <div className={styles.section}>
              <h3>Reviews {reviews.length > 0 && <span className={styles.reviewCount}>({reviews.length})</span>}</h3>
              {reviews.length === 0 ? (
                <p className={styles.noReviews}>No reviews yet. Be the first!</p>
              ) : (
                <div className={styles.reviewsList}>
                  {reviews.map(r => (
                    <div key={r._id} className={styles.reviewCard}>
                      <div className={styles.reviewHeader}>
                        <div className={styles.reviewAvatar}>{r.user?.name?.[0]?.toUpperCase()}</div>
                        <div>
                          <p className={styles.reviewName}>{r.user?.name}</p>
                          <p className={styles.reviewDate}>{new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                        </div>
                        <div className={styles.reviewStars}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                      </div>
                      {r.comment && <p className={styles.reviewComment}>{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Booking widget */}
          <div className={styles.bookingWidget}>
            <div className={styles.widgetCard}>
              <div className={styles.widgetHeader}>
                <div className={styles.widgetPrice}>
                  <strong>₹{listing.pricePerNight?.toLocaleString()}</strong>
                  <span>{priceLabel}</span>
                </div>
                {listing.rating > 0 && (
                  <div className={styles.widgetRating}>★ {listing.rating.toFixed(1)}</div>
                )}
              </div>

              {bookingSuccess ? (
                <div className={styles.successMsg}>
                  <span>✅</span>
                  <p>Booking created! Redirecting to your bookings...</p>
                </div>
              ) : (
                <>
                  <div className={styles.dateGrid}>
                    <div className={styles.dateField}>
                      <label>CHECK-IN</label>
                      <input type="date" value={booking.from}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={e => setBooking(b => ({ ...b, from: e.target.value }))} />
                    </div>
                    <div className={styles.dateField}>
                      <label>CHECK-OUT</label>
                      <input type="date" value={booking.to}
                        min={booking.from || new Date().toISOString().split('T')[0]}
                        onChange={e => setBooking(b => ({ ...b, to: e.target.value }))} />
                    </div>
                  </div>

                  <div className={styles.guestField}>
                    <label>GUESTS</label>
                    <div className={styles.guestControl}>
                      <button onClick={() => setBooking(b => ({ ...b, guests: Math.max(1, b.guests - 1) }))}>−</button>
                      <span>{booking.guests}</span>
                      <button onClick={() => setBooking(b => ({ ...b, guests: Math.min(listing.maxGuests || 10, b.guests + 1) }))}>+</button>
                    </div>
                  </div>

                  {bookingError && <div className={styles.bookingError}>{bookingError}</div>}

                  {nights > 0 && (
                    <div className={styles.priceBreakdown}>
                      <div className={styles.priceRow}>
                        <span>₹{listing.pricePerNight?.toLocaleString()} × {nights} {isVehicle ? 'days' : 'nights'}</span>
                        <span>₹{total.toLocaleString()}</span>
                      </div>
                      <div className={styles.priceRow}>
                        <span>Service fee (5%)</span>
                        <span>₹{serviceFee.toLocaleString()}</span>
                      </div>
                      <div className={styles.priceDivider} />
                      <div className={`${styles.priceRow} ${styles.priceTotal}`}>
                        <strong>Total</strong>
                        <strong>₹{(total + serviceFee).toLocaleString()}</strong>
                      </div>
                    </div>
                  )}

                  <button className={styles.bookBtn} onClick={handleBook} disabled={bookingLoading}>
                    {bookingLoading ? <span className={styles.spinner} /> : nights > 0 ? `Book for ₹${(total + serviceFee).toLocaleString()}` : 'Reserve'}
                  </button>

                  <p className={styles.bookNote}>You won't be charged yet</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
