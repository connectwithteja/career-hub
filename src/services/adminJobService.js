
import { supabase } from "../supabase";

// Fetch all jobs for HR administrators
export async function getAllJobs() {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Add a new job
export async function createJob(jobData) {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  if (!userData.user) {
    throw new Error("Please log in before creating a job.");
  }

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      ...jobData,
      created_by: userData.user.id,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Update an existing job
export async function updateJob(jobId, jobData) {
  const { data, error } = await supabase
    .from("jobs")
    .update({
      ...jobData,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Delete a job
export async function deleteJob(jobId) {
  const { error } = await supabase
    .from("jobs")
    .delete()
    .eq("id", jobId);

  if (error) throw error;

  return true;
}
