
import { useState, useRef } from "react";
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

  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    const selectedFile = e.currentTarget.files?.[0];

    setError("");
    setSuccess("");
    setResumeUrl("");

    if (!selectedFile) {
      return;
    }

    const extension = selectedFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!allowedFormats[extension]) {
      setFile(null);
      setError("Please select a PDF, DOC, or DOCX resume.");
      e.currentTarget.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setFile(null);
      setError("Resume size must not exceed 5 MB.");
      e.currentTarget.value = "";
      return;
    }

    if (selectedFile.size === 0) {
      setFile(null);
      setError("The selected file is empty. Please choose another file.");
      e.currentTarget.value = "";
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

      const { error: uploadError } = await supabase.storage
        .from("candidate-resumes")
        .upload(newPath, file, {
          contentType,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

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

      if (onResumeUpdated) {
        onResumeUpdated(newPath, originalFileName);
      }

      setFile(null);
      setSuccess("Your resume was uploaded successfully!");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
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
          ref={fileInputRef}
          id="resume-file"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileChange}
          onInput={handleFileChange}
          disabled={uploading}
        />

        <div className="resume-file-status" aria-live="polite">
          {file ? (
            <>
              <span className="resume-file-status-icon">✓</span>
              <div>
                <strong>Resume selected</strong>
                <p>{file.name}</p>
                <small>
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </small>
              </div>
            </>
          ) : (
            <span>No resume selected yet.</span>
          )}
        </div>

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
