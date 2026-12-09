import { Routes, Route } from "react-router-dom";
import { useState } from "react";
import Register from "./pages/public/Register";
import Login from "./pages/public/Login";
import ForgotPassword from "./pages/public/ForgotPassword";
import StudentPageLayout from "./pages/student/StudentPageLayout";
import Dashboard from "./pages/student/Dashboard";
import Messages from "./pages/student/Messages.jsx";
import Profile from "./pages/student/Profile.jsx";
import UserProfile from "./pages/student/UserProfile";
import Wallet from "./pages/student/wallet/Wallet";
import FundWallet from "./pages/student/wallet/FundWallet";
import SendMoney from "./pages/student/wallet/SendMoney";
import WithdrawFunds from "./pages/student/wallet/WithdrawFunds";
import BankAccounts from "./pages/student/wallet/BankAccounts";
import TransactionHistory from "./pages/student/transactions/TransactionHistory";
import MyOrders from "./pages/student/orders/MyOrders";
import Notifications from "./pages/student/notifications/Notifications";
import Services from "./pages/student/services/Services";
import ServiceCategory from "./pages/student/services/ServiceCategory";
import RequireStudentAuth from "./components/RequireStudentAuth";
import RequireVendorAuth from "./components/RequireVendorAuth";
import VendorDashboard from "./pages/vendor/VendorDashboard";

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  GraduationCap,
  Menu,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";

import "./App.css";

const services = [
  {
    icon: Utensils,
    title: "Food & meals",
    description:
      "Discover meals around campus, explore menus, and order directly from student vendors.",
    tag: "Food",
  },
  {
    icon: ShoppingBag,
    title: "Campus marketplace",
    description:
      "Buy and sell books, clothes, gadgets, and everyday hostel essentials.",
    tag: "Marketplace",
  },
  {
    icon: BookOpen,
    title: "Laundry services",
    description:
      "Find laundry providers, compare services, and arrange a convenient collection.",
    tag: "Services",
  },
  {
    icon: MessageCircle,
    title: "Campus community",
    description:
      "Share updates, ask questions, find help, and connect with other students.",
    tag: "Community",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your account",
    description:
      "Sign up with your details and create your personal Kampusly account.",
  },
  {
    number: "02",
    title: "Explore campus life",
    description:
      "Discover student posts, food, services, marketplace listings, and opportunities.",
  },
  {
    number: "03",
    title: "Connect and get things done",
    description:
      "Message sellers, find services, and handle your campus needs in one place.",
  },
];

function Brand({ light = false }) {
  return (
    <a
      href="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="Kampusly homepage"
    >
      <span className="brand-mark">
        <GraduationCap size={23} strokeWidth={2.4} />
      </span>

      <span className="brand-name">
        kampusly<span>.</span>
      </span>
    </a>
  );
}

function Home() {
const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

const closeMobileMenu = () => {
setIsMobileMenuOpen(false);
};

return ( <main>
{/* Navigation */} <header className="site-header"> <div className="container header-inner"> <Brand />

      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#services">Explore</a>
        <a href="#how-it-works">How it works</a>
        <a href="#community">Community</a>
      </nav>

      <div className="header-actions">
        <a href="/login" className="login-link">
          Log in
        </a>

        <a href="/register" className="button button-primary header-cta">
          Get started <ArrowUpRight size={17} />
        </a>
      </div>

      <button
        type="button"
        className="mobile-menu-button"
        aria-label={isMobileMenuOpen ? "Close mobile menu" : "Open mobile menu"}
        aria-expanded={isMobileMenuOpen}
        aria-controls="kampusly-mobile-nav"
        onClick={() => setIsMobileMenuOpen((open) => !open)}
      >
        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>
    </div>

    <nav
      id="kampusly-mobile-nav"
      className={`mobile-nav ${isMobileMenuOpen ? "mobile-nav-open" : ""}`}
      aria-label="Mobile navigation"
      aria-hidden={!isMobileMenuOpen}
    >
      <a href="#services" onClick={closeMobileMenu}>
        Explore
      </a>

      <a href="#how-it-works" onClick={closeMobileMenu}>
        How it works
      </a>

      <a href="#community" onClick={closeMobileMenu}>
        Community
      </a>

      <a href="/login" onClick={closeMobileMenu}>
        Log in
      </a>

      <a href="/register" onClick={closeMobileMenu}>
        Get started
      </a>
    </nav>
  </header>



      {/* Hero */}
      <section className="hero-section" id="home">
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              YOUR CAMPUS. YOUR COMMUNITY.
            </div>

            <h1>
              Campus life,
              <br />
              <span>simplified.</span>
            </h1>

            <p className="hero-description">
              From finding your next meal to discovering useful services and
              connecting with students, everything you need for campus life
              belongs in one place.
            </p>

            <div className="hero-actions">
              <a href="/register" className="button button-primary">
                Get started for free <ArrowRight size={18} />
              </a>

              <a href="#services" className="button button-secondary">
                Explore Kampusly
              </a>
            </div>

            <div className="hero-trust">
              <div className="trust-icon">
                <ShieldCheck size={19} />
              </div>

              <p>
                Built around students.
                <br />
                Designed for campus life.
              </p>
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="hero-visual">
            <div className="visual-glow" />

            <div className="dashboard-preview">
              <div className="preview-topbar">
                <Brand />

                <div className="preview-avatar">S</div>
              </div>

              <div className="preview-welcome">
                <div>
                  <p className="preview-overline">YOUR CAMPUS SPACE</p>
                  <h3>What's happening?</h3>
                </div>

                <span className="preview-sparkle">
                  <Sparkles size={20} />
                </span>
              </div>

              <div className="preview-search">
                <span>Discover something around you...</span>
                <ArrowRight size={17} />
              </div>

              <div className="preview-categories">
                <div className="preview-category active">
                  <span className="category-icon food-icon">
                    <Utensils size={18} />
                  </span>
                  <span>Food</span>
                </div>

                <div className="preview-category">
                  <span className="category-icon market-icon">
                    <ShoppingBag size={18} />
                  </span>
                  <span>Market</span>
                </div>

                <div className="preview-category">
                  <span className="category-icon service-icon">
                    <BookOpen size={18} />
                  </span>
                  <span>Services</span>
                </div>
              </div>

              <div className="preview-section-heading">
                <h4>Campus highlights</h4>
                <span>Explore all</span>
              </div>

              <div className="preview-card">
                <div className="preview-card-image meal-image">
                  <Utensils size={28} />
                </div>

                <div className="preview-card-content">
                  <span className="preview-label">FOOD & MEALS</span>
                  <h4>Your next favourite meal</h4>
                  <p>Discover meals available around campus.</p>
                </div>

                <ArrowUpRight size={18} className="preview-card-arrow" />
              </div>

              <div className="preview-card">
                <div className="preview-card-image community-image">
                  <MessageCircle size={28} />
                </div>

                <div className="preview-card-content">
                  <span className="preview-label">COMMUNITY</span>
                  <h4>Connect with students</h4>
                  <p>Find conversations and helpful updates.</p>
                </div>

                <ArrowUpRight size={18} className="preview-card-arrow" />
              </div>

              <div className="preview-bottom">
                <span>
                  <span className="online-dot" />
                  Your campus community awaits
                </span>

                <Check size={16} />
              </div>
            </div>

            <div className="floating-card floating-card-top">
              <span className="floating-icon">
                <Sparkles size={18} />
              </span>

              <span>
                <strong>One campus hub</strong>
                <small>Everything in one place</small>
              </span>
            </div>

            <div className="floating-card floating-card-bottom">
              <span className="floating-icon floating-icon-lime">
                <Check size={18} />
              </span>

              <span>
                <strong>Made for students</strong>
                <small>Simple. Useful. Connected.</small>
              </span>
            </div>
          </div>
        </div>

        <div className="hero-bottom container">
          <span>DISCOVER</span>
          <span className="hero-bottom-line" />
          <span>CONNECT</span>
          <span className="hero-bottom-line" />
          <span>GET THINGS DONE</span>
        </div>
      </section>

      {/* Introduction */}
      <section className="intro-section" id="community">
        <div className="container intro-grid">
          <div className="section-label">
            <span className="section-label-line" />
            THE CAMPUS EXPERIENCE, REIMAGINED
          </div>

          <div className="intro-content">
            <h2>
              Student life comes with a lot to figure out.
              <span> Kampusly brings it together.</span>
            </h2>

            <p>
              Finding food, getting your laundry done, buying essentials, or
              simply knowing what's happening around you shouldn't feel
              complicated. Kampusly helps students discover what they need and
              connect with the people who can help.
            </p>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="services-section section-padding" id="services">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="section-label">
                <span className="section-label-line" />
                WHAT YOU CAN DO
              </div>

              <h2>
                More campus life.
                <br />
                <span>Less hassle.</span>
              </h2>
            </div>

            <p>
              Your everyday campus needs, brought together in one simple,
              student-focused experience.
            </p>
          </div>

          <div className="services-grid">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <article className="service-card" key={service.title}>
                  <div className="service-card-top">
                    <span className="service-icon">
                      <Icon size={23} />
                    </span>

                    <span className="service-tag">{service.tag}</span>
                  </div>

                  <h3>{service.title}</h3>

                  <p>{service.description}</p>

                  <a
                    href="/register"
                    className="service-link"
                    aria-label={`Get started with ${service.title}`}
                  >
                    Explore <ArrowUpRight size={17} />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        className="steps-section section-padding"
        id="how-it-works"
      >
        <div className="container">
          <div className="section-heading steps-heading">
            <div>
              <div className="section-label">
                <span className="section-label-line" />
                GET STARTED
              </div>

              <h2>
                Campus life,
                <br />
                <span>made easier.</span>
              </h2>
            </div>

            <p>
              No complicated process. Just create an account, explore your
              options, and start connecting.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>

                <div className="step-divider" />

                <h3>{step.title}</h3>

                <p>{step.description}</p>
              </article>
            ))}
          </div>

          <div className="steps-note">
            <Clock size={18} />

            <span>
              Get started at your own pace. Your campus journey begins with
              one account.
            </span>
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-panel">
            <div className="cta-decoration cta-decoration-one" />
            <div className="cta-decoration cta-decoration-two" />

            <div className="cta-content">
              <span className="cta-eyebrow">
                <Sparkles size={16} /> YOUR CAMPUS, CONNECTED
              </span>

              <h2>
                Make campus life
                <br />
                <span>a little simpler.</span>
              </h2>

              <p>
                Discover useful services, connect with students, and bring
                your everyday campus needs into one place.
              </p>

              <a href="/register" className="button button-light">
                Join Kampusly <ArrowRight size={18} />
              </a>
            </div>

            <div className="cta-symbol" aria-hidden="true">
              <GraduationCap size={100} strokeWidth={1.1} />
              <span className="cta-symbol-dot cta-symbol-dot-one" />
              <span className="cta-symbol-dot cta-symbol-dot-two" />
              <span className="cta-symbol-dot cta-symbol-dot-three" />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand-column">
              <Brand light />

              <p>
                Campus life, simplified.
                <br />
                A better way to discover, connect, and get things done.
              </p>
            </div>

            <div className="footer-links-column">
              <h4>Explore</h4>
              <a href="#services">Campus services</a>
              <a href="#how-it-works">How it works</a>
              <a href="#community">Community</a>
            </div>

            <div className="footer-links-column">
              <h4>Your account</h4>
              <a href="/register">Create an account</a>
              <a href="/login">Log in</a>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              Â© {new Date().getFullYear()} Kampusly. All rights reserved.
            </p>

            <p>Built for campus life.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <span className="not-found-code">404</span>
        <h1>Page not found</h1>
        <p>Sorry, we couldn't find the page you're looking for.</p>
        <a href="/" className="button button-primary">
          Back to homepage <ArrowRight size={18} />
        </a>
      </div>
    </div>
  );
}

function App() {
  const protectStudentRoute = (page) => (
    <RequireStudentAuth>{page}</RequireStudentAuth>
  );

  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/register" element={<Register />} />

      <Route path="/login" element={<Login />} />

      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/vendor/dashboard" element={<RequireVendorAuth><VendorDashboard /></RequireVendorAuth>} />

      <Route path="/student/dashboard" element={protectStudentRoute(<Dashboard />)} />

      <Route path="/student/feed" element={protectStudentRoute(<Dashboard />)} />

      <Route path="/student/messages" element={protectStudentRoute(<StudentPageLayout><Messages /></StudentPageLayout>)} />

      <Route path="/student/profile" element={protectStudentRoute(<StudentPageLayout><Profile /></StudentPageLayout>)} />
      <Route path="/student/users/:userId" element={protectStudentRoute(<StudentPageLayout><UserProfile /></StudentPageLayout>)} />

      <Route path="/student/wallet" element={protectStudentRoute(<Wallet />)} />

<Route path="/student/wallet/fund" element={protectStudentRoute(<FundWallet />)} />
      
    <Route path="/student/wallet/send" element={protectStudentRoute(<StudentPageLayout><SendMoney /></StudentPageLayout>)} />

    <Route path="/student/wallet/withdraw" element={protectStudentRoute(<StudentPageLayout><WithdrawFunds /></StudentPageLayout>)} />

    <Route path="/student/wallet/bank-account" element={protectStudentRoute(<StudentPageLayout><BankAccounts /></StudentPageLayout>)} />

    <Route path="/student/transactions" element={protectStudentRoute(<StudentPageLayout><TransactionHistory /></StudentPageLayout>)} />

    <Route path="/student/orders" element={protectStudentRoute(<StudentPageLayout><MyOrders /></StudentPageLayout>)} />

    <Route path="/student/notifications" element={protectStudentRoute(<StudentPageLayout><Notifications /></StudentPageLayout>)} />

<Route path="/student/services" element={protectStudentRoute(<StudentPageLayout><Services /></StudentPageLayout>)} />

    <Route path="/student/services/:categoryId" element={protectStudentRoute(<StudentPageLayout><ServiceCategory /></StudentPageLayout>)} />

    <Route path="/student/*" element={protectStudentRoute(<NotFoundPage />)} />
    
          <Route
        path="*"
        element={<NotFoundPage />}
      />
    </Routes>
  );
}

export default App;
