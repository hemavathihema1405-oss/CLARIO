import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Wrench,
  CheckCircle,
  XCircle,
} from "lucide-react";
import "../styles/ServiceManagement.css";
import { services as servicesApi } from "../api/client";


// value saved on the service -> name shown in the list (the pages draw the matching icon)
const ICON_OPTIONS = [
  ["globe", "Globe (web)"],
  ["palette", "Palette (design)"],
  ["smartphone", "Phone (mobile apps)"],
  ["megaphone", "Megaphone (marketing)"],
  ["search", "Magnifier (SEO)"],
  ["code", "Code (software)"],
  ["wrench", "Wrench (support)"],
  ["chart", "Chart (analytics)"],
  ["shield", "Shield (security)"],
  ["cloud", "Cloud"],
];

const EMPTY_FORM = {
  name: "",
  description: "",
  category: "",
  price: "",
  objective: "",
  duration: "",
  icon: "wrench",
  active: true,
};

function ServiceManagement() {
  const [services, setServices] = useState([]);

const loadServices = async () => {
  try {
    setServices(await servicesApi.list());
  } catch (err) {
    alert(err.message);
  }
};

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

 useEffect(() => {
  loadServices();
}, []);

  const filteredServices = services.filter((service) =>
    `${service.name} ${service.category} ${service.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (service) => {
    setEditingId(service.id);
    setForm({
      name: service.name,
      description: service.description,
      category: service.category,
      price: String(service.price),
      objective: service.objective || "",
      duration: service.duration || "",
      icon: service.icon || "wrench",
      active: service.active !== false,
    });
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };
const handleSubmit = async (e) => {
  e.preventDefault();

  if (
    !form.name.trim() ||
    !form.description.trim() ||
    !form.category.trim() ||
    !form.price.trim()
  ) {
    alert("Please fill in all fields.");
    return;
  }

  if (form.objective.length > 300) {
    alert("The objective must be 300 characters or fewer.");
    return;
  }

  if (form.duration.length > 40) {
    alert("The duration must be 40 characters or fewer.");
    return;
  }

  if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
    alert("Please enter a valid price.");
    return;
  }

  const data = {
    name: form.name.trim(),
    description: form.description.trim(),
    category: form.category.trim(),
    price: Number(form.price),
    objective: form.objective.trim(),
    duration: form.duration.trim(),
    icon: form.icon,
    active: form.active,
  };

  try {
    if (editingId !== null) {
      await servicesApi.update(editingId, data);
      alert("Service updated successfully!");
    } else {
      await servicesApi.create(data);
      alert("New service added successfully!");
    }

    await loadServices();
    setShowForm(false);
    setEditingId(null);
  } catch (err) {
    alert(err.message);
  }
};
  const deleteService = async (id) => {
  if (!window.confirm("Are you sure you want to delete this service?")) return;

  try {
    await servicesApi.remove(id);
    await loadServices();
  } catch (err) {
    alert(err.message);
  }
};

const toggleStatus = async (id) => {
  try {
    await servicesApi.toggle(id);
    await loadServices();
  } catch (err) {
    alert(err.message);
  }
};
  
  return (
    <div className="service-management-page">
      <div className="service-management-header">
        <div>
          <Link to="/admin" className="service-back-link">
            <ArrowLeft size={17} /> Back to Dashboard
          </Link>

          <h1>Service Catalogue</h1>
          <p>Manage the services offered by Clario.</p>
        </div>

        <button className="service-add-btn" onClick={openAddForm}>
          <Plus size={19} /> Add New Service
        </button>
      </div>

      <div className="service-management-stats">
        <div className="service-stat-card">
          <Wrench size={25} />
          <div>
            <h3>{services.length}</h3>
            <p>Total Services</p>
          </div>
        </div>

        <div className="service-stat-card">
          <CheckCircle size={25} />
          <div>
            <h3>{services.filter((s) => s.active).length}</h3>
            <p>Active Services</p>
          </div>
        </div>

        <div className="service-stat-card">
          <XCircle size={25} />
          <div>
            <h3>{services.filter((s) => !s.active).length}</h3>
            <p>Inactive Services</p>
          </div>
        </div>
      </div>

      <div className="service-management-content">
        <div className="service-search-box">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="service-table-wrapper">
          <table className="service-management-table">
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Category</th>
                <th>Price (₹)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredServices.length > 0 ? (
                filteredServices.map((service) => (
                  <tr key={service.id}>
                    <td>
                      <strong>{service.name}</strong>
                      <small>{service.description}</small>
                      {service.duration && <small>Duration: {service.duration}</small>}
                    </td>

                    <td>{service.category}</td>
                    <td>₹{Number(service.price).toLocaleString("en-IN")}</td>

                    <td>
                      <span
                        className={
                          service.active
                            ? "service-status active"
                            : "service-status inactive"
                        }
                      >
                        {service.active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="service-action-buttons">
                        <button
                          className="service-edit-btn"
                          onClick={() => openEditForm(service)}
                          title="Edit service"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="service-toggle-btn"
                          onClick={() => toggleStatus(service.id)}
                          title="Change status"
                        >
                          {service.active ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle size={17} />
                          )}
                        </button>

                        <button
                          className="service-delete-btn"
                          onClick={() => deleteService(service.id)}
                          title="Delete service"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="service-empty">
                    No services found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="service-modal-overlay">
          <div className="service-modal">
            <div className="service-modal-header">
              <h2>{editingId !== null ? "Edit Service" : "Add New Service"}</h2>

              <button onClick={() => setShowForm(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Service Name</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter service name"
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter service description"
                rows="3"
                required
              />

              <label>Objective (shown on the service page)</label>
              <textarea
                name="objective"
                value={form.objective}
                onChange={handleChange}
                placeholder="What this service helps the customer achieve"
                rows="2"
                maxLength={300}
              />

              <label>Typical Duration</label>
              <input
                type="text"
                name="duration"
                value={form.duration}
                onChange={handleChange}
                placeholder="Example: 7–15 Days"
                maxLength={40}
              />

              <label>Icon</label>
              <select name="icon" value={form.icon} onChange={handleChange}>
                {ICON_OPTIONS.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>

              <label className="service-active-check">
                <input
                  type="checkbox"
                  name="active"
                  checked={form.active}
                  onChange={handleChange}
                />
                Active (visible to visitors and customers)
              </label>

              <label>Category</label>
              <input
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Example: Development"
                required
              />

              <label>Price (₹)</label>
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                placeholder="Enter service price"
                min="0"
                step="0.01"
                required
              />

              <div className="service-modal-actions">
                <button
                  type="button"
                  className="service-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="service-save-btn">
                  {editingId !== null ? "Update Service" : "Add Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ServiceManagement;