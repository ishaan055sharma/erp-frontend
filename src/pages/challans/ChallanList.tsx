import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface Challan {
  id: string;
  challanNumber: string;
  status: string;
  totalQuantity: number;
  createdAt: string;
  customer: { name: string; mobile: string };
}

export default function ChallanList() {
  const navigate = useNavigate();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChallans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function fetchChallans() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/challans", { params: { status, limit: 50 } });
      setChallans(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function badgeClass(s: string) {
    if (s === "CONFIRMED") return "badge badge-confirmed";
    if (s === "CANCELLED") return "badge badge-cancelled";
    return "badge badge-draft";
  }

  return (
    <div>
      <div className="page-header">
        <h2>Sales Challans</h2>
        <Link to="/challans/new" className="btn btn-primary">
          + New Challan
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : challans.length === 0 ? (
        <div className="empty-state">No challans found.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Challan #</th>
              <th>Customer</th>
              <th>Total Qty</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {challans.map((c) => (
              <tr key={c.id} onClick={() => navigate(`/challans/${c.id}`)}>
                <td>{c.challanNumber}</td>
                <td>{c.customer?.name}</td>
                <td>{c.totalQuantity}</td>
                <td>
                  <span className={badgeClass(c.status)}>{c.status}</span>
                </td>
                <td>{new Date(c.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
