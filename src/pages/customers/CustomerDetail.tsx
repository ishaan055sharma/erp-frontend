import { useEffect, useState, FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface FollowUp {
  id: string;
  note: string;
  followUpAt: string;
}

interface ChallanSummary {
  id: string;
  challanNumber: string;
  status: string;
  totalQuantity: number;
  createdAt: string;
}

interface CustomerDetailData {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  businessName?: string;
  gstNumber?: string;
  customerType: string;
  address?: string;
  status: string;
  followUpDate?: string;
  notes?: string;
  followUps: FollowUp[];
  challans: ChallanSummary[];
}

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<CustomerDetailData | null>(null);
  const [newNote, setNewNote] = useState("");
  const [error, setError] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    try {
      const res = await api.get(`/customers/${id}`);
      setCustomer(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!newNote.trim()) return;
    setSavingNote(true);
    setError("");
    try {
      await api.post(`/customers/${id}/follow-ups`, { note: newNote });
      setNewNote("");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  }

  if (!customer) {
    return <p className="text-muted">Loading...</p>;
  }

  return (
    <div>
      <div className="page-header">
        <h2>{customer.name}</h2>
        <Link to={`/customers/${id}/edit`} className="btn btn-secondary">
          Edit
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <div>
            <div className="text-muted">Mobile</div>
            <div>{customer.mobile}</div>
          </div>
          <div>
            <div className="text-muted">Email</div>
            <div>{customer.email || "-"}</div>
          </div>
          <div>
            <div className="text-muted">Business</div>
            <div>{customer.businessName || "-"}</div>
          </div>
          <div>
            <div className="text-muted">GST Number</div>
            <div>{customer.gstNumber || "-"}</div>
          </div>
          <div>
            <div className="text-muted">Type</div>
            <div>{customer.customerType}</div>
          </div>
          <div>
            <div className="text-muted">Status</div>
            <div>{customer.status}</div>
          </div>
          <div>
            <div className="text-muted">Follow-up Date</div>
            <div>{customer.followUpDate ? customer.followUpDate.slice(0, 10) : "-"}</div>
          </div>
          <div>
            <div className="text-muted">Address</div>
            <div>{customer.address || "-"}</div>
          </div>
        </div>
        {customer.notes && (
          <>
            <div className="text-muted" style={{ marginTop: 14 }}>
              Notes
            </div>
            <div>{customer.notes}</div>
          </>
        )}
      </div>

      <div className="section-title">Follow-up History</div>
      <div className="card">
        <form onSubmit={handleAddNote} style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <input
            style={{ flex: 1 }}
            placeholder="Add a follow-up note..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" type="submit" disabled={savingNote}>
            {savingNote ? "Adding..." : "Add"}
          </button>
        </form>

        {customer.followUps.length === 0 ? (
          <p className="text-muted">No follow-ups yet.</p>
        ) : (
          customer.followUps.map((f) => (
            <div key={f.id} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #eee" }}>
              <div className="text-muted">{new Date(f.followUpAt).toLocaleString()}</div>
              <div>{f.note}</div>
            </div>
          ))
        )}
      </div>

      <div className="section-title">Recent Sales Challans</div>
      <div className="card">
        {customer.challans.length === 0 ? (
          <p className="text-muted">No challans yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Challan #</th>
                <th>Status</th>
                <th>Total Qty</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {customer.challans.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link to={`/challans/${c.id}`}>{c.challanNumber}</Link>
                  </td>
                  <td>{c.status}</td>
                  <td>{c.totalQuantity}</td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
