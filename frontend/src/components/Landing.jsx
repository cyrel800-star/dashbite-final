import { useState } from "react";
import { Logo, Food, RestaurantCard } from "../ui/components.jsx";
import { RESTAURANTS } from "../data/sample.js";
import { heroBurger } from "../data/images.js";
import { LOCAL_KEYS, readLocalData } from "../lib/localData.js";
import Icon from "../ui/Icon.jsx";
import FoodCarousel from "./FoodCarousel.jsx"; // ✅ IMPORT ANG CAROUSEL

export default function Landing({ onSwitch }) {
  const featureImages = readLocalData(LOCAL_KEYS.featureImages, {});
  const heroImage = featureImages.hero || heroBurger;
  
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);

  const feats = [
    ["motorcycle", "Fast Delivery", "Get your food quickly", featureImages.fastDelivery], 
    ["shield", "Secure Payment", "Pay safely and securely", featureImages.securePayment], 
    ["star", "Top Rated Restaurants", "Only the best for you", featureImages.topRestaurants], 
    ["headphones", "24/7 Support", "We’re here to help", featureImages.support]
  ];

  return (
    <>
      <header className="nav" id="home">
        <a href="#home" style={{ cursor: "pointer", textDecoration: "none" }}>
          <Logo />
        </a>
        <div style={{ marginLeft: "auto", display: "flex", gap: "10px" }}>
          <button className="btn ol sm" onClick={() => onSwitch("signin")}>Sign In</button>
          <button className="btn sm" onClick={() => onSwitch("signup")}>Sign Up</button>
        </div>
      </header>

      <section className="hero">
        <div>
          <span className="pill"><Icon name="utensils" size={16} /> Fast · Fresh · Local</span>
          <h1>Your Favorite Food <span>Delivered Fast</span></h1>
          <p style={{ fontSize: 17, maxWidth: 460 }}>Order from the best local restaurants and get it delivered to your door.</p>
          <div className="row" style={{ justifyContent: "flex-start" }}>
            <button className="btn" onClick={() => setShowGuestPrompt(true)}>Order Now</button>
            <a className="btn ol" href="#about">▶ Learn More</a>
          </div>
        </div>
        <Food src={heroImage} alt="Featured DashBite food" className="heroimg" />
      </section>

      <section id="about" className="about" aria-labelledby="about-title">
        <div className="about-copy">
          <span className="pill">About DashBite</span>
          <h2 id="about-title">Good Food. Faster Delivery.</h2>
          <p>DashBite brings local restaurants, delicious meals, and convenient delivery together in one place.</p>
        </div>
        <div className="feat">
          {feats.map(([icon, t, s, image]) => (
            <div key={t}>
              {image ? <img className="feat-img" src={image} alt="" /> : <em><Icon name={icon} size={28} /></em>}
              <span><b>{t}</b><small>{s}</small></span>
            </div>
          ))}
        </div>
      </section>

      {/* ✅ DITO NA NAKALAGAY ANG CAROUSEL, SA TAAS NG POPULAR RESTAURANTS */}
      <section className="sec">
        {/* FOOD CAROUSEL */}
        <div style={{ marginBottom: "40px" }}>
          <div className="row" style={{ marginBottom: "16px" }}>
            <h2>Craving Something?</h2>
          </div>
          <FoodCarousel />
        </div>

        {/* POPULAR RESTAURANTS */}
        <div className="row">
          <h2>Popular Restaurants</h2>
          <button className="or" style={{ background: "none", border: 0 }} onClick={() => onSwitch("guest")}>View All Restaurants →</button>
        </div>
        <div className="grid4">
          {RESTAURANTS.map((r) => (
            <RestaurantCard 
              key={r.name} 
              r={r} 
              fav={false} 
              onFav={() => onSwitch("signin")} 
              onViewMenu={() => onSwitch("guest")} 
            />
          ))}
          <div className="promo">
            <h3>Good Food<br /><span className="or">Faster Delivery</span></h3>
            <span>Download our app today!</span>
            <button className="btn sm" style={{ width: "max-content" }} onClick={() => onSwitch("signup")}>Get the App →</button>
          </div>
        </div>
      </section>
      
      <footer><span>© 2026 DashBite. Good food, faster delivery.</span></footer>

      {showGuestPrompt && (
        <div 
          className="guest-login-modal" 
          onClick={(e) => e.target === e.currentTarget && setShowGuestPrompt(false)}
        >
          <div className="guest-login-card">
            <div style={{ 
              width: "64px", 
              height: "64px", 
              background: "rgba(255, 107, 0, 0.1)", 
              borderRadius: "50%", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center", 
              margin: "0 auto 16px" 
            }}>
              <Icon name="lock" size={32} style={{ color: "var(--orange)" }} />
            </div>
            <h3 style={{ marginTop: 0, fontSize: "22px" }}>Ready to Order?</h3>
            <p style={{ color: "var(--mu)", fontSize: "15px", marginBottom: "24px", lineHeight: "1.5" }}>
              Sign in to your account or create a new one to start ordering your favorite food.
            </p>
            <button 
              className="btn" 
              style={{ width: "100%", marginBottom: "12px", justifyContent: "center" }}
              onClick={() => onSwitch("signin")}
            >
              Sign In to Continue
            </button>
            <button 
              className="btn gh" 
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => onSwitch("signup")}
            >
              Create an Account
            </button>
          </div>
        </div>
      )}
    </>
  );
}