import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock, IndianRupee, Target } from "lucide-react";
import PublicHeader from "../components/PublicHeader";
import { ServiceIcon, requestPath } from "../utils/serviceIcons";
import { services as servicesApi, getToken } from "../api/client";
import "../styles/PublicServices.css";

// One service in detail. Public, no login needed.
function ServiceDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | missing | error

  useEffect(() => {
    let cancelled = false;
    setState("loading");

    servicesApi
      .bySlug(slug)
      .then((data) => {
        if (cancelled) return;
        setService(data);
        setState("ready");
      })
      .catch((err) => {
        if (!cancelled) setState(err.status === 404 || err.status === 400 ? "missing" : "error");
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  let isAdmin = false;
  try {
    isAdmin = getToken() && JSON.parse(localStorage.getItem("clarioCurrentUser"))?.role === "admin";
  } catch {
    isAdmin = false;
  }

  return (
    <div className="pub-page">
      <PublicHeader />
      <Link to="/" className="pub-home-link">
      <ArrowLeft size={18} />
      <span>Back to Home</span>
    </Link>

      <main className="pub-section pub-detail-wrap">
        <Link to="/explore-services" className="pub-back">
          <ArrowLeft size={17} /> All services
        </Link>

        {state === "loading" && <p className="pub-muted">Loading...</p>}

        {state === "error" && (
          <p className="pub-alert">We could not load this service. Please try again shortly.</p>
        )}

        {state === "missing" && (
          <div className="pub-empty">
            <h3>This service is not available</h3>
            <p>It may have been removed or is not open for requests right now.</p>
            <Link to="/explore-services" className="pub-btn pub-btn-solid">
              Explore services
            </Link>
          </div>
        )}

        {state === "ready" && service && (
          <article className="pub-detail">
            <div className="pub-detail-head">
              <span className="pub-card-icon pub-card-icon-lg">
                <ServiceIcon name={service.icon} size={32} />
              </span>
              <div>
                <span className="pub-tag">{service.category}</span>
                <h1>{service.name}</h1>
              </div>
            </div>

            {service.objective && (
              <div className="pub-objective">
                <Target size={20} />
                <p>{service.objective}</p>
              </div>
            )}

            <h2>About this service</h2>
            <p className="pub-detail-text">{service.description}</p>

            <div className="pub-facts">
              <div>
                <IndianRupee size={20} />
                <span>Starting price</span>
                <strong>₹{Number(service.price).toLocaleString("en-IN")}</strong>
              </div>
              {service.duration && (
                <div>
                  <Clock size={20} />
                  <span>Typical duration</span>
                  <strong>{service.duration}</strong>
                </div>
              )}
            </div>

            {isAdmin ? (
              <p className="pub-muted">Admin accounts manage services but do not request them.</p>
            ) : (
              <button
                type="button"
                className="pub-btn pub-btn-solid pub-btn-lg"
                onClick={() => navigate(requestPath(service))}
              >
                Request This Service <ArrowRight size={18} />
              </button>
            )}
            {!isAdmin && !getToken() && (
              <p className="pub-muted">You will be asked to log in or register first.</p>
            )}
          </article>
        )}
      </main>

      <footer className="pub-footer">© 2026 Clario. All rights reserved.</footer>
    </div>
  );
}

export default ServiceDetails;
