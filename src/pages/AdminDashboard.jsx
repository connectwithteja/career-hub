
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

import {
  getAllJobs,
  createJob,
  updateJob,
  deleteJob,
} from "../services/adminJobService";

import "./AdminDashboard.css";

import AdminApplications from "../components/AdminApplications";


const initialForm = {
  title: "",
  company_name: "Career Hub",
  department: "",
  location: "",
  employment_type: "Full-time",
  work_mode: "On-site",
  experience: "",
  salary: "",
  openings: 1,
  description: "",
  responsibilities: "",
  requirements: "",
  skills: "",
  status: "open",
  last_date_to_apply: "",
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadJobs() {
    try {
      setLoading(true);
      setError("");

      const data = await getAllJobs();
      setJobs(data);
    } catch (err) {
      console.error(err);
      setError("Unable to load jobs. Please check your permissions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "openings" ? Number(value) : value,
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.title.trim() ||
      !form.location.trim() ||
      !form.description.trim()
    ) {
      setError("Please fill in the job title, location and description.");
      return;
    }

    if (!Number.isInteger(form.openings) || form.openings < 1) {
      setError("Number of openings must be at least 1.");
      return;
    }

    const jobData = {
      ...form,
      skills: form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
      last_date_to_apply: form.last_date_to_apply || null,
    };

    delete jobData.created_by;

    try {
      setSaving(true);

      if (editingId) {
        await updateJob(editingId, jobData);
        setSuccess("Job updated successfully!");
      } else {
        await createJob(jobData);
        setSuccess("New job posted successfully!");
      }

      resetForm();
      await loadJobs();
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to save the job.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(job) {
    setEditingId(job.id);

    setForm({
      title: job.title || "",
      company_name: job.company_name || "Career Hub",
      department: job.department || "",
      location: job.location || "",
      employment_type: job.employment_type || "Full-time",
      work_mode: job.work_mode || "On-site",
      experience: job.experience || "",
      salary: job.salary || "",
      openings: job.openings || 1,
      description: job.description || "",
      responsibilities: job.responsibilities || "",
      requirements: job.requirements || "",
      skills: Array.isArray(job.skills)
        ? job.skills.join(", ")
        : "",
      status: job.status || "open",
      last_date_to_apply: job.last_date_to_apply || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleStatusChange(job, status) {
    try {
      setError("");
      setSuccess("");

      await updateJob(job.id, { status });

      setSuccess(`Job status changed to ${status}.`);
      await loadJobs();
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to update job status.");
    }
  }

  async function handleDelete(job) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteJob(job.id);

      setSuccess("Job deleted successfully.");
      await loadJobs();
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to delete job.");
    }
  }

  async function handleLogout() {
    try {
      await logout();
      window.location.href = "/";
    } catch (err) {
      console.error(err);
      setError("Unable to log out. Please try again.");
    }
  }

  const openCount = jobs.filter((job) => job.status === "open").length;
  const holdCount = jobs.filter((job) => job.status === "hold").length;
  const closedCount = jobs.filter((job) => job.status === "closed").length;

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-brand">
          <span className="brand-icon">CH</span>
          <div>
            <h2>Career Hub</h2>
            <p>HR Administration</p>
          </div>
        </div>

        <div className="admin-user">
          <span>{user?.email}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="admin-container">
        <div className="admin-heading">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>HR Dashboard</h1>
            <p>Manage job opportunities and recruitment openings.</p>
          </div>
        </div>

        {/* Statistics */}
        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Jobs</span>
            <strong>{jobs.length}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Open Jobs</span>
            <strong>{openCount}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Jobs on Hold</span>
            <strong>{holdCount}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Closed Jobs</span>
            <strong>{closedCount}</strong>
          </div>
        </section>

        {/* Messages */}
        {error && <div className="admin-alert error">{error}</div>}
        {success && <div className="admin-alert success">{success}</div>}

        {/* Job Form */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>{editingId ? "Edit Job" : "Post a New Job"}</h2>
              <p>Enter the details of the job opportunity.</p>
            </div>

            {editingId && (
              <button
                type="button"
                className="admin-cancel-btn"
                onClick={resetForm}
              >
                Cancel Editing
              </button>
            )}
          </div>

          <form className="admin-job-form" onSubmit={handleSubmit}>
            <div className="admin-form-grid">
              <div className="admin-field">
                <label>Job Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Junior Data Analyst"
                  required
                />
              </div>

              <div className="admin-field">
                <label>Company Name</label>
                <input
                  name="company_name"
                  value={form.company_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="admin-field">
                <label>Department</label>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                >
                  <option value="">Select Department</option>
                  <option value="IT">IT</option>
                  <option value="HR">HR</option>
                  <option value="Finance">Finance</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Sales">Sales</option>
                  <option value="Operations">Operations</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Location *</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Bengaluru"
                  required
                />
              </div>

              <div className="admin-field">
                <label>Employment Type</label>
                <select
                  name="employment_type"
                  value={form.employment_type}
                  onChange={handleChange}
                >
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Internship</option>
                  <option>Contract</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Work Mode</label>
                <select
                  name="work_mode"
                  value={form.work_mode}
                  onChange={handleChange}
                >
                  <option>On-site</option>
                  <option>Remote</option>
                  <option>Hybrid</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Experience</label>
                <input
                  name="experience"
                  value={form.experience}
                  onChange={handleChange}
                  placeholder="e.g. 0-2 Years"
                />
              </div>

              <div className="admin-field">
                <label>Salary</label>
                <input
                  name="salary"
                  value={form.salary}
                  onChange={handleChange}
                  placeholder="e.g. ₹3-5 LPA"
                />
              </div>

              <div className="admin-field">
                <label>Number of Openings</label>
                <input
                  type="number"
                  name="openings"
                  min="1"
                  value={form.openings}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="admin-field">
                <label>Last Date to Apply</label>
                <input
                  type="date"
                  name="last_date_to_apply"
                  value={form.last_date_to_apply}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Job Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="open">Open</option>
                  <option value="hold">Hold</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Skills (comma separated)</label>
                <input
                  name="skills"
                  value={form.skills}
                  onChange={handleChange}
                  placeholder="SQL, Excel, Python, Power BI"
                />
              </div>
            </div>

            <div className="admin-field">
              <label>Job Description *</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="4"
                placeholder="Describe the job role..."
                required
              />
            </div>

            <div className="admin-field">
              <label>Responsibilities</label>
              <textarea
                name="responsibilities"
                value={form.responsibilities}
                onChange={handleChange}
                rows="3"
                placeholder="Describe the responsibilities..."
              />
            </div>

            <div className="admin-field">
              <label>Requirements</label>
              <textarea
                name="requirements"
                value={form.requirements}
                onChange={handleChange}
                rows="3"
                placeholder="Describe the qualifications and requirements..."
              />
            </div>

            <div className="admin-form-actions">
              <button
                type="submit"
                className="admin-submit-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Job"
                  : "Publish Job"}
              </button>

              <button
                type="button"
                className="admin-cancel-btn"
                onClick={resetForm}
              >
                Clear Form
              </button>
            </div>
          </form>
        </section>

        {/* Jobs Table */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Manage Job Postings</h2>
              <p>View and manage all recruitment openings.</p>
            </div>

            <button
              className="admin-refresh-btn"
              onClick={loadJobs}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p>Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <div className="admin-empty">
              <h3>No job postings yet</h3>
              <p>Use the form above to publish your first job.</p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Department</th>
                    <th>Location</th>
                    <th>Openings</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {jobs.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <strong>{job.title}</strong>
                        <small>{job.company_name}</small>
                      </td>

                      <td>{job.department || "-"}</td>
                      <td>{job.location}</td>
                      <td>{job.openings}</td>

                      <td>
                        <span className={`admin-status ${job.status}`}>
                          {job.status}
                        </span>
                      </td>

                      <td>
                        <div className="admin-actions">
                          <button onClick={() => handleEdit(job)}>
                            Edit
                          </button>

                          {job.status === "open" ? (
                            <button
                              onClick={() => handleStatusChange(job, "hold")}
                            >
                              Hold
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatusChange(job, "open")}
                            >
                              Reopen
                            </button>
                          )}

                          <button
                            className="delete-action"
                            onClick={() => handleDelete(job)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {/* Application Management */}
        <AdminApplications />
      </main>
    </div>
  );
}
