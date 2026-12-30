
import { useEffect, useMemo, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminInterviews from "./pages/AdminInterviews";
import MyInterviews from "./pages/MyInterviews";
import JobDetails from "./pages/JobDetails";
import ApplyJob from "./pages/ApplyJob";
import MyApplications from "./pages/MyApplications";
import Notifications from "./pages/Notifications";

import AdminRoute from "./components/AdminRoute";
import NotificationBell from "./components/NotificationBell";

import { useAuth } from "./Context/AuthContext";
import { getPublicJobs } from "./services/jobService";
import { checkIsAdmin } from "./services/adminService";

import "./App.css";

const categories = [
  { name: "All Jobs", icon: "▦" },
  { name: "IT", icon: "⌘" },
  { name: "HR", icon: "♙" },
  { name: "Finance", icon: "₹" },
];

function Home() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useLocation();

  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("All Jobs");
  const [activeSection, setActiveSection] = useState("open");

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");

  // Identify whether the logged-in user is an admin.
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      try {
        const adminStatus = await checkIsAdmin();

        if (active) {
          setIsAdmin(adminStatus);
        }
      } catch (error) {
        console.error("Unable to verify admin status:", error);

        if (active) {
          setIsAdmin(false);
        }
      }
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    async function loadJobs() {
      setLoadingJobs(true);
      setJobsError("");

      try {
        const data = await getPublicJobs();
        setJobs(data || []);
      } catch (error) {
        console.error("Error loading jobs:", error);
        setJobsError("Unable to load jobs. Please try again.");
      } finally {
        setLoadingJobs(false);
      }
    }

    loadJobs();
  }, []);

  // Handle navigation from HR Dashboard to the public jobs section.
  useEffect(() => {
    if (routerLocation.hash !== "#jobs") return;

    setActiveSection("open");
    setCategory("All Jobs");
    setSearch("");
    setLocation("");

    const timer = window.setTimeout(() => {
      document.getElementById("jobs")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [routerLocation.pathname, routerLocation.hash]);

  const openJobsList = useMemo(
    () => jobs.filter((job) => job.status === "open"),
    [jobs]
  );

  const holdJobsList = useMemo(
    () => jobs.filter((job) => job.status === "hold"),
    [jobs]
  );

  const closedJobsList = useMemo(
    () => jobs.filter((job) => job.status === "closed"),
    [jobs]
  );

  const openJobs = openJobsList.length;
  const holdJobs = holdJobsList.length;
  const closedJobs = closedJobsList.length;

  const sectionJobs = useMemo(() => {
    if (activeSection === "hold") return holdJobsList;
    if (activeSection === "closed") return closedJobsList;
    return openJobsList;
  }, [
    activeSection,
    openJobsList,
    holdJobsList,
    closedJobsList,
  ]);

  const filteredJobs = useMemo(() => {
    return sectionJobs.filter((job) => {
      const jobSkills = Array.isArray(job.skills)
        ? job.skills.join(" ")
        : "";

      const matchesSearch = [
        job.title,
        job.company_name,
        job.department,
        jobSkills,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesLocation = (job.location || "")
        .toLowerCase()
        .includes(location.trim().toLowerCase());

      const matchesCategory =
        activeSection !== "open" ||
        category === "All Jobs" ||
        (job.department || "").toLowerCase() ===
          category.toLowerCase();

      return matchesSearch && matchesLocation && matchesCategory;
    });
  }, [
    sectionJobs,
    search,
    location,
    category,
    activeSection,
  ]);

  const scrollToJobs = () => {
    setActiveSection("open");
    setCategory("All Jobs");

    document.getElementById("jobs")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const selectSection = (section) => {
    setActiveSection(section);
    setCategory("All Jobs");

    document.getElementById("jobs")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const formatPostedDate = (date) => {
    if (!date) return "Recently posted";

    const postedDate = new Date(date);

    if (Number.isNaN(postedDate.getTime())) {
      return "Recently posted";
    }

    return `Posted ${postedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
  };

  // Admin: open Manage Applications filtered by this job.
  // Candidate/public visitor: open the job details page.
  const handleJobTitleClick = (job) => {
    if (isAdmin) {
      navigate(
        `/admin?section=applications&jobId=${encodeURIComponent(job.id)}`
      );
    } else {
      navigate(`/jobs/${job.id}`);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to log out. Please try again.");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setLocation("");
    setCategory("All Jobs");
  };

  const sectionTitle =
    activeSection === "hold"
      ? "Jobs on Hold"
      : activeSection === "closed"
      ? "Closed Jobs"
      : "Explore Job Openings";

  const sectionDescription =
    activeSection === "hold"
      ? "These opportunities are temporarily paused."
      : activeSection === "closed"
      ? "Explore previously advertised opportunities."
      : "Discover opportunities that match your ambitions.";

  return (
    <div className="app">
      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">TB</span>
          <span>
            Talent<strong>Bridge</strong>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>

          <a href="#jobs" onClick={() => selectSection("open")}>
            Find Jobs
          </a>

          <a href="#jobs" onClick={() => selectSection("hold")}>
            Jobs on Hold
          </a>

          <a href="#jobs" onClick={() => selectSection("closed")}>
            Closed Jobs
          </a>

          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <NotificationBell />

              <button
                className="login-btn"
                onClick={() =>
                  navigate(isAdmin ? "/admin" : "/dashboard")
                }
              >
                {isAdmin ? "HR Dashboard" : "My Dashboard"}
              </button>

              <button className="signup-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => navigate("/login")}
              >
                Login
              </button>

              <button
                className="signup-btn"
                onClick={() => navigate("/register")}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              YOUR CAREER JOURNEY STARTS HERE
            </span>

            <h1>
              Connecting Talent
              <br />
              with <span>Opportunities.</span>
            </h1>

            <p>
              Discover exciting career opportunities, explore
              job openings and take the next step towards
              your professional future with TalentBridge.
            </p>

            <div className="hero-buttons">
              <button className="primary-btn" onClick={scrollToJobs}>
                Explore Jobs <span>→</span>
              </button>

              <a href="#about" className="secondary-btn">
                Learn More
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>{openJobs.toString().padStart(2, "0")}+</strong>
                <span>Active Openings</span>
              </div>

              <div>
                <strong>{holdJobs.toString().padStart(2, "0")}+</strong>
                <span>Jobs on Hold</span>
              </div>

              <div>
                <strong>{closedJobs.toString().padStart(2, "0")}+</strong>
                <span>Closed Jobs</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-circle">
              <div className="visual-card main-visual-card">
                <div className="visual-icon">💼</div>
                <h3>Your Next Opportunity</h3>
                <p>Find a role that matches your skills.</p>

                <div className="visual-progress">
                  <span></span>
                </div>

                <small>New opportunities await you</small>
              </div>

              <div className="floating-card floating-one">
                <span className="float-icon">✓</span>
                <div>
                  <strong>Career Growth</strong>
                  <small>Start your journey</small>
                </div>
              </div>

              <div className="floating-card floating-two">
                <span className="float-icon">★</span>
                <div>
                  <strong>Find Your Match</strong>
                  <small>Explore opportunities</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="search-section">
          <div className="search-heading">
            <h2>Find Your Perfect Job</h2>
            <p>
              Search opportunities based on your skills and location.
            </p>
          </div>

          <div className="search-box">
            <div className="search-field">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Job title, company or skills"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    document.getElementById("jobs")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }
                }}
              />
            </div>

            <div className="search-divider"></div>

            <div className="search-field">
              <span>⌖</span>
              <input
                type="text"
                placeholder="Enter location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    document.getElementById("jobs")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }
                }}
              />
            </div>

            <button
              className="search-btn"
              onClick={() =>
                document.getElementById("jobs")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              Search Jobs
            </button>
          </div>
        </section>

        <section className="jobs-section" id="jobs">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CAREER OPPORTUNITIES</span>
              <h2>{sectionTitle}</h2>
              <p>{sectionDescription}</p>
            </div>
          </div>

          <div className="job-tabs">
            <button
              className={activeSection === "open" ? "tab active" : "tab"}
              onClick={() => selectSection("open")}
            >
              Available Jobs <span>{openJobs}</span>
            </button>

            <button
              className={activeSection === "hold" ? "tab active" : "tab"}
              onClick={() => selectSection("hold")}
            >
              Jobs on Hold <span>{holdJobs}</span>
            </button>

            <button
              className={activeSection === "closed" ? "tab active" : "tab"}
              onClick={() => selectSection("closed")}
            >
              Closed Jobs <span>{closedJobs}</span>
            </button>
          </div>

          {activeSection === "open" && (
            <div className="category-filters">
              {categories.map((item) => (
                <button
                  key={item.name}
                  onClick={() => setCategory(item.name)}
                  className={
                    category === item.name
                      ? "category-chip selected"
                      : "category-chip"
                  }
                >
                  <span>{item.icon}</span> {item.name}
                </button>
              ))}
            </div>
          )}

          <div className="jobs-grid">
            {loadingJobs ? (
              <div className="empty-state">
                <h3>Loading opportunities...</h3>
                <p>Please wait while we fetch the latest jobs.</p>
              </div>
            ) : jobsError ? (
              <div className="empty-state">
                <h3>Unable to load jobs</h3>
                <p>{jobsError}</p>

                <button
                  className="secondary-btn"
                  onClick={() => window.location.reload()}
                >
                  Try Again
                </button>
              </div>
            ) : filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="job-card-top">
                    <div className="company-logo">
                      {(job.company_name || "C")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <span className={`status ${job.status}`}>
                      ●{" "}
                      {job.status === "open"
                        ? "Open"
                        : job.status === "hold"
                        ? "On Hold"
                        : "Closed"}
                    </span>
                  </div>

                  <h3>
                    <button
                      type="button"
                      className="job-title-link"
                      onClick={() => handleJobTitleClick(job)}
                      title={
                        isAdmin
                          ? "View candidates who applied for this job"
                          : "View job details"
                      }
                    >
                      {job.title}
                    </button>
                  </h3>

                  <p className="company-name">
                    {job.company_name || "Company"}
                  </p>

                  <div className="job-meta">
                    {job.location && <span>⌖ {job.location}</span>}
                    {job.experience && <span>◷ {job.experience}</span>}
                    {job.employment_type && (
                      <span>▣ {job.employment_type}</span>
                    )}
                    {job.department && <span>◇ {job.department}</span>}
                  </div>

                  {job.salary && (
                    <div className="job-salary">
                      <span>Annual Salary</span>
                      <strong>{job.salary}</strong>
                    </div>
                  )}

                  {Array.isArray(job.skills) && job.skills.length > 0 && (
                    <div className="skill-list">
                      {job.skills.map((skill, index) => (
                        <span key={`${skill}-${index}`}>{skill}</span>
                      ))}
                    </div>
                  )}

                  <div className="job-card-footer">
                    <span>{formatPostedDate(job.created_at)}</span>

                    {!isAdmin && job.status !== "open" && (
                      <span className="job-unavailable-label">
                        {job.status === "hold"
                          ? "Temporarily On Hold"
                          : "Applications Closed"}
                      </span>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">
                <span>⌕</span>

                <h3>
                  {activeSection === "hold"
                    ? "No jobs currently on hold"
                    : activeSection === "closed"
                    ? "No closed jobs available"
                    : "No jobs found"}
                </h3>

                <p>
                  {activeSection === "hold"
                    ? "There are currently no paused opportunities. Please check back later."
                    : activeSection === "closed"
                    ? "There are currently no closed job postings."
                    : "Try changing your search or category filters."}
                </p>

                {(search || location || category !== "All Jobs") && (
                  <button
                    className="secondary-btn"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="about-icon">✦</div>
          <span className="eyebrow">ABOUT TALENTBRIDGE</span>

          <h2>
            Building Connections.
            <br />
            <span>Creating Opportunities.</span>
          </h2>

          <p>
            TalentBridge brings job seekers and career opportunities
            together in one place. Our goal is to make discovering
            and applying for opportunities simple and accessible.
          </p>

          <button className="primary-btn" onClick={scrollToJobs}>
            Explore Opportunities →
          </button>
        </section>

        <section className="cta-section">
          <div>
            <span className="eyebrow">
              YOUR NEXT CHAPTER STARTS HERE
            </span>

            <h2>Ready to take the next step?</h2>

            <p>
              Explore the latest openings and find your opportunity.
            </p>
          </div>

          <button className="cta-btn" onClick={scrollToJobs}>
            Browse Jobs →
          </button>
        </section>
      </main>

      <footer className="footer" id="contact">
        <div className="footer-top">
          <div>
            <a href="#home" className="brand footer-brand">
              <span className="brand-icon">TB</span>
              <span>
                Talent<strong>Bridge</strong>
              </span>
            </a>

            <p>Connecting Talent with Opportunities.</p>
          </div>

          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="#jobs" onClick={() => selectSection("open")}>
              Find Jobs
            </a>
            <a href="#jobs" onClick={() => selectSection("hold")}>
              Jobs on Hold
            </a>
            <a href="#jobs" onClick={() => selectSection("closed")}>
              Closed Jobs
            </a>
            <a href="#about">About Us</a>
            <a href="mailto:tejashwinivijay48@gmail.com">
              Contact Us
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} TalentBridge.
            All rights reserved.
          </span>

          <span>Connecting Talent with Opportunities.</span>
        </div>
      </footer>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const [roleStatus, setRoleStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    async function checkRole() {
      if (loading) return;

      if (!user) {
        setRoleStatus("candidate");
        return;
      }

      setRoleStatus("checking");

      try {
        const isAdmin = await checkIsAdmin();

        if (active) {
          setRoleStatus(isAdmin ? "admin" : "candidate");
        }
      } catch (error) {
        console.error("Unable to verify user role:", error);

        if (active) {
          setRoleStatus("error");
        }
      }
    }

    checkRole();

    return () => {
      active = false;
    };
  }, [user, loading]);

  if (loading || roleStatus === "checking") {
    return <div>Checking authentication...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roleStatus === "error") {
    return (
      <div>
        Unable to verify your account permissions. Please try again.
      </div>
    );
  }

  if (roleStatus === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />

      <Route path="/jobs/:id" element={<JobDetails />} />

      <Route
        path="/apply/:id"
        element={
          <ProtectedRoute>
            <ApplyJob />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-applications"
        element={
          <ProtectedRoute>
            <MyApplications />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-interviews"
        element={
          <ProtectedRoute>
            <MyInterviews />
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/interviews"
        element={
          <AdminRoute>
            <AdminInterviews />
          </AdminRoute>
        }
      />
    </Routes>
  );
}

export default App;
