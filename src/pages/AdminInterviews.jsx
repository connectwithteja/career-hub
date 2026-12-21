
import { useEffect, useState } from "react";
import {
  scheduleInterview,
  getAllInterviews,
  updateInterview,
  deleteInterview,
} from "../services/interviewService";
import { getAllApplications } from "../services/applicationService";

function AdminInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    application_id: "",
    interview_date: "",
    interview_mode: "online",
    location: "",
    meeting_link: "",
    instructions: "",
  });

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [interviewData, applicationData] = await Promise.all([
        getAllInterviews(),
        getAllApplications(),
      ]);

      setInterviews(interviewData);
      setApplications(applicationData);
    } catch (err) {
      setError(err.message || "Failed to load interview data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.application_id || !form.interview_date) {
      setError("Please select an application and interview date.");
      return;
    }

    try {
      setSaving(true);

      await scheduleInterview({
        application_id: Number(form.application_id),
        interview_date: new Date(form.interview_date).toISOString(),
        interview_mode: form.interview_mode,
        location: form.interview_mode === "offline" ? form.location : null,
        meeting_link:
          form.interview_mode === "online" ? form.meeting_link : null,
        instructions: form.instructions,
        status: "scheduled",
      });

      setMessage("Interview scheduled successfully!");

      setForm({
        application_id: "",
        interview_date: "",
        interview_mode: "online",
        location: "",
        meeting_link: "",
        instructions: "",
      });

      await loadData();
    } catch (err) {
      setError(err.message || "Failed to schedule interview.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, status) {
    try {
      setError("");
      setMessage("");

      await updateInterview(id, { status });
      setMessage("Interview status updated successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to update interview.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this interview?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await deleteInterview(id);
      setMessage("Interview deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete interview.");
    }
  }

  const styles = {
    page: { padding: "24px", maxWidth: "1100px", margin: "0 auto" },
    heading: { color: "#17365d", marginBottom: "8px" },
    card: {
      background: "#fff",
      padding: "24px",
      borderRadius: "10px",
      border: "1px solid #e2e8f0",
      marginBottom: "24px",
    },
    input: {
      width: "100%",
      padding: "11px",
      border: "1px solid #cbd5e1",
      borderRadius: "6px",
      marginTop: "6px",
      boxSizing: "border-box",
    },
    field: { marginBottom: "16px" },
    label: { display: "block", fontWeight: "600", color: "#334155" },
    button: {
      background: "#2563eb",
      color: "#fff",
      border: "none",
      padding: "11px 20px",
      borderRadius: "6px",
      cursor: "pointer",
    },
  };

  if (loading) {
    return <div style={styles.page}>Loading interviews...</div>;
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>Interview Management</h2>
      <p style={{ color: "#64748b", marginBottom: "24px" }}>
        Schedule and manage candidate interviews.
      </p>

      {error && (
        <p style={{ color: "#dc2626", marginBottom: "16px" }}>{error}</p>
      )}

      {message && (
        <p style={{ color: "#15803d", marginBottom: "16px" }}>{message}</p>
      )}

      <div style={styles.card}>
        <h3 style={styles.heading}>Schedule New Interview</h3>

        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>Candidate Application</label>
            <select
              name="application_id"
              value={form.application_id}
              onChange={handleChange}
              required
              style={styles.input}
            >
              <option value="">Select an application</option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.full_name} - {app.jobs?.title || "Job"} (
                  {app.email})
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Interview Date and Time</label>
            <input
              type="datetime-local"
              name="interview_date"
              value={form.interview_date}
              onChange={handleChange}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Interview Mode</label>
            <select
              name="interview_mode"
              value={form.interview_mode}
              onChange={handleChange}
              style={styles.input}
            >
              <option value="online">Online</option>
              <option value="offline">Offline</option>
            </select>
          </div>

          {form.interview_mode === "online" && (
            <div style={styles.field}>
              <label style={styles.label}>Meeting Link</label>
              <input
                type="url"
                name="meeting_link"
                value={form.meeting_link}
                onChange={handleChange}
                placeholder="https://meet.google.com/..."
                style={styles.input}
              />
            </div>
          )}

          {form.interview_mode === "offline" && (
            <div style={styles.field}>
              <label style={styles.label}>Interview Location</label>
              <input
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Enter interview venue"
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Instructions (Optional)</label>
            <textarea
              name="instructions"
              value={form.instructions}
              onChange={handleChange}
              rows="3"
              placeholder="Enter any instructions for the candidate"
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={saving} style={styles.button}>
            {saving ? "Scheduling..." : "Schedule Interview"}
          </button>
        </form>
      </div>

      <div style={styles.card}>
        <h3 style={styles.heading}>Scheduled Interviews</h3>

        {interviews.length === 0 ? (
          <p style={{ color: "#64748b" }}>No interviews scheduled yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", background: "#f1f5f9" }}>
                  <th style={{ padding: "12px" }}>Candidate</th>
                  <th style={{ padding: "12px" }}>Position</th>
                  <th style={{ padding: "12px" }}>Date</th>
                  <th style={{ padding: "12px" }}>Mode</th>
                  <th style={{ padding: "12px" }}>Status</th>
                  <th style={{ padding: "12px" }}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {interviews.map((interview) => (
                  <tr key={interview.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "12px" }}>
                      {interview.applications?.full_name || "Unknown"}
                      <br />
                      <small>{interview.applications?.email}</small>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {interview.applications?.jobs?.title || "—"}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {new Date(interview.interview_date).toLocaleString()}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {interview.interview_mode}
                    </td>

                    <td style={{ padding: "12px" }}>
                      <select
                        value={interview.status}
                        onChange={(e) =>
                          handleStatusChange(interview.id, e.target.value)
                        }
                        style={{ padding: "6px", borderRadius: "5px" }}
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>

                    <td style={{ padding: "12px" }}>
                      <button
                        type="button"
                        onClick={() => handleDelete(interview.id)}
                        style={{
                          background: "#dc2626",
                          color: "#fff",
                          border: "none",
                          padding: "7px 10px",
                          borderRadius: "5px",
                          cursor: "pointer",
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminInterviews;
