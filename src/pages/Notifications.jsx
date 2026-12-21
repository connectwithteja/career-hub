
import { useEffect, useState } from "react";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/notificationService";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      setLoading(true);
      setError("");

      const data = await getMyNotifications();
      setNotifications(data);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkAsRead(id) {
    try {
      await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (err) {
      alert(err.message || "Unable to update notification.");
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );
    } catch (err) {
      alert(err.message || "Unable to update notifications.");
    }
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  if (loading) {
    return <p style={styles.loading}>Loading notifications...</p>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.heading}>Notifications</h2>
          <p style={styles.subtitle}>
            Stay updated about your interview activities.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            style={styles.button}
            onClick={handleMarkAllAsRead}
          >
            Mark All as Read
          </button>
        )}
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {notifications.length === 0 ? (
        <div style={styles.empty}>
          <h3>No notifications yet</h3>
          <p>
            You'll see your interview updates here.
          </p>
        </div>
      ) : (
        <div style={styles.list}>
          {notifications.map((notification) => (
            <div
              key={notification.id}
              style={{
                ...styles.card,
                background: notification.is_read
                  ? "#ffffff"
                  : "#eff6ff",
                borderLeft: notification.is_read
                  ? "4px solid #cbd5e1"
                  : "4px solid #2563eb",
              }}
            >
              <div style={styles.cardHeader}>
                <h3 style={styles.title}>
                  {notification.title}
                </h3>

                {!notification.is_read && (
                  <span style={styles.badge}>New</span>
                )}
              </div>

              <p style={styles.message}>
                {notification.message}
              </p>

              <div style={styles.footer}>
                <span style={styles.date}>
                  {new Date(
                    notification.created_at
                  ).toLocaleString("en-IN")}
                </span>

                {!notification.is_read && (
                  <button
                    style={styles.readButton}
                    onClick={() =>
                      handleMarkAsRead(notification.id)
                    }
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1000px",
    margin: "30px auto",
    padding: "20px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "25px",
  },
  heading: {
    color: "#17365d",
    marginBottom: "5px",
  },
  subtitle: {
    color: "#64748b",
  },
  button: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    padding: "11px 16px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  list: {
    display: "grid",
    gap: "15px",
  },
  card: {
    padding: "20px",
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
  },
  title: {
    color: "#17365d",
    margin: 0,
  },
  badge: {
    background: "#dbeafe",
    color: "#1d4ed8",
    padding: "4px 9px",
    borderRadius: "20px",
    fontSize: "12px",
  },
  message: {
    color: "#475569",
    margin: "14px 0",
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
  },
  date: {
    color: "#94a3b8",
    fontSize: "12px",
  },
  readButton: {
    background: "transparent",
    color: "#2563eb",
    border: "none",
    cursor: "pointer",
    fontWeight: "600",
  },
  empty: {
    background: "#f8fafc",
    padding: "35px",
    textAlign: "center",
    borderRadius: "10px",
    color: "#64748b",
  },
  loading: {
    padding: "30px",
  },
  error: {
    color: "#dc2626",
  },
};

export default Notifications;
