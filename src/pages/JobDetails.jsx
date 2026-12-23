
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
          setError(
            "This job is unavailable or no longer accepting applications."
          );
        } else {
          setJob(result);
        }
      } catch (err) {
        console.error("Job details error:", err);

        if (active) {
          setError("Unable to load job details. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJob();

    return () => {
      active = false;
    };
  }, [id]);

  const handleApply = () => {
    navigate(user ? `/apply/${job.id}` : "/login", {
      state: { from: `/apply/${job.id}` },
    });
  };

  const formatDeadline = (date) => {
    if (!date) return "Not specified";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="job-details-message">
        Loading job details...
      </div>
    );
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
      {/* NAVIGATION */}
      <header className="job-details-nav">
        <Link to="/" className="job-details-brand">
          TalentBridge
        </Link>

        <Link
          to={user ? "/dashboard" : "/login"}
          className="job-nav-link"
        >
          {user ? "My Dashboard" : "Login"}
        </Link>
      </header>

      <main className="job-details-container">
        <Link to="/" className="back-link">
          ← Back to Jobs
        </Link>

        {/* JOB HEADER */}
        <section className="job-details-card">
          <div className="job-details-heading">
            <div className="job-heading-main">
              <span className="job-open-label">
                OPEN POSITION
              </span>

              <h1>{job.title}</h1>

              <h3>{job.company_name}</h3>
            </div>

            <span className="job-department">
              {job.department || "General"}
            </span>
          </div>

          {/* TWO COLUMN LAYOUT */}
          <div className="job-details-layout">

            {/* LEFT CONTENT */}
            <div className="job-main-content">

              <div className="job-details-section">
                <h2>Job Description</h2>

                <p>
                  {job.description || "No description provided."}
                </p>
              </div>

              {job.responsibilities && (
                <div className="job-details-section">
                  <h2>Key Responsibilities</h2>

                  <p className="job-multiline">
                    {job.responsibilities}
                  </p>
                </div>
              )}

              {job.requirements && (
                <div className="job-details-section">
                  <h2>Requirements</h2>

                  <p className="job-multiline">
                    {job.requirements}
                  </p>
                </div>
              )}

              {skills.length > 0 && (
                <div className="job-details-section">
                  <h2>Required Skills</h2>

                  <div className="job-skills-list">
                    {skills.map((skill, index) => (
                      <span key={`${skill}-${index}`}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT SIDEBAR */}
            <aside className="job-sidebar">
              <div className="job-summary-card">
                <div className="job-summary-heading">
                  <span>POSITION OVERVIEW</span>
                  <h2>Job Summary</h2>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Location
                  </span>
                  <strong>{job.location || "Not specified"}</strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Salary
                  </span>
                  <strong>{job.salary || "Not disclosed"}</strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Employment Type
                  </span>
                  <strong>
                    {job.employment_type || "Not specified"}
                  </strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Work Mode
                  </span>
                  <strong>
                    {job.work_mode || "Not specified"}
                  </strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Experience
                  </span>
                  <strong>
                    {job.experience || "Not specified"}
                  </strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Department
                  </span>
                  <strong>
                    {job.department || "General"}
                  </strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Openings
                  </span>
                  <strong>
                    {job.openings ?? "Not specified"}
                  </strong>
                </div>

                <div className="job-summary-item">
                  <span className="job-summary-label">
                    Application Deadline
                  </span>
                  <strong>
                    {formatDeadline(job.last_date_to_apply)}
                  </strong>
                </div>

                <div className="job-summary-divider"></div>

                <button
                  className="job-apply-button"
                  onClick={handleApply}
                >
                  Apply Now
                  <span>→</span>
                </button>

                {!user && (
                  <p className="job-login-note">
                    Please log in to apply for this position.
                  </p>
                )}

                <p className="job-summary-footer">
                  Your next career opportunity starts here.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}
