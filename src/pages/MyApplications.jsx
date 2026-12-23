
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase";

import {
  getMyApplications,
  getApplicationStatusHistory,
} from "../services/applicationService";

import "./MyApplications.css";

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [statusHistory, setStatusHistory] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let channel;
    let isMounted = true;

    async function loadApplications() {
      try {
        if (isMounted) {
          setLoading(true);
          setError("");
        }

        const data = await getMyApplications();

        const historyResults = await Promise.all(
          data.map(async (application) => {
            try {
              const history = await getApplicationStatusHistory(
                application.id
              );

              return [application.id, history];
            } catch (err) {
              console.error(
                "Error loading application history:",
                err
              );

              return [application.id, []];
            }
          })
        );

        if (isMounted) {
          setApplications(data);
          setStatusHistory(Object.fromEntries(historyResults));
        }
      } catch (err) {
        console.error("Error loading applications:", err);

        if (isMounted) {
          setError(err.message || "Unable to load your applications.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadApplications();

    channel = supabase
      .channel("candidate-applications")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "applications",
        },
        () => {
          loadApplications();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatStatus = (status) => {
    const labels = {
      submitted: "Submitted",
      under_review: "Under Review",
      shortlisted: "Shortlisted",
      interview_scheduled: "Interview Scheduled",
      selected: "Selected",
      rejected: "Rejected",
      withdrawn: "Withdrawn",
    };

    return labels[status] || status;
  };

  const getJobDetails = (application) => {
    const job = Array.isArray(application.jobs)
      ? application.jobs[0]
      : application.jobs;

    return job || null;
  };

  return (
    <div className="my-applications-page">
      <header className="applications-navbar">
        <Link to="/" className="applications-brand">
          TalentBridge
        </Link>

        <Link to="/dashboard" className="applications-dashboard-link">
          My Dashboard
        </Link>
      </header>

      <main className="applications-container">
        <div className="applications-heading">
          <span>YOUR CAREER JOURNEY</span>
          <h1>My Applications</h1>
          <p>
            Track the progress of the jobs you have applied for.
          </p>
        </div>

        <div className="applications-summary">
          <div>
            <strong>{applications.length}</strong>
            <span>Total Applications</span>
          </div>
        </div>

        {loading ? (
          <div className="applications-message">
            Loading your applications...
          </div>
        ) : error ? (
          <div className="applications-error">{error}</div>
        ) : applications.length === 0 ? (
          <div className="applications-empty">
            <h2>No applications yet</h2>
            <p>
              You haven't applied for any jobs. Explore available
              opportunities and submit your first application.
            </p>

            <Link to="/" className="applications-browse-btn">
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="applications-list">
            {applications.map((application) => {
              const job = getJobDetails(application);
              const history = statusHistory[application.id] || [];

              return (
                <article
                  className="application-card"
                  key={application.id}
                >
                  <div className="application-card-top">
                    <div>
                      <h2>
                        {job?.title || "Job no longer available"}
                      </h2>

                      <p className="application-company">
                        {job?.company_name || "Company unavailable"}
                      </p>
                    </div>

                    <span
                      className={`application-status status-${application.status}`}
                    >
                      {formatStatus(application.status)}
                    </span>
                  </div>

                  <div className="application-details">
                    <span>
                      📍 {job?.location || "Location unavailable"}
                    </span>

                    <span>
                      💼 {job?.employment_type || "Not specified"}
                    </span>

                    <span>
                      📅 Applied on {formatDate(application.applied_at)}
                    </span>
                  </div>

                  <div className="application-status-timeline">
                    <h3>Application Status History</h3>

                    <div className="timeline-item">
                      <span className="timeline-dot"></span>

                      <div>
                        <strong>Application Submitted</strong>
                        <p>{formatDate(application.applied_at)}</p>
                      </div>
                    </div>

                    {history.map((item) => (
                      <div className="timeline-item" key={item.id}>
                        <span className="timeline-dot"></span>

                        <div>
                          <strong>
                            {formatStatus(item.new_status)}
                          </strong>

                          <p>{formatDate(item.created_at)}</p>
                        </div>
                      </div>
                    ))}

                    {history.length === 0 && (
                      <p className="timeline-empty">
                        No further status changes recorded yet.
                      </p>
                    )}
                  </div>

                  <div className="application-card-footer">
                    <span>
                      Application ID: #{application.id}
                    </span>

                    {job && (
                      <Link to={`/jobs/${application.job_id}`}>
                        View Job Details →
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
