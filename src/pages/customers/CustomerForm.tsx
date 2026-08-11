import { useEffect, useState, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

export default function CustomerForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    businessName: "",
    gstNumber: "",
    customerType: "RETAIL",
    address: "",
    status: "LEAD",
    followUpDate: "",
    notes: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get(`/customers/${id}`).then((res) => {
        const c = res.data;
        setForm({
          name: c.name || "",
          mobile: c.mobile || "",
          email: c.email || "",
          businessName: c.businessName || "",
          gstNumber: c.gstNumber || "",
          customerType: c.customerType || "RETAIL",
          address: c.address || "",
          status: c.status || "LEAD",
          followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : "",
          notes: c.notes || "",
        });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { ...form, email: form.email || undefined };
      if (isEdit) {
        await api.put(`/customers/${id}`, payload);
        navigate(`/customers/${id}`);
      } else {
        const res = await api.post("/customers", payload);
        navigate(`/customers/${res.data.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>{isEdit ? "Edit Customer" : "Add Customer"}</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label>Customer Name *</label>
            <input value={form.name} onChange={(e) => update("name", e.target.value)} required />
          </div>
          <div className="field">
            <label>Mobile Number *</label>
            <input value={form.mobile} onChange={(e) => update("mobile", e.target.value)} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
          </div>
          <div className="field">
            <label>Business Name</label>
            <input value={form.businessName} onChange={(e) => update("businessName", e.target.value)} />
          </div>
          <div className="field">
            <label>GST Number (optional)</label>
            <input value={form.gstNumber} onChange={(e) => update("gstNumber", e.target.value)} />
          </div>
          <div className="field">
            <label>Customer Type</label>
            <select value={form.customerType} onChange={(e) => update("customerType", e.target.value)}>
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => update("status", e.target.value)}>
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="field">
            <label>Follow-up Date</label>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) => update("followUpDate", e.target.value)}
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          <label>Address</label>
          <textarea value={form.address} onChange={(e) => update("address", e.target.value)} />
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          <label>Notes</label>
          <textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} />
        </div>

        <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Add Customer"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
