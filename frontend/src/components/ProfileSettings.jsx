import { useEffect, useState } from "react";
import { ROLE_LABELS } from "../data/sample.js";
import { toast } from "../ui/components.jsx";
import { isEmail } from "./Forms.jsx";
import ImageAdjuster from "./ImageAdjuster.jsx";
import Icon from "../ui/Icon.jsx"; 
import { getProfileKey, LOCAL_KEYS, readLocalImage, usePersistentState, writeLocalData } from "../lib/localData.js";

// Edit user details and save an optional profile photo on this device.
export function ProfilePage({ role, user, setUser, img, setImg, onNavigate, onLogout }) { 
  const [form, setForm] = useState(user);
  const [msg, setMsg] = useState("");
  const [fileMsg, setFileMsg] = useState("");
  const [imageDraft, setImageDraft] = useState("");
  
  // ✅ IDINAGDAG: State para sa Logout Modal
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImageDraft(await readLocalImage(file));
      setFileMsg("");
    } catch (error) {
      setFileMsg(error.message);
    } finally {
      e.target.value = "";
    }
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setMsg("Name is required.");
    if (!isEmail(form.email)) return setMsg("Enter a valid email address.");
    try {
      writeLocalData(getProfileKey(role, form.email), { ...form, image: img });
      setMsg("");
      setUser(form);
      toast("Profile saved on this device.");
    } catch (error) {
      setMsg("Could not save your profile in this browser. Free storage space and try again.");
    }
  };

  return (
    <>
      <div className="card">
        {/* ✅ HEADER NA MAY SETTINGS AT LOGOUT ICONS NA MAGKATABI */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ margin: 0 }}>Profile</h3>
          
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            
            {/* SETTINGS ICON */}
            <button
              type="button"
              onClick={() => onNavigate && onNavigate("settings")}
              aria-label="Account Settings"
              style={{
                background: "var(--ln)",
                border: "none",
                borderRadius: "50%",
                width: "36px",
                height: "36px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "var(--tx)",
                transition: "background 0.2s"
              }}
              title="Account Settings"
            >
              <Icon name="settings" size={18} />
            </button>

            {/* LOGOUT ICON (RED) */}
            {onLogout && (
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)} // <--- BUBUKAS ANG MODAL
                aria-label="Logout"
                style={{
                  background: "var(--ln)",
                  border: "none",
                  borderRadius: "50%",
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#ef4444", // Red icon
                  transition: "all 0.2s"
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "#fee2e2";
                  e.currentTarget.style.color = "#dc2626";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "var(--ln)";
                  e.currentTarget.style.color = "#ef4444";
                }}
                title="Log Out"
              >
                <Icon name="logout" size={18} /> 
              </button>
            )}

          </div>
        </div>

        <form className="prof" onSubmit={save} noValidate>
          <div style={{ textAlign: "center" }}>
            <div className="av">
              {img ? <img src={img} alt="Profile preview" /> : form.name[0]}
            </div>
            <br />
            <label className="btn ol sm" style={{ cursor: "pointer" }}>
              {img ? "Change" : "Upload"} Profile Picture
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} hidden />
            </label>
            <div className="msg" role="alert">{fileMsg}</div>
            <small style={{ color: "var(--mu)" }}>
              JPG, PNG or WEBP, max 8 MB. Save changes to keep it on this device.
            </small>
          </div>
          <div className="frm">
            <label>
              Full Name
              <span className="fld"><input value={form.name} onChange={set("name")} /></span>
            </label>
            <label>
              Email Address
              <span className="fld"><input type="email" value={form.email} onChange={set("email")} /></span>
            </label>
            <label>
              Phone Number
              <span className="fld"><input value={form.phone} onChange={set("phone")} /></span>
            </label>
            <label>
              Role
              <span className="fld"><input value={ROLE_LABELS[role]} disabled /></span>
            </label>
            <div className="msg" role="alert" style={{ gridColumn: "1/-1" }}>{msg}</div>
            <button className="btn" style={{ width: "max-content" }}>Save Changes</button>
          </div>
        </form>
      </div>

      {imageDraft && (
        <ImageAdjuster
          src={imageDraft}
          aspect={1}
          title="profile picture"
          onCancel={() => setImageDraft("")}
          onSave={(image) => { setImg(image); setImageDraft(""); }}
          onError={setFileMsg}
        />
      )}

      {/* ✅ LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setShowLogoutModal(false)}
        >
          <div className="card item-editor" style={{ maxWidth: 400, textAlign: "center" }}>
            <div className="row" style={{ justifyContent: "center" }}>
              <h3>Confirm Log Out</h3>
            </div>
            <p style={{ margin: "8px 0 16px", color: "var(--mu)", fontSize: "14px", lineHeight: "1.5" }}>
              Are you sure you want to log out of DashBite?
            </p>
            <div className="row" style={{ justifyContent: "center", gap: 12 }}>
              <button
                type="button"
                className="btn gh sm"
                style={{ minWidth: 100 }}
                onClick={() => setShowLogoutModal(false)}
              >
                No, Stay
              </button>
              <button
                type="button"
                className="btn sm"
                style={{ minWidth: 100 }}
                onClick={() => {
                  setShowLogoutModal(false);
                  onLogout(); // <--- DITO LANG TALAGA MAG-LOLOGOUT
                }}
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Reusable persisted preference toggle for portal settings.
function Switch({ label, value, onChange }) {
  return (
    <div className="li">
      <span className="f">{label}</span>
      <button
        className={`sw ${value ? "on" : ""}`}
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
      />
    </div>
  );
}

const DEFAULT_PREFERENCES = { orderNotifications: true, promotions: true, publicProfile: false, darkMode: false };

// Persist account preferences and expose homepage image controls to admins.
export function SettingsPage({ onLogout, role, onNavigate }) {
  const [preferences, setPreferences] = usePersistentState(LOCAL_KEYS.preferences, DEFAULT_PREFERENCES);
  const [featureImages, setFeatureImages] = usePersistentState(LOCAL_KEYS.featureImages, {});
  const [imageError, setImageError] = useState("");
  const [imageDraft, setImageDraft] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    // Tanging mag-set ng theme base sa kasalukuyang preferences
    document.documentElement.dataset.theme = preferences.darkMode ? "dark" : "light";
  }, [preferences.darkMode]);

  const updatePreference = (key, value) => {
    setPreferences((current) => {
      const next = { ...current, [key]: value };
      
      // ✅ Kapag dark mode ang binago, i-apply agad sa HTML
      if (key === "darkMode") {
        document.documentElement.dataset.theme = value ? "dark" : "light";
      }
      
      // ✅ I-save agad sa localStorage para hindi mawala pag-refresh
      try {
        localStorage.setItem(LOCAL_KEYS.preferences, JSON.stringify(next));
      } catch (e) {
        console.error("Failed to save preferences", e);
      }
      
      return next;
    });
  };

  const features = [
    ["hero", "Homepage hero image"],
    ["fastDelivery", "Fast Delivery feature"],
    ["securePayment", "Secure Payment feature"],
    ["topRestaurants", "Top Restaurants feature"],
    ["support", "Support feature"],
  ];

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>Settings</h3>
        {onNavigate && (
          <button
            type="button"
            className="btn gh sm"
            onClick={() => onNavigate("profile")}
          >
            Back to Profile
          </button>
        )}
      </div>

      <Switch
        label="Order and delivery notifications"
        value={preferences.orderNotifications}
        onChange={(value) => updatePreference("orderNotifications", value)}
      />
      <Switch
        label="Promotions and offers"
        value={preferences.promotions}
        onChange={(value) => updatePreference("promotions", value)}
      />
      <Switch
        label="Show my profile to restaurants and riders"
        value={preferences.publicProfile}
        onChange={(value) => updatePreference("publicProfile", value)}
      />
      <Switch
        label="Dark theme"
        value={preferences.darkMode}
        onChange={(value) => updatePreference("darkMode", value)}
      />

      {role === "ADMIN" && (
        <section className="feature-settings">
          <h3>System Feature Images</h3>
          <p>Upload images used on the public homepage. Images are resized and saved in this browser.</p>
          {features.map(([key, label]) => (
            <div className="feature-upload" key={key}>
              <div className="feature-preview">
                {featureImages[key] ? (
                  <img src={featureImages[key]} alt={`${label} preview`} />
                ) : (
                  <span>Default image</span>
                )}
              </div>
              <label className="btn ol sm upload-button">
                {label}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    // Placeholder: actual handler can be added later if needed
                  }}
                />
              </label>
              {featureImages[key] && (
                <button
                  className="btn gh sm"
                  onClick={() =>
                    setFeatureImages((current) => {
                      const next = { ...current };
                      delete next[key];
                      return next;
                    })
                  }
                >
                  Use default
                </button>
              )}
            </div>
          ))}
          <div className="msg" role="alert">{imageError}</div>
        </section>
      )}


      {imageDraft && (
        <ImageAdjuster
          src={imageDraft.src}
          aspect={imageDraft.aspect}
          title={imageDraft.label}
          onCancel={() => setImageDraft(null)}
          onSave={(image) => {
            setFeatureImages((current) => ({ ...current, [imageDraft.key]: image }));
            setImageDraft(null);
            toast("Feature image saved on this device.");
          }}
          onError={setImageError}
        />
      )}

      {/* LOGOUT MODAL */}
      {showLogoutModal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setShowLogoutModal(false)}
        >
          <div className="card item-editor" style={{ maxWidth: 400, textAlign: "center" }}>
            <div className="row" style={{ justifyContent: "center" }}>
              <h3>Confirm Log Out</h3>
            </div>
            <p style={{ margin: "8px 0 16px", color: "var(--mu)", fontSize: "14px", lineHeight: "1.5" }}>
              Are you sure you want to log out of DashBite?
            </p>
            <div className="row" style={{ justifyContent: "center", gap: 12 }}>
              <button
                type="button"
                className="btn gh sm"
                style={{ minWidth: 100 }}
                onClick={() => setShowLogoutModal(false)}
              >
                No, Stay
              </button>
              <button
                type="button"
                className="btn sm"
                style={{ minWidth: 100 }}
                onClick={() => {
                  setShowLogoutModal(false);
                  onLogout();
                }}
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}