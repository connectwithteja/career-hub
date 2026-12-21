
import { supabase } from "../supabase";

// Admin: Schedule an interview
export async function scheduleInterview(interviewData) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in again.");
  }

  const { data, error } = await supabase
    .from("interviews")
    .insert({
      ...interviewData,
      scheduled_by: user.id,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Admin: Get all scheduled interviews
export async function getAllInterviews() {
  const { data, error } = await supabase
    .from("interviews")
    .select(`
      *,
      applications (
        id,
        full_name,
        email,
        phone,
        job_id,
        jobs (
          title,
          company_name
        )
      )
    `)
    .order("interview_date", { ascending: true });

  if (error) throw error;

  return data || [];
}

// Admin: Update interview
export async function updateInterview(interviewId, updates) {
  const { data, error } = await supabase
    .from("interviews")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", interviewId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Admin: Delete interview
export async function deleteInterview(interviewId) {
  const { error } = await supabase
    .from("interviews")
    .delete()
    .eq("id", interviewId);

  if (error) throw error;

  return true;
}

// Candidate: Get own interviews
export async function getMyInterviews() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view your interviews.");
  }

  const { data, error } = await supabase
    .from("interviews")
    .select(`
      *,
      applications (
        id,
        job_id,
        jobs (
          title,
          company_name
        )
      )
    `)
    .order("interview_date", { ascending: true });

  if (error) throw error;

  return data || [];
}
