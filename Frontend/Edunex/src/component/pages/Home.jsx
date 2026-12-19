
import React, { useEffect } from 'react'

function Home() {

  // Scroll Reveal Animation
  useEffect(() => {

    const elements = document.querySelectorAll('.reveal')

    const observer = new IntersectionObserver((entries) => {

      entries.forEach((entry) => {

        if (entry.isIntersecting) {
          entry.target.classList.add('active')
        }

      })

    })

    elements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()

  }, [])


  return (

    <div>

      {/* Hero Section */}
      <section className="hero-section">

        <div className="container">

          <div className="row align-items-center min-vh-75">

            <div className="col-lg-7 reveal">

              <span className="hero-badge">
                <i className="bi bi-shield-check me-2"></i>
                Secure Authentication Platform
              </span>

              <h1 className="hero-title mt-4">

                Your Digital World,

                <span> Secured With Confidence.</span>

              </h1>


              <p className="hero-description mt-4">

                Experience a simple, secure and seamless way
                to manage your account. Your security and
                privacy are always our priority.

              </p>


              <div className="d-flex gap-3 flex-wrap mt-4">

                <a href="/register" className="btn btn-primary btn-lg px-4">

                  Get Started

                  <i className="bi bi-arrow-right ms-2"></i>

                </a>


                <a href="/login" className="btn btn-outline-dark btn-lg px-4">

                  Sign In

                </a>

              </div>


              <div className="hero-stats mt-5">

                <div>

                  <h4>24/7</h4>

                  <small>Account Access</small>

                </div>


                <div>

                  <h4>
                    <i className="bi bi-shield-lock"></i>
                  </h4>

                  <small>Secure Login</small>

                </div>


                <div>

                  <h4>
                    <i className="bi bi-lightning-charge"></i>
                  </h4>

                  <small>Fast Experience</small>

                </div>

              </div>

            </div>



            <div className="col-lg-5 mt-5 mt-lg-0 reveal">

              <div className="security-card">

                <div className="security-icon">

                  <i className="bi bi-shield-lock-fill"></i>

                </div>


                <h3>Your Security Matters</h3>


                <p>

                  A smarter way to access and manage
                  your personal account.

                </p>


                <div className="security-item">

                  <i className="bi bi-check-circle-fill"></i>

                  Protected account access

                </div>


                <div className="security-item">

                  <i className="bi bi-check-circle-fill"></i>

                  Email verification support

                </div>


                <div className="security-item">

                  <i className="bi bi-check-circle-fill"></i>

                  Password recovery

                </div>


                <div className="security-footer">

                  <i className="bi bi-lock-fill me-2"></i>

                  Your account, your control.

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>



      {/* Features Section */}
      <section className="features-section py-5">

        <div className="container">

          <div className="text-center mb-5 reveal">

            <span className="section-label">OUR FEATURES</span>

            <h2 className="section-title mt-2">

              Everything You Need

            </h2>

            <p className="text-muted">

              Simple tools to make your account experience better.

            </p>

          </div>


          <div className="row g-4">


            <div className="col-md-4 reveal">

              <div className="feature-card">

                <div className="feature-icon purple">

                  <i className="bi bi-person-plus"></i>

                </div>

                <h4>Easy Registration</h4>

                <p>

                  Create your account with a simple
                  and user-friendly registration process.

                </p>

              </div>

            </div>



            <div className="col-md-4 reveal">

              <div className="feature-card">

                <div className="feature-icon blue">

                  <i className="bi bi-shield-check"></i>

                </div>

                <h4>Secure Authentication</h4>

                <p>

                  Access your account through a
                  secure authentication experience.

                </p>

              </div>

            </div>



            <div className="col-md-4 reveal">

              <div className="feature-card">

                <div className="feature-icon orange">

                  <i className="bi bi-key"></i>

                </div>

                <h4>Password Recovery</h4>

                <p>

                  Recover access to your account
                  whenever you forget your password.

                </p>

              </div>

            </div>

          </div>

        </div>

      </section>



      {/* CTA Section */}
      <section className="cta-section">

        <div className="container text-center reveal">

          <h2>Ready to Get Started?</h2>

          <p>

            Create your account today and enjoy a
            simple authentication experience.

          </p>


          <a href="/register" className="btn btn-light btn-lg px-5 mt-3">

            Create Free Account

            <i className="bi bi-arrow-right ms-2"></i>

          </a>

        </div>

      </section>



      {/* Footer */}
      <footer className="main-footer">

        <div className="container">

          <div className="row align-items-center">

            <div className="col-md-6">

              <h4 className="fw-bold">

                <i className="bi bi-shield-lock-fill me-2"></i>

                AuthSecure

              </h4>


              <p className="text-secondary mb-0">

                Simple. Secure. Reliable.

              </p>

            </div>


            <div className="col-md-6 text-md-end mt-3 mt-md-0">

              <p className="mb-0 text-secondary">

                © {new Date().getFullYear()} AuthSecure.

                All rights reserved.

              </p>

            </div>

          </div>

        </div>

      </footer>

    </div>

  )

}

export default Home
