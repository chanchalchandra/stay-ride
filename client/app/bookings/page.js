'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import api from '../lib/api'
import styles from './bookings.module.css'

const STATUS_COLORS = {
  pending:   { bg: 'rgba(247,201,72,0.1)',  border: 'rgba(247,201,72,0.3)',  color: '#f7c948' },
  confirmed: { bg: 'rgba(67,233,123,0.1)',  border: 'rgba(67,233,123,0.3)',  color: '#43e97b' },
  cancelled: { bg: 'rgba(255,101,132,0.1)', border: 'rgba(255,101,132,0.3)', color: '#ff6584' },
  completed: { bg: 'rgba(108,99,255,0.1)',  border: 'rgba(108,99,255,0.3)',  color: '#6c63ff' },
}

export default function BookingsPage() {
  const router = useRouter()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [cancelId, setCancelId] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { router.push('/auth/login'); return }
    fetchBookings()
  }, [])

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/bookings/my')
      setBookings(data)
    } catch (err) {
      if (err.response?.status === 401) router.push('/auth/login')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (id) => {
    try {
      await api.patch('/bookings/' + id + '/cancel')
      setBookings(b => b.map(bk => bk._id === id ? { ...bk, status: 'cancelled' } : bk))
      setCancelId(null)
    } catch (err) {
      alert(err.response?.data?.message || 'Could not cancel')
    }
  }

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/listings" className={styles.brand}>
            <span>⬡</span> STAY&amp;RIDE
          </Link>
          <div className={styles.navLinks}>
            <Link href="/listings" className={styles.navLink}>Listings</Link>
            <Link href="/profile" className={styles.navLink}>Profile</Link>
          </div>
        </div>
      </nav>

      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <div>
            <h1>My Bookings</h1>
            <p>{bookings.length} booking{bookings.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link href="/listings" className={styles.newBtn}>+ New Booking</Link>
        </div>

        <div className={styles.filterTabs}>
          {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(f => (
            <button
              key={f}
              className={`${styles.filterTab} ${filter === f ? styles.filterTabActive : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              <span className={styles.filterCount}>
                {f === 'all' ? bookings.length : bookings.filter(b => b.status === f).length}
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className={styles.skeletons}>
            {[1,2,3].map(i => <div key={i} className={styles.skeleton} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>
            <span>🗓️</span>
            <h3>{filter === 'all' ? 'No bookings yet' : 'No ' + filter + ' bookings'}</h3>
            <p>Start exploring to make your first booking.</p>
            <Link href="/listings" className={styles.exploreBtn}>Explore listings</Link>
          </div>
        ) : (
          <div className={styles.bookingsList}>
            {filtered.map(b => {
              const s = STATUS_COLORS[b.status] || STATUS_COLORS.pending
              const isVehicle = b.listing?.type === 'vehicle'
              return (
                <div key={b._id} className={styles.bookingCard}>
                  <div className={styles.cardImg}>
                    {b.listing?.images?.[0]
                      ? <img src={b.listing.images[0]} alt={b.listing.title} />
                      : <div className={styles.cardImgPlaceholder}>{isVehicle ? '🚗' : '🏠'}</div>
                    }
                  </div>
                  <div className={styles.cardInfo}>
                    <div className={styles.cardTop}>
                      <div>
                        <h3>{b.listing?.title || 'Listing unavailable'}</h3>
                        <p className={styles.cardLocation}>
                          {b.listing?.location?.city
                            ? '📍 ' + b.listing.location.city + ', ' + b.listing.location.state
                            : isVehicle ? '🚗 Vehicle rental' : ''}
                        </p>
                      </div>
                      <span className={styles.statusBadge} style={{ background: s.bg, border: '1px solid ' + s.border, color: s.color }}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </div>
                    <div className={styles.cardDates}>
                      <div className={styles.dateBlock}>
                        <span>CHECK-IN</span>
                        <strong>{new Date(b.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      </div>
                      <div className={styles.dateArrow}>→</div>
                      <div className={styles.dateBlock}>
                        <span>CHECK-OUT</span>
                        <strong>{new Date(b.toDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      </div>
                      <div className={styles.nightsBadge}>{b.nights} {isVehicle ? 'day' : 'night'}{b.nights !== 1 ? 's' : ''}</div>
                    </div>
                    <div className={styles.cardFooter}>
                      <div className={styles.cardPrice}>
                        <strong>₹{b.totalPrice?.toLocaleString()}</strong>
                        <span>total · {b.guests} guest{b.guests !== 1 ? 's' : ''}</span>
                      </div>
                      <div className={styles.cardActions}>
                        <Link href={'/listings/' + b.listing?._id} className={styles.viewBtn}>View listing</Link>
                        {b.status === 'pending' && (
                          cancelId === b._id ? (
                            <div className={styles.confirmCancel}>
                              <span>Cancel?</span>
                              <button className={styles.confirmYes} onClick={() => handleCancel(b._id)}>Yes</button>
                              <button className={styles.confirmNo} onClick={() => setCancelId(null)}>No</button>
                            </div>
                          ) : (
                            <button className={styles.cancelBtn} onClick={() => setCancelId(b._id)}>Cancel</button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}