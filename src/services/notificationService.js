
import { supabase } from "../supabase";

// Get logged-in candidate's notifications
export async function getMyNotifications() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view notifications.");
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// Mark notification as read
export async function markNotificationAsRead(notificationId) {
  const { data, error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Mark all notifications as read
export async function markAllNotificationsAsRead() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to continue.");
  }

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("candidate_id", user.id)
    .eq("is_read", false);

  if (error) throw error;

  return true;
}
