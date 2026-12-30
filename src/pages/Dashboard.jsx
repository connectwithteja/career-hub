
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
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
    total_experience: "",
    relevant_experience: "",
    current_ctc: "",
    expected_ctc: "",
    notice_period: "",
    last_working_day: "",
    preferred_location: "",
    current_location: "",
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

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
            resume_file_name,
            location,
            professional_summary,
            skills,
            education,
            work_experience,
            profile_picture_path,
            total_experience,
            relevant_experience,
            current_ctc,
            expected_ctc,
            notice_period,
            last_working_day,
            preferred_location,
            current_location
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
      total_experience: profile?.total_experience ?? "",
      relevant_experience: profile?.relevant_experience ?? "",
      current_ctc: profile?.current_ctc ?? "",
      expected_ctc: profile?.expected_ctc ?? "",
      notice_period: profile?.notice_period || "",
      last_working_day: profile?.last_working_day || "",
      preferred_location: profile?.preferred_location || "",
      current_location: profile?.current_location || "",
    });

    setError("");
    setSuccess("");
    setEditing(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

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

          total_experience:
            form.total_experience === ""
              ? null
              : Number(form.total_experience),

          relevant_experience:
            form.relevant_experience === ""
              ? null
              : Number(form.relevant_experience),

          current_ctc:
            form.current_ctc === ""
              ? null
              : Number(form.current_ctc),

          expected_ctc:
            form.expected_ctc === ""
              ? null
              : Number(form.expected_ctc),

          notice_period: form.notice_period || null,

          last_working_day:
            form.notice_period === "Serving Notice"
              ? form.last_working_day || null
              : null,

          preferred_location: form.preferred_location.trim(),
          current_location: form.current_location.trim(),
        })
        .eq("id", user.id)
        .select(`
          full_name,
          email,
          phone,
          resume_path,
          resume_file_name,
          location,
          professional_summary,
          skills,
          education,
          work_experience,
          profile_picture_path,
          total_experience,
          relevant_experience,
          current_ctc,
          expected_ctc,
          notice_period,
          last_working_day,
          preferred_location,
          current_location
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
        Loading your TalentBridge dashboard...
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Link to="/" className="dashboard-brand">
          Talent<strong>Bridge</strong>
        </Link>

        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-welcome">
          <span className="dashboard-eyebrow">
            CANDIDATE PORTAL
          </span>

          <h1>
            Welcome, {profile?.full_name || "Candidate"}!
          </h1>

          <p>
            Manage your professional profile, track applications,
            and discover your next career opportunity.
          </p>
        </div>

        {error && (
          <div className="dashboard-error">
            {error}
          </div>
        )}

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

        {profile && (
          <ProfileStrength profile={profile} />
        )}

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
              <h3>Personal Information</h3>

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

              <label>Current Location</label>
              <input
                type="text"
                name="current_location"
                value={form.current_location}
                onChange={handleChange}
                placeholder="Example: Bengaluru"
              />

              <label>Preferred Location</label>
              <input
                type="text"
                name="preferred_location"
                value={form.preferred_location}
                onChange={handleChange}
                placeholder="Example: Bengaluru, Pune, Hyderabad"
              />

              <label>Location (Additional)</label>
              <input
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Enter your location"
              />

              <h3>Professional Information</h3>

              <label>Total Experience (Years)</label>
              <input
                type="number"
                name="total_experience"
                value={form.total_experience}
                onChange={handleChange}
                placeholder="Example: 3.5"
                min="0"
                max="99"
                step="0.1"
              />

              <label>Relevant Experience (Years)</label>
              <input
                type="number"
                name="relevant_experience"
                value={form.relevant_experience}
                onChange={handleChange}
                placeholder="Example: 2.5"
                min="0"
                max="99"
                step="0.1"
              />

              <label>Current CTC (LPA)</label>
              <input
                type="number"
                name="current_ctc"
                value={form.current_ctc}
                onChange={handleChange}
                placeholder="Example: 4.5"
                min="0"
                step="0.01"
              />

              <label>Expected CTC (LPA)</label>
              <input
                type="number"
                name="expected_ctc"
                value={form.expected_ctc}
                onChange={handleChange}
                placeholder="Example: 7.5"
                min="0"
                step="0.01"
              />

              <label>Notice Period</label>
              <select
                name="notice_period"
                value={form.notice_period}
                onChange={handleChange}
              >
                <option value="">Select Notice Period</option>
                <option value="Immediate">Immediate</option>
                <option value="15 Days">15 Days</option>
                <option value="30 Days">30 Days</option>
                <option value="45 Days">45 Days</option>
                <option value="60 Days">60 Days</option>
                <option value="90 Days">90 Days</option>
                <option value="Serving Notice">Serving Notice</option>
              </select>

              {form.notice_period === "Serving Notice" && (
                <>
                  <label>Last Working Day</label>
                  <input
                    type="date"
                    name="last_working_day"
                    value={form.last_working_day}
                    onChange={handleChange}
                  />
                </>
              )}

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
                  <span>Current Location</span>
                  <strong>{profile.current_location || "Not provided"}</strong>
                </div>

                <div>
                  <span>Preferred Location</span>
                  <strong>{profile.preferred_location || "Not provided"}</strong>
                </div>

                <div>
                  <span>Total Experience</span>
                  <strong>
                    {profile.total_experience != null
                      ? `${profile.total_experience} Years`
                      : "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Relevant Experience</span>
                  <strong>
                    {profile.relevant_experience != null
                      ? `${profile.relevant_experience} Years`
                      : "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Current CTC</span>
                  <strong>
                    {profile.current_ctc != null
                      ? `${profile.current_ctc} LPA`
                      : "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Expected CTC</span>
                  <strong>
                    {profile.expected_ctc != null
                      ? `${profile.expected_ctc} LPA`
                      : "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Notice Period</span>
                  <strong>{profile.notice_period || "Not provided"}</strong>
                </div>

                {profile.notice_period === "Serving Notice" && (
                  <div>
                    <span>Last Working Day</span>
                    <strong>
                      {profile.last_working_day || "Not provided"}
                    </strong>
                  </div>
                )}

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
              <p>Unable to load your profile information.</p>
            )
          )}
        </section>

        <ResumeUpload
          user={user}
          profile={profile}
          onResumeUpdated={(resumePath, fileName) =>
            setProfile((current) => ({
              ...current,
              resume_path: resumePath,
              resume_file_name: fileName,
            }))
          }
        />

        <section className="dashboard-card">
          <h2>My Applications</h2>
          <p>
            Track your submitted job applications and check their latest status.
          </p>

          <Link
            to="/my-applications"
            className="dashboard-jobs-btn"
          >
            View My Applications
          </Link>
        </section>

        <section className="dashboard-card">
          <h2>Career Opportunities</h2>
          <p>
            Explore available jobs and find your next opportunity.
          </p>

          <Link to="/" className="dashboard-jobs-btn">
            Explore Jobs
          </Link>
        </section>
      </main>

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
