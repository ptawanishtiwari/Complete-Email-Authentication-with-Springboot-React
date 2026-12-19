
import React, { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

function Header() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem('token')
  )

  const navigate = useNavigate()

  useEffect(() => {
    const updateAuth = () => {
      setIsLoggedIn(!!localStorage.getItem('token'))
    }

    window.addEventListener('authChanged', updateAuth)

    return () => {
      window.removeEventListener('authChanged', updateAuth)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('email')

    setIsLoggedIn(false)
    window.dispatchEvent(new Event('authChanged'))

    navigate('/login')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm sticky-top">
      <div className="container py-2">

        {/* Website Logo */}
        <Link to="/" className="navbar-brand fw-bold fs-3">
          <i className="bi bi-shield-lock-fill text-primary me-2"></i>
          <span className="text-dark">Auth</span>
          <span className="text-primary">Secure</span>
        </Link>

        {/* Mobile Toggle */}
        <button
          className="navbar-toggler border-0 shadow-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Navigation Links */}
        <div className="collapse navbar-collapse" id="navbarContent">

          <div className="navbar-nav mx-auto gap-lg-4 mt-3 mt-lg-0">

            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `nav-link fw-semibold ${isActive ? 'active text-primary' : 'text-secondary'}`
              }
            >
              Home
            </NavLink>

            {isLoggedIn && (
              <a href="/#features" className="nav-link fw-semibold text-secondary">
                Features
              </a>
            )}

          </div>

          {/* Authentication Buttons */}
          <div className="d-flex flex-column flex-lg-row gap-2 mt-3 mt-lg-0">

            {!isLoggedIn ? (
              <>
                <Link
                  to="/login"
                  className="btn btn-outline-primary px-4 rounded-pill fw-semibold"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="btn btn-primary px-4 rounded-pill fw-semibold"
                >
                  Get Started
                  <i className="bi bi-arrow-right ms-2"></i>
                </Link>
              </>
            ) : (
              <button
                onClick={handleLogout}
                className="btn btn-outline-danger px-4 rounded-pill fw-semibold"
              >
                <i className="bi bi-box-arrow-right me-2"></i>
                Logout
              </button>
            )}

          </div>

        </div>
      </div>
    </nav>
  )
}

export default Header
