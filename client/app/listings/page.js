'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import api from '../lib/api'
import styles from './listings.module.css'

const CATEGORIES = ['All', 'Beach', 'Mountain', 'City', 'Cabin', 'SUV', 'Sedan', 'Bike']

export default function ListingsPage() {
  const router = useRouter()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [filters, setFilters] = useState({
    type: '', category: '', city: '', minPrice: '', maxPrice: '',
    from: '', to: '', search: ''
  })
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [recommendations, setRecommendations] = useState([])

  useEffect(() => {
    const u = localStorage.getItem('user')
    if (u) setUser(JSON.parse(u))
    fetchListings()
  }, [])

  useEffect(() => { fetchListings() }, [page, filters.type])

  const fetchListings = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 9 })
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const { data } = await api.get(`/listings?${params}`)
      setListings(data.listings)
      setTotal(data.total)
      setPages(data.pages)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  const handleSearch = e => {
    e.preventDefault()
    setPage(1)
    fetchListings()
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.push('/auth/login')
  }

  return (
    <div className={styles.page}>
      {/* ── Navbar ── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/listings" className={styles.brand}>
            <span className={styles.brandIcon}>⬡</span>
            STAY<span>&</span>RIDE
          </Link>
          <div className={styles.navLinks}>
            <Link href="/listings?type=stay" className={styles.navLink}>Stays</Link>
            <Link href="/listings?type=vehicle" className={styles.navLink}>Vehicles</Link>
            {user ? (
              <div className={styles.navUser}>
                <Link href="/profile" className={styles.avatarBtn}>
                  <div className={styles.avatar}>{user.name?.[0]?.toUpperCase()}</div>
                  <span>{user.name?.split(' ')[0]}</span>
                </Link>
                <button onClick={logout} className={styles.logoutBtn}>Sign out</button>
              </div>
            ) : (
              <div className={styles.navActions}>
                <Link href="/auth/login" className={styles.loginBtn}>Sign in</Link>
                <Link href="/auth/register" className={styles.registerBtn}>Get started</Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero search ── */}
      <section className={styles.hero}>
        <div className={styles.heroBlob1} />
        <div className={styles.heroBlob2} />
        <h1>Find your perfect<br /><em>stay or ride</em></h1>
        <p>Real-time availability · AI recommendations · Secure payments</p>

        <form onSubmit={handleSearch} className={styles.searchBar}>
          <div className={styles.searchField}>
            <span>📍</span>
            <input
              placeholder="City or destination"
              value={filters.city}
              onChange={e => setFilters(f => ({ ...f, city: e.target.value }))}
            />
          </div>
          <div className={styles.searchDiv} />
          <div className={styles.searchField}>
            <span>📅</span>
            <input
              type="date"
              placeholder="Check in"
              value={filters.from}
              onChange={e => setFilters(f => ({ ...f, from: e.target.value }))}
            />
          </div>
          <div className={styles.searchDiv} />
          <div className={styles.searchField}>
            <span>📅</span>
            <input
              type="date"
              placeholder="Check out"
              value={filters.to}
              onChange={e => setFilters(f => ({ ...f, to: e.target.value }))}
            />
          </div>
          <button type="submit" className={styles.searchBtn}>Search</button>
        </form>

        {/* Type tabs */}
        <div className={styles.typeTabs}>
          {['', 'stay', 'vehicle'].map(t => (
            <button
              key={t}
              className={`${styles.typeTab} ${filters.type === t ? styles.typeTabActive : ''}`}
              onClick={() => { setFilters(f => ({ ...f, type: t })); setPage(1) }}
            >
              {t === '' ? '🌐 All' : t === 'stay' ? '🏠 Stays' : '🚗 Vehicles'}
            </button>
          ))}
        </div>
      </section>

      {/* ── Main content ── */}
      <main className={styles.main}>

        {/* Filters sidebar */}
        <aside className={styles.sidebar}>
          <h3>Filters</h3>

          <div className={styles.filterGroup}>
            <label>Price per night (₹)</label>
            <div className={styles.priceInputs}>
              <input type="number" placeholder="Min" value={filters.minPrice}
                onChange={e => setFilters(f => ({ ...f, minPrice: e.target.value }))} />
              <span>—</span>
              <input type="number" placeholder="Max" value={filters.maxPrice}
                onChange={e => setFilters(f => ({ ...f, maxPrice: e.target.value }))} />
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label>Category</label>
            <div className={styles.catGrid}>
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  className={`${styles.catBtn} ${filters.category === (c === 'All' ? '' : c.toLowerCase()) ? styles.catActive : ''}`}
                  onClick={() => setFilters(f => ({ ...f, category: c === 'All' ? '' : c.toLowerCase() }))}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <button className={styles.applyBtn} onClick={() => { setPage(1); fetchListings() }}>
            Apply Filters
          </button>
          <button className={styles.clearBtn} onClick={() => {
            setFilters({ type: '', category: '', city: '', minPrice: '', maxPrice: '', from: '', to: '', search: '' })
            setPage(1)
          }}>
            Clear all
          </button>
        </aside>

        {/* Listings grid */}
        <div className={styles.content}>
          <div className={styles.contentHeader}>
            <p className={styles.resultCount}>
              {loading ? 'Searching...' : `${total} listing${total !== 1 ? 's' : ''} found`}
            </p>
          </div>

          {loading ? (
            <div className={styles.skeletonGrid}>
              {[...Array(6)].map((_, i) => <div key={i} className={styles.skeleton} />)}
            </div>
          ) : listings.length === 0 ? (
            <div className={styles.empty}>
              <span>🔍</span>
              <h3>No listings found</h3>
              <p>Try adjusting your filters or search a different city.</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {listings.map(l => (
                <ListingCard key={l._id} listing={l} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className={styles.pagination}>
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className={styles.pageBtn}>← Prev</button>
              {[...Array(pages)].map((_, i) => (
                <button
                  key={i}
                  className={`${styles.pageBtn} ${page === i + 1 ? styles.pageBtnActive : ''}`}
                  onClick={() => setPage(i + 1)}
                >{i + 1}</button>
              ))}
              <button disabled={page === pages} onClick={() => setPage(p => p + 1)} className={styles.pageBtn}>Next →</button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function ListingCard({ listing }) {
  const priceLabel = listing.type === 'vehicle' ? '/day' : '/night'
  const locationStr = listing.location?.city
    ? `${listing.location.city}, ${listing.location.state || listing.location.country || ''}`
    : listing.vehicle
      ? `${listing.vehicle.make} ${listing.vehicle.model} ${listing.vehicle.year}`
      : ''

  return (
    <Link href={`/listings/${listing._id}`} className={styles.card}>
      {/* Image */}
      <div className={styles.cardImg}>
        {listing.images?.[0]
          ? <img src={listing.images[0]} alt={listing.title} />
          : <div className={styles.cardImgPlaceholder}>{listing.type === 'vehicle' ? '🚗' : '🏠'}</div>
        }
        {listing.isTopPick && <div className={styles.topPick}>⭐ Top Pick</div>}
        <div className={styles.typeTag}>{listing.type === 'vehicle' ? '🚗 Vehicle' : '🏠 Stay'}</div>
      </div>

      {/* Info */}
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <h3>{listing.title}</h3>
          {listing.rating > 0 && (
            <div className={styles.rating}>
              <span>★</span>{listing.rating.toFixed(1)}
              <small>({listing.reviewCount})</small>
            </div>
          )}
        </div>
        {locationStr && <p className={styles.location}>📍 {locationStr}</p>}
        {listing.amenities?.length > 0 && (
          <div className={styles.amenities}>
            {listing.amenities.slice(0, 3).map(a => <span key={a}>{a}</span>)}
          </div>
        )}
        <div className={styles.cardFooter}>
          <div className={styles.price}>
            <strong>₹{listing.pricePerNight?.toLocaleString()}</strong>
            <span>{priceLabel}</span>
          </div>
          <div className={styles.hostInfo}>
            <div className={styles.hostAvatar}>{listing.host?.name?.[0]?.toUpperCase()}</div>
          </div>
        </div>
      </div>
    </Link>
  )
}
