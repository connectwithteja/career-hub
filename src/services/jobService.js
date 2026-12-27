
import { supabase } from "../supabase";

// Fetch all publicly displayable jobs: open, hold and closed.
export async function getPublicJobs() {
  const { data, error } = await supabase
    .from("jobs")
    .select(`
      id,
      title,
      company_name,
      department,
      category_id,
      location,
      employment_type,
      work_mode,
      experience,
      salary,
      openings,
      description,
      responsibilities,
      requirements,
      skills,
      status,
      last_date_to_apply,
      created_at
    `)
    .in("status", ["open", "hold", "closed"])
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Fetch only open jobs (existing functionality).
export async function getOpenJobs() {
  const { data, error } = await supabase
    .from("jobs")
    .select(`
      id,
      title,
      company_name,
      department,
      category_id,
      location,
      employment_type,
      work_mode,
      experience,
      salary,
      openings,
      description,
      responsibilities,
      requirements,
      skills,
      status,
      last_date_to_apply,
      created_at
    `)
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Fetch details of one open job.
// Held and closed jobs cannot be applied for through this function.
export async function getJobById(jobId) {
  const { data, error } = await supabase
    .from("jobs")
    .select(`
      id,
      title,
      company_name,
      department,
      category_id,
      location,
      employment_type,
      work_mode,
      experience,
      salary,
      openings,
      description,
      responsibilities,
      requirements,
      skills,
      status,
      last_date_to_apply,
      created_at
    `)
    .eq("id", jobId)
    .eq("status", "open")
    .maybeSingle();

  if (error) throw error;

  return data;
}
