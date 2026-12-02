import { useState } from "react";
import { NAV } from "../data/sample.js";
import { Empty, PortalShell } from "../ui/components.jsx";
import { ProfilePage, SettingsPage } from "./ProfileSettings.jsx";

export default function PortalFrame({ role, user, setUser, img, setImg, onLogout, placeholder, screens, isGuest, onSwitch, onNavigate }) {
  // ✅ WALANG NAVIGATION ANG GUEST
  const guestNav = []; 

  const nav = isGuest ? guestNav : NAV[role];
  
  // Naka-set pa rin sa "dash" para sa Home page
  const [view, setView] = useState(isGuest ? "dash" : "dash"); 
  
  const handleSetView = (newView) => {
    setView(newView);
    if (onNavigate) onNavigate(); 
  };
  const [q, setQ] = useState("");
    
  const current = nav.find((n) => n[0] === view) || nav[0];
  let body;
  
  if (screens && screens[view]) {
    body = screens[view]({ q, setView });
  } 
  else if (view === "profile") {
    body = (
      <ProfilePage 
        role={role} 
        user={user} 
        setUser={setUser} 
        img={img} 
        setImg={setImg} 
        onNavigate={(newView) => setView(newView)} 
        onLogout={onLogout} 
      />
    );
  } 
  else if (view === "settings") {
    body = (
      <SettingsPage 
        role={role} 
        onLogout={onLogout} 
        onNavigate={(newView) => setView(newView)} 
      />
    );
  } 
  else {
    body = <Empty icon="🧭"><b>{current[2]}</b><br />No records are available for this section yet.</Empty>;
  }
  
  return (
    <PortalShell role={role} nav={nav} view={view} setView={handleSetView} user={user} img={img} placeholder={placeholder} q={q} setQ={setQ} onLogout={onLogout} isGuest={isGuest} onSwitch={onSwitch}>
      {body}
    </PortalShell>
  );
}