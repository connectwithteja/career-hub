
import { useEffect, useState } from "react";
import { supabase } from "../supabase";
import "./ProfilePreview.css";

function ProfilePreview({ profile, onClose }) {
  const [pictureUrl, setPictureUrl] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState("");

  useEffect(() => {
    async function loadPicture() {
      if (!profile?.profile_picture_path) {
        setPictureUrl("");
        return;
      }

      const { data, error } = await supabase.storage
        .from("candidate-profile-pictures")
        .createSignedUrl(profile.profile_picture_path, 3600);

      if (!error && data?.signedUrl) {
        setPictureUrl(data.signedUrl);
      }
    }

    async function loadResume() {
      if (!profile?.resume_path) {
        setResumeUrl("");
        return;
      }

      setResumeLoading(true);
      setResumeError("");

      const { data, error } = await supabase.storage
        .from("candidate-resumes")
        .createSignedUrl(profile.resume_path, 3600, {
          download: true,
        });

      if (error) {
        console.error("Resume download error:", error);
        setResumeError("Unable to generate resume download link.");
        setResumeUrl("");
      } else {
        setResumeUrl(data?.signedUrl || "");
      }

      setResumeLoading(false);
    }

    loadPicture();
    loadResume();
  }, [profile?.profile_picture_path, profile?.resume_path]);

  if (!profile) return null;

  const skills = Array.isArray(profile.skills)
    ? profile.skills
    : [];

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div
        className="preview-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="preview-header">
          <div>
            <span className="preview-label">
              RECRUITER VIEW
            </span>
            <h2>Candidate Profile</h2>
          </div>

          <button
            className="preview-close"
            onClick={onClose}
            aria-label="Close profile preview"
          >
            ×
          </button>
        </div>

        <div className="preview-content">
          <div className="preview-hero">
            {pictureUrl ? (
              <img
                src={pictureUrl}
                alt="Candidate"
                className="preview-avatar"
              />
            ) : (
              <div className="preview-avatar preview-avatar-placeholder">
                {profile.full_name?.charAt(0)?.toUpperCase() || "C"}
              </div>
            )}

            <div className="preview-identity">
              <h1>{profile.full_name || "Candidate Name"}</h1>

              <p>
                {profile.location || "Location not provided"}
              </p>

              <span className="preview-status">
                Candidate Profile
              </span>
            </div>
          </div>

          <section className="preview-section">
            <h3>Contact Information</h3>

            <div className="preview-contact">
              <div>
                <span>Email</span>
                <strong>{profile.email || "Not provided"}</strong>
              </div>

              <div>
                <span>Phone</span>
                <strong>{profile.phone || "Not provided"}</strong>
              </div>

              <div>
                <span>Location</span>
                <strong>{profile.location || "Not provided"}</strong>
              </div>
            </div>
          </section>

          <section className="preview-section">
            <h3>Professional Summary</h3>
            <p className="preview-description">
              {profile.professional_summary ||
                "No professional summary added yet."}
            </p>
          </section>

          <section className="preview-section">
            <h3>Skills</h3>

            {skills.length > 0 ? (
              <div className="preview-skills">
                {skills.map((skill, index) => (
                  <span key={`${skill}-${index}`}>
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="preview-empty">
                No skills added yet.
              </p>
            )}
          </section>

          <section className="preview-section">
            <h3>Education</h3>
            <p className="preview-description">
              {profile.education || "Education details not provided."}
            </p>
          </section>

          <section className="preview-section">
            <h3>Work Experience</h3>
            <p className="preview-description">
              {profile.work_experience ||
                "Work experience not provided."}
            </p>
          </section>

          <section className="preview-section">
            <h3>Resume</h3>

            {profile.resume_path ? (
              <div className="preview-resume">
                {resumeLoading ? (
                  <span>Preparing download...</span>
                ) : resumeUrl ? (
                  <a
                    href={resumeUrl}
                    className="preview-resume-download"
                  >
                    <span>↓</span>
                    Download Resume
                  </a>
                ) : (
                  <span>✓ Resume uploaded</span>
                )}

                {resumeError && (
                  <p className="preview-empty">
                    {resumeError}
                  </p>
                )}
              </div>
            ) : (
              <p className="preview-empty">
                No resume uploaded yet.
              </p>
            )}
          </section>
        </div>

        <div className="preview-footer">
          <button onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProfilePreview;
