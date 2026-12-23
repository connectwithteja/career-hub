
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getJobById } from "../services/jobService";

import {
  getCandidateApplicationProfile,
  getCandidateResumeUrl,
  submitApplication,
} from "../services/applicationService";

import { useAuth } from "../context/AuthContext";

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

        if (!profileData.resume_path) {
          setError(
            "Please upload your resume from your candidate dashboard before applying."
          );
          setProfile(profileData);
          setJob(jobData);
          return;
        }

        const signedUrl = await getCandidateResumeUrl(
          profileData.resume_path
        );

        if (!active) return;

        setJob(jobData);
        setProfile(profileData);
        setResumeUrl(signedUrl);
      } catch (err) {
        console.error("Application page error:", err);

        if (active) {
          setError(
            err.message || "Unable to load application details."
          );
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

  if (!user) {
    return null;
  }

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
          TalentBridge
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
          <p>Review your details before submitting your application.</p>
        </div>

        <div className="apply-job-summary">
          <h2>{job.title}</h2>
          <p>{job.company_name}</p>
          <div>
            <span>📍 {job.location}</span>
            <span>💼 {job.employment_type || "Not specified"}</span>
          </div>
        </div>

        <form className="apply-form" onSubmit={handleSubmit}>
          <h2>Candidate Information</h2>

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

          <div className="apply-resume-section">
            <h3>Your Uploaded Resume</h3>

            {resumeUrl ? (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="apply-resume-link"
              >
                📄 View Uploaded Resume
              </a>
            ) : (
              <p>No resume uploaded.</p>
            )}

            <p className="apply-hint">
              Your existing profile resume will be attached to this application.
            </p>

            {!profile?.resume_path && (
              <Link to="/dashboard">
                Go to Dashboard and Upload Resume
              </Link>
            )}
          </div>

          <div className="apply-cover-letter">
            <label htmlFor="coverLetter">
              Cover Letter (Optional)
            </label>

            <textarea
              id="coverLetter"
              rows="6"
              placeholder="Tell the employer why you are interested in this position..."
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
              {submitting ? "Submitting..." : "Submit Application"}
            </button>

            <p>
              By submitting, you confirm that the information provided is accurate.
            </p>
          </div>
        </form>
      </main>
    </div>
  );
}
