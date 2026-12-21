
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getJobById } from "../services/jobService";
import { useAuth } from "../context/AuthContext";
import "./JobDetails.css";

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadJob() {
      try {
        setLoading(true);
        setError("");

        const result = await getJobById(id);

        if (!active) return;

        if (!result) {
          setError("This job is unavailable or no longer accepting applications.");
        } else {
          setJob(result);
        }
      } catch (err) {
        console.error("Job details error:", err);
        if (active) setError("Unable to load job details. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadJob();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="job-details-message">Loading job details...</div>;
  }

  if (error || !job) {
    return (
      <div className="job-details-message">
        <h2>Job unavailable</h2>
        <p>{error || "This job could not be found."}</p>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  const skills = Array.isArray(job.skills) ? job.skills : [];

  return (
    <div className="job-details-page">
      <header className="job-details-nav">
        <Link to="/" className="job-details-brand">
          Career Hub
        </Link>

        <Link to={user ? "/dashboard" : "/login"} className="job-nav-link">
          {user ? "My Dashboard" : "Login"}
        </Link>
      </header>

      <main className="job-details-container">
        <Link to="/" className="back-link">
          ← Back to Jobs
        </Link>

        <section className="job-details-card">
          <div className="job-details-heading">
            <div>
              <span className="job-open-label">OPEN POSITION</span>
              <h1>{job.title}</h1>
              <h3>{job.company_name}</h3>
            </div>

            <span className="job-department">{job.department || "General"}</span>
          </div>

          <div className="job-details-meta">
            <span>📍 {job.location}</span>
            <span>💼 {job.employment_type || "Not specified"}</span>
            <span>🏢 {job.work_mode || "Not specified"}</span>
            <span>⭐ {job.experience || "Not specified"}</span>
            <span>💰 {job.salary || "Not disclosed"}</span>
          </div>

          <div className="job-details-section">
            <h2>Job Description</h2>
            <p>{job.description || "No description provided."}</p>
          </div>

          {job.responsibilities && (
            <div className="job-details-section">
              <h2>Responsibilities</h2>
              <p className="job-multiline">{job.responsibilities}</p>
            </div>
          )}

          {job.requirements && (
            <div className="job-details-section">
              <h2>Requirements</h2>
              <p className="job-multiline">{job.requirements}</p>
            </div>
          )}

          {skills.length > 0 && (
            <div className="job-details-section">
              <h2>Required Skills</h2>
              <div className="job-skills-list">
                {skills.map((skill, index) => (
                  <span key={`${skill}-${index}`}>{skill}</span>
                ))}
              </div>
            </div>
          )}

          <div className="job-details-section job-extra-info">
            <p><strong>Openings:</strong> {job.openings ?? "Not specified"}</p>
            <p>
              <strong>Application deadline:</strong>{" "}
              {job.last_date_to_apply
                ? new Date(`${job.last_date_to_apply}T00:00:00`).toLocaleDateString("en-IN")
                : "Not specified"}
            </p>
          </div>

          <div className="job-apply-area">
            <button
              className="job-apply-button"
              onClick={() =>
                navigate(user ? `/apply/${job.id}` : "/login", {
                  state: { from: `/apply/${job.id}` },
                })
              }
            >
              Apply Now
            </button>

            {!user && <p>Please log in to apply for this position.</p>}
          </div>
        </section>
      </main>
    </div>
  );
}
