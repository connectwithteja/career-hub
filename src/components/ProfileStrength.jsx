
import React from "react";
import "./ProfileStrength.css";

function ProfileStrength({ profile }) {
  const fields = [
    { label: "Full name", value: profile?.full_name },
    { label: "Email address", value: profile?.email },
    { label: "Phone number", value: profile?.phone },
    { label: "Location", value: profile?.location },
    {
      label: "Professional summary",
      value: profile?.professional_summary,
    },
    { label: "Skills", value: profile?.skills },
    { label: "Education", value: profile?.education },
    {
      label: "Work experience",
      value: profile?.work_experience,
    },
    { label: "Resume", value: profile?.resume_path },
    {
      label: "Profile picture",
      value: profile?.profile_picture_path,
    },
  ];

  const isCompleted = (value) => {
    if (Array.isArray(value)) {
      return value.some((item) => String(item).trim());
    }

    return value !== null &&
      value !== undefined &&
      String(value).trim() !== "";
  };

  const completed = fields.filter((field) =>
    isCompleted(field.value)
  ).length;

  const percentage = Math.round(
    (completed / fields.length) * 100
  );

  let strength = "Getting Started";
  let strengthClass = "weak";
  let message = "Complete your profile to improve your chances.";

  if (percentage >= 100) {
    strength = "Excellent Profile";
    strengthClass = "excellent";
    message = "Your profile is complete and ready!";
  } else if (percentage >= 80) {
    strength = "Strong Profile";
    strengthClass = "strong";
    message = "Great progress! You're almost there.";
  } else if (percentage >= 50) {
    strength = "Good Profile";
    strengthClass = "medium";
    message = "Keep going to complete your profile.";
  }

  return (
    <section className={`profile-strength ${strengthClass}`}>
      <div className="strength-header">
        <div
          className="strength-ring"
          style={{ "--progress": `${percentage}%` }}
        >
          <div className="strength-ring-inner">
            <strong>{percentage}%</strong>
          </div>
        </div>

        <div className="strength-info">
          <h2>Profile Strength</h2>
          <span className="strength-badge">
            {strength}
          </span>
          <p>{message}</p>
          <small>
            {completed} of {fields.length} details completed
          </small>
        </div>
      </div>

      <div className="strength-checklist">
        <h3>Profile Checklist</h3>

        <div className="checklist-grid">
          {fields.map((field) => {
            const done = isCompleted(field.value);

            return (
              <div
                key={field.label}
                className={`checklist-item ${
                  done ? "completed" : "pending"
                }`}
              >
                <span className="checklist-icon">
                  {done ? "✓" : "○"}
                </span>
                <span>{field.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ProfileStrength;
