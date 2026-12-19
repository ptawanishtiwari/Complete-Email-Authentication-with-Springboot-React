
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Login.css'

function Login() {

  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  // Handle Input Changes
  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })

  }

  // Handle Login
  const handleSubmit = async (e) => {

    e.preventDefault()

    setLoading(true)
    setMessage('')
    setMessageType('')

    try {

      const response = await fetch(
        'http://localhost:8080/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email.trim(),
            password: formData.password
          })
        }
      )

      // Safe JSON Response
      const responseText = await response.text()

      let data = {}

      try {
        data = responseText ? JSON.parse(responseText) : {}
      } catch {
        data = {}
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Invalid email or password!'
        )
      }

      // Check JWT Token
      if (!data.token) {
        throw new Error('Login successful but JWT token was not received.')
      }

      // Save JWT Token
      localStorage.setItem('token', data.token)

      // Save Logged-in Email
      localStorage.setItem('email', data.email || formData.email.trim())

      // Update Header Authentication Status
      window.dispatchEvent(new Event('authChanged'))

      // Success Message
      setMessage('Login successful! Redirecting to your profile...')
      setMessageType('success')

      // Redirect to Profile Page
      setTimeout(() => {
        navigate('/profile', { replace: true })
      }, 700)

    } catch (error) {

      setMessage(
        error.message || 'Unable to connect to server!'
      )

      setMessageType('error')

    } finally {

      setLoading(false)

    }

  }

  return (

    <div className="login-page">

      <div className="container">

        <div className="row justify-content-center">

          <div className="col-md-6 col-lg-5">

            <div className="login-card">

              {/* Login Icon */}
              <div className="login-icon">
                <i className="bi bi-shield-lock-fill"></i>
              </div>

              <h2 className="text-center mt-3">
                Welcome Back!
              </h2>

              <p className="login-subtitle text-center">
                Login to continue to your account
              </p>

              {/* Success / Error Message */}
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
                </div>

              )}

              <form onSubmit={handleSubmit}>

                {/* Email */}
                <div className="mb-3">

                  <label className="form-label">
                    Email Address
                  </label>

                  <div className="input-group">

                    <span className="input-group-text">
                      <i className="bi bi-envelope"></i>
                    </span>

                    <input
                      type="email"
                      name="email"
                      className="form-control"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                    />

                  </div>

                </div>

                {/* Password */}
                <div className="mb-3">

                  <label className="form-label">
                    Password
                  </label>

                  <div className="input-group">

                    <span className="input-group-text">
                      <i className="bi bi-lock"></i>
                    </span>

                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      className="form-control"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      className="btn password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <i
                        className={`bi ${
                          showPassword
                            ? 'bi-eye-slash'
                            : 'bi-eye'
                        }`}
                      ></i>
                    </button>

                  </div>

                </div>

                {/* Forgot Password */}
                <div className="text-end mb-4">

                  <Link to="/forget" className="forgot-link">
                    Forgot Password?
                  </Link>

                </div>

                {/* Login Button */}
                <button
                  type="submit"
                  className="btn login-btn w-100"
                  disabled={loading}
                >

                  {loading ? (

                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      ></span>

                      Logging in...
                    </>

                  ) : (

                    <>
                      Login
                      <i className="bi bi-arrow-right ms-2"></i>
                    </>

                  )}

                </button>

              </form>

              {/* Divider */}
              <div className="login-divider">
                <span>OR</span>
              </div>

              {/* Register Link */}
              <p className="text-center mb-0">

                Don't have an account?

                <Link
                  to="/register"
                  className="register-link ms-1"
                >
                  Create Account
                </Link>

              </p>

              {/* Security Message */}
              <div className="login-security text-center mt-4">

                <i className="bi bi-shield-check me-1"></i>

                Your account is protected with secure authentication.

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>

  )

}

export default Login
