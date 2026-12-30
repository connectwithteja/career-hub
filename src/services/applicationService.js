
import { supabase } from "../supabase";

// Get the logged-in candidate's profile
export async function getCandidateApplicationProfile() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to continue.");
  }

  const { data, error } = await supabase
    .from("candidate_profiles")
    .select(`
      id,
      full_name,
      email,
      phone,
      resume_path
    `)
    .eq("id", user.id)
    .single();

  if (error) throw error;

  return data;
}

// Generate a temporary link to the candidate's uploaded resume
export async function getCandidateResumeUrl(resumePath) {
  if (!resumePath) return null;

  const { data, error } = await supabase.storage
    .from("candidate-resumes")
    .createSignedUrl(resumePath, 3600);

  if (error) throw error;

  return data.signedUrl;
}

// Send notification to admin after successful application
async function notifyAdmin(applicationId) {
  try {
    const { data, error } = await supabase.functions.invoke(
      "notify-admin-application",
      {
        body: {
          applicationId,
        },
      }
    );

    if (error) {
      console.error("Admin notification failed:", error);
      return;
    }

    if (!data?.success) {
      console.error(
        "Admin notification was not successful:",
        data?.error
      );
      return;
    }

    console.log("Admin application notification sent successfully.");
  } catch (error) {
    console.error("Admin notification error:", error);
  }
}

// Submit a job application
export async function submitApplication(jobId, coverLetter = "") {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in before applying.");
  }

  const profile = await getCandidateApplicationProfile();

  if (!profile.full_name || !profile.email) {
    throw new Error(
      "Please complete your name and email in your profile before applying."
    );
  }

  if (!profile.resume_path) {
    throw new Error(
      "Please upload your resume in your candidate dashboard before applying."
    );
  }

  // Check that the job is still open
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", jobId)
    .eq("status", "open")
    .maybeSingle();

  if (jobError) throw jobError;

  if (!job) {
    throw new Error("This job is no longer accepting applications.");
  }

  // Insert application
  const { data, error } = await supabase
    .from("applications")
    .insert({
      job_id: jobId,
      candidate_id: user.id,
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      resume_path: profile.resume_path,
      cover_letter: coverLetter.trim() || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("You have already applied for this job.");
    }

    throw error;
  }

  // Notify admin only after the application is successfully saved
  await notifyAdmin(data.id);

  return data;
}

// Get all applications submitted by the logged-in candidate
export async function getMyApplications() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view your applications.");
  }

  const { data, error } = await supabase
    .from("applications")
    .select(`
      id,
      job_id,
      full_name,
      email,
      status,
      applied_at,
      cover_letter,
      jobs (
        title,
        company_name,
        location,
        employment_type
      )
    `)
    .eq("candidate_id", user.id)
    .order("applied_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Get status history for an application
export async function getApplicationStatusHistory(applicationId) {
  const { data, error } = await supabase
    .from("application_status_history")
    .select(`
      id,
      application_id,
      old_status,
      new_status,
      created_at
    `)
    .eq("application_id", applicationId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data || [];
}

// Admin: Get all applications for interview scheduling
export async function getAllApplications() {
  const { data, error } = await supabase
    .from("applications")
    .select(`
      id,
      candidate_id,
      full_name,
      email,
      phone,
      job_id,
      resume_path,
      status,
      applied_at,
      jobs (
        title,
        company_name
      )
    `)
    .order("applied_at", { ascending: false });

  if (error) throw error;

  return data || [];
}
