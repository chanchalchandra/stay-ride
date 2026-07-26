'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import api from '../lib/api'
import styles from './profile.module.css'

const BADGE_ICONS = {
  'First Journey':    '🌟',
  'Explorer':         '🧭',
  'Road Warrior':     '⚡',
  'Elite Traveller':  '👑',
}

const CATEGORY_OPTIONS = ['Beach', 'Mountain', 'City', 'Cabin', 'SUV', 'Sedan', 'Bike', 'Family']

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '' })
  const [prefs, setPrefs] = useState({ categories: [], priceRange: { min: '', max: '' } })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [recommendations, setRecommendations] = useState([])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { router.push('/auth/login'); return }
    fetchProfile()
    fetchRecommendations()
  }, [])

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/users/profile')
      setUser(data)
      setForm({ name: data.name, phone: data.phone || '' })
      setPrefs({
        categories: data.preferences?.categories || [],
        priceRange: { min: data.preferences?.priceRange?.min || '', max: data.preferences?.priceRange?.max || '' }
      })
    } catch (err) {
      router.push('/auth/login')
    } finally {
      setLoading(false)
    }
  }

  const fetchRecommendations = async () => {
    try {
      const { data } = await api.get('/users/recommendations')
      setRecommendations(data.slice(0, 4))
    } catch (err) {}
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const { data } = await api.put('/users/profile', {
        name: form.name,
        phone: form.phone,
        preferences: { categories: prefs.categories, priceRange: { min: Number(prefs.priceRange.min), max: Number(prefs.priceRange.max) } }
      })
      setUser(data)
      localStorage.setItem('user', JSON.stringify({ id: data._id, name: data.name, email: data.email, role: data.role }))
      setEditing(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      alert('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const toggleCategory = (cat) => {
    const c = cat.toLowerCase()
    setPrefs(p => ({
      ...p,
      categories: p.categories.includes(c) ? p.categories.filter(x => x !== c) : [...p.categories, c]
    }))
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.push('/auth/login')
  }

  if (loading) return (
    <div className={styles.loadingPage}>
      <div className={styles.spinner} />
    </div>
  )

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/listings" className={styles.brand}><span>⬡</span> STAY<em>&</em>RIDE</Link>
          <div className={styles.navLinks}>
            <Link href="/listings" className={styles.navLink}>Listings</Link>
            <Link href="/bookings" className={styles.navLink}>My Bookings</Link>
            <button onClick={logout} className={styles.logoutBtn}>Sign out</button>
          </div>
        </div>
      </nav>

      <div className={styles.container}>
        <div className={styles.layout}>

          {/* Left: Profile card */}
          <div className={styles.leftCol}>
            {/* Avatar card */}
            <div className={styles.avatarCard}>
              <div className={styles.avatarBig}>{user?.name?.[0]?.toUpperCase()}</div>
              <h2>{user?.name}</h2>
              <p>{user?.email}</p>
              <span className={styles.roleBadge}>{user?.role === 'host' ? '🏠 Host' : '🧳 Traveller'}</span>
              {saved && <div className={styles.savedMsg}>✓ Profile saved!</div>}
            </div>

            {/* Stats */}
            <div className={styles.statsCard}>
              <div className={styles.stat}>
                <strong>{user?.totalBookings || 0}</strong>
                <span>Bookings</span>
              </div>
              <div className={styles.statDiv} />
              <div className={styles.stat}>
                <strong>{user?.rating > 0 ? user.rating.toFixed(1) : '—'}</strong>
                <span>Rating</span>
              </div>
              <div className={styles.statDiv} />
              <div className={styles.stat}>
                <strong>{user?.badges?.length || 0}</strong>
                <span>Badges</span>
              </div>
            </div>

            {/* Badges */}
            <div className={styles.badgesCard}>
              <h3>🏅 Badges</h3>
              {user?.badges?.length === 0 ? (
                <p className={styles.noBadges}>Complete your first booking to earn badges!</p>
              ) : (
                <div className={styles.badgesList}>
                  {user?.badges?.map(b => (
                    <div key={b.name} className={styles.badgeItem}>
                      <span>{BADGE_ICONS[b.name] || '🏅'}</span>
                      <div>
                        <strong>{b.name}</strong>
                        <small>{new Date(b.awardedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* Locked badges */}
              <div className={styles.lockedBadges}>
                {Object.entries(BADGE_ICONS)
                  .filter(([name]) => !user?.badges?.find(b => b.name === name))
                  .map(([name, icon]) => (
                    <div key={name} className={styles.lockedBadge}>
                      <span>{icon}</span>
                      <strong>{name}</strong>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Right: Edit profile + preferences + recommendations */}
          <div className={styles.rightCol}>

            {/* Edit profile */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3>Personal Info</h3>
                {!editing
                  ? <button className={styles.editBtn} onClick={() => setEditing(true)}>Edit</button>
                  : <div className={styles.editActions}>
                      <button className={styles.cancelEditBtn} onClick={() => setEditing(false)}>Cancel</button>
                      <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                }
              </div>
              <div className={styles.infoGrid}>
                <div className={styles.infoField}>
                  <label>Full name</label>
                  {editing
                    ? <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                    : <p>{user?.name}</p>
                  }
                </div>
                <div className={styles.infoField}>
                  <label>Email</label>
                  <p>{user?.email}</p>
                </div>
                <div className={styles.infoField}>
                  <label>Phone</label>
                  {editing
                    ? <input value={form.phone} placeholder="+91 XXXXX XXXXX" onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                    : <p>{user?.phone || '—'}</p>
                  }
                </div>
                <div className={styles.infoField}>
                  <label>Member since</label>
                  <p>{new Date(user?.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3>Travel Preferences <span className={styles.aiTag}>🤖 Powers AI recommendations</span></h3>
              </div>
              <div className={styles.prefSection}>
                <label>Favourite categories</label>
                <div className={styles.catGrid}>
                  {CATEGORY_OPTIONS.map(c => (
                    <button
                      key={c}
                      className={`${styles.catBtn} ${prefs.categories.includes(c.toLowerCase()) ? styles.catActive : ''}`}
                      onClick={() => toggleCategory(c)}
                    >{c}</button>
                  ))}
                </div>
              </div>
              <div className={styles.prefSection}>
                <label>Budget range (₹ per night)</label>
                <div className={styles.priceRange}>
                  <input type="number" placeholder="Min" value={prefs.priceRange.min}
                    onChange={e => setPrefs(p => ({ ...p, priceRange: { ...p.priceRange, min: e.target.value } }))} />
                  <span>—</span>
                  <input type="number" placeholder="Max" value={prefs.priceRange.max}
                    onChange={e => setPrefs(p => ({ ...p, priceRange: { ...p.priceRange, max: e.target.value } }))} />
                </div>
              </div>
              <button className={styles.savePrefsBtn} onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save preferences'}
              </button>
            </div>

            {/* AI Recommendations */}
            {recommendations.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h3>🤖 Recommended for you</h3>
                  <Link href="/listings" className={styles.seeAll}>See all</Link>
                </div>
                <div className={styles.recsGrid}>
                  {recommendations.map(l => (
                    <Link key={l._id} href={`/listings/${l._id}`} className={styles.recCard}>
                      <div className={styles.recImg}>
                        {l.images?.[0] ? <img src={l.images[0]} alt={l.title} /> : <div className={styles.recImgPlaceholder}>{l.type === 'vehicle' ? '🚗' : '🏠'}</div>}
                      </div>
                      <div className={styles.recInfo}>
                        <p>{l.title}</p>
                        <span>₹{l.pricePerNight?.toLocaleString()} · ★{l.rating?.toFixed(1)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
