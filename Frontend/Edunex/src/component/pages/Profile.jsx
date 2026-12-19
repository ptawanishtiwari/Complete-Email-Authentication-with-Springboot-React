import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

function Profile() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    mobile: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Logout / Session Expired
  const clearAuthAndRedirect = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('email')
    window.dispatchEvent(new Event('authChanged'))
    navigate('/login', { replace: true })
  }

  const handleLogout = clearAuthAndRedirect
  const handleSessionExpired = clearAuthAndRedirect

  // Fetch Profile
  useEffect(() => {
    let isMounted = true

    const fetchProfile = async () => {
      const token = localStorage.getItem('token')

      if (!token) {
        navigate('/login', { replace: true })
        return
      }

      try {
        const response = await fetch('http://localhost:8080/api/auth/profile', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        const text = await response.text()
        const data = text ? JSON.parse(text) : {}

        if (response.status === 401 || response.status === 403) {
          clearAuthAndRedirect()
          return
        }

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load profile')
        }

        if (isMounted) {
          setProfile(data)
          setFormData({
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            mobile: data.mobile || ''
          })
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Something went wrong!')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchProfile()

    return () => {
      isMounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate])

  // Input Change
  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((previousData) => ({
      ...previousData,
      [name]: value
    }))
  }

  // Edit Profile
  const handleEdit = (e) => {
    // Click ko form submit banne se rokta hai
    e.preventDefault()
    e.stopPropagation()

    setError('')
    setSuccess('')
    setEditing(true)
  }

  // Cancel Edit
  const handleCancel = (e) => {
    e.preventDefault()
    e.stopPropagation()

    setFormData({
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      mobile: profile.mobile || ''
    })

    setEditing(false)
    setError('')
    setSuccess('')
  }

  // Update Profile
  const handleUpdate = async (e) => {
    if (e) e.preventDefault()

    // Safety: agar edit mode on nahi hai to kuch mat karo
    if (!editing) return
    if (saving) return

    setError('')
    setSuccess('')

    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setError('First name and last name are required.')
      return
    }

    setSaving(true)

    try {
      const token = localStorage.getItem('token')

      if (!token) {
        clearAuthAndRedirect()
        return
      }

      const response = await fetch('http://localhost:8080/api/auth/update-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          mobile: formData.mobile.trim()
        })
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (response.status === 401 || response.status === 403) {
        clearAuthAndRedirect()
        return
      }

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed')
      }

      // Update profile without page reload
      setProfile((previousProfile) => ({
        ...previousProfile,
        ...data
      }))

      setFormData({
        firstName: data.firstName ?? formData.firstName,
        lastName: data.lastName ?? formData.lastName,
        mobile: data.mobile ?? formData.mobile
      })

      setEditing(false)
      setSuccess('Profile updated successfully!')
    } catch (err) {
      setError(err.message || 'Something went wrong!')
    } finally {
      setSaving(false)
    }
  }

  // Loading
  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="mt-3">Loading your profile...</p>
      </div>
    )
  }

  // Error (profile load nahi hua)
  if (error && !profile) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          {error}
          <button
            type="button"
            className="btn btn-outline-danger btn-sm ms-3"
            onClick={handleLogout}
          >
            Login Again
          </button>
        </div>
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-7">
          <div className="card border-0 shadow rounded-4">
            <div className="card-body p-4 p-md-5">

              {/* Profile Header */}
              <div className="text-center mb-4">
                <div
                  className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center"
                  style={{ width: '90px', height: '90px', fontSize: '38px' }}
                >
                  <i className="bi bi-person-fill"></i>
                </div>

                <h2 className="mt-3 fw-bold">My Profile</h2>
                <p className="text-muted">Manage your account information</p>

                <span className="badge bg-success">
                  <i className="bi bi-shield-check me-1"></i>
                  Authenticated
                </span>
              </div>

              <hr />

              {/* Success Message */}
              {success && (
                <div className="alert alert-success">
                  <i className="bi bi-check-circle-fill me-2"></i>
                  {success}
                </div>
              )}

              {/* Error Message */}
              {error && <div className="alert alert-danger">{error}</div>}

              {/* Profile Form */}
              <form onSubmit={handleUpdate} noValidate>
                <h5 className="fw-bold mb-3">Personal Information</h5>

                {/* First Name */}
                <div className="mb-3">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    className="form-control"
                    placeholder="Enter first name"
                    value={formData.firstName}
                    onChange={handleChange}
                    disabled={!editing || saving}
                  />
                </div>

                {/* Last Name */}
                <div className="mb-3">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    className="form-control"
                    placeholder="Enter last name"
                    value={formData.lastName}
                    onChange={handleChange}
                    disabled={!editing || saving}
                  />
                </div>

                {/* Email */}
                <div className="mb-3">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control bg-light"
                    value={profile.email || ''}
                    disabled
                    readOnly
                  />
                  <small className="text-muted">
                    Email address cannot be changed.
                  </small>
                </div>

                {/* Mobile */}
                <div className="mb-3">
                  <label className="form-label">Mobile Number</label>
                  <input
                    type="tel"
                    name="mobile"
                    className="form-control"
                    placeholder="Enter mobile number"
                    value={formData.mobile}
                    onChange={handleChange}
                    disabled={!editing || saving}
                  />
                </div>

                {/* Account ID */}
                <div className="mb-3">
                  <label className="form-label">Account ID</label>
                  <input
                    type="text"
                    className="form-control bg-light"
                    value={profile.id || ''}
                    disabled
                    readOnly
                  />
                </div>

                {/* Role */}
                <div className="mb-4">
                  <label className="form-label">Account Role</label>
                  <input
                    type="text"
                    className="form-control bg-light"
                    value={profile.role || ''}
                    disabled
                    readOnly
                  />
                </div>

                {/* Buttons */}
                <div className="d-flex gap-2 flex-wrap">
                  {!editing ? (
                    <button
                      key="edit-btn"
                      type="button"
                      className="btn btn-primary rounded-pill px-4"
                      onClick={handleEdit}
                    >
                      <i className="bi bi-pencil-square me-2"></i>
                      Edit Profile
                    </button>
                  ) : (
                    <>
                      {/* type="button" + onClick: apne aap submit nahi hoga */}
                      <button
                        key="save-btn"
                        type="button"
                        className="btn btn-success rounded-pill px-4"
                        onClick={handleUpdate}
                        disabled={saving}
                      >
                        {saving ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Saving...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-check-circle me-2"></i>
                            Save Changes
                          </>
                        )}
                      </button>

                      <button
                        key="cancel-btn"
                        type="button"
                        className="btn btn-secondary rounded-pill px-4"
                        onClick={handleCancel}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </form>

              <hr className="my-4" />

              {/* Bottom Buttons */}
              <div className="d-flex justify-content-between flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline-primary rounded-pill px-4"
                  onClick={() => navigate('/')}
                >
                  <i className="bi bi-house me-2"></i>
                  Home
                </button>

                <button
                  type="button"
                  className="btn btn-danger rounded-pill px-4"
                  onClick={handleLogout}
                >
                  <i className="bi bi-box-arrow-right me-2"></i>
                  Logout
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile