import { useState, useEffect } from "react";
import { Food } from "../ui/components.jsx";
import { burger, pizza, noodles, chicken, heroBurger, heroSteak, heroRider } from "../data/images.js";
import { api } from "../lib/api.js";

const FALLBACK_SLIDES = [
  { id: "fallback-1", img: heroBurger, title: "Flame-Grilled Burgers", tag: "Best Seller" },
  { id: "fallback-2", img: pizza, title: "Cheesy Pizza Corner", tag: "Top Rated" },
  { id: "fallback-3", img: noodles, title: "Savory Noodles", tag: "Trending" },
  { id: "fallback-4", img: chicken, title: "Crispy Fried Chicken", tag: "New" },
  { id: "fallback-5", img: heroSteak, title: "Premium Steaks", tag: "Premium" },
  { id: "fallback-6", img: heroRider, title: "Fast Delivery", tag: "Express" },
  { id: "fallback-7", img: burger, title: "Classic Cheeseburger", tag: "Classic" },
  { id: "fallback-8", img: pizza, title: "Pepperoni Feast", tag: "Spicy" },
  { id: "fallback-9", img: noodles, title: "Beef Ramen", tag: "Warm" },
  { id: "fallback-10", img: chicken, title: "Spicy Wings", tag: "Hot" },
];

export default function FoodCarousel({ onSelectRestaurant }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [batch, setBatch] = useState([]); 
  const [allFoods, setAllFoods] = useState([]);
  const [hasRealData, setHasRealData] = useState(false);

  // ✅ KUNIN ANG TOTOONG DATA MULA SA API
  useEffect(() => {
    const fetchDynamicFoods = async () => {
      try {
        const response = await api.getRestaurants(); 
        const restaurants = response?.data || [];
        
        if (restaurants.length > 0) {
          const dynamicFoods = restaurants.map((r, index) => ({
            id: r.id, // ✅ Totoong ID
            img: r.image_url || FALLBACK_SLIDES[index % FALLBACK_SLIDES.length].img,
            title: r.name,
            tag: r.cuisine || "Featured",
            rawData: r, // ✅ Buong data galing API
          }));
          setAllFoods(dynamicFoods);
          setHasRealData(true); // ✅ May totoong data na!
        } else {
          // Wala pang totoong data, gamitin ang fallback
          setAllFoods(FALLBACK_SLIDES);
          setHasRealData(false);
        }
      } catch (err) {
        console.warn("Gamit ang fallback data para sa carousel.");
        setAllFoods(FALLBACK_SLIDES);
        setHasRealData(false);
      }
    };
    fetchDynamicFoods();
  }, []);

  const generateRandomBatch = (sourceList) => {
    if (sourceList.length === 0) return [];
    const shuffled = [...sourceList].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 10);
  };

  // ✅ INITIAL BATCH PAGKA-LOAD
  useEffect(() => {
    if (allFoods.length > 0) {
      setBatch(generateRandomBatch(allFoods));
      setCurrentIndex(0);
    }
  }, [allFoods]);

  // ✅ AUTO SLIDE KADA 3S
  useEffect(() => {
    if (batch.length <= 1) return;

    const slideInterval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % batch.length);
    }, 3000); 

    return () => clearInterval(slideInterval);
  }, [batch.length]);

  // ✅ REFRESH BATCH KADA 30S
  useEffect(() => {
    if (allFoods.length === 0) return;

    const refreshInterval = setInterval(() => {
      const newBatch = generateRandomBatch(allFoods);
      setBatch(newBatch);
      setCurrentIndex(0); 
    }, 30000); 

    return () => clearInterval(refreshInterval);
  }, [allFoods]);

  if (batch.length === 0) return null;

  return (
    <div style={{ 
      position: "relative", 
      overflow: "hidden", 
      borderRadius: "24px", 
      height: "300px", 
      width: "100%",
      boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
      background: "#1e1e1e"
    }}>
      
      {batch.map((slide, index) => {
        // ✅ CHECK KUNG MAY TOTOONG ID (hindi fallback)
        const isClickable = slide.rawData && slide.rawData.id;

        return (
          <div 
            key={index} 
            onClick={() => {
              if (isClickable && onSelectRestaurant) {
                onSelectRestaurant(slide.rawData);
              }
            }}
            style={{ 
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              opacity: index === currentIndex ? 1 : 0,
              transition: "opacity 1s ease-in-out, transform 0.3s",
              zIndex: index === currentIndex ? 1 : 0,
              cursor: isClickable ? "pointer" : "default",
              transform: index === currentIndex ? "scale(1)" : "scale(1.05)", 
            }}
          >
            <Food 
              src={slide.img} 
              alt={slide.title} 
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "24px" }} 
            />
            
            <div style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "50%",
              background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent)",
              borderRadius: "24px",
              zIndex: 5
            }} />

            <div style={{
              position: "absolute",
              bottom: "20px",
              left: "20px",
              color: "white",
              textShadow: "0px 2px 10px rgba(0,0,0,0.8)",
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "6px"
            }}>
              <span style={{
                background: "var(--orange)",
                padding: "4px 12px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "bold",
              }}>
                {slide.tag}
              </span>
              <h2 style={{ margin: 0, fontSize: "24px", fontWeight: "800" }}>{slide.title}</h2>
              
              {isClickable && (
                <span style={{ 
                  fontSize: "13px", 
                  fontWeight: "bold", 
                  color: "var(--orange)", 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "4px",
                  marginTop: "4px"
                }}>
                  Order Now 
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </span>
              )}
            </div>
          </div>
        );
      })}

      <div style={{
        position: "absolute",
        bottom: "20px",
        right: "20px",
        display: "flex",
        gap: "8px",
        zIndex: 20
      }}>
        {batch.map((_, i) => (
          <div 
            key={i} 
            style={{
              width: i === currentIndex ? "24px" : "8px",
              height: "8px",
              borderRadius: "4px",
              background: i === currentIndex ? "var(--orange)" : "rgba(255,255,255,0.5)",
              transition: "all 0.3s ease"
            }}
          />
        ))}
      </div>
    </div>
  );
}