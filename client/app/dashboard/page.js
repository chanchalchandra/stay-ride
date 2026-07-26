'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import api from '../lib/api'
import styles from './dashboard.module.css'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [listings, setListings] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    type: 'stay', title: '', description: '', pricePerNight: '',
    maxGuests: 2, amenities: '',
    location: { city: '', state: '', country: 'India' },
    vehicle: { make: '', model: '', year: '', transmission: 'manual', fuelType: 'petrol' },
    category: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitMsg, setSubmitMsg] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { router.push('/auth/login'); return }
    const u = JSON.parse(localStorage.getItem('user') || '{}')
    setUser(u)
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [profileRes, bookingsRes] = await Promise.all([
        api.get('/users/profile'),
        api.get('/bookings/my'),
      ])
      setUser(profileRes.data)
      setBookings(bookingsRes.data)
      // Fetch host listings
      const listingsRes = await api.get('/listings?limit=50')
      const myListings = listingsRes.data.listings.filter(
        l => l.host?._id === profileRes.data._id || l.host === profileRes.data._id
      )
      setListings(myListings)
    } catch (err) {
      if (err.response?.status === 401) router.push('/auth/login')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitMsg('')
    try {
      const payload = {
        type: form.type,
        title: form.title,
        description: form.description,
        pricePerNight: Number(form.pricePerNight),
        maxGuests: Number(form.maxGuests),
        category: form.category.split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
        amenities: form.amenities.split(',').map(s => s.trim()).filter(Boolean),
        ...(form.type === 'stay' ? { location: form.location } : { vehicle: { ...form.vehicle, year: Number(form.vehicle.year) } })
      }
      await api.post('/listings', payload)
      setSubmitMsg('✅ Listing created successfully!')
      setShowForm(false)
      fetchData()
    } catch (err) {
      setSubmitMsg('❌ ' + (err.response?.data?.message || 'Failed to create'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this listing?')) return
    try {
      await api.delete(`/listings/${id}`)
      setListings(l => l.filter(x => x._id !== id))
    } catch (err) { alert('Failed to remove') }
  }

  const totalRevenue = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((s, b) => s + (b.totalPrice || 0), 0)

  if (loading) return (
    <div className={styles.loadingPage}><div className={styles.spinner} /></div>
  )

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/listings" className={styles.brand}><span>⬡</span> STAY<em>&</em>RIDE</Link>
          <div className={styles.navLinks}>
            <Link href="/listings" className={styles.navLink}>Listings</Link>
            <Link href="/bookings" className={styles.navLink}>Bookings</Link>
            <Link href="/profile" className={styles.navLink}>Profile</Link>
          </div>
        </div>
      </nav>

      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back, {user?.name?.split(' ')[0]}!</p>
          </div>
          <button className={styles.addBtn} onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ Add Listing'}
          </button>
        </div>

        {/* Stats */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span>🏠</span>
            <div>
              <strong>{listings.length}</strong>
              <p>My Listings</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <span>🗓️</span>
            <div>
              <strong>{bookings.length}</strong>
              <p>Total Bookings</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <span>✅</span>
            <div>
              <strong>{bookings.filter(b => b.status === 'confirmed').length}</strong>
              <p>Confirmed</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <span>💰</span>
            <div>
              <strong>₹{totalRevenue.toLocaleString()}</strong>
              <p>Revenue</p>
            </div>
          </div>
        </div>

        {/* Add listing form */}
        {showForm && (
          <div className={styles.formCard}>
            <h3>Add New Listing</h3>
            {submitMsg && <div className={styles.submitMsg}>{submitMsg}</div>}
            <form onSubmit={handleSubmit} className={styles.form}>
              {/* Type */}
              <div className={styles.typeRow}>
                {['stay', 'vehicle'].map(t => (
                  <button key={t} type="button"
                    className={`${styles.typeBtn} ${form.type === t ? styles.typeBtnActive : ''}`}
                    onClick={() => setForm(f => ({ ...f, type: t }))}>
                    {t === 'stay' ? '🏠 Stay' : '🚗 Vehicle'}
                  </button>
                ))}
              </div>

              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label>Title *</label>
                  <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Cozy Beach House" />
                </div>
                <div className={styles.field}>
                  <label>Price per {form.type === 'vehicle' ? 'day' : 'night'} (₹) *</label>
                  <input required type="number" value={form.pricePerNight} onChange={e => setForm(f => ({ ...f, pricePerNight: e.target.value }))} placeholder="2500" />
                </div>
                <div className={`${styles.field} ${styles.fullWidth}`}>
                  <label>Description</label>
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe your listing..." rows={3} />
                </div>
                <div className={styles.field}>
                  <label>Categories (comma separated)</label>
                  <input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="beach, cottage, family" />
                </div>

                {form.type === 'stay' ? (<>
                  <div className={styles.field}>
                    <label>City</label>
                    <input value={form.location.city} onChange={e => setForm(f => ({ ...f, location: { ...f.location, city: e.target.value } }))} placeholder="Goa" />
                  </div>
                  <div className={styles.field}>
                    <label>State</label>
                    <input value={form.location.state} onChange={e => setForm(f => ({ ...f, location: { ...f.location, state: e.target.value } }))} placeholder="Goa" />
                  </div>
                  <div className={styles.field}>
                    <label>Max Guests</label>
                    <input type="number" value={form.maxGuests} onChange={e => setForm(f => ({ ...f, maxGuests: e.target.value }))} min={1} />
                  </div>
                  <div className={styles.field}>
                    <label>Amenities (comma separated)</label>
                    <input value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} placeholder="WiFi, AC, Kitchen" />
                  </div>
                </>) : (<>
                  <div className={styles.field}>
                    <label>Make</label>
                    <input value={form.vehicle.make} onChange={e => setForm(f => ({ ...f, vehicle: { ...f.vehicle, make: e.target.value } }))} placeholder="Toyota" />
                  </div>
                  <div className={styles.field}>
                    <label>Model</label>
                    <input value={form.vehicle.model} onChange={e => setForm(f => ({ ...f, vehicle: { ...f.vehicle, model: e.target.value } }))} placeholder="Innova" />
                  </div>
                  <div className={styles.field}>
                    <label>Year</label>
                    <input type="number" value={form.vehicle.year} onChange={e => setForm(f => ({ ...f, vehicle: { ...f.vehicle, year: e.target.value } }))} placeholder="2022" />
                  </div>
                  <div className={styles.field}>
                    <label>Transmission</label>
                    <select value={form.vehicle.transmission} onChange={e => setForm(f => ({ ...f, vehicle: { ...f.vehicle, transmission: e.target.value } }))}>
                      <option value="manual">Manual</option>
                      <option value="automatic">Automatic</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label>Fuel Type</label>
                    <input value={form.vehicle.fuelType} onChange={e => setForm(f => ({ ...f, vehicle: { ...f.vehicle, fuelType: e.target.value } }))} placeholder="petrol / diesel / electric" />
                  </div>
                </>)}
              </div>

              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Listing'}
              </button>
            </form>
          </div>
        )}

        {/* My listings */}
        <div className={styles.section}>
          <h3>My Listings</h3>
          {listings.length === 0 ? (
            <div className={styles.empty}>
              <span>🏠</span>
              <p>No listings yet. Click "+ Add Listing" to create your first one.</p>
            </div>
          ) : (
            <div className={styles.listingsGrid}>
              {listings.map(l => (
                <div key={l._id} className={styles.listingCard}>
                  <div className={styles.listingImg}>
                    {l.images?.[0] ? <img src={l.images[0]} alt={l.title} /> : <div className={styles.listingImgPlaceholder}>{l.type === 'vehicle' ? '🚗' : '🏠'}</div>}
                  </div>
                  <div className={styles.listingInfo}>
                    <h4>{l.title}</h4>
                    <p>{l.type === 'stay' ? `📍 ${l.location?.city}` : `🚗 ${l.vehicle?.make} ${l.vehicle?.model}`}</p>
                    <div className={styles.listingMeta}>
                      <span>₹{l.pricePerNight?.toLocaleString()}</span>
                      {l.isTopPick && <span className={styles.topPick}>⭐ Top Pick</span>}
                      {l.rating > 0 && <span>★ {l.rating.toFixed(1)}</span>}
                    </div>
                  </div>
                  <div className={styles.listingActions}>
                    <Link href={`/listings/${l._id}`} className={styles.viewBtn}>View</Link>
                    <button className={styles.deleteBtn} onClick={() => handleDelete(l._id)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent bookings */}
        <div className={styles.section}>
          <h3>Recent Bookings</h3>
          {bookings.length === 0 ? (
            <div className={styles.empty}><span>🗓️</span><p>No bookings yet.</p></div>
          ) : (
            <div className={styles.recentBookings}>
              {bookings.slice(0, 5).map(b => (
                <div key={b._id} className={styles.bookingRow}>
                  <div className={styles.bookingListing}>{b.listing?.title || 'Listing'}</div>
                  <div className={styles.bookingDates}>{new Date(b.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} → {new Date(b.toDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                  <div className={styles.bookingPrice}>₹{b.totalPrice?.toLocaleString()}</div>
                  <span className={styles.bookingStatus} data-status={b.status}>{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
