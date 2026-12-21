
import { useEffect, useState } from "react";
import { getMyInterviews } from "../services/interviewService";

function MyInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadInterviews();
  }, []);

  async function loadInterviews() {
    try {
      setLoading(true);
      setError("");

      const data = await getMyInterviews();
      setInterviews(data);
    } catch (err) {
      setError(err.message || "Unable to load interviews.");
    } finally {
      setLoading(false);
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "long",
      timeStyle: "short",
    });
  }

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading interviews...</p>;
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>My Interviews</h2>
      <p style={styles.subtitle}>
        View your scheduled interviews and joining details.
      </p>

      {error && <p style={styles.error}>{error}</p>}

      {interviews.length === 0 ? (
        <div style={styles.empty}>
          <h3>No interviews scheduled yet</h3>
          <p>
            Your interview details will appear here when an interview is
            scheduled by the recruitment team.
          </p>
        </div>
      ) : (
        <div style={styles.list}>
          {interviews.map((interview) => {
            const application = interview.applications;
            const job = application?.jobs;

            return (
              <div key={interview.id} style={styles.card}>
                <h3 style={styles.jobTitle}>
                  {job?.title || "Position"}
                </h3>

                <p style={styles.company}>
                  {job?.company_name || "Company"}
                </p>

                <p>
                  <strong>Date & Time:</strong>{" "}
                  {formatDate(interview.interview_date)}
                </p>

                <p>
                  <strong>Mode:</strong>{" "}
                  {interview.interview_mode === "online"
                    ? "Online"
                    : "Offline"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  <span style={styles.status}>
                    {interview.status}
                  </span>
                </p>

                {interview.meeting_link && (
                  <p>
                    <strong>Meeting Link:</strong>{" "}
                    <a
                      href={interview.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Join Interview
                    </a>
                  </p>
                )}

                {interview.location && (
                  <p>
                    <strong>Location:</strong> {interview.location}
                  </p>
                )}

                {interview.instructions && (
                  <div style={styles.instructions}>
                    <strong>Instructions</strong>
                    <p>{interview.instructions}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1000px",
    margin: "30px auto",
    padding: "20px",
  },
  heading: {
    color: "#17365d",
    marginBottom: "8px",
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "25px",
  },
  list: {
    display: "grid",
    gap: "20px",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "22px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },
  jobTitle: {
    color: "#1d4ed8",
    marginBottom: "5px",
  },
  company: {
    color: "#64748b",
    marginTop: "0",
  },
  status: {
    color: "#1d4ed8",
    fontWeight: "600",
    textTransform: "capitalize",
  },
  instructions: {
    background: "#f1f5f9",
    padding: "12px",
    borderRadius: "6px",
    marginTop: "15px",
  },
  empty: {
    background: "#f8fafc",
    padding: "30px",
    borderRadius: "10px",
    textAlign: "center",
    color: "#64748b",
  },
  error: {
    color: "#dc2626",
  },
};

export default MyInterviews;
