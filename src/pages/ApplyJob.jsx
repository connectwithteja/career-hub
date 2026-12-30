
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getJobById } from "../services/jobService";

import {
  getCandidateApplicationProfile,
  getCandidateResumeUrl,
  submitApplication,
} from "../services/applicationService";

import { useAuth } from "../Context/AuthContext";

import "./ApplyJob.css";

export default function ApplyJob() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState("");
  const [coverLetter, setCoverLetter] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login", {
        replace: true,
        state: { from: `/apply/${id}` },
      });
      return;
    }

    let active = true;

    async function loadApplicationData() {
      try {
        setLoading(true);
        setError("");

        const [jobData, profileData] = await Promise.all([
          getJobById(id),
          getCandidateApplicationProfile(),
        ]);

        if (!active) return;

        if (!jobData) {
          setError(
            "This job is unavailable or no longer accepting applications."
          );
          return;
        }

        setJob(jobData);
        setProfile(profileData);

        if (!profileData.resume_path) {
          setError(
            "Please upload your resume from your candidate dashboard before applying."
          );
          return;
        }

        const signedUrl = await getCandidateResumeUrl(
          profileData.resume_path
        );

        if (!active) return;

        setResumeUrl(signedUrl);
      } catch (err) {
        console.error("Application page error:", err);

        if (active) {
          setError(err.message || "Unable to load application details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadApplicationData();

    return () => {
      active = false;
    };
  }, [id, user, authLoading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting || !job || !profile?.resume_path) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await submitApplication(job.id, coverLetter);

      setSuccess("Your application has been submitted successfully!");

      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);
    } catch (err) {
      console.error("Application submission error:", err);
      setError(err.message || "Unable to submit your application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="apply-message">
        Loading application details...
      </div>
    );
  }

  if (!user) return null;

  if (!job) {
    return (
      <div className="apply-message">
        <h2>Unable to apply</h2>
        <p>{error || "This job is unavailable."}</p>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="apply-page">
      <header className="apply-navbar">
        <Link to="/" className="apply-brand">
          <span className="apply-brand-mark">TB</span>
          <span>TalentBridge</span>
        </Link>

        <Link to="/dashboard" className="apply-dashboard-link">
          My Dashboard
        </Link>
      </header>

      <main className="apply-container">
        <Link to={`/jobs/${job.id}`} className="apply-back-link">
          ← Back to Job Details
        </Link>

        <div className="apply-heading">
          <span className="apply-eyebrow">CAREER OPPORTUNITY</span>
          <h1>Apply for this Position</h1>
          <p>
            Take the next step in your career. Review your details
            before submitting your application.
          </p>
        </div>

        <section className="apply-job-summary">
          <div className="apply-job-summary-top">
            <span className="apply-summary-label">POSITION DETAILS</span>
            <span className="apply-job-badge">Open Position</span>
          </div>

          <h2>{job.title}</h2>
          <p className="apply-company-name">{job.company_name}</p>

          <div className="apply-job-meta">
            <span>📍 {job.location || "Location not specified"}</span>
            <span>
              💼 {job.employment_type || "Not specified"}
            </span>
          </div>
        </section>

        <form className="apply-form" onSubmit={handleSubmit}>
          <div className="apply-section-heading">
            <span className="apply-section-number">01</span>
            <div>
              <h2>Candidate Information</h2>
              <p>Your registered profile information</p>
            </div>
          </div>

          <div className="apply-form-grid">
            <div className="apply-form-field">
              <label>Full Name</label>
              <input
                type="text"
                value={profile?.full_name || ""}
                readOnly
              />
            </div>

            <div className="apply-form-field">
              <label>Email Address</label>
              <input
                type="email"
                value={profile?.email || ""}
                readOnly
              />
            </div>

            <div className="apply-form-field">
              <label>Phone Number</label>
              <input
                type="text"
                value={profile?.phone || ""}
                readOnly
              />
            </div>
          </div>

          <div className="apply-divider" />

          <div className="apply-section-heading">
            <span className="apply-section-number">02</span>
            <div>
              <h2>Resume Attachment</h2>
              <p>Your existing profile resume will be attached</p>
            </div>
          </div>

          <div className="apply-resume-section">
            {resumeUrl ? (
              <div className="apply-resume-card">
                <div className="apply-resume-icon">PDF</div>

                <div className="apply-resume-details">
                  <strong>
                    {profile?.resume_file_name || "Uploaded Resume"}
                  </strong>
                  <span>Resume attached to your application</span>
                </div>

                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="apply-resume-link"
                >
                  View Resume ↗
                </a>
              </div>
            ) : (
              <div className="apply-resume-missing">
                <p>No resume uploaded.</p>
                <Link to="/dashboard">
                  Go to Dashboard and Upload Resume
                </Link>
              </div>
            )}

            <p className="apply-hint">
              Make sure your resume is up to date before submitting.
              To replace it, visit your candidate dashboard.
            </p>
          </div>

          <div className="apply-divider" />

          <div className="apply-section-heading">
            <span className="apply-section-number">03</span>
            <div>
              <h2>Cover Letter</h2>
              <p>Introduce yourself to the employer (optional)</p>
            </div>
          </div>

          <div className="apply-cover-letter">
            <label htmlFor="coverLetter">
              Why are you interested in this position?
            </label>

            <textarea
              id="coverLetter"
              rows="6"
              placeholder="Tell the employer about your interest, relevant experience, and what you can bring to this role..."
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              maxLength={3000}
            />

            <small>{coverLetter.length}/3000 characters</small>
          </div>

          {error && (
            <div className="apply-error">
              {error}
            </div>
          )}

          {success && (
            <div className="apply-success">
              {success}
            </div>
          )}

          <div className="apply-submit-area">
            <button
              type="submit"
              disabled={
                submitting ||
                !profile?.resume_path ||
                !!success
              }
            >
              {submitting ? "Submitting Application..." : "Submit Application"}
              {!submitting && <span> →</span>}
            </button>

            <p>
              By submitting this application, you confirm that the
              information provided is accurate.
            </p>
          </div>
        </form>
      </main>

      <footer className="apply-footer">
        <span>© {new Date().getFullYear()} TalentBridge</span>
        <span>Connecting Talent with Opportunities</span>
      </footer>
    </div>
  );
}
