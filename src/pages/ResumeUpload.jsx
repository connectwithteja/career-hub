
import { useState } from "react";
import { supabase } from "../supabase";

function ResumeUpload({ user, profile, onResumeUpdated }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");

  function handleFileChange(e) {
    const selectedFile = e.target.files?.[0];

    setError("");
    setSuccess("");
    setResumeUrl("");
    setFile(null);

    if (!selectedFile) return;

    // Mobile browsers may return an empty MIME type.
    const fileName = selectedFile.name || "";
    const isPdf =
      fileName.toLowerCase().endsWith(".pdf") &&
      (
        selectedFile.type === "application/pdf" ||
        selectedFile.type === ""
      );

    if (!isPdf) {
      setError("Please select a valid PDF file.");
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Resume size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  async function handleUpload(e) {
    e.preventDefault();

    if (!file || !user) {
      setError("Please select a PDF resume first.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");
    setResumeUrl("");

    const oldPath = profile?.resume_path || null;

    try {
      const newPath = `${user.id}/${crypto.randomUUID()}.pdf`;

      // Upload the new resume to private storage.
      const { error: uploadError } = await supabase.storage
        .from("candidate-resumes")
        .upload(newPath, file, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Save the new file path in the candidate profile.
      const { error: updateError } = await supabase
        .from("candidate_profiles")
        .update({ resume_path: newPath })
        .eq("id", user.id);

      if (updateError) {
        await supabase.storage
          .from("candidate-resumes")
          .remove([newPath]);

        throw updateError;
      }

      // Remove the previous resume after successful replacement.
      if (oldPath && oldPath !== newPath) {
        const { error: deleteError } = await supabase.storage
          .from("candidate-resumes")
          .remove([oldPath]);

        if (deleteError) {
          console.error(
            "Old resume cleanup failed:",
            deleteError.message
          );
        }
      }

      onResumeUpdated(newPath);
      setFile(null);
      setSuccess("Your resume was uploaded successfully!");

      const input = document.getElementById("resume-file");
      if (input) input.value = "";
    } catch (err) {
      console.error("Resume upload error:", err);
      setError(err.message || "Resume upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleViewResume() {
    if (!profile?.resume_path) return;

    setViewing(true);
    setError("");
    setResumeUrl("");

    try {
      const { data, error } = await supabase.storage
        .from("candidate-resumes")
        .createSignedUrl(profile.resume_path, 60);

      if (error) throw error;

      setResumeUrl(data.signedUrl);
    } catch (err) {
      console.error("Resume viewing error:", err);
      setError(err.message || "Unable to open your resume.");
    } finally {
      setViewing(false);
    }
  }

  return (
    <section className="dashboard-card resume-card">
      <h2>My Resume</h2>

      <p>
        Upload your latest resume in PDF format.
        Maximum file size: 5 MB.
      </p>

      {error && (
        <div className="dashboard-error">{error}</div>
      )}

      {success && (
        <div className="dashboard-success">{success}</div>
      )}

      {profile?.resume_path ? (
        <div className="resume-current">
          <span className="resume-file-icon">PDF</span>

          <div>
            <strong>Resume uploaded</strong>
            <p>Your resume is stored securely.</p>
          </div>

          <button
            type="button"
            className="edit-profile-btn"
            onClick={handleViewResume}
            disabled={viewing}
          >
            {viewing ? "Preparing..." : "View Resume"}
          </button>
        </div>
      ) : (
        <p className="resume-empty">
          You haven't uploaded a resume yet.
        </p>
      )}

      {resumeUrl && (
        <p className="resume-link-message">
          <a
            href={resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open your resume
          </a>
          {" "}This secure link expires in 60 seconds.
        </p>
      )}

      <form onSubmit={handleUpload} className="resume-form">
        <label htmlFor="resume-file">
          {profile?.resume_path
            ? "Choose a new resume (PDF)"
            : "Choose your resume (PDF)"}
        </label>

        <input
          id="resume-file"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={uploading}
        />

        {file && (
          <p className="resume-selected">
            Selected: {file.name}
          </p>
        )}

        <button
          type="submit"
          className="dashboard-jobs-btn"
          disabled={!file || uploading}
        >
          {uploading
            ? "Uploading Resume..."
            : profile?.resume_path
              ? "Replace Resume"
              : "Upload Resume"}
        </button>
      </form>
    </section>
  );
}

export default ResumeUpload;
