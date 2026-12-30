
import { useState } from "react";
import { supabase } from "../supabase";

function createUniqueFileName() {
  const browserCrypto = globalThis.crypto;

  if (browserCrypto?.randomUUID) {
    return browserCrypto.randomUUID();
  }

  if (browserCrypto?.getRandomValues) {
    const values = new Uint32Array(4);
    browserCrypto.getRandomValues(values);

    return Array.from(values)
      .map((value) => value.toString(16))
      .join("");
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const allowedFormats = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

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

    const extension = selectedFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!allowedFormats[extension]) {
      setError("Please select a PDF, DOC, or DOCX resume.");
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Resume size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty. Please choose another file.");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  async function handleUpload(e) {
    e.preventDefault();

    if (!file || !user) {
      setError("Please select your resume first.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");
    setResumeUrl("");

    let newPath = null;

    try {
      const extension = file.name.split(".").pop().toLowerCase();
      const contentType = allowedFormats[extension];

      const originalFileName = file.name;
      const uniqueName = createUniqueFileName();

      newPath = `${user.id}/${uniqueName}.${extension}`;

      // Upload resume to Supabase Storage.
      const { error: uploadError } = await supabase.storage
        .from("candidate-resumes")
        .upload(newPath, file, {
          contentType,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Save storage path and original filename in candidate profile.
      const { error: updateError } = await supabase
        .from("candidate_profiles")
        .update({
          resume_path: newPath,
          resume_file_name: originalFileName,
        })
        .eq("id", user.id);

      if (updateError) {
        await supabase.storage
          .from("candidate-resumes")
          .remove([newPath]);

        throw updateError;
      }

      // Preserve previous resumes because existing applications
      // may still refer to their original resume paths.

      if (onResumeUpdated) {
        onResumeUpdated(newPath, originalFileName);
      }

      setFile(null);
      setSuccess("Your resume was uploaded successfully!");

      const input = document.getElementById("resume-file");

      if (input) {
        input.value = "";
      }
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
        Upload your latest resume in PDF, DOC, or DOCX format.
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
          <span className="resume-file-icon">CV</span>

          <div>
            <strong>Uploaded Resume</strong>

            <p>
              {profile.resume_file_name ||
                "Original filename unavailable. Upload again to save it."}
            </p>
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
            ? "Choose a new resume"
            : "Choose your resume"}
        </label>

        <input
          id="resume-file"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
