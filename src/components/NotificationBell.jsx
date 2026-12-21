
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";
import { getMyNotifications } from "../services/notificationService";

function NotificationBell() {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    let notificationChannel;

    async function setupRealtimeNotifications() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error) throw error;

        if (!user || !isMounted) return;

        // Listen for notification changes for this candidate
        notificationChannel = supabase
          .channel(`notifications-${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "notifications",
              filter: `candidate_id=eq.${user.id}`,
            },
            () => {
              refreshUnreadCount();
            }
          )
          .subscribe();

        // Load the initial unread notification count
        await refreshUnreadCount();
      } catch (error) {
        console.error("Error setting up notifications:", error);
      }
    }

    async function refreshUnreadCount() {
      try {
        const notifications = await getMyNotifications();

        if (!isMounted) return;

        const unread = notifications.filter(
          (notification) => !notification.is_read
        ).length;

        setUnreadCount(unread);
      } catch (error) {
        console.error("Error fetching unread notifications:", error);
      }
    }

    setupRealtimeNotifications();

    return () => {
      isMounted = false;

      if (notificationChannel) {
        supabase.removeChannel(notificationChannel);
      }
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Notifications"
      title="Notifications"
      onClick={() => navigate("/notifications")}
      style={styles.button}
    >
      <span style={styles.bell}>🔔</span>

      {unreadCount > 0 && (
        <span style={styles.badge}>
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

const styles = {
  button: {
    position: "relative",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "8px",
    color: "#17365d",
  },

  bell: {
    fontSize: "25px",
  },

  badge: {
    position: "absolute",
    top: "0",
    right: "0",
    background: "#dc2626",
    color: "#ffffff",
    fontSize: "11px",
    fontWeight: "bold",
    minWidth: "18px",
    height: "18px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 3px",
  },
};

export default NotificationBell;
