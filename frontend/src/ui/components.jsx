import { api } from "../lib/api.js";
import { useEffect, useState } from "react";
import logoUrl from "../../assets/logo.png";
import logoWhiteUrl from "../../assets/logo-white.png";
import { ROLE_LABELS } from "../data/sample.js";
import { authLeft } from "../data/images.js";
import Icon from "./Icon.jsx";

// ============================================================
// TOAST / NOTIFICATION DISPATCHER
// ============================================================
export const toast = (message) =>
  window.dispatchEvent(new CustomEvent("dashbite:toast", { detail: message }));

export function Toaster() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    let timer;
    const onToast = (e) => {
      setMessage(e.detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(""), 2600);
    };
    window.addEventListener("dashbite:toast", onToast);
    return () => {
      window.removeEventListener("dashbite:toast", onToast);
      clearTimeout(timer);
    };
  }, []);

  return message ? (
    <div className="toast" role="status">
      {message}
    </div>
  ) : null;
}

// ============================================================
// SHARED UI PRIMITIVES
// ============================================================
export const Logo = ({ dark, className = "", style, onClick, ...props }) => (
  <div
    className={`logo ${dark ? "dark" : ""} ${className}`.trim()}
    style={{ cursor: onClick ? "pointer" : "default", ...style }}
    onClick={onClick}
    {...props}
  >
    <img src={dark ? logoWhiteUrl : logoUrl} alt="DashBite" className="logo-img" />
  </div>
);

export const Food = ({ src, alt = "", className = "", style }) => (
  <div className={`food ${className}`} style={style}>
    <img src={src} alt={alt} />
  </div>
);

export const Tag = ({ tone = "a", children }) => (
  <span className={`tg ${tone}`}>{children}</span>
);

export const Empty = ({ icon, children }) => (
  <div className="card empty">
    <em>
      <Icon name={icon} size={34} />
    </em>
    {children}
  </div>
);

// ============================================================
// CHART
// ============================================================
export function Chart({ points, h = 140 }) {
  const values =
    points.length > 1
      ? points
      : points.length === 1
      ? [points[0], points[0]]
      : [0, 0];
  const w = 300,
    max = Math.max(...values, 1) * 1.15;
  const pts = values
    .map((v, i) => `${(i * w) / (values.length - 1)},${h - (v / max) * h}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ height: h }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF6B00" stopOpacity=".35" />
          <stop offset="1" stopColor="#FF6B00" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill="url(#fill)" />
      <polyline
        points={pts}
        fill="none"
        stroke="#FF6B00"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// ============================================================
// STAT CARD
// ============================================================
export function StatCard({ icon, label, value, delta, spark }) {
  return (
    <div className="card">
      <div className="st">
        <span className="ic">
          <Icon name={icon} size={22} />
        </span>
        <span>
          {label}
          <b>{value}</b>
          {delta && <span className="up">{delta}</span>}
        </span>
      </div>
      {spark && <Chart points={[3, 5, 4, 7, 6, 9, 8, 11]} h={34} />}
    </div>
  );
}

// ============================================================
// RESTAURANT CARD
// ============================================================
export function RestaurantCard({ r, fav, onFav, onViewMenu = () => toast("Sign in to browse this restaurant's menu.") }) {
  return (
    <article 
      className="rc" 
      onClick={onViewMenu} 
      style={{ cursor: "pointer", display: "flex", flexDirection: "column" }}
    >
      <div style={{ position: "relative", overflow: "hidden" }}>
        <Food src={r.img} alt={r.name} style={{ minHeight: 130, borderRadius: 0, flexShrink: 0 }} />
        <button
          className="fav"
          onClick={(e) => { e.stopPropagation(); onFav(r.name); }}
          aria-label={`Favorite ${r.name}`}
          aria-pressed={fav}
          style={{
            // ✅ ANIMATION STYLES
            transition: "transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), background 0.2s",
            transform: fav ? "scale(1.1)" : "scale(1)",
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = "scale(0.85)"} // Paliit pag pindot
          onMouseUp={(e) => e.currentTarget.style.transform = fav ? "scale(1.1)" : "scale(1)"} // Laki ulit
          onMouseLeave={(e) => e.currentTarget.style.transform = fav ? "scale(1.1)" : "scale(1)"} // Safe reset
        >
          <Icon name="heart" size={18} className={fav ? "filled" : ""} style={{ 
            transition: "all 0.3s ease",
            color: fav ? "#ff3b30" : "currentColor", // Magiging pula pag naka-fav
            fill: fav ? "#ff3b30" : "none" 
          }} />
        </button>
      </div>
      <div className="b" style={{ flexGrow: 1 }}>
        <b>{r.name}</b>
        <span>
          <Icon name="star" size={14} /> {r.rating} <small>({r.reviews})</small>
        </span>
        <small>
          <Icon name="clock" size={14} /> {r.eta} min · ₱{r.fee} delivery fee
        </small>
      </div>
    </article>
  );
}

export function RestaurantListItem({ r, fav, onFav, onViewMenu }) {
  return (
    <article 
      className="rc" 
      onClick={onViewMenu}
      style={{ cursor: "pointer", display: "flex", flexDirection: "row", padding: "10px", gap: "16px", alignItems: "center", borderRadius: "16px" }}
    >
      <div style={{ position: "relative", flexShrink: 0 }}>
        <Food src={r.img} alt={r.name} style={{ width: "100px", height: "100px", borderRadius: "12px" }} />
        <button
          className="fav"
          onClick={(e) => { e.stopPropagation(); onFav(r.name); }}
          aria-label={`Favorite ${r.name}`}
          aria-pressed={fav}
          style={{ 
            top: 6, 
            right: 6, 
            width: 28, 
            height: 28,
            // ✅ ANIMATION STYLES
            transition: "transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            transform: fav ? "scale(1.1)" : "scale(1)",
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = "scale(0.85)"}
          onMouseUp={(e) => e.currentTarget.style.transform = fav ? "scale(1.1)" : "scale(1)"}
          onMouseLeave={(e) => e.currentTarget.style.transform = fav ? "scale(1.1)" : "scale(1)"}
        >
          <Icon name="heart" size={14} className={fav ? "filled" : ""} style={{ 
            transition: "all 0.3s ease",
            color: fav ? "#ff3b30" : "currentColor",
            fill: fav ? "#ff3b30" : "none"
          }} />
        </button>
      </div>
      <div className="b" style={{ padding: 0, gap: "4px" }}>
        <b>{r.name}</b>
        <span style={{ fontSize: "13px" }}>
          <Icon name="star" size={12} /> {r.rating} <small>({r.reviews})</small>
        </span>
        <small style={{ fontSize: "12px" }}>
          <Icon name="clock" size={12} /> {r.eta} min · ₱{r.fee} delivery fee
        </small>
      </div>
    </article>
  );
}

// ============================================================
// SIDEBAR
// ============================================================
export function Sidebar({ nav, view, setView, open, onLogout, isGuest, onSwitch }) {
  return (
    <aside className={`side hide-on-mobile ${open ? "open" : ""}`}>
      <div
        onClick={() => {
          if (isGuest && onSwitch) onSwitch("home");
          else setView("dash");
        }}
        style={{ cursor: "pointer", marginBottom: 20 }}
      >
        <Logo dark />
      </div>

      {nav.map(([key, icon, label, badge]) => (
        <button
          key={key}
          className={key === view ? "on" : ""}
          onClick={() => setView(key)}
        >
          <Icon name={icon} size={19} />
          {label}
          {badge && <span className="badge">{badge}</span>}
        </button>
      ))}

      {isGuest ? (
        <>
          <span className="sp" style={{ flex: 1 }} />

          <div
            style={{
              padding: "16px",
              background: "rgba(255, 107, 0, 0.08)",
              border: "1px solid rgba(255, 107, 0, 0.2)",
              borderRadius: "12px",
              marginBottom: "12px",
            }}
          >
            <p style={{ fontSize: "13px", color: "#fff", fontWeight: "bold", marginBottom: "8px" }}>
              Want to place an order?
            </p>
            <p style={{ fontSize: "12px", color: "var(--mu)", marginBottom: "12px", lineHeight: "1.4" }}>
              Create an account or sign in to track deliveries and save your favorites.
            </p>
            <button
              className="btn sm"
              style={{ width: "100%", justifyContent: "center", marginBottom: "8px" }}
              onClick={() => onSwitch("signin")}
            >
              Sign In
            </button>
            <button
              className="btn gh sm"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => onSwitch("signup")}
            >
              Create Account
            </button>
          </div>

          <button
            onClick={() => onSwitch("home")}
            className="btn gh"
            style={{
              width: "100%",
              justifyContent: "center",
              border: "1px solid var(--mu)",
              color: "var(--mu)",
            }}
          >
            <Icon name="arrow" size={18} style={{ transform: "rotate(180deg)", marginRight: "8px" }} />
            Back to Home
          </button>
        </>
      ) : (
        <span className="sp" />
      )}

      {!isGuest && (
        <div className="ad">
          Good Food
          <br />
          <span className="or">Faster Delivery</span>
        </div>
      )}
    </aside>
  );
}

// ============================================================
// PROFILE SETTINGS
// ============================================================
export function ProfileSettings({ user, setUser, onLogout, onOpenSettings }) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
  });
  const [avatar, setAvatar] = useState(user?.avatar || null);

  useEffect(() => {
    setFormData({
      name: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
    });
    setAvatar(user?.avatar || null);
  }, [user]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAvatar(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
    });
    setAvatar(user?.avatar || null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast("Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const updated = {
        ...user,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        avatar,
      };
      setUser(updated);
      try {
        const key = `dashbite:profile:${user?.id || user?.email || "me"}`;
        localStorage.setItem(key, JSON.stringify(updated));
      } catch (_) {}
      toast("Profile updated successfully!");
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      toast(err?.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const InfoRow = ({ label, value, editing, onChange, type = "text" }) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        padding: "12px 0",
        borderBottom: "1px solid #333",
      }}
    >
      <span style={{ color: "var(--mu)", fontSize: "13px", minWidth: "110px" }}>
        {label}
      </span>
      {editing ? (
        <input
          type={type}
          className="text-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1, maxWidth: "320px" }}
        />
      ) : (
        <span style={{ fontWeight: "500", textAlign: "right", flex: 1 }}>
          {value || "—"}
        </span>
      )}
    </div>
  );

  return (
    <section className="card" style={{ maxWidth: "640px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "20px",
          marginBottom: "24px",
        }}
      >
        <div style={{ position: "relative" }}>
          <div
            style={{
              width: "96px",
              height: "96px",
              borderRadius: "50%",
              backgroundColor: "var(--orange)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "36px",
              fontWeight: "bold",
              color: "white",
              overflow: "hidden",
              border: "3px solid #333",
            }}
          >
            {avatar ? (
              <img
                src={avatar}
                alt="Profile"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              user?.name?.[0]?.toUpperCase() || "U"
            )}
          </div>
          <label
            style={{
              position: "absolute",
              bottom: 0,
              right: 0,
              background: "var(--orange)",
              width: "30px",
              height: "30px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              border: "3px solid #1e1e1e",
            }}
            title="Change photo"
          >
            <Icon name="edit" size={13} color="white" />
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: "none" }}
            />
          </label>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: "22px", lineHeight: 1.2 }}>
            {user?.name || "Unnamed User"}
          </h2>
          <p style={{ color: "var(--mu)", margin: "4px 0 0 0", fontSize: "14px" }}>
            {user?.email}
          </p>
          <span
            style={{
              display: "inline-block",
              marginTop: "8px",
              padding: "3px 10px",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              borderRadius: "999px",
              background: "rgba(255, 107, 0, 0.15)",
              color: "var(--orange)",
            }}
          >
            Customer
          </span>
        </div>
      </div>

      <div style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "8px",
          }}
        >
          <h4 style={{ margin: 0, fontSize: "15px" }}>Personal Information</h4>
          {!isEditing ? (
            <button className="btn gh sm" onClick={() => setIsEditing(true)}>
              Edit
            </button>
          ) : (
            <div style={{ display: "flex", gap: "8px" }}>
              <button className="btn gh sm" onClick={handleCancel} disabled={saving}>
                Cancel
              </button>
              <button className="btn sm" onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          )}
        </div>

        <InfoRow
          label="Full Name"
          value={formData.name}
          editing={isEditing}
          onChange={(v) => setFormData((p) => ({ ...p, name: v }))}
        />
        <InfoRow
          label="Email"
          value={formData.email}
          editing={isEditing}
          onChange={(v) => setFormData((p) => ({ ...p, email: v }))}
          type="email"
        />
        <InfoRow
          label="Phone"
          value={formData.phone}
          editing={isEditing}
          onChange={(v) => setFormData((p) => ({ ...p, phone: v }))}
          type="tel"
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 0",
          }}
        >
          <span style={{ color: "var(--mu)", fontSize: "13px", minWidth: "110px" }}>
            Role
          </span>
          <span style={{ fontWeight: "500", textAlign: "right", flex: 1 }}>
            Customer
          </span>
        </div>
      </div>

      <div
        style={{
          borderTop: "1px solid #333",
          paddingTop: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <button
          className="btn gh"
          style={{ justifyContent: "flex-start", padding: "15px", fontSize: "15px" }}
          onClick={() => {
            if (onOpenSettings) onOpenSettings();
            else toast("Settings page coming soon!");
          }}
        >
          <Icon name="settings" size={20} style={{ marginRight: "12px" }} />
          Account Settings
        </button>

        <button
          className="btn"
          style={{
            justifyContent: "flex-start",
            padding: "15px",
            fontSize: "15px",
            backgroundColor: "#e53e3e",
            borderColor: "#e53e3e",
            color: "white",
          }}
          onClick={onLogout}
        >
          <Icon name="logout" size={20} style={{ marginRight: "12px" }} />
          Log Out
        </button>
      </div>
    </section>
  );
}

// ============================================================
// TOP BAR
// ============================================================
export function TopBar({ placeholder, q, setQ, user, img, role, onMenu, onProfile, isGuest, onSwitch }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  useEffect(() => {
    if (!isGuest) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [isGuest]);

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    fetchNotifications();
  };

  const handleRead = async (id) => {
    await api.markNotificationRead(id);
    fetchNotifications();
  };

  return (
    <div className="top">
      {/* ✅ KUNG GUEST, ANG HOME BUTTON ANG PINAKA-UNA (KALIWA) */}
      {isGuest && (
        <button
          className="btn gh sm"
          onClick={() => onSwitch && onSwitch("home")}
          style={{ padding: "8px 16px", borderRadius: "20px", gap: "6px", flexShrink: 0 }}
        >
          <Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} />
          Go back
        </button>
      )}

      {/* ✅ ITAGO ANG SEARCH BAR KUNG GUEST PARA HINDI SIKSIKAN */}
      {!isGuest && (
        <label className="fld" style={{ marginRight: "auto" }}>
          <Icon name="search" size={18} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
          />
        </label>
      )}

      {/* Ipapakita lang ang Menu button sa Desktop (para sa sidebar) */}
      {!isGuest && (
        <button
          className="ib menu-btn hide-on-mobile"
          onClick={onMenu}
          aria-label="Menu"
        >
          <Icon name="menu" />
        </button>
      )}

      {!isGuest && (
        <div style={{ position: "relative" }}>
          <button
            className="ib"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications"
          >
            <Icon name="bell" />
            {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div
              className="card"
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 0,
                width: 320,
                zIndex: 50,
                boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                textAlign: "left",
              }}
            >
              <div
                className="row"
                style={{
                  marginBottom: 12,
                  paddingBottom: 8,
                  borderBottom: "1px solid var(--ln)",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "15px" }}>Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn gh sm"
                    style={{ padding: "3px 8px", fontSize: "11px" }}
                    onClick={handleMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 280, overflowY: "auto" }}>
                {notifications.length === 0 ? (
                  <p
                    style={{
                      textAlign: "center",
                      color: "var(--mu)",
                      fontSize: "13px",
                      padding: "20px 0",
                    }}
                  >
                    No new notifications
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="li"
                      style={{
                        cursor: "pointer",
                        opacity: n.read_at ? 0.5 : 1,
                        padding: "10px 0",
                        borderBottom: "1px solid var(--ln)",
                      }}
                      onClick={() => {
                        if (!n.read_at) handleRead(n.id);
                        setShowNotifications(false);
                      }}
                    >
                      <Icon name={n.data.icon || "bell"} size={20} color="var(--orange)" />
                      <div className="f">
                        <strong>{n.data.title}</strong>
                        <small style={{ display: "block", marginTop: 2 }}>
                          {n.data.message}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ✅ ITO ANG "BROWSING AS GUEST" NA NASA KANAN */}
      {isGuest ? (
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(255, 107, 0, 0.1)",
            padding: "8px 16px",
            borderRadius: "20px",
            border: "1px solid var(--orange)",
          }}
        >
          <Icon name="user" size={16} color="var(--orange)" />
          <span style={{ fontSize: "14px", color: "var(--orange)", fontWeight: "700" }}>
            Guest
          </span>
        </div>
      ) : (
        <button className="me" onClick={onProfile} style={{ marginLeft: "auto" }}>
          <span className="av">
            {img ? <img src={img} alt="" /> : user.name[0]}
          </span>
          <span>
            <b>Hi, {user.name.split(" ")[0]}!</b>
            <small style={{ display: "block", color: "var(--mu)" }}>
              {ROLE_LABELS[role]}
            </small>
          </span>
        </button>
      )}
    </div>
  );
}

// ============================================================
// PORTAL SHELL
// ============================================================
export function PortalShell({
  role,
  nav,
  view,
  setView,
  user,
  img,
  placeholder,
  q,
  setQ,
  onLogout,
  children,
  isGuest,
  onSwitch,
}) {
  const [open, setOpen] = useState(false);
  const go = (v) => {
    setView(v);
    setOpen(false);
  };

  const mobileNav = isGuest ? [] : nav;

  return (
    <div className="shell">
      <Sidebar
        nav={nav}
        view={view}
        setView={go}
        open={open}
        onLogout={onLogout}
        isGuest={isGuest}
        onSwitch={onSwitch}
      />
      <main className="main">
        <TopBar
          placeholder={placeholder}
          q={q}
          setQ={setQ}
          user={user}
          img={img}
          role={role}
          onMenu={() => setOpen(!open)}
          onProfile={() => go("profile")}
          isGuest={isGuest}
          onSwitch={onSwitch} // <-- ITO ANG NAWALA KANINA, IDINAGDAG KO NA!
        />
        {children}
      </main>

      <nav className="mobile-tabs" aria-label="Main navigation">
        {mobileNav.map(([key, icon, label, badge]) => (
          <button
            key={key}
            className={key === view ? "on" : ""}
            onClick={() => go(key)}
            aria-current={key === view ? "page" : undefined}
            aria-label={label}
          >
            <Icon name={icon} size={22} />
            {badge && <span className="badge">{badge}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ============================================================
// AUTH LAYOUT
// ============================================================
export function AuthLayout({ children, onSwitch }) {
  return (
    <div className="auth">
      <div className="l">
        <div
          onClick={() => onSwitch && onSwitch("home")}
          style={{ cursor: "pointer", display: "inline-block", marginBottom: 20 }}
        >
          <Logo dark />
        </div>
        <h1 style={{ color: "#fff" }}>
          Your Favorite Food <span>Delivered Fast</span>
        </h1>
        <p>Good Food. Faster Delivery.</p>
        <span className="tag">
          <Icon name="motorcycle" size={16} /> Fast Delivery
        </span>
        <span className="tag">
          <Icon name="shield" size={16} /> Secure Payment
        </span>
        <span className="tag">
          <Icon name="headphones" size={16} /> 24/7 Support
        </span>
        <Food src={authLeft} alt="" />
      </div>
      <div className="r">{children}</div>
    </div>
  );
}