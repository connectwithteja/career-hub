
import { Fragment, useEffect, useMemo, useState } from "react";

import {
  getAllApplications,
  updateApplicationStatus,
  getApplicationResumeUrl,
  getAdminNotes,
  addAdminNote,
  getApplicationCandidateProfile,
} from "../services/adminApplicationService";

import ProfilePreview from "./ProfilePreview";

const statuses = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "selected",
  "rejected",
  "withdrawn",
];

function formatStatus(status) {
  return status.replaceAll("_", " ");
}

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [resumeLinks, setResumeLinks] = useState({});
  const [profile, setProfile] = useState(null);
  const [profileLoadingId, setProfileLoadingId] = useState(null);

  const [openNotesId, setOpenNotesId] = useState(null);
  const [notes, setNotes] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});
  const [notesLoadingId, setNotesLoadingId] = useState(null);
  const [savingNoteId, setSavingNoteId] = useState(null);

  async function loadApplications() {
    try {
      setLoading(true);
      setError("");

      const data = await getAllApplications();
      setApplications(data);
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  // Application statistics
  const applicationStats = [
    {
      label: "Total Applications",
      value: applications.length,
    },
    {
      label: "Submitted",
      value: applications.filter((app) => app.status === "submitted").length,
    },
    {
      label: "Under Review",
      value: applications.filter((app) => app.status === "under_review").length,
    },
    {
      label: "Shortlisted",
      value: applications.filter((app) => app.status === "shortlisted").length,
    },
    {
      label: "Interviews Scheduled",
      value: applications.filter(
        (app) => app.status === "interview_scheduled"
      ).length,
    },
    {
      label: "Selected",
      value: applications.filter((app) => app.status === "selected").length,
    },
    {
      label: "Rejected",
      value: applications.filter((app) => app.status === "rejected").length,
    },
  ];

  // Search and filter applications
  const filteredApplications = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesSearch =
        !search ||
        (application.full_name || "").toLowerCase().includes(search) ||
        (application.email || "").toLowerCase().includes(search) ||
        (application.jobs?.title || "").toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "all" || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, searchTerm, statusFilter]);

  function resetFilters() {
    setSearchTerm("");
    setStatusFilter("all");
  }

  async function handleStatusChange(id, status) {
    try {
      setSavingId(id);
      setError("");
      setSuccess("");

      await updateApplicationStatus(id, status);

      setApplications((previous) =>
        previous.map((application) =>
          application.id === id
            ? { ...application, status }
            : application
        )
      );

      setSuccess("Application status updated successfully!");
    } catch (err) {
      setError(err.message || "Unable to update status.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleResume(id, resumePath) {
    try {
      setError("");

      const url = await getApplicationResumeUrl(resumePath);

      setResumeLinks((previous) => ({
        ...previous,
        [id]: url,
      }));
    } catch (err) {
      setError(err.message || "Unable to access resume.");
    }
  }

  async function handleViewProfile(application) {
    try {
      setProfileLoadingId(application.id);
      setError("");

      const candidateProfile =
        await getApplicationCandidateProfile(application.candidate_id);

      setProfile(candidateProfile);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to load candidate profile.");
    } finally {
      setProfileLoadingId(null);
    }
  }

  async function toggleNotes(applicationId) {
    if (openNotesId === applicationId) {
      setOpenNotesId(null);
      return;
    }

    setOpenNotesId(applicationId);
    setError("");

    try {
      setNotesLoadingId(applicationId);

      const data = await getAdminNotes(applicationId);

      setNotes((previous) => ({
        ...previous,
        [applicationId]: data,
      }));
    } catch (err) {
      setError(err.message || "Unable to load admin notes.");
    } finally {
      setNotesLoadingId(null);
    }
  }

  function handleNoteChange(applicationId, value) {
    setNoteDrafts((previous) => ({
      ...previous,
      [applicationId]: value,
    }));
  }

  async function handleAddNote(applicationId) {
    const note = noteDrafts[applicationId] || "";

    if (!note.trim()) {
      setError("Please enter a note before saving.");
      return;
    }

    try {
      setSavingNoteId(applicationId);
      setError("");
      setSuccess("");

      await addAdminNote(applicationId, note);

      const updatedNotes = await getAdminNotes(applicationId);

      setNotes((previous) => ({
        ...previous,
        [applicationId]: updatedNotes,
      }));

      setNoteDrafts((previous) => ({
        ...previous,
        [applicationId]: "",
      }));

      setSuccess("Admin note saved successfully!");
    } catch (err) {
      setError(err.message || "Unable to save admin note.");
    } finally {
      setSavingNoteId(null);
    }
  }

  return (
    <>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Manage Applications</h2>
            <p>
              Review candidates and update application statuses.
            </p>
          </div>

          <button
            className="admin-refresh-btn"
            onClick={loadApplications}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="admin-alert error">{error}</div>
        )}

        {success && (
          <div className="admin-alert success">{success}</div>
        )}

        {loading ? (
          <p>Loading applications...</p>
        ) : (
          <>
            <div className="application-stats-grid">
              {applicationStats.map((stat) => (
                <div className="application-stat-card" key={stat.label}>
                  <h3>{stat.value}</h3>
                  <p>{stat.label}</p>
                </div>
              ))}
            </div>

            {applications.length === 0 ? (
              <div className="admin-empty">
                <h3>No applications found</h3>
              </div>
            ) : (
              <>
                {/* Search and Filters */}
                <div className="application-filters">
                  <div className="application-search">
                    <input
                      type="text"
                      placeholder="Search candidate name, email or job title..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  <div className="application-status-filter">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      aria-label="Filter applications by status"
                    >
                      <option value="all">All Statuses</option>

                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    className="application-reset-btn"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </button>
                </div>

                <p className="application-results-count">
                  Showing <strong>{filteredApplications.length}</strong> of{" "}
                  <strong>{applications.length}</strong> applications
                </p>

                {filteredApplications.length === 0 ? (
                  <div className="admin-empty">
                    <h3>No matching applications</h3>
                    <p>Try changing your search or status filter.</p>
                    <button
                      type="button"
                      className="application-reset-btn"
                      onClick={resetFilters}
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>Job</th>
                          <th>Applied Date</th>
                          <th>Resume</th>
                          <th>Cover Letter</th>
                          <th>Status</th>
                          <th>Profile</th>
                          <th>Admin Notes</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredApplications.map((application) => (
                          <Fragment key={application.id}>
                            <tr>
                              <td>
                                <strong>{application.full_name}</strong>
                                <small>{application.email}</small>
                                <small>
                                  {application.phone || "No phone"}
                                </small>
                              </td>

                              <td>
                                <strong>
                                  {application.jobs?.title || "Job"}
                                </strong>
                                <small>
                                  {application.jobs?.company_name}
                                </small>
                              </td>

                              <td>
                                {application.applied_at
                                  ? new Date(
                                      application.applied_at
                                    ).toLocaleDateString()
                                  : "-"}
                              </td>

                              <td>
                                {!application.resume_path ? (
                                  "No resume"
                                ) : resumeLinks[application.id] ? (
                                  <a
                                    href={resumeLinks[application.id]}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    Open Resume
                                  </a>
                                ) : (
                                  <button
                                    onClick={() =>
                                      handleResume(
                                        application.id,
                                        application.resume_path
                                      )
                                    }
                                  >
                                    Get Resume Link
                                  </button>
                                )}
                              </td>

                              <td>
                                {application.cover_letter ? (
                                  <details>
                                    <summary>View Letter</summary>
                                    <p>{application.cover_letter}</p>
                                  </details>
                                ) : (
                                  "Not provided"
                                )}
                              </td>

                              <td>
                                <select
                                  aria-label="Application status"
                                  value={application.status}
                                  disabled={savingId === application.id}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      application.id,
                                      e.target.value
                                    )
                                  }
                                >
                                  {statuses.map((status) => (
                                    <option key={status} value={status}>
                                      {formatStatus(status)}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td>
                                <button
                                  type="button"
                                  disabled={
                                    profileLoadingId === application.id
                                  }
                                  onClick={() =>
                                    handleViewProfile(application)
                                  }
                                >
                                  {profileLoadingId === application.id
                                    ? "Loading..."
                                    : "View Profile"}
                                </button>
                              </td>

                              <td>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleNotes(application.id)
                                  }
                                >
                                  {openNotesId === application.id
                                    ? "Hide Notes"
                                    : "View / Add Notes"}
                                </button>
                              </td>
                            </tr>

                            {openNotesId === application.id && (
                              <tr>
                                <td colSpan="8">
                                  <div className="admin-notes-panel">
                                    <h3>
                                      Admin Notes — {application.full_name}
                                    </h3>

                                    <div className="admin-field">
                                      <label>
                                        Write a private recruitment note
                                      </label>

                                      <textarea
                                        rows="3"
                                        value={
                                          noteDrafts[application.id] || ""
                                        }
                                        onChange={(e) =>
                                          handleNoteChange(
                                            application.id,
                                            e.target.value
                                          )
                                        }
                                        placeholder="Example: Candidate has strong SQL skills. Schedule technical interview."
                                      />
                                    </div>

                                    <button
                                      type="button"
                                      className="admin-submit-btn"
                                      disabled={
                                        savingNoteId === application.id
                                      }
                                      onClick={() =>
                                        handleAddNote(application.id)
                                      }
                                    >
                                      {savingNoteId === application.id
                                        ? "Saving..."
                                        : "Add Note"}
                                    </button>

                                    <div className="admin-notes-list">
                                      <h4>Previous Notes</h4>

                                      {notesLoadingId === application.id ? (
                                        <p>Loading notes...</p>
                                      ) : (notes[application.id] || []).length === 0 ? (
                                        <p>No notes added yet.</p>
                                      ) : (
                                        notes[application.id].map((item) => (
                                          <div
                                            className="admin-note-item"
                                            key={item.id}
                                          >
                                            <p>{item.note}</p>

                                            <small>
                                              Added on{" "}
                                              {new Date(
                                                item.created_at
                                              ).toLocaleString()}
                                            </small>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>

      {profile && (
        <ProfilePreview
          profile={profile}
          onClose={() => setProfile(null)}
        />
      )}
    </>
  );
}
