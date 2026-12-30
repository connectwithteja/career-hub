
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

function parseExperience(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const match = String(value).match(/\d+(\.\d+)?/);

  return match ? Number(match[0]) : null;
}

function displayExperience(value) {
  const years = parseExperience(value);

  if (years === null) return "Not provided";

  return `${years} ${years === 1 ? "Year" : "Years"}`;
}

function isWordResume(resumePath) {
  const extension = resumePath?.split(".").pop()?.toLowerCase();
  return ["doc", "docx"].includes(extension);
}

export default function AdminApplications({
  selectedJobId = null,
  onClearJobFilter = () => {},
}) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [resumeLinks, setResumeLinks] = useState({});
  const [resumeLoadingId, setResumeLoadingId] = useState(null);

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
      console.error("Load applications error:", err);
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  // Applications belonging to the selected job
  const jobApplications = useMemo(() => {
    if (!selectedJobId) return applications;

    return applications.filter(
      (application) =>
        String(application.job_id) === String(selectedJobId)
    );
  }, [applications, selectedJobId]);

  // Application statistics
  const applicationStats = [
    {
      label: "Total Applications",
      value: jobApplications.length,
      status: "all",
    },
    {
      label: "Submitted",
      value: jobApplications.filter(
        (app) => app.status === "submitted"
      ).length,
      status: "submitted",
    },
    {
      label: "Under Review",
      value: jobApplications.filter(
        (app) => app.status === "under_review"
      ).length,
      status: "under_review",
    },
    {
      label: "Shortlisted",
      value: jobApplications.filter(
        (app) => app.status === "shortlisted"
      ).length,
      status: "shortlisted",
    },
    {
      label: "Interviews Scheduled",
      value: jobApplications.filter(
        (app) => app.status === "interview_scheduled"
      ).length,
      status: "interview_scheduled",
    },
    {
      label: "Selected",
      value: jobApplications.filter(
        (app) => app.status === "selected"
      ).length,
      status: "selected",
    },
    {
      label: "Rejected",
      value: jobApplications.filter(
        (app) => app.status === "rejected"
      ).length,
      status: "rejected",
    },
    {
      label: "Withdrawn",
      value: jobApplications.filter(
        (app) => app.status === "withdrawn"
      ).length,
      status: "withdrawn",
    },
  ];

  // Clicking a statistics card filters the applications
  function handleStatClick(status) {
    setStatusFilter(status);
    setError("");
    setSuccess("");

    setTimeout(() => {
      document.getElementById("application-results")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }

  function handleStatKeyDown(e, status) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleStatClick(status);
    }
  }

  // Search by candidate name, email, job title or experience
  const filteredApplications = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    const experienceMatch = search.match(
      /^(\d+(?:\.\d+)?)\s*\+?\s*(?:yoe|years?|yrs?)$/
    );

    const minimumExperience = experienceMatch
      ? Number(experienceMatch[1])
      : null;

    return jobApplications.filter((application) => {
      const totalExperience = parseExperience(
        application.total_experience
      );

      let matchesSearch = true;

      if (minimumExperience !== null) {
        matchesSearch =
          totalExperience !== null &&
          totalExperience >= minimumExperience;
      } else if (search) {
        matchesSearch =
          (application.full_name || "")
            .toLowerCase()
            .includes(search) ||
          (application.email || "")
            .toLowerCase()
            .includes(search) ||
          (application.jobs?.title || "")
            .toLowerCase()
            .includes(search) ||
          String(application.total_experience || "")
            .toLowerCase()
            .includes(search) ||
          String(application.relevant_experience || "")
            .toLowerCase()
            .includes(search);
      }

      const matchesStatus =
        statusFilter === "all" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [jobApplications, searchTerm, statusFilter]);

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
      console.error("Status update error:", err);
      setError(err.message || "Unable to update status.");
    } finally {
      setSavingId(null);
    }
  }

  // Generate resume URL and show useful debugging information
  async function handleResume(id, resumePath) {
    try {
      setError("");
      setSuccess("");
      setResumeLoadingId(id);

      console.log("1. Get Resume clicked");
      console.log("2. Resume path:", resumePath);
      console.log("3. File extension:", resumePath?.split(".").pop());

      const url = await getApplicationResumeUrl(resumePath);

      console.log("4. Signed URL generated:", url);

      if (!url) {
        throw new Error("Supabase did not return a resume URL.");
      }

      setResumeLinks((previous) => ({
        ...previous,
        [id]: url,
      }));

      console.log("5. Resume link updated successfully");
    } catch (err) {
      console.error("Resume URL error:", err);
      setError(
        err.message || "Unable to access the candidate's resume."
      );
    } finally {
      setResumeLoadingId(null);
    }
  }

  async function handleViewProfile(application) {
    try {
      setProfileLoadingId(application.id);
      setError("");

      const candidateProfile =
        await getApplicationCandidateProfile(
          application.candidate_id
        );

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
      <section className="admin-panel" id="manage-applications">
        <div className="admin-panel-heading">
          <div>
            <h2>Manage Applications</h2>
            <p>
              {selectedJobId
                ? "Review candidates who applied for the selected job."
                : "Review candidates and update application statuses."}
            </p>
          </div>

          <button
            type="button"
            className="admin-refresh-btn"
            onClick={loadApplications}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {selectedJobId && (
          <div className="admin-alert">
            Showing applicants for the selected job.

            <button
              type="button"
              onClick={() => {
                onClearJobFilter();
                resetFilters();
              }}
            >
              Show All Applications
            </button>
          </div>
        )}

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
            {/* Clickable Application Statistics */}
            <div className="application-stats-grid">
              {applicationStats.map((stat) => (
                <div
                  className={`application-stat-card ${
                    statusFilter === stat.status ? "active" : ""
                  }`}
                  key={stat.label}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleStatClick(stat.status)}
                  onKeyDown={(e) =>
                    handleStatKeyDown(e, stat.status)
                  }
                  title={`Show ${stat.label.toLowerCase()}`}
                  aria-pressed={statusFilter === stat.status}
                >
                  <h3>{stat.value}</h3>
                  <p>{stat.label}</p>
                </div>
              ))}
            </div>

            {jobApplications.length === 0 ? (
              <div className="admin-empty">
                <h3>No applications found</h3>
                <p>No candidates have applied for this job yet.</p>
              </div>
            ) : (
              <>
                <div className="application-filters">
                  <div className="application-search">
                    <input
                      type="text"
                      placeholder="Search name, email or experience (e.g. 2 yoe)..."
                      value={searchTerm}
                      onChange={(e) =>
                        setSearchTerm(e.target.value)
                      }
                    />
                  </div>

                  <div className="application-status-filter">
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value)
                      }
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

                <div id="application-results">
                  <p className="application-results-count">
                    Showing{" "}
                    <strong>{filteredApplications.length}</strong> of{" "}
                    <strong>{jobApplications.length}</strong> applications
                  </p>

                  {filteredApplications.length === 0 ? (
                    <div className="admin-empty">
                      <h3>No matching applications</h3>
                      <p>
                        Try changing your search or status filter.
                      </p>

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
                            <th>Experience</th>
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
                          {filteredApplications.map((application) => {
                            const wordResume = isWordResume(
                              application.resume_path
                            );

                            return (
                              <Fragment key={application.id}>
                                <tr>
                                  <td>
                                    <strong>
                                      {application.full_name}
                                    </strong>
                                    <small>{application.email}</small>
                                    <small>
                                      {application.phone || "No phone"}
                                    </small>
                                  </td>

                                  <td>
                                    <strong>
                                      {displayExperience(
                                        application.total_experience
                                      )}
                                    </strong>
                                    <small>
                                      Relevant:{" "}
                                      {displayExperience(
                                        application.relevant_experience
                                      )}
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
                                        {wordResume
                                          ? "Download Resume"
                                          : "Open Resume"}
                                      </a>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={
                                          resumeLoadingId === application.id
                                        }
                                        onClick={() =>
                                          handleResume(
                                            application.id,
                                            application.resume_path
                                          )
                                        }
                                      >
                                        {resumeLoadingId === application.id
                                          ? "Generating Link..."
                                          : "Get Resume Link"}
                                      </button>
                                    )}
                                  </td>

                                  <td>
                                    {application.cover_letter ? (
                                      <details>
                                        <summary>View Letter</summary>
                                        <p>
                                          {application.cover_letter}
                                        </p>
                                      </details>
                                    ) : (
                                      "Not provided"
                                    )}
                                  </td>

                                  <td>
                                    <select
                                      aria-label="Application status"
                                      value={application.status}
                                      disabled={
                                        savingId === application.id
                                      }
                                      onChange={(e) =>
                                        handleStatusChange(
                                          application.id,
                                          e.target.value
                                        )
                                      }
                                    >
                                      {statuses.map((status) => (
                                        <option
                                          key={status}
                                          value={status}
                                        >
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
                                    <td colSpan="9">
                                      <div className="admin-notes-panel">
                                        <h3>
                                          Admin Notes —{" "}
                                          {application.full_name}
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
                                          ) : (
                                            (notes[application.id] || [])
                                              .length === 0
                                          ) ? (
                                            <p>No notes added yet.</p>
                                          ) : (
                                            notes[application.id].map(
                                              (item) => (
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
                                              )
                                            )
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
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
