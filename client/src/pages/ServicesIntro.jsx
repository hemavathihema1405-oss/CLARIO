import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, ClipboardList, BadgeCheck, LineChart, ArrowLeft } from "lucide-react";
import PublicHeader from "../components/PublicHeader";
import { services as servicesApi } from "../api/client";
import "../styles/PublicServices.css";

const STEPS = [
  { icon: Compass, title: "Explore", text: "Browse our services and read what each one includes." },
  { icon: ClipboardList, title: "Request", text: "Log in, tell us about your project, budget and timeline." },
  { icon: BadgeCheck, title: "Approval", text: "Our team reviews your request and assigns a specialist." },
  { icon: LineChart, title: "Track", text: "Follow progress from your dashboard until it is complete." },
];

// Public page: anyone can open it, no login needed
function ServicesIntro() {
  const [services, setServices] = useState([]);

  useEffect(() => {
    servicesApi.list().then(setServices).catch(() => setServices([]));
  }, []);

  const categories = [...new Set(services.map((service) => service.category))];

  return (
    <div className="pub-page">
      <PublicHeader />
      <Link to="/" className="pub-home-link">
  <ArrowLeft size={18} />
  <span>Back to Home</span>
</Link>

      <section className="pub-hero">
        <span className="pub-eyebrow">OUR SERVICES</span>
        <h1>Professional services, handled from start to finish</h1>
        <p>
          From websites and mobile apps to security and cloud, Clario brings every
          service together in one place. Choose a service, send your request and
          follow its progress online.
        </p>
        <div className="pub-hero-actions">
          <Link to="/explore-services" className="pub-btn pub-btn-solid pub-btn-lg">
            Explore Services <ArrowRight size={18} />
          </Link>
          <Link to="/register" className="pub-btn pub-btn-outline pub-btn-lg">
            Create Account
          </Link>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="pub-section">
          <h2>What we cover</h2>
          <div className="pub-chips">
            {categories.map((category) => (
              <span key={category} className="pub-chip">
                {category}
              </span>
            ))}
          </div>
          <p className="pub-muted">
            {services.length} services available right now.
          </p>
        </section>
      )}

      <section className="pub-section">
        <h2>How it works</h2>
        <div className="pub-steps">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <div className="pub-step" key={title}>
              <span className="pub-step-number">{index + 1}</span>
              <Icon size={26} />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="pub-footer">© 2026 Clario. All rights reserved.</footer>
    </div>
  );
}

export default ServicesIntro;
