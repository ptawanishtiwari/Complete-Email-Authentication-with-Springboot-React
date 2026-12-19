
import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './ForgetPassword.css'

const API = 'http://localhost:8080/api/password/forgot'

function ForgetPassword() {

  const navigate = useNavigate()

  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')

  const [timer, setTimer] = useState(300)
  const [resendTimer, setResendTimer] = useState(0)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')

  // Countdown
  useEffect(() => {
    if (step !== 2 || timer <= 0) return

    const interval = setInterval(() => {
      setTimer(prev => Math.max(0, prev - 1))
    }, 1000)

    return () => clearInterval(interval)
  }, [step, timer])

  useEffect(() => {
    if (resendTimer <= 0) return

    const interval = setInterval(() => {
      setResendTimer(prev => Math.max(0, prev - 1))
    }, 1000)

    return () => clearInterval(interval)
  }, [resendTimer])

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60

    return `${minutes}:${remaining.toString().padStart(2, '0')}`
  }

  // API response helper
  const callApi = async (url, body) => {

    const response = await fetch(`${API}/${url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    const text = await response.text()

    let data = {}

    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      throw new Error('Invalid server response')
    }

    if (!response.ok) {
      throw new Error(
        data.message ||
        data.detail ||
        data.error ||
        `Request failed (${response.status})`
      )
    }

    return data
  }

  // STEP 1: Send OTP
  const handleSendOTP = async (e) => {

    e.preventDefault()

    setMessage('')
    setLoading(true)

    try {

      const data = await callApi('send-otp', {
        email: email.trim()
      })

      setTimer(300)
      setResendTimer(30)
      setOtp('')
      setStep(2)

      setMessage(data.message || 'OTP sent successfully!')
      setMessageType('success')

    } catch (error) {

      setMessage(error.message)
      setMessageType('error')

    } finally {

      setLoading(false)

    }
  }

  // STEP 2: Verify OTP
  const handleVerifyOTP = async (e) => {

    e.preventDefault()

    if (timer <= 0) {
      setMessage('OTP expired. Please request a new OTP.')
      setMessageType('error')
      return
    }

    if (otp.length !== 6) {
      setMessage('Please enter a valid 6-digit OTP.')
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')

    try {

      const data = await callApi('verify-otp', {
        email: email.trim(),
        otp: otp
      })

      setResetToken(data.resetToken)
      setStep(3)

      setMessage(data.message || 'OTP verified successfully!')
      setMessageType('success')

    } catch (error) {

      setMessage(error.message)
      setMessageType('error')

    } finally {

      setLoading(false)

    }
  }

  // RESEND OTP
  const handleResendOTP = async () => {

    if (resendTimer > 0 || loading) return

    setLoading(true)
    setMessage('')

    try {

      const data = await callApi('resend-otp', {
        email: email.trim()
      })

      setTimer(300)
      setResendTimer(30)
      setOtp('')

      setMessage(data.message || 'New OTP sent successfully!')
      setMessageType('success')

    } catch (error) {

      setMessage(error.message)
      setMessageType('error')

    } finally {

      setLoading(false)

    }
  }

  // STEP 3: Reset Password
  const handleResetPassword = async (e) => {

    e.preventDefault()

    if (newPassword.length < 8 ||
        !/[A-Z]/.test(newPassword) ||
        !/[a-z]/.test(newPassword) ||
        !/[0-9]/.test(newPassword) ||
        !/[^A-Za-z0-9]/.test(newPassword)) {

      setMessage(
        'Password must contain 8 characters, uppercase, lowercase, number and special character.'
      )

      setMessageType('error')
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match.')
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')

    try {

      const data = await callApi('reset', {
        email: email.trim(),
        resetToken: resetToken,
        newPassword: newPassword
      })

      setMessage(data.message || 'Password reset successfully!')
      setMessageType('success')

      setStep(4)

    } catch (error) {

      setMessage(error.message)
      setMessageType('error')

    } finally {

      setLoading(false)

    }
  }

  return (

    <div className="forget-page">

      <div className="container">

        <div className="row justify-content-center">

          <div className="col-md-7 col-lg-5">

            <div className="forget-card">

              <div className="forget-icon">

                <i className={`bi ${
                  step === 4
                    ? 'bi-check-circle-fill'
                    : 'bi-shield-lock-fill'
                }`}></i>

              </div>

              <h2 className="text-center mt-3">

                {step === 1 && 'Forgot Password?'}
                {step === 2 && 'Verify Your Email'}
                {step === 3 && 'Create New Password'}
                {step === 4 && 'Password Updated!'}

              </h2>

              <p className="forget-subtitle text-center">

                {step === 1 && 'Enter your registered email to receive an OTP.'}
                {step === 2 && `We sent a verification code to ${email}`}
                {step === 3 && 'Create a strong password for your account.'}
                {step === 4 && 'Your password has been changed successfully.'}

              </p>

              {message && (

                <div className={`alert ${
                  messageType === 'success'
                    ? 'alert-success'
                    : 'alert-danger'
                }`}>

                  {message}

                </div>

              )}

              {/* STEP 1 */}

              {step === 1 && (

                <form onSubmit={handleSendOTP}>

                  <div className="mb-4">

                    <label className="form-label">
                      Email Address
                    </label>

                    <div className="input-group">

                      <span className="input-group-text">
                        <i className="bi bi-envelope"></i>
                      </span>

                      <input
                        type="email"
                        className="form-control"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />

                    </div>

                  </div>

                  <button
                    type="submit"
                    className="btn forget-btn w-100"
                    disabled={loading}
                  >

                    {loading ? 'Sending OTP...' : 'Send OTP'}

                    {!loading && (
                      <i className="bi bi-send ms-2"></i>
                    )}

                  </button>

                </form>

              )}

              {/* STEP 2 */}

              {step === 2 && (

                <form onSubmit={handleVerifyOTP}>

                  <div className="mb-4">

                    <label className="form-label">
                      Enter 6-Digit OTP
                    </label>

                    <input
                      type="text"
                      className="form-control otp-input"
                      placeholder="000000"
                      value={otp}
                      onChange={(e) =>
                        setOtp(
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
                      maxLength={6}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                    />

                  </div>

                  <div className="otp-timer text-center mb-4">

                    <i className="bi bi-clock me-2"></i>

                    OTP expires in:

                    <strong className="ms-2">
                      {formatTime(timer)}
                    </strong>

                  </div>

                  <button
                    type="submit"
                    className="btn forget-btn w-100"
                    disabled={loading || timer <= 0 || otp.length !== 6}
                  >

                    {loading ? 'Verifying...' : 'Verify OTP'}

                  </button>

                  <div className="text-center mt-4">

                    {resendTimer > 0 ? (

                      <span className="text-muted">
                        Resend OTP in {resendTimer} seconds
                      </span>

                    ) : (

                      <button
                        type="button"
                        className="resend-btn"
                        onClick={handleResendOTP}
                        disabled={loading}
                      >
                        Resend OTP
                      </button>

                    )}

                  </div>

                </form>

              )}

              {/* STEP 3 */}

              {step === 3 && (

                <form onSubmit={handleResetPassword}>

                  <div className="mb-3">

                    <label className="form-label">
                      New Password
                    </label>

                    <div className="input-group">

                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />

                      <button
                        type="button"
                        className="btn password-toggle"
                        onClick={() => setShowPassword(!showPassword)}
                      >

                        <i className={`bi ${
                          showPassword ? 'bi-eye-slash' : 'bi-eye'
                        }`}></i>

                      </button>

                    </div>

                  </div>

                  <div className="mb-4">

                    <label className="form-label">
                      Confirm Password
                    </label>

                    <div className="input-group">

                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />

                      <button
                        type="button"
                        className="btn password-toggle"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >

                        <i className={`bi ${
                          showConfirmPassword ? 'bi-eye-slash' : 'bi-eye'
                        }`}></i>

                      </button>

                    </div>

                  </div>

                  <div className="password-hint mb-3">

                    Password must contain:

                    <ul>
                      <li>At least 8 characters</li>
                      <li>One uppercase and one lowercase letter</li>
                      <li>One number and one special character</li>
                    </ul>

                  </div>

                  <button
                    type="submit"
                    className="btn forget-btn w-100"
                    disabled={loading}
                  >

                    {loading ? 'Updating Password...' : 'Reset Password'}

                  </button>

                </form>

              )}

              {/* STEP 4 */}

              {step === 4 && (

                <div className="text-center">

                  <Link to="/login" className="btn forget-btn w-100">
                    Go to Login
                    <i className="bi bi-arrow-right ms-2"></i>
                  </Link>

                </div>

              )}

              {step !== 4 && (

                <div className="text-center mt-4">

                  <Link to="/login" className="back-login">
                    <i className="bi bi-arrow-left me-2"></i>
                    Back to Login
                  </Link>

                </div>

              )}

              <div className="forget-security text-center mt-4">

                <i className="bi bi-shield-check me-1"></i>
                Secure Account Recovery

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>

  )
}

export default ForgetPassword
