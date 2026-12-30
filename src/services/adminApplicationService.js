
import { supabase } from "../supabase";

// Retrieve all applications with candidate experience
export async function getAllApplications() {
  const { data, error } = await supabase
    .from("applications")
    .select(`
      id,
      job_id,
      candidate_id,
      full_name,
      email,
      phone,
      resume_path,
      cover_letter,
      status,
      applied_at,
      experience,
      jobs (
        title,
        company_name,
        location,
        employment_type
      )
    `)
    .order("applied_at", { ascending: false });

  if (error) throw error;

  const applications = data || [];

  if (applications.length === 0) return [];

  const candidateIds = [
    ...new Set(
      applications
        .map((application) => application.candidate_id)
        .filter(Boolean)
    ),
  ];

  if (candidateIds.length === 0) return applications;

  const { data: profiles, error: profileError } = await supabase
    .from("candidate_profiles")
    .select("id, total_experience, relevant_experience")
    .in("id", candidateIds);

  if (profileError) throw profileError;

  const profileMap = new Map(
    (profiles || []).map((profile) => [
      profile.id,
      profile,
    ])
  );

  return applications.map((application) => {
    const candidateProfile = profileMap.get(
      application.candidate_id
    );

    return {
      ...application,
      total_experience:
        candidateProfile?.total_experience ??
        application.experience ??
        null,
      relevant_experience:
        candidateProfile?.relevant_experience ?? null,
    };
  });
}

// Retrieve a candidate's complete profile
export async function getApplicationCandidateProfile(candidateId) {
  if (!candidateId) {
    throw new Error("Candidate ID is missing.");
  }

  const { data, error } = await supabase
    .from("candidate_profiles")
    .select(`
      id,
      full_name,
      email,
      phone,
      location,
      professional_summary,
      skills,
      education,
      total_experience,
      relevant_experience,
      work_experience,
      resume_path,
      profile_picture_path
    `)
    .eq("id", candidateId)
    .single();

  if (error) throw error;

  return data;
}

// Update an application's recruitment status
export async function updateApplicationStatus(applicationId, status) {
  const allowedStatuses = [
    "submitted",
    "under_review",
    "shortlisted",
    "interview_scheduled",
    "selected",
    "rejected",
    "withdrawn",
  ];

  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid application status.");
  }

  const { data, error } = await supabase
    .from("applications")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", applicationId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Generate a temporary URL for viewing or downloading a candidate's resume
export async function getApplicationResumeUrl(resumePath) {
  if (!resumePath) {
    throw new Error("No resume is available for this application.");
  }

  const extension = resumePath.split(".").pop().toLowerCase();
  const isWordDocument = ["doc", "docx"].includes(extension);

  const { data, error } = await supabase.storage
    .from("candidate-resumes")
    .createSignedUrl(resumePath, 3600, {
      download: isWordDocument,
    });

  if (error) throw error;

  return data.signedUrl;
}

// Retrieve notes for a particular application
export async function getAdminNotes(applicationId) {
  const { data, error } = await supabase
    .from("admin_notes")
    .select("id, application_id, admin_id, note, created_at")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Add a private admin note
export async function addAdminNote(applicationId, note) {
  const cleanNote = note.trim();

  if (!cleanNote) {
    throw new Error("Please enter a note.");
  }

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  const admin = authData.user;

  if (!admin) {
    throw new Error("Please log in again to add a note.");
  }

  const { error } = await supabase
    .from("admin_notes")
    .insert({
      application_id: applicationId,
      admin_id: admin.id,
      note: cleanNote,
    });

  if (error) throw error;

  return true;
}
