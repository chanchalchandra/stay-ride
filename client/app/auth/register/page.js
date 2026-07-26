'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import api from '../../lib/api'
import styles from '../auth.module.css'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const onChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async e => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Password must be at least 6 characters')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', form)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      router.push('/listings')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.blob1} />
      <div className={styles.blob2} />
      <div className={styles.grid} />

      {/* Left panel */}
      <div className={styles.left}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>⬡</span>
          <span className={styles.brandName}>STAY<span>&</span>RIDE</span>
        </div>
        <div className={styles.tagline}>
          <h1>Join the<br /><em>community.</em></h1>
          <p>List your property or vehicle, or discover amazing stays across India.</p>
        </div>
        <div className={styles.perks}>
          {['Real-time availability', 'Secure JWT auth', 'AI-powered recommendations', 'Earn badges & rewards'].map(p => (
            <div key={p} className={styles.perk}>
              <span className={styles.perkCheck}>✓</span>
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className={styles.right}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Create account</h2>
            <p>Start your journey today</p>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <form onSubmit={onSubmit} className={styles.form}>
            <div className={styles.field}>
              <label>Full name</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>👤</span>
                <input type="text" name="name" placeholder="Chanchal" value={form.name} onChange={onChange} required />
              </div>
            </div>

            <div className={styles.field}>
              <label>Email address</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>✉</span>
                <input type="email" name="email" placeholder="you@example.com" value={form.email} onChange={onChange} required />
              </div>
            </div>

            <div className={styles.field}>
              <label>Password</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>🔒</span>
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  placeholder="Min. 6 characters"
                  value={form.password}
                  onChange={onChange}
                  required
                />
                <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(s => !s)}>
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
              {form.password && (
                <div className={styles.strengthBar}>
                  <div className={styles.strengthFill} style={{
                    width: form.password.length < 6 ? '33%' : form.password.length < 10 ? '66%' : '100%',
                    background: form.password.length < 6 ? '#ff6584' : form.password.length < 10 ? '#f7c948' : '#43e97b'
                  }} />
                </div>
              )}
            </div>

            {/* Role selector */}
            <div className={styles.field}>
              <label>I want to</label>
              <div className={styles.roleGrid}>
                <button
                  type="button"
                  className={`${styles.roleBtn} ${form.role === 'user' ? styles.roleActive : ''}`}
                  onClick={() => setForm(f => ({ ...f, role: 'user' }))}
                >
                  <span>🧳</span>
                  <strong>Book</strong>
                  <small>Find stays & vehicles</small>
                </button>
                <button
                  type="button"
                  className={`${styles.roleBtn} ${form.role === 'host' ? styles.roleActive : ''}`}
                  onClick={() => setForm(f => ({ ...f, role: 'host' }))}
                >
                  <span>🏠</span>
                  <strong>Host</strong>
                  <small>List my property</small>
                </button>
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? <span className={styles.spinner} /> : 'Create Account'}
            </button>
          </form>

          <p className={styles.switchAuth}>
            Already have an account? <Link href="/auth/login">Sign in</Link>
          </p>

          <p className={styles.terms}>
            By creating an account you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  )
}
