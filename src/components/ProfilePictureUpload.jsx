
import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabase";
import "./ProfilePictureUpload.css";

function ProfilePictureUpload({ picturePath, onUpload }) {
  const [imageUrl, setImageUrl] = useState("");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);

  const fileInput = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadPicture() {
      if (!picturePath) {
        setImageUrl("");
        return;
      }

      const { data, error } = await supabase.storage
        .from("candidate-profile-pictures")
        .createSignedUrl(picturePath, 3600);

      if (error) {
        console.error(error);
        return;
      }

      if (active) setImageUrl(data.signedUrl);
    }

    loadPicture();

    return () => {
      active = false;
    };
  }, [picturePath]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFileChange(event) {
    const selected = event.target.files?.[0];

    setMessage("");
    setHasError(false);
    setFile(null);
    setPreview("");

    if (!selected) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setHasError(true);
      setMessage("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (selected.size > 2 * 1024 * 1024) {
      setHasError(true);
      setMessage("Image must be smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function handleUpload() {
    if (!file) return;

    setUploading(true);
    setMessage("");
    setHasError(false);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in first.");

      const extension = file.type.split("/")[1];
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("candidate-profile-pictures")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from("candidate_profiles")
        .update({ profile_picture_path: path })
        .eq("id", user.id)
        .select("profile_picture_path")
        .single();

      if (updateError) throw updateError;

      onUpload(path);
      setFile(null);
      setPreview("");
      setMessage("Profile picture updated successfully!");

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    } catch (error) {
      setHasError(true);
      setMessage(error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="picture-upload">
      <div className="picture-avatar">
        {preview || imageUrl ? (
          <img
            src={preview || imageUrl}
            alt="Candidate profile"
          />
        ) : (
          <span className="picture-placeholder">👤</span>
        )}
      </div>

      <div className="picture-info">
        <h2>Profile Picture</h2>

        <p>
          Add a professional photo to personalize your profile.
        </p>

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          hidden
        />

        <div className="picture-actions">
          <button
            type="button"
            className="picture-select-btn"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h4l2-3h4l2 3h4v13H4z" />
              <circle cx="12" cy="13" r="4" />
            </svg>

            {picturePath ? "Change Picture" : "Select Picture"}
          </button>

          {file && (
            <button
              type="button"
              className="picture-save-btn"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Save Picture"}
            </button>
          )}
        </div>

        <small className="picture-hint">
          JPG, PNG or WebP · Maximum 2 MB
        </small>

        {message && (
          <div
            className={
              hasError
                ? "picture-message picture-error"
                : "picture-message picture-success"
            }
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfilePictureUpload;
