
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../supabase";
import "./Dashboard.css";

import ResumeUpload from "./ResumeUpload";
import ProfilePictureUpload from "../components/ProfilePictureUpload";
import ProfileStrength from "../components/ProfileStrength";
import ProfilePreview from "../components/ProfilePreview";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    location: "",
    professional_summary: "",
    skills: "",
    education: "",
    work_experience: "",
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  // Fetch candidate profile
  useEffect(() => {
    async function fetchProfile() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("candidate_profiles")
          .select(`
            full_name,
            email,
            phone,
            resume_path,
            location,
            professional_summary,
            skills,
            education,
            work_experience,
            profile_picture_path
          `)
          .eq("id", user.id)
          .single();

        if (error) throw error;

        setProfile(data);
      } catch (err) {
        console.error("Profile loading error:", err);
        setError(err.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [user]);

  // Start editing profile
  function startEditing() {
    setForm({
      full_name: profile?.full_name || "",
      phone: profile?.phone || "",
      location: profile?.location || "",
      professional_summary: profile?.professional_summary || "",
      skills: Array.isArray(profile?.skills)
        ? profile.skills.join(", ")
        : "",
      education: profile?.education || "",
      work_experience: profile?.work_experience || "",
    });

    setError("");
    setSuccess("");
    setEditing(true);
  }

  // Handle form inputs
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Save updated profile
  async function handleProfileUpdate(e) {
    e.preventDefault();

    if (!form.full_name.trim()) {
      setError("Full name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const skillsArray = form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      const { data, error } = await supabase
        .from("candidate_profiles")
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          location: form.location.trim(),
          professional_summary: form.professional_summary.trim(),
          skills: skillsArray,
          education: form.education.trim(),
          work_experience: form.work_experience.trim(),
        })
        .eq("id", user.id)
        .select(`
          full_name,
          email,
          phone,
          resume_path,
          location,
          professional_summary,
          skills,
          education,
          work_experience,
          profile_picture_path
        `)
        .single();

      if (error) throw error;

      setProfile(data);
      setEditing(false);
      setSuccess("Your profile was updated successfully!");
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  }

  // Logout
  async function handleLogout() {
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      setError(err.message || "Logout failed.");
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        Loading your dashboard...
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Link to="/" className="dashboard-brand">
          Career <strong>Hub</strong>
        </Link>

        <button
          onClick={handleLogout}
          className="logout-btn"
        >
          Logout
        </button>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-welcome">
          <h1>
            Welcome, {profile?.full_name || "Candidate"}!
          </h1>

          <p>
            Manage your Career Hub account and explore opportunities.
          </p>
        </div>

        {error && (
          <div className="dashboard-error">
            {error}
          </div>
        )}

        {/* Profile Picture Upload */}
        {profile && (
          <section className="dashboard-card">
            <ProfilePictureUpload
              picturePath={profile.profile_picture_path}
              onUpload={(path) =>
                setProfile((current) => ({
                  ...current,
                  profile_picture_path: path,
                }))
              }
            />
          </section>
        )}

        {/* Profile Strength */}
        {profile && (
          <ProfileStrength profile={profile} />
        )}

        {/* Profile Preview Button */}
        {profile && (
          <section className="dashboard-card">
            <div className="profile-heading">
              <div>
                <h2>Profile Preview</h2>
                <p>
                  See how recruiters can view your professional profile.
                </p>
              </div>

              <button
                className="edit-profile-btn"
                onClick={() => setShowPreview(true)}
              >
                Preview Profile
              </button>
            </div>
          </section>
        )}

        {/* Candidate Profile Section */}
        <section className="dashboard-card">
          <div className="profile-heading">
            <h2>My Profile</h2>

            {!editing && profile && (
              <button
                className="edit-profile-btn"
                onClick={startEditing}
              >
                Edit Profile
              </button>
            )}
          </div>

          {success && (
            <div className="dashboard-success">
              {success}
            </div>
          )}

          {editing ? (
            <form onSubmit={handleProfileUpdate}>
              <label>Full Name</label>

              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />

              <label>Email Address</label>

              <input
                type="email"
                value={profile?.email || ""}
                disabled
              />

              <label>Phone Number</label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
              />

              <label>Location</label>

              <input
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Enter your city or location"
              />

              <label>Professional Summary</label>

              <textarea
                name="professional_summary"
                value={form.professional_summary}
                onChange={handleChange}
                placeholder="Write a short professional introduction"
                rows="4"
              />

              <label>Skills</label>

              <input
                type="text"
                name="skills"
                value={form.skills}
                onChange={handleChange}
                placeholder="Example: React, JavaScript, SQL"
              />

              <small className="field-hint">
                Separate each skill with a comma.
              </small>

              <label>Education</label>

              <textarea
                name="education"
                value={form.education}
                onChange={handleChange}
                placeholder="Enter your degree, college and graduation year"
                rows="3"
              />

              <label>Work Experience</label>

              <textarea
                name="work_experience"
                value={form.work_experience}
                onChange={handleChange}
                placeholder="Describe your previous work experience or internships"
                rows="4"
              />

              <div className="profile-actions">
                <button
                  type="submit"
                  className="dashboard-jobs-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="cancel-profile-btn"
                  onClick={() => {
                    setEditing(false);
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            profile ? (
              <div className="profile-details">
                <div>
                  <span>Full Name</span>
                  <strong>{profile.full_name || "Not provided"}</strong>
                </div>

                <div>
                  <span>Email Address</span>
                  <strong>{profile.email || "Not provided"}</strong>
                </div>

                <div>
                  <span>Phone Number</span>
                  <strong>{profile.phone || "Not provided"}</strong>
                </div>

                <div>
                  <span>Location</span>
                  <strong>{profile.location || "Not provided"}</strong>
                </div>

                <div>
                  <span>Professional Summary</span>
                  <strong>
                    {profile.professional_summary || "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Skills</span>
                  <strong>
                    {profile.skills?.length
                      ? profile.skills.join(", ")
                      : "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Education</span>
                  <strong>{profile.education || "Not provided"}</strong>
                </div>

                <div>
                  <span>Work Experience</span>
                  <strong>
                    {profile.work_experience || "Not provided"}
                  </strong>
                </div>
              </div>
            ) : (
              <p>
                Unable to load your profile information.
              </p>
            )
          )}
        </section>

        {/* Resume Upload Section */}
        <ResumeUpload
          user={user}
          profile={profile}
          onResumeUpdated={(resumePath) =>
            setProfile((current) => ({
              ...current,
              resume_path: resumePath,
            }))
          }
        />

        {/* My Applications Section */}
        <section className="dashboard-card">
          <h2>My Applications</h2>

          <p>
            Track your submitted job applications and check
            their latest status.
          </p>

          <Link
            to="/my-applications"
            className="dashboard-jobs-btn"
          >
            View My Applications
          </Link>
        </section>

        {/* Career Opportunities Section */}
        <section className="dashboard-card">
          <h2>Career Opportunities</h2>

          <p>
            Explore available jobs and find your next opportunity.
          </p>

          <Link
            to="/"
            className="dashboard-jobs-btn"
          >
            Explore Jobs
          </Link>
        </section>
      </main>

      {/* Candidate Profile Preview Modal */}
      {showPreview && profile && (
        <ProfilePreview
          profile={profile}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}

export default Dashboard;
