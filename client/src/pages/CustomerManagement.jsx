import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Search,
  Mail,
  Phone,
  Eye,
  Trash2,
  User,
} from "lucide-react";

import "../styles/CustomerManagement.css";
import { users as usersApi } from "../api/client";

function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    usersApi
      .list()
      .then(setCustomers)
      .catch((err) => alert(err.message));
  }, []);

  // DELETE CUSTOMER (also deletes all of their requests, complaints, etc.)
  const deleteCustomer = async (email) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this customer account?"
    );

    if (!confirmDelete) return;

    const customer = customers.find((item) => item.email === email);
    if (!customer) return;

    try {
      await usersApi.remove(customer.id);

      setCustomers((previous) =>
        previous.filter((item) => item.email !== email)
      );
      setSelectedCustomer(null);
    } catch (err) {
      alert(err.message);
    }
  };

  // SEARCH CUSTOMERS
  const filteredCustomers = customers.filter((customer) => {
    const searchText =
      `${customer.name} ${customer.email} ${customer.phone || ""}`
        .toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  return (
    <div className="customer-management-page">

      {/* HEADER */}
      <header className="customer-management-header">

        <Link to="/admin" className="customer-back-link">
          <ArrowLeft size={19} />
          Back to Dashboard
        </Link>

        <div className="customer-page-title">
          <div className="customer-page-icon">
            <Users size={25} />
          </div>

          <div>
            <h1>Customer Management</h1>
            <p>View and manage registered Clario customers.</p>
          </div>
        </div>

      </header>

      <main className="customer-management-content">

        {/* STATISTICS */}
        <section className="customer-management-stats">

          <div className="customer-management-stat">
            <Users size={25} />
            <h2>{customers.length}</h2>
            <p>Total Customers</p>
          </div>

          <div className="customer-management-stat">
            <User size={25} />
            <h2>
              {customers.filter((customer) => customer.name).length}
            </h2>
            <p>Customer Profiles</p>
          </div>

          <div className="customer-management-stat">
            <Mail size={25} />
            <h2>
              {customers.filter((customer) => customer.email).length}
            </h2>
            <p>Registered Emails</p>
          </div>

        </section>

        {/* CUSTOMER TABLE */}
        <section className="customer-management-card">

          <div className="customer-management-heading">

            <div>
              <h2>Registered Customers</h2>
              <p>Search and manage customer accounts.</p>
            </div>

            <div className="customer-management-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

          </div>

          <div className="customer-management-table-wrapper">

            <table className="customer-management-table">

              <thead>
                <tr>
                  <th>CUSTOMER</th>
                  <th>EMAIL ADDRESS</th>
                  <th>PHONE NUMBER</th>
                  <th>ACCOUNT TYPE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>

                {filteredCustomers.map((customer) => (

                  <tr key={customer.email}>

                    <td>
                      <div className="customer-management-name">

                        <div className="customer-management-avatar">
                          {customer.name?.charAt(0).toUpperCase() || "C"}
                        </div>

                        <strong>{customer.name || "Customer"}</strong>

                      </div>
                    </td>

                    <td>{customer.email}</td>

                    <td>{customer.phone || "Not provided"}</td>

                    <td>
                      <span className="customer-account-badge">
                        Customer
                      </span>
                    </td>

                    <td>
                      <div className="customer-management-actions">

                        <button
                          title="View customer"
                          onClick={() => setSelectedCustomer(customer)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Delete customer"
                          className="customer-delete-button"
                          onClick={() => deleteCustomer(customer.email)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

                {filteredCustomers.length === 0 && (

                  <tr>
                    <td colSpan="5" className="customer-management-empty">
                      <Users size={35} />
                      <p>No customers found.</p>
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* CUSTOMER DETAILS */}
        {selectedCustomer && (

          <section className="customer-details-card">

            <div className="customer-details-heading">
              <div>
                <h2>Customer Details</h2>
                <p>Complete customer account information.</p>
              </div>

              <button onClick={() => setSelectedCustomer(null)}>
                Close
              </button>
            </div>

            <div className="customer-details-info">

              <div>
                <User size={20} />
                <span>
                  <strong>Name</strong>
                  {selectedCustomer.name}
                </span>
              </div>

              <div>
                <Mail size={20} />
                <span>
                  <strong>Email</strong>
                  {selectedCustomer.email}
                </span>
              </div>

              <div>
                <Phone size={20} />
                <span>
                  <strong>Phone</strong>
                  {selectedCustomer.phone || "Not provided"}
                </span>
              </div>

              <div>
                <Users size={20} />
                <span>
                  <strong>Account Type</strong>
                  {selectedCustomer.role}
                </span>
              </div>

            </div>

          </section>

        )}

      </main>

    </div>
  );
}

export default CustomerManagement;