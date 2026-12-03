import React, { useState } from "react";
import { Link } from "react-router-dom";

import {
  Headset,
  FileText,
  ShieldCheck,
  Clock,
  ArrowRight,
  CheckCircle,
  MessageSquare,
  BarChart3,
  Zap,
  Star,
  Menu,
  X,
  Users,
  Bell,
  TrendingUp,
  Smartphone,
  Settings,
  Search,
  Send,
  CircleCheck,
  ChevronRight,
} from "lucide-react";

import "../styles/Home.css";

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const services = [
    {
      icon: <Headset size={25} />,
      color: "blue",
      title: "Customer Support",
      description:
        "Get assistance and solutions for your questions through our centralized support system.",
    },
    {
      icon: <FileText size={25} />,
      color: "purple",
      title: "Service Requests",
      description:
        "Submit service requests, monitor progress and manage all your requirements.",
    },
    {
      icon: <ShieldCheck size={25} />,
      color: "green",
      title: "Complaint Management",
      description:
        "Register complaints and follow their progress until they are successfully resolved.",
    },
    {
      icon: <Clock size={25} />,
      color: "orange",
      title: "Request Tracking",
      description:
        "Stay informed about your service requests with clear status updates.",
    },
    {
      icon: <MessageSquare size={25} />,
      color: "pink",
      title: "Customer Feedback",
      description:
        "Share your experience through ratings and feedback to improve service quality.",
    },
    {
      icon: <BarChart3 size={25} />,
      color: "cyan",
      title: "Analytics & Reports",
      description:
        "Monitor service performance and understand important business insights.",
    },
  ];

  const features = [
    "Easy service request submission",
    "Real-time request status tracking",
    "Centralized customer support",
    "Complaint management",
    "Customer feedback and ratings",
    "Service history management",
  ];

  const steps = [
    {
      number: "01",
      icon: <Users size={26} />,
      title: "Create an Account",
      description:
        "Register your account and access your personal customer dashboard.",
    },
    {
      number: "02",
      icon: <FileText size={26} />,
      title: "Submit a Request",
      description:
        "Choose a service and submit your requirements through the portal.",
    },
    {
      number: "03",
      icon: <TrendingUp size={26} />,
      title: "Track Progress",
      description:
        "Monitor your request status and receive updates from administrators.",
    },
    {
      number: "04",
      icon: <Star size={26} />,
      title: "Share Feedback",
      description:
        "Review completed services and share your experience with us.",
    },
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Business Customer",
      rating: 5,
      text: "Clario makes it incredibly easy to submit service requests and track their progress. Everything is organized in one place.",
      initials: "SJ",
    },
    {
      name: "Michael Thomas",
      role: "Regular Customer",
      rating: 5,
      text: "The dashboard is simple to use. I can check my requests, raise complaints and get updates without any confusion.",
      initials: "MT",
    },
    {
      name: "Emily Davis",
      role: "Service Client",
      rating: 5,
      text: "A convenient platform with a clean design. Managing customer service requirements has become much easier.",
      initials: "ED",
    },
  ];

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="clario-home">

      {/* NAVBAR */}

      <header className="clario-navbar">

        <div className="clario-nav-container">

          <Link to="/" className="clario-logo" onClick={closeMenu}>
            <div className="clario-logo-icon">
              <Zap size={23} fill="currentColor" />
            </div>
            <span>Clario<span className="logo-dot">.</span></span>
          </Link>

          <nav className={`clario-nav-links ${menuOpen ? "show" : ""}`}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#services" onClick={closeMenu}>Services</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#how-it-works" onClick={closeMenu}>How It Works</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
          </nav>

          <div className="clario-nav-actions">
            <Link to="/login" className="clario-login-btn">
              Login
            </Link>

            <Link to="/register" className="clario-register-btn">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>

          <button
            className="clario-menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>

        </div>

      </header>


      {/* HERO SECTION */}

      <section className="clario-hero" id="home">

        <div className="clario-hero-bg-circle circle-one"></div>
        <div className="clario-hero-bg-circle circle-two"></div>

        <div className="clario-hero-container">

          <div className="clario-hero-content">

          

            <h1>
              Better Service.
              <br />
              Stronger
              <br />
              <span>Client Relationships.</span>
            </h1>

            <p>
              Simplify the way you manage customer service.
              Submit requests, track progress, manage complaints
              and stay connected with Clario.
            </p>

            <div className="clario-hero-buttons">

              <Link to="/register" className="clario-primary-btn">
                Get Started <ArrowRight size={18} />
              </Link>

              <a href="#services" className="clario-secondary-btn">
                Explore Services
              </a>

            </div>

            <div className="clario-hero-trust">

              <div className="trust-check">
                <CheckCircle size={17} />
                Easy to Use
              </div>

              <div className="trust-check">
                <ShieldCheck size={17} />
                Organized Management
              </div>

            </div>

          </div>


          {/* DASHBOARD PREVIEW */}

          <div className="clario-hero-visual">

            <div className="clario-dashboard-preview">

              <div className="mockup-topbar">

                <div className="mockup-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="mockup-title">
                  CLARIO DASHBOARD
                </div>

                <div className="mockup-user">
                  <Users size={16} />
                </div>

              </div>


              <div className="mockup-body">

                <div className="mockup-heading">

                  <div>
                    <span>OVERVIEW</span>
                    <h3>Dashboard</h3>
                    <p>Welcome back! Here's your service overview.</p>
                  </div>

                  <div className="mockup-bell">
                    <Bell size={18} />
                    <i></i>
                  </div>

                </div>


                <div className="mockup-stat-grid">

                  <div className="mockup-stat">
                    <div className="mockup-stat-icon purple">
                      <FileText size={19} />
                    </div>
                    <span>Total Requests</span>
                    <h2>128</h2>
                    <small>All service requests</small>
                  </div>

                  <div className="mockup-stat">
                    <div className="mockup-stat-icon orange">
                      <Clock size={19} />
                    </div>
                    <span>Pending</span>
                    <h2>24</h2>
                    <small>Awaiting response</small>
                  </div>

                  <div className="mockup-stat">
                    <div className="mockup-stat-icon green">
                      <CheckCircle size={19} />
                    </div>
                    <span>Completed</span>
                    <h2>104</h2>
                    <small>Successfully resolved</small>
                  </div>

                  <div className="mockup-stat">
                    <div className="mockup-stat-icon blue">
                      <MessageSquare size={19} />
                    </div>
                    <span>Feedback</span>
                    <h2>4.9</h2>
                    <small>Average rating</small>
                  </div>

                </div>


                <div className="mockup-activity">

                  <div className="mockup-activity-heading">
                    <h4>Recent Activities</h4>
                    <span>View all</span>
                  </div>

                  <div className="mockup-activity-item">

                    <div className="activity-icon purple">
                      <FileText size={16} />
                    </div>

                    <div>
                      <strong>New service request</strong>
                      <p>Request #CLR1024 submitted</p>
                    </div>

                    <span className="mockup-status pending">
                      Pending
                    </span>

                  </div>


                  <div className="mockup-activity-item">

                    <div className="activity-icon green">
                      <CheckCircle size={16} />
                    </div>

                    <div>
                      <strong>Request completed</strong>
                      <p>Request #CLR1021 resolved</p>
                    </div>

                    <span className="mockup-status completed">
                      Completed
                    </span>

                  </div>

                </div>

              </div>

            </div>


      

          </div>

        </div>

      </section>


      {/* STATS */}

      <section className="clario-stats">

        <div className="clario-stats-container">

          <div className="clario-stat-item">
            <h2>24/7</h2>
            <p>Portal Accessibility</p>
          </div>

          <div className="clario-stat-item">
            <h2>6+</h2>
            <p>Service Features</p>
          </div>

          <div className="clario-stat-item">
            <h2>100%</h2>
            <p>Organized Platform</p>
          </div>

          <div className="clario-stat-item">
            <h2>1</h2>
            <p>Unified Portal</p>
          </div>

        </div>

      </section>


      {/* SERVICES */}

      <section className="clario-services section-space" id="services">

        <div className="clario-section-heading">

          <span className="clario-section-label">
            WHAT WE OFFER
          </span>

          <h2>
            Everything You Need,
            <br />
            <span>All in One Place.</span>
          </h2>

          <p>
            Manage every aspect of your customer service experience
            through one simple and powerful platform.
          </p>

        </div>


        <div className="clario-services-grid">

          {services.map((service, index) => (

            <div className="clario-service-card" key={index}>

              <div className={`clario-service-icon ${service.color}`}>
                {service.icon}
              </div>

              <h3>{service.title}</h3>

              <p>{service.description}</p>

              <Link to="/services" className="clario-service-link">
                Explore Service <ArrowRight size={16} />
              </Link>

            </div>

          ))}

        </div>

      </section>


      {/* ABOUT */}

      <section className="clario-about section-space" id="about">

        <div className="clario-about-container">

          <div className="clario-about-visual">

            <div className="about-decoration-circle"></div>

            <div className="clario-about-card">

              <div className="about-card-top">
                <div className="about-main-icon">
                  <Users size={30} />
                </div>

                <span>ABOUT CLARIO</span>
              </div>

              <h3>
                Connecting
                <br />
                Customers & Services.
              </h3>

              <p>
                A centralized platform for better communication,
                organized requests and improved customer experiences.
              </p>

              <div className="about-card-line"></div>

              <div className="about-card-benefit">
                <CircleCheck size={18} />
                <span>Simple request management</span>
              </div>

              <div className="about-card-benefit">
                <CircleCheck size={18} />
                <span>Better communication</span>
              </div>

              <div className="about-card-benefit">
                <CircleCheck size={18} />
                <span>Improved service experience</span>
              </div>

            </div>

          </div>


          <div className="clario-about-content">

            <span className="clario-section-label">
              ABOUT OUR PLATFORM
            </span>

            <h2>
              Making Client Service
              <span> Simple and Efficient.</span>
            </h2>

            <p>
              Clario is a Client Service Management Portal designed
              to improve the way customers and administrators interact.
            </p>

            <p>
              Customers can submit service requests, register complaints,
              track their progress and provide feedback. Administrators
              can manage requests, monitor performance and maintain
              customer relationships through a centralized dashboard.
            </p>

            <div className="clario-about-features">

              {features.map((feature, index) => (

                <div className="clario-about-feature" key={index}>
                  <CheckCircle size={18} />
                  <span>{feature}</span>
                </div>

              ))}

            </div>

            <Link to="/register" className="clario-primary-btn">
              Join Clario <ArrowRight size={18} />
            </Link>

          </div>

        </div>

      </section>


      {/* WHY CHOOSE CLARIO */}

      <section className="clario-why section-space">

        <div className="clario-section-heading">

          <span className="clario-section-label">
            WHY CHOOSE US
          </span>

          <h2>
            A Smarter Way to
            <span> Manage Services.</span>
          </h2>

          <p>
            Clario brings customers and administrators together
            with simple tools and organized workflows.
          </p>

        </div>


        <div className="clario-why-grid">

          <div className="clario-why-card">
            <div className="why-icon purple">
              <Smartphone size={25} />
            </div>
            <h3>Easy to Access</h3>
            <p>
              Access your service information through a simple,
              user-friendly web portal.
            </p>
          </div>

          <div className="clario-why-card">
            <div className="why-icon blue">
              <Settings size={25} />
            </div>
            <h3>Easy Management</h3>
            <p>
              Organize requests, complaints and customer details
              in one centralized platform.
            </p>
          </div>

          <div className="clario-why-card">
            <div className="why-icon green">
              <Bell size={25} />
            </div>
            <h3>Service Updates</h3>
            <p>
              Keep track of service progress through customer
              notifications and status updates.
            </p>
          </div>

        </div>

      </section>


      {/* HOW IT WORKS */}

      <section className="clario-how section-space" id="how-it-works">

        <div className="clario-section-heading">

          <span className="clario-section-label">
            SIMPLE PROCESS
          </span>

          <h2>
            How <span>Clario Works.</span>
          </h2>

          <p>
            Getting started is simple. Follow four easy steps
            to manage your service requirements.
          </p>

        </div>


        <div className="clario-steps-grid">

          {steps.map((step, index) => (

            <div className="clario-step-card" key={index}>

              <div className="clario-step-number">
                {step.number}
              </div>

              <div className="clario-step-icon">
                {step.icon}
              </div>

              <h3>{step.title}</h3>

              <p>{step.description}</p>

              {index !== steps.length - 1 && (
                <div className="clario-step-arrow">
                  <ChevronRight size={22} />
                </div>
              )}

            </div>

          ))}

        </div>

      </section>


      {/* TESTIMONIALS */}

      <section className="clario-testimonials section-space">

        <div className="clario-section-heading">

          <span className="clario-section-label">
            CUSTOMER EXPERIENCES
          </span>

          <h2>
            What Customers
            <span> Say About Us.</span>
          </h2>

          <p>
            A simple platform designed to make customer service
            management more convenient.
          </p>

        </div>


        <div className="clario-testimonial-grid">

          {testimonials.map((testimonial, index) => (

            <div className="clario-testimonial-card" key={index}>

              <div className="testimonial-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={17}
                    fill="currentColor"
                  />
                ))}
              </div>

              <p className="testimonial-text">
                "{testimonial.text}"
              </p>

              <div className="testimonial-user">

                <div className="testimonial-avatar">
                  {testimonial.initials}
                </div>

                <div>
                  <strong>{testimonial.name}</strong>
                  <span>{testimonial.role}</span>
                </div>

              </div>

            </div>

          ))}

        </div>

      </section>


      {/* CTA */}

      <section className="clario-cta" id="contact">

        <div className="clario-cta-container">

          <div className="cta-decoration"></div>

          <div className="clario-cta-content">

            <span>GET STARTED WITH CLARIO</span>

            <h2>
              Ready to Make Customer Service Better?
            </h2>

            <p>
              Join Clario and experience a smarter way to
              manage your service requests and customer interactions.
            </p>

            <Link to="/register" className="clario-cta-btn">
              Create Your Account <ArrowRight size={18} />
            </Link>

          </div>

        </div>

      </section>


      {/* FOOTER */}

      <footer className="clario-footer">

        <div className="clario-footer-container">

          <div className="clario-footer-brand">

            <Link to="/" className="clario-logo footer-clario-logo">
              <div className="clario-logo-icon">
                <Zap size={23} fill="currentColor" />
              </div>
              <span>Clario<span className="logo-dot">.</span></span>
            </Link>

            <p>
              Simplifying client service management through
              smart, organized and reliable digital solutions.
            </p>

          </div>


          <div className="clario-footer-links">

            <h4>Quick Links</h4>

            <a href="#home">Home</a>
            <a href="#services">Services</a>
            <a href="#about">About Us</a>
            <a href="#how-it-works">How It Works</a>

          </div>


          <div className="clario-footer-links">

            <h4>Account</h4>

            <Link to="/login">Customer Login</Link>
            <Link to="/register">Register</Link>

          </div>


          <div className="clario-footer-links">

            <h4>Our Platform</h4>

            <span>Service Management</span>
            <span>Customer Support</span>
            <span>Request Tracking</span>
            <span>Feedback System</span>

          </div>

        </div>


        <div className="clario-footer-bottom">

          <p>© 2026 Clario. All rights reserved.</p>

          <p>Client Service Management Portal</p>

        </div>

      </footer>

    </div>
  );
}

export default Home;