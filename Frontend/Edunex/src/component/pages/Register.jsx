import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Register.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Safe JSON parse (empty ya non-JSON response par crash nahi hoga)
const parseResponse = async (response) => {
  const text = await response.text()
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return { message: text }
  }
}

// Backend message mile to wahi, warna status code se message
const getErrorMessage = (response, data, fallback) => {
  const backendMessage =
    (typeof data?.message === 'string' && data.message.trim()) ||
    (typeof data?.detail === 'string' && data.detail.trim()) ||
    (typeof data?.reason === 'string' && data.reason.trim()) ||
    ''

  if (backendMessage && !backendMessage.startsWith('<')) {
    return backendMessage
  }

  switch (response.status) {
    case 400:
      return 'Invalid details or email does not exist. Please check and try again.'
    case 401:
    case 403:
      return 'Request blocked by server. Please contact support.'
    case 404:
      return 'Registration request not found. Please register again.'
    case 409:
      return 'Email already registered! Please login.'
    case 410:
      return 'OTP expired. Please register again.'
    case 429:
      return 'Too many requests. Please wait a little and try again.'
    case 503:
      return 'Unable to send OTP email. Please try again.'
    default:
      return fallback
  }
}

function Register() {

  const navigate = useNavigate()
  const redirectTimer = useRef(null)

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [resendTime, setResendTime] = useState(0)

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    mobile: ''
  })

  // Resend OTP countdown
  useEffect(() => {
    if (resendTime <= 0) return

    const timer = setTimeout(() => {
      setResendTime(prev => prev - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [resendTime])

  // Component hatne par redirect timer clear karo
  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current)
    }
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target

    // Mobile me sirf digits allow
    if (name === 'mobile') {
      const digits = value.replace(/\D/g, '')
      if (digits.length <= 10) {
        setFormData(prev => ({ ...prev, mobile: digits }))
      }
      return
    }

    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const showError = (text) => {
    setMessage(text)
    setMessageType('error')
  }

  const showSuccess = (text) => {
    setMessage(text)
    setMessageType('success')
  }

  // STEP 1: Send OTP
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    setMessage('')
    setMessageType('')

    const cleanEmail = formData.email.trim().toLowerCase()

    // Frontend validation
    if (!EMAIL_REGEX.test(cleanEmail)) {
      showError('Please enter a valid email address.')
      return
    }

    if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
      showError('Please enter a valid 10-digit mobile number.')
      return
    }

    setLoading(true)

    try {

      const response = await fetch(
        'http://localhost:8080/api/registration/send-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: cleanEmail,
            password: formData.password,
            mobile: formData.mobile
          })
        }
      )

      const data = await parseResponse(response)

      // DEBUG: problem aaye to console me dekho
      console.log('send-otp:', response.status, data)

      if (!response.ok) {
        const err = new Error(
          getErrorMessage(response, data, 'Unable to send OTP!')
        )
        err.status = response.status
        throw err
      }

      // Clean email save karo
      setFormData(prev => ({ ...prev, email: cleanEmail }))

      setOtpSent(true)
      setResendTime(30)
      showSuccess(data.message || 'OTP sent successfully!')

    } catch (error) {

      if (error instanceof TypeError) {
        showError('Unable to connect to server!')
      } else {
        showError(error.message || 'Something went wrong!')
      }

    } finally {

      setLoading(false)

    }
  }

  // STEP 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault()

    if (loading) return

    setMessage('')
    setMessageType('')
    setLoading(true)

    try {

      const response = await fetch(
        'http://localhost:8080/api/registration/verify-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email,
            otp: otp
          })
        }
      )

      const data = await parseResponse(response)

      console.log('verify-otp:', response.status, data)

      if (!response.ok) {
        throw new Error(
          getErrorMessage(response, data, 'OTP verification failed!')
        )
      }

      showSuccess(data.message || 'Account created successfully!')

      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        mobile: ''
      })

      setOtp('')

      redirectTimer.current = setTimeout(() => {
        navigate('/login')
      }, 1500)

    } catch (error) {

      if (error instanceof TypeError) {
        showError('Unable to connect to server!')
      } else {
        showError(error.message || 'Unable to verify OTP!')
      }

    } finally {

      setLoading(false)

    }
  }

  // STEP 3: Resend OTP
  const handleResendOtp = async () => {

    if (resendTime > 0 || loading) return

    setMessage('')
    setMessageType('')
    setLoading(true)

    try {

      const response = await fetch(
        'http://localhost:8080/api/registration/resend-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email
          })
        }
      )

      const data = await parseResponse(response)

      console.log('resend-otp:', response.status, data)

      if (!response.ok) {
        throw new Error(
          getErrorMessage(response, data, 'Unable to resend OTP!')
        )
      }

      setResendTime(30)
      setOtp('')
      showSuccess(data.message || 'New OTP sent successfully!')

    } catch (error) {

      if (error instanceof TypeError) {
        showError('Unable to connect to server!')
      } else {
        showError(error.message || 'Unable to resend OTP!')
      }

    } finally {

      setLoading(false)

    }
  }

  // Back to registration
  const handleBack = () => {
    setOtpSent(false)
    setOtp('')
    setMessage('')
    setMessageType('')
    setResendTime(0)
  }

  return (
    <div className="register-page">

      <div className="container py-5">

        <div className="row justify-content-center">

          <div className="col-lg-6 col-md-9">

            <div className="register-card">

              {/* Heading */}
              <div className="text-center mb-4">

                <div className="register-icon">
                  <i className={`bi ${
                    otpSent
                      ? 'bi-envelope-check-fill'
                      : 'bi-person-plus-fill'
                  }`}></i>
                </div>

                <h2 className="fw-bold mt-3">
                  {otpSent
                    ? 'Verify Your Email'
                    : 'Create Your Account'}
                </h2>

                <p className="text-muted">
                  {otpSent
                    ? `Enter the 6-digit OTP sent to ${formData.email}`
                    : 'Join us today! Please enter your details.'}
                </p>

              </div>

              {/* Success/Error Message */}
              {message && (
                <div
                  className={`alert ${
                    messageType === 'success'
                      ? 'alert-success'
                      : 'alert-danger'
                  }`}
                  role="alert"
                >
                  {message}

                  {/* Already registered ho to login link dikhao */}
                  {messageType === 'error' &&
                    message.toLowerCase().includes('already registered') && (
                      <Link to="/login" className="fw-bold ms-2">
                        Go to Login
                      </Link>
                    )}
                </div>
              )}

              {/* OTP Verification Form */}
              {otpSent ? (

                <form onSubmit={handleVerifyOtp}>

                  <div className="mb-4">

                    <label className="form-label">
                      Enter 6-Digit OTP
                    </label>

                    <input
                      type="text"
                      className="form-control text-center"
                      placeholder="Enter OTP"
                      value={otp}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '')
                        if (value.length <= 6) setOtp(value)
                      }}
                      maxLength="6"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                    />

                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100 register-btn"
                    disabled={loading || otp.length !== 6}
                  >

                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Verifying OTP...
                      </>
                    ) : (
                      <>
                        Verify OTP
                        <i className="bi bi-check-circle ms-2"></i>
                      </>
                    )}

                  </button>

                  <div className="text-center mt-3">

                    {resendTime > 0 ? (

                      <p className="text-muted">
                        Resend OTP in {resendTime} seconds
                      </p>

                    ) : (

                      <button
                        type="button"
                        className="btn btn-link"
                        onClick={handleResendOtp}
                        disabled={loading}
                      >
                        Resend OTP
                      </button>

                    )}

                  </div>

                  <div className="text-center">

                    <button
                      type="button"
                      className="btn btn-link text-decoration-none"
                      onClick={handleBack}
                      disabled={loading}
                    >
                      <i className="bi bi-arrow-left me-1"></i>
                      Back to Registration
                    </button>

                  </div>

                </form>

              ) : (

                /* Registration Form */
                <form onSubmit={handleSubmit}>

                  <div className="row">

                    <div className="col-md-6 mb-3">

                      <label className="form-label">
                        First Name
                      </label>

                      <input
                        type="text"
                        name="firstName"
                        className="form-control"
                        placeholder="Enter first name"
                        value={formData.firstName}
                        onChange={handleChange}
                        required
                      />

                    </div>

                    <div className="col-md-6 mb-3">

                      <label className="form-label">
                        Last Name
                      </label>

                      <input
                        type="text"
                        name="lastName"
                        className="form-control"
                        placeholder="Enter last name"
                        value={formData.lastName}
                        onChange={handleChange}
                        required
                      />

                    </div>

                  </div>

                  <div className="mb-3">

                    <label className="form-label">
                      Email Address
                    </label>

                    <input
                      type="email"
                      name="email"
                      className="form-control"
                      placeholder="example@gmail.com"
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                    />

                  </div>

                  <div className="mb-3">

                    <label className="form-label">
                      Password
                    </label>

                    <div className="input-group">

                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        className="form-control"
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={handleChange}
                        minLength="8"
                        autoComplete="new-password"
                        required
                      />

                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        <i className={`bi ${
                          showPassword ? 'bi-eye-slash' : 'bi-eye'
                        }`}></i>
                      </button>

                    </div>

                    <small className="text-muted">
                      Password must contain at least 8 characters.
                    </small>

                  </div>

                  <div className="mb-4">

                    <label className="form-label">
                      Mobile Number
                    </label>

                    <input
                      type="tel"
                      name="mobile"
                      className="form-control"
                      placeholder="Enter 10-digit mobile number"
                      value={formData.mobile}
                      onChange={handleChange}
                      pattern="[6-9][0-9]{9}"
                      maxLength="10"
                      inputMode="numeric"
                      title="Enter a valid 10-digit mobile number"
                      required
                    />

                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100 register-btn"
                    disabled={loading}
                  >

                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Checking email & sending OTP...
                      </>
                    ) : (
                      <>
                        Send OTP
                        <i className="bi bi-arrow-right ms-2"></i>
                      </>
                    )}

                  </button>

                </form>

              )}

              {/* Login Link */}
              {!otpSent && (
                <div className="text-center mt-4">

                  <p className="text-muted mb-0">
                    Already have an account?

                    <Link
                      to="/login"
                      className="fw-bold text-primary ms-1"
                    >
                      Login
                    </Link>

                  </p>

                </div>
              )}

              <div className="text-center mt-3 register-security">

                <i className="bi bi-shield-check me-2"></i>
                Your information is protected.

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  )
}

export default Register