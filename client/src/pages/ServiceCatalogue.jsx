import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Wrench, ArrowRight,ArrowLeft, Clock } from "lucide-react";
import PublicHeader from "../components/PublicHeader";
import { ServiceIcon, requestPath } from "../utils/serviceIcons";
import { services as servicesApi } from "../api/client";
import "../styles/PublicServices.css";

const SERVICE_IMAGES = {
  "web-development": "/images/services/web-development.jpg",
  "it-support-and-maintenance":
    "/images/services/technical-support.jpg",
  "ui-ux-design": "/images/services/ui-ux-design.jpg",
  "digital-marketing": "/images/services/digital-marketing.jpg",
  "mobile-app-development": "/images/services/mobile-app-development.jpg",
  "technical-support": "/images/services/technical-support.jpg",
  "cloud-services": "/images/services/cloud-services.jpg",
  "graphic-design": "/images/services/graphic-design.jpg",
  "seo-optimization": "/images/services/seo-optimization.jpg",

"software-development": "/images/services/software-development.jpg",

"data-analytics": "/images/services/data-analysis.jpg",

"cybersecurity-services": "/images/services/cybersecurity.jpg",
};
// "Explore Services": the service cards. Public, no login needed.
function ServiceCatalogue() {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    servicesApi
      .list()
      .then(setServices)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const activeServices = services.filter((service) => service.active);

  const filteredServices = activeServices.filter((service) =>
    `${service.name} ${service.category} ${service.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="pub-page">
      <PublicHeader />
      <Link to="/" className="pub-home-link">
  <ArrowLeft size={18} />
  <span>Back to Home</span>
</Link>

      <section className="pub-hero pub-hero-small">
        <span className="pub-eyebrow">EXPLORE SERVICES</span>
        <h1>Find the right service for your business</h1>
        <p>Open any card to read the details, or request a service straight away.</p>

        <div className="pub-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search services"
          />
        </div>
      </section>

      <main className="pub-section">
        {loading && <p className="pub-muted">Loading services...</p>}

        {failed && (
          <p className="pub-alert">We could not load the services. Please try again shortly.</p>
        )}

        <div className="pub-grid">
          {filteredServices.map((service) => (
            <article className="pub-card" key={service.id}>
            <div className="pub-card-image">
  <img
    src={SERVICE_IMAGES[service.slug]}
    alt={service.name}
    loading="lazy"
    onError={(e) => {
      e.currentTarget.style.display = "none";
    }}
  />
</div>
              <div className="pub-card-top">
                <span className="pub-card-icon">
                  <ServiceIcon name={service.icon} />
                </span>
                <span className="pub-tag">{service.category}</span>
              </div>

              <h3>{service.name}</h3>
              <p className="pub-card-text">{service.description}</p>

              <div className="pub-card-meta">
                {service.duration && (
                  <span>
                    <Clock size={15} /> {service.duration}
                  </span>
                )}
                <strong>₹{Number(service.price).toLocaleString("en-IN")}+</strong>
              </div>

              <div className="pub-card-actions">
                <Link to={`/services/${service.slug}`} className="pub-btn pub-btn-outline">
                  View Details
                </Link>
                <button
                  type="button"
                  className="pub-btn pub-btn-solid"
                  onClick={() => navigate(requestPath(service))}
                >
                  Request <ArrowRight size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>

        {!loading && !failed && filteredServices.length === 0 && (
          <div className="pub-empty">
            <Wrench size={38} />
            <h3>No services found</h3>
            <p>
              {activeServices.length === 0
                ? "There are no active services right now."
                : "Try a different search term."}
            </p>
          </div>
        )}
      </main>

      <footer className="pub-footer">© 2026 Clario. All rights reserved.</footer>
    </div>
  );
}

export default ServiceCatalogue;
