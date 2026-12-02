import { useEffect, useState } from "react";
import { getPreviewSession, startPreviewSession, clearPreviewSession } from "./lib/previewSession.js";
import { ROLES } from "./data/constants.js";
import { setAuthToken, api, getAuthToken } from "./lib/api.js";
import Landing from "./components/Landing.jsx";
import LoginFlow from "./components/LoginFlow.jsx";
import ResetPasswordFlow from "./components/ResetPasswordFlow.jsx";
import SignupFlow from "./components/SignupFlow.jsx";
import CustomerPortal from "./components/customer/CustomerPortal.jsx";
import RestaurantPortal from "./components/restaurant/RestaurantPortal.jsx";
import RiderPortal from "./components/rider/RiderPortal.jsx";
import AdminPortal from "./components/admin/AdminPortal.jsx";
import { Toaster } from "./ui/components.jsx";
import { getProfileKey, LOCAL_KEYS, readLocalData } from "./lib/localData.js";

const PORTALS = { CUSTOMER: CustomerPortal, RESTAURANT: RestaurantPortal, RIDER: RiderPortal, ADMIN: AdminPortal };
const DEMO_NAMES = { CUSTOMER: "Archie Demo", RESTAURANT: "Burger House", RIDER: "Mark Santos", ADMIN: "Admin" };

const PREFERENCES_KEY = "dashbite.local.preferences";

// ✅ 1. I-APPLY ANG THEME BASE SA LOCALSTORAGE
const applyTheme = () => {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}");
    document.documentElement.dataset.theme = prefs.darkMode ? "dark" : "light";
  } catch (e) {
    document.documentElement.dataset.theme = "light";
  }
};

// ✅ 2. FORCE LIGHT MODE (Para sa Landing page at Login page)
const forceLightMode = () => {
  document.documentElement.dataset.theme = "light";
  document.body.classList.remove("dark");
};

// ✅ 3. I-RESTORE ANG DARK MODE PAG NAG-LOGIN ULIT
const restoreDarkMode = () => {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}");
    if (prefs.darkMode) {
      document.documentElement.dataset.theme = "dark";
    } else {
      document.documentElement.dataset.theme = "light";
    }
  } catch (e) {
    document.documentElement.dataset.theme = "light";
  }
};

applyTheme(); // Tawagin agad sa simula

export default function App() {
  const [screen, setScreen] = useState("home");
  const [resetToken, setResetToken] = useState(null);
  const [resetEmail, setResetEmail] = useState(null);

  const [session, setSession] = useState(() => {
    const preview = ROLES.map((r) => getPreviewSession(r)).find(Boolean);
    if (preview) return preview;
    return null;
  });

  const [user, setUser] = useState(() => {
    if (!session) return { name: "Guest", email: "", phone: "" };
    const savedProfile = readLocalData(getProfileKey(session.role, session.email), null);
    return savedProfile || { name: DEMO_NAMES[session.role] || "User", email: session.email, phone: "+63 912 345 6789" };
  });

  const [img, setImg] = useState(() => session ? readLocalData(getProfileKey(session.role, session.email), null)?.image || null : null);

  // 2. GOOGLE LOGIN REDIRECT HANDLER
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const role = urlParams.get("role");

    if (token) {
      setAuthToken(token);

      api.me().then((userData) => {
        const userRole = role ? role.toUpperCase() : "CUSTOMER";

        startPreviewSession({
          role: userRole,
          status: "APPROVED",
          email: userData.email
        });

        setSession({
          role: userRole,
          status: "APPROVED",
          email: userData.email,
          user: userData
        });

        setUser({
          name: userData.name,
          email: userData.email,
          phone: userData.phone || "+63 912 345 6789"
        });

        const savedProfile = readLocalData(getProfileKey(userRole, userData.email), null);
        setImg(savedProfile?.image || null);

        // ✅ I-RESTORE ANG DARK MODE PAG NAG-LOGIN
        restoreDarkMode(); 

        window.history.replaceState({}, document.title, window.location.pathname);
      }).catch((err) => {
        console.error("Failed to fetch user via token", err);
        window.history.replaceState({}, document.title, window.location.pathname);
      });
    }
  }, []);

  // 3. MANUAL LOGIN (Email/Password/OTP)
  const signIn = ({ role, email, status = "APPROVED", user: authUser, token }) => {
    if (token) setAuthToken(token);

    const finalRole = role ? role.toUpperCase() : "CUSTOMER";

    startPreviewSession({ role: finalRole, status, email });

    setUser({
      name: authUser?.name || DEMO_NAMES[finalRole] || "User",
      email: email,
      phone: authUser?.phone || "+63 912 345 6789"
    });

    const savedProfile = readLocalData(getProfileKey(finalRole, email), null);
    setImg(savedProfile?.image || null);

    setSession({
      role: finalRole,
      status,
      email,
      user: authUser
    });

    // ✅ I-RESTORE ANG DARK MODE PAG NAG-LOGIN
    restoreDarkMode();
  };

  const logout = () => {
    setAuthToken(null);
    clearPreviewSession();

    // ✅ FORCE LIGHT MODE PAG NAG-LOGOUT (Pero hindi binubura ang saved preference)
    forceLightMode();

    setSession(null);
    setImg(null);
    setScreen("home");
  };

  // ✅ PARA SA MGA PAGES NA WALANG SESSION (Sign in, Sign up, Landing)
  useEffect(() => {
    if (!session) {
      forceLightMode();
    } else {
      restoreDarkMode();
    }
  }, [session, screen]);

  const Portal = session && PORTALS[session.role];

  if (resetToken) {
    return (
      <ResetPasswordFlow
        token={resetToken}
        email={resetEmail}
        onComplete={() => {
          setResetToken(null);
          setScreen("signin");
          window.history.replaceState({}, document.title, "/");
        }}
      />
    );
  }

  return (
    <>
      {Portal ? (
        <Portal user={user} setUser={setUser} img={img} setImg={setImg} onLogout={logout} session={session} />
      ) : screen === "signin" ? (
        <LoginFlow onSignedIn={signIn} onSwitch={setScreen} />
      ) : screen === "signup" ? (
        <SignupFlow onSwitch={setScreen} />
      ) : screen === "guest" ? (
        <CustomerPortal isGuest={true} user={{ name: "Guest User", email: "" }} onSwitch={setScreen} onLogout={() => setScreen("home")} />
      ) : (
        <Landing onSwitch={setScreen} />
      )}
      <Toaster />
    </>
  );
}