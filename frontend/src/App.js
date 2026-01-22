import React, { useState, useEffect, createContext, useContext } from "react";
import "@/App.css";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const PAYPAL_CLIENT_ID = process.env.REACT_APP_PAYPAL_CLIENT_ID || "test";

// Auth Context
const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        setUser(res.data);
      }).catch(() => {
        localStorage.removeItem("token");
      }).finally(() => {
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem("token", res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const signup = async (email, name, password) => {
    const res = await axios.post(`${API}/auth/signup`, { email, name, password });
    localStorage.setItem("token", res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Cart Context
const CartContext = createContext(null);

const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      setCart([]);
      setCartCount(0);
    }
  }, [user]);

  const loadCart = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart(res.data);
      setCartCount(res.data.reduce((sum, item) => sum + item.quantity, 0));
    } catch (error) {
      console.error("Failed to load cart:", error);
    }
  };

  const addToCart = async (product) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/cart`, {
        product_id: product.id,
        product_name: product.name,
        price: typeof product.price === 'number' ? product.price : parseFloat(product.price.replace('$', '')),
        quantity: 1,
        image: product.image
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadCart();
      return true;
    } catch (error) {
      console.error("Failed to add to cart:", error);
      return false;
    }
  };

  const updateQuantity = async (productId, quantity) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`${API}/cart/${productId}?quantity=${quantity}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadCart();
    } catch (error) {
      console.error("Failed to update cart:", error);
    }
  };

  const removeFromCart = async (productId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API}/cart/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadCart();
    } catch (error) {
      console.error("Failed to remove from cart:", error);
    }
  };

  const clearCart = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart([]);
      setCartCount(0);
    } catch (error) {
      console.error("Failed to clear cart:", error);
    }
  };

  return (
    <CartContext.Provider value={{ cart, cartCount, addToCart, updateQuantity, removeFromCart, clearCart, loadCart }}>
      {children}
    </CartContext.Provider>
  );
};

const useCart = () => useContext(CartContext);

// Products will be loaded from backend
const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: 'Double Bass "EADG String Set"',
    category: "Double Bass",
    description: "Complete set for 3/4 size, 180cm length. Handcrafted from premium natural gut.",
    price: 145.99,
    image: "https://i.etsystatic.com/14696266/r/il/4608a4/7446448086/il_340x270.7446448086_qer7.jpg",
    featured: true,
    in_stock: true,
    available_gauges: ["Light", "Medium", "Heavy"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 2,
    name: 'Double Bass Natural "DG" Strings',
    category: "Double Bass",
    description: "Natural 3/4 Upright strings, 2.1-2.8mm diameter. Perfect for authentic tone.",
    price: 79.99,
    image: "https://i.etsystatic.com/14696266/r/il/33fad1/7540319502/il_340x270.7540319502_isc9.jpg",
    featured: true,
    in_stock: true,
    available_gauges: ["Light", "Medium", "Heavy"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 3,
    name: 'Tennis Strings 16G PU Coated',
    category: "Tennis",
    description: "Natural gut tennis strings, 1.30mm with polyurethane coating. One set.",
    price: 27.25,
    image: "https://i.etsystatic.com/14696266/r/il/33d0b9/7527464373/il_340x270.7527464373_d90z.jpg",
    featured: true,
    in_stock: true,
    available_gauges: ["15G", "16G", "17G"],
    available_finishes: ["Natural", "PU Coated"]
  },
  {
    id: 4,
    name: 'Double Bass "G String"',
    category: "Double Bass",
    description: "Single G string, 2.10mm diameter, 3/4 size (180cm). Handmade quality.",
    price: 35.99,
    image: "https://i.etsystatic.com/14696266/r/il/162735/7446522600/il_340x270.7446522600_f7os.jpg",
    in_stock: true,
    available_gauges: ["Light", "Medium", "Heavy"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 5,
    name: 'Double Bass "A String"',
    category: "Double Bass",
    description: "Single A string, 3.70mm diameter, 3/4 Upright (180cm). Premium handmade.",
    price: 63.99,
    image: "https://i.etsystatic.com/14696266/r/il/2d0b6d/7512108577/il_340x270.7512108577_3hmn.jpg",
    in_stock: true,
    available_gauges: ["Light", "Medium", "Heavy"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 6,
    name: 'Double Bass "D String"',
    category: "Double Bass",
    description: "Single D string, 2.60mm diameter, 3/4 Upright (180cm). Handmade excellence.",
    price: 45.99,
    image: "https://i.etsystatic.com/14696266/r/il/6a53d4/7446557360/il_340x270.7446557360_ecur.jpg",
    in_stock: true,
    available_gauges: ["Light", "Medium", "Heavy"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 7,
    name: 'Orchestral Gut Strings 6M',
    category: "Orchestral",
    description: "6 meter length, ideal for Violin, Harp, Viola & Cello. High-grade natural membrane.",
    price: 9.59,
    image: "https://i.etsystatic.com/14696266/r/il/78a514/7312600474/il_340x270.7312600474_jtq4.jpg",
    in_stock: true,
    available_gauges: ["Extra Light", "Light", "Medium"],
    available_finishes: ["Plain Gut", "Varnished"]
  },
  {
    id: 8,
    name: 'Tennis Strings 15G Black (3 Sets)',
    category: "Tennis",
    description: "Natural gut tennis strings in black, 15 gauge. Three complete sets (6 pieces).",
    price: 69.00,
    image: "https://i.etsystatic.com/14696266/r/il/a2e12b/7031569169/il_340x270.7031569169_7dzd.jpg",
    in_stock: true,
    available_gauges: ["15G", "16G"],
    available_finishes: ["Natural", "Black Coated"]
  }
];

// Auth Pages
const LoginPage = ({ onSwitch }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" data-testid="login-page">
      <div className="auth-container">
        <div className="auth-header">
          <h1 data-testid="login-title">Welcome Back</h1>
          <p>Sign in to your Global Gut account</p>
        </div>
        
        <form onSubmit={handleSubmit} className="auth-form" data-testid="login-form">
          {error && <div className="error-message" data-testid="login-error">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="login-email-input"
              placeholder="you@example.com"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="login-password-input"
              placeholder="Enter your password"
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="auth-button"
            data-testid="login-submit-button"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        
        <div className="auth-footer">
          <p>
            Don't have an account?{" "}
            <button onClick={onSwitch} className="link-button" data-testid="switch-to-signup">
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

const SignupPage = ({ onSwitch }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    
    setLoading(true);
    
    try {
      await signup(email, name, password);
    } catch (err) {
      setError(err.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" data-testid="signup-page">
      <div className="auth-container">
        <div className="auth-header">
          <h1 data-testid="signup-title">Create Account</h1>
          <p>Join Global Gut to start shopping</p>
        </div>
        
        <form onSubmit={handleSubmit} className="auth-form" data-testid="signup-form">
          {error && <div className="error-message" data-testid="signup-error">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              data-testid="signup-name-input"
              placeholder="John Doe"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="signup-email-input"
              placeholder="you@example.com"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="signup-password-input"
              placeholder="At least 6 characters"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              data-testid="signup-confirm-password-input"
              placeholder="Re-enter password"
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="auth-button"
            data-testid="signup-submit-button"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
        
        <div className="auth-footer">
          <p>
            Already have an account?{" "}
            <button onClick={onSwitch} className="link-button" data-testid="switch-to-login">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

// HomePage Component
const HomePage = ({ filteredProducts, selectedCategory, setSelectedCategory, scrollToSection }) => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [addingToCart, setAddingToCart] = useState(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  const handleAddToCart = async (product) => {
    if (!user) {
      setShowLoginPrompt(true);
      setTimeout(() => setShowLoginPrompt(false), 3000);
      return;
    }

    setAddingToCart(product.id);
    const success = await addToCart(product);
    setAddingToCart(null);
    
    if (success) {
      alert(`${product.name} added to cart!`);
    }
  };

  return (
    <>
      {showLoginPrompt && (
        <div className="login-prompt" data-testid="login-prompt">
          Please sign in to add items to cart
        </div>
      )}

      {/* Hero Section */}
      <section id="home" className="hero-section" data-testid="hero-section">
        <div className="hero-content">
          <div className="hero-badge" data-testid="hero-badge">Est. Since Tradition</div>
          <h1 className="hero-title" data-testid="hero-title">Global Gut</h1>
          <p className="hero-subtitle" data-testid="hero-subtitle">
            Authentic Natural Gut Strings
          </p>
          <p className="hero-description" data-testid="hero-description">
            Handcrafted from premium natural gut, our strings deliver 
            the warm, rich tones that steel can never replicate. From Double Bass 
            to Tennis, discover the artisanal difference.
          </p>
          <button 
            data-testid="hero-cta-button"
            onClick={() => scrollToSection("shop")}
            className="hero-button"
          >
            Explore Collection
          </button>
        </div>
        <div className="scroll-indicator" data-testid="scroll-indicator">
          <div className="scroll-line"></div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="about-section" data-testid="about-section">
        <div className="about-content">
          <div className="about-text">
            <h2 className="section-title" data-testid="about-title">The Old World Craft</h2>
            <div className="decorative-line"></div>
            <p data-testid="about-para-1">
              For centuries, natural gut strings have been the cornerstone of authentic 
              musical expression. At Global Gut, we honor this ancient tradition through 
              meticulous handcrafting techniques passed down through generations.
            </p>
            <p data-testid="about-para-2">
              Each string is carefully processed from premium natural gut, 
              twisted with precision, and tested for tonal perfection. We serve musicians 
              seeking that irreplaceable "vinyl record" warmth — the complex overtones 
              and harmonic richness that synthetic materials simply cannot capture.
            </p>
            <p data-testid="about-para-3">
              Whether you're a jazz bassist chasing that vintage thump, a baroque violinist 
              pursuing historical authenticity, or a tennis player demanding unmatched feel 
              and power, our gut strings deliver performance rooted in centuries of proven excellence.
            </p>
          </div>
          <div className="about-image" data-testid="about-image">
            <img 
              src="https://customer-assets.emergentagent.com/job_gutstrings/artifacts/cnndy4vp_WhatsApp%20Image%202026-01-03%20at%2001.58.11%20%281%29.jpeg" 
              alt="Natural gut strings close-up"
            />
          </div>
        </div>
      </section>

      {/* Guide Section */}
      <section id="guide" className="guide-section" data-testid="guide-section">
        <div className="guide-container">
          <h2 className="guide-title" data-testid="guide-title">The "New to Gut" Guide</h2>
          <div className="decorative-line"></div>
          
          <div className="guide-content">
            <div className="guide-item" data-testid="guide-sound">
              <h3>1. The Sound (Why switch?)</h3>
              <div className="guide-subsection">
                <h4>The "Vinyl" Analogy:</h4>
                <p>Steel strings are like a digital MP3 (clean, consistent, bright), but natural gut is like a Vinyl record (warm, complex, rich, and textured).</p>
              </div>
              <div className="guide-subsection">
                <h4>Harmonic Complexity:</h4>
                <p>Gut strings produce a wider range of overtones. The sound is often described as "darker," "earthier," and "vocal-like."</p>
              </div>
              <div className="guide-subsection">
                <h4>Projection:</h4>
                <p>Contrary to popular belief, good gut strings project incredibly well, but they do it with fullness rather than piercing volume.</p>
              </div>
            </div>

            <div className="guide-item" data-testid="guide-feel">
              <h3>2. The Feel (Playability)</h3>
              <div className="guide-subsection">
                <h4>Lower Tension:</h4>
                <p>Gut generally has lower tension than steel or synthetic core strings. This makes them feel softer under the fingers (especially helpful for Double Bass players).</p>
              </div>
              <div className="guide-subsection">
                <h4>Tactile Feedback:</h4>
                <p>Unvarnished gut has a texture that gives the player more "grip" or control, particularly for pizzicato (plucking).</p>
              </div>
            </div>

            <div className="guide-item" data-testid="guide-settling">
              <h3>3. The "Settling In" Period (Crucial Warning)</h3>
              <div className="guide-subsection">
                <h4>The Stretch:</h4>
                <p>Warn them that gut is alive. It stretches significantly more than steel.</p>
              </div>
              <div className="guide-subsection">
                <h4>Patience Required:</h4>
                <p>For the first 3–5 days, they will need to retune constantly. This is not a defect; it is the nature of the material.</p>
              </div>
              <div className="guide-subsection">
                <h4>Temperature Sensitivity:</h4>
                <p>Gut reacts to weather. High humidity makes them swell (pitch goes flat); dry weather makes them shrink (pitch goes sharp).</p>
              </div>
            </div>

            <div className="guide-item" data-testid="guide-instrument">
              <h3>4. Instrument-Specific Advice</h3>
              <div className="guide-subsection">
                <h4>For Double Bass:</h4>
                <p><strong>Jazz/Rockabilly:</strong> Gut is the "Holy Grail" for that thumping, percussive "old school" sound. It is essential for "Slap" technique because steel is too hard on the fingers.</p>
                <p><strong>Arco (Bowing):</strong> It requires a different bow technique. You must "pull" the sound out rather than press into the string.</p>
              </div>
              <div className="guide-subsection">
                <h4>For Violin, Viola, & Cello:</h4>
                <p><strong>Baroque vs. Modern:</strong> If they have a modern setup (fine tuners, metal tailpiece), warn them that plain gut E and A strings might break at the fine tuners. Gut strings usually require a tailpiece without sharp fine tuners (except maybe for the E).</p>
                <p><strong>The Whistle:</strong> Plain gut E strings on violins can be prone to "whistling" if not bowed correctly.</p>
              </div>
            </div>

            <div className="guide-item" data-testid="guide-care">
              <h3>5. Care & Maintenance (How to make them last)</h3>
              <div className="guide-subsection">
                <h4>Nut & Bridge Lubrication:</h4>
                <p>The grooves in the nut and bridge must be lubricated with graphite (soft pencil) before installing. Because gut stretches so much, if it gets stuck in a dry groove, it will snap.</p>
              </div>
              <div className="guide-subsection">
                <h4>Clipping Ends:</h4>
                <p>Do not pull the string tight against the peg box wall; it can crush the gut.</p>
              </div>
              <div className="guide-subsection">
                <h4>Oiling:</h4>
                <p>Recommend applying a light string oil (or walnut oil/almond oil) occasionally to keep the strings from drying out and fraying, especially for unvarnished strings.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop Section */}
      <section id="shop" className="shop-section" data-testid="shop-section">
        <div className="shop-container">
          <h2 className="section-title" data-testid="shop-title">Our Collection</h2>
          <div className="decorative-line"></div>
          
          <div className="category-filters" data-testid="category-filters">
            {["All", "Double Bass", "Tennis", "Orchestral"].map((cat) => (
              <button
                key={cat}
                data-testid={`category-${cat.toLowerCase().replace(" ", "-")}`}
                className={`category-btn ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="products-grid" data-testid="products-grid">
            {filteredProducts.map((product) => (
              <div 
                key={product.id} 
                className={`product-card ${product.featured ? "featured" : ""}`}
                data-testid={`product-card-${product.id}`}
              >
                <div className="product-image-wrapper">
                  <img 
                    src={product.image} 
                    alt={product.name}
                    data-testid={`product-image-${product.id}`}
                  />
                  {product.featured && (
                    <span className="featured-badge" data-testid={`featured-badge-${product.id}`}>
                      Best Seller
                    </span>
                  )}
                </div>
                <div className="product-info">
                  <span className="product-category" data-testid={`product-category-${product.id}`}>
                    {product.category}
                  </span>
                  <h3 className="product-name" data-testid={`product-name-${product.id}`}>
                    {product.name}
                  </h3>
                  <p className="product-description" data-testid={`product-description-${product.id}`}>
                    {product.description}
                  </p>
                  <div className="product-footer">
                    <span className="product-price" data-testid={`product-price-${product.id}`}>
                      ${typeof product.price === 'number' ? product.price.toFixed(2) : product.price}
                    </span>
                    <button 
                      onClick={() => handleAddToCart(product)}
                      className="buy-button"
                      disabled={addingToCart === product.id}
                      data-testid={`add-to-cart-button-${product.id}`}
                    >
                      {addingToCart === product.id ? "Adding..." : "Add to Cart"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer" data-testid="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4 data-testid="footer-brand">Global Gut</h4>
            <p data-testid="footer-tagline">Handcrafted Excellence Since Tradition</p>
          </div>
          <div className="footer-section">
            <h4>Shop</h4>
            <a href="https://emersoncraftuni.etsy.com" target="_blank" rel="noopener noreferrer" data-testid="footer-etsy-link">
              Visit Our Etsy Store
            </a>
          </div>
          <div className="footer-section">
            <h4>Contact</h4>
            <p data-testid="footer-email">globalgut@gmail.com</p>
            <p data-testid="footer-phone">+91 976 000 2534</p>
          </div>
        </div>
        <div className="footer-bottom" data-testid="footer-bottom">
          <p>&copy; 2026 Global Gut. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
};

// Cart Page Component continues in next message due to length...
const CartPage = ({ setCurrentPage }) => {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const [shippingRates, setShippingRates] = useState({ domestic: 15, international: 45 });

  useEffect(() => {
    axios.get(`${API}/shipping-rates`).then(res => {
      setShippingRates(res.data);
    }).catch(err => console.error("Failed to load shipping rates", err));
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (cart.length === 0) {
    return (
      <div className="empty-cart-page" data-testid="empty-cart">
        <h2>Your Cart is Empty</h2>
        <p>Add some strings to your cart to get started!</p>
        <button onClick={() => setCurrentPage("home")} className="shop-button">
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="cart-page" data-testid="cart-page">
      <div className="cart-container">
        <h1 data-testid="cart-title">Shopping Cart</h1>
        
        <div className="cart-items" data-testid="cart-items">
          {cart.map((item) => (
            <div key={item.product_id} className="cart-item" data-testid={`cart-item-${item.product_id}`}>
              <img src={item.image} alt={item.product_name} />
              <div className="cart-item-info">
                <h3>{item.product_name}</h3>
                <p className="cart-item-price">${item.price.toFixed(2)}</p>
              </div>
              <div className="cart-item-quantity">
                <button 
                  onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                  data-testid={`decrease-qty-${item.product_id}`}
                >
                  -
                </button>
                <span data-testid={`qty-${item.product_id}`}>{item.quantity}</span>
                <button 
                  onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                  data-testid={`increase-qty-${item.product_id}`}
                >
                  +
                </button>
              </div>
              <div className="cart-item-total">
                ${(item.price * item.quantity).toFixed(2)}
              </div>
              <button 
                onClick={() => removeFromCart(item.product_id)}
                className="remove-btn"
                data-testid={`remove-item-${item.product_id}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary" data-testid="cart-summary">
          <h3>Order Summary</h3>
          <div className="summary-row">
            <span>Subtotal:</span>
            <span data-testid="cart-subtotal">${subtotal.toFixed(2)}</span>
          </div>
          <div className="summary-note">
            <p>Shipping will be calculated at checkout</p>
            <p className="shipping-info">Domestic: ${shippingRates.domestic} | International: ${shippingRates.international}</p>
          </div>
          <button 
            onClick={() => setCurrentPage("checkout")}
            className="checkout-button"
            data-testid="proceed-to-checkout-button"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
};

// Checkout Page Component
const CheckoutPage = ({ setCurrentPage }) => {
  const { cart } = useCart();
  const [shippingInfo, setShippingInfo] = useState({
    full_name: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
    country: "",
    phone: "",
    shipping_type: "domestic"
  });
  const [shippingRates, setShippingRates] = useState({ domestic: 15, international: 45 });
  const [orderId, setOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    axios.get(`${API}/shipping-rates`).then(res => {
      setShippingRates(res.data);
    }).catch(err => console.error("Failed to load shipping rates", err));
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shippingCost = shippingRates[shippingInfo.shipping_type] || 0;
  const total = subtotal + shippingCost;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShippingInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateOrder = async () => {
    setError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API}/orders`, {
        items: cart,
        shipping: shippingInfo,
        subtotal,
        shipping_cost: shippingCost,
        total
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setOrderId(response.data.order_id);
    } catch (err) {
      setError("Failed to create order");
      setLoading(false);
    }
  };

  const createPayPalOrder = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API}/paypal/create-order?order_id=${orderId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data.paypal_order_id;
    } catch (error) {
      console.error("Failed to create PayPal order:", error);
      throw error;
    }
  };

  const capturePayPalOrder = async (paypalOrderId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/paypal/capture-order?paypal_order_id=${paypalOrderId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCurrentPage("order-success");
    } catch (error) {
      console.error("Failed to capture payment:", error);
      setError("Payment failed. Please try again.");
    }
  };

  if (cart.length === 0) {
    return (
      <div className="empty-cart-page">
        <h2>Your cart is empty</h2>
        <button onClick={() => setCurrentPage("home")} className="shop-button">
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-page" data-testid="checkout-page">
      <div className="checkout-container">
        <h1 data-testid="checkout-title">Checkout</h1>

        {error && <div className="error-message" data-testid="checkout-error">{error}</div>}

        <div className="checkout-content">
          <div className="shipping-form" data-testid="shipping-form">
            <h2>Shipping Information</h2>
            
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="full_name"
                value={shippingInfo.full_name}
                onChange={handleInputChange}
                required
                data-testid="shipping-name-input"
              />
            </div>

            <div className="form-group">
              <label>Address *</label>
              <input
                type="text"
                name="address"
                value={shippingInfo.address}
                onChange={handleInputChange}
                required
                data-testid="shipping-address-input"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>City *</label>
                <input
                  type="text"
                  name="city"
                  value={shippingInfo.city}
                  onChange={handleInputChange}
                  required
                  data-testid="shipping-city-input"
                />
              </div>

              <div className="form-group">
                <label>State/Province *</label>
                <input
                  type="text"
                  name="state"
                  value={shippingInfo.state}
                  onChange={handleInputChange}
                  required
                  data-testid="shipping-state-input"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Postal Code *</label>
                <input
                  type="text"
                  name="postal_code"
                  value={shippingInfo.postal_code}
                  onChange={handleInputChange}
                  required
                  data-testid="shipping-postal-input"
                />
              </div>

              <div className="form-group">
                <label>Country *</label>
                <input
                  type="text"
                  name="country"
                  value={shippingInfo.country}
                  onChange={handleInputChange}
                  required
                  data-testid="shipping-country-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                name="phone"
                value={shippingInfo.phone}
                onChange={handleInputChange}
                required
                data-testid="shipping-phone-input"
              />
            </div>

            <div className="form-group">
              <label>Shipping Type *</label>
              <select
                name="shipping_type"
                value={shippingInfo.shipping_type}
                onChange={handleInputChange}
                data-testid="shipping-type-select"
              >
                <option value="domestic">Domestic (${shippingRates.domestic})</option>
                <option value="international">International (${shippingRates.international})</option>
              </select>
            </div>
          </div>

          <div className="order-summary-checkout" data-testid="checkout-summary">
            <h2>Order Summary</h2>
            
            <div className="summary-items">
              {cart.map((item) => (
                <div key={item.product_id} className="summary-item">
                  <span>{item.product_name} x {item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="summary-totals">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span data-testid="checkout-subtotal">${subtotal.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping:</span>
                <span data-testid="checkout-shipping">${shippingCost.toFixed(2)}</span>
              </div>
              <div className="summary-row total">
                <span>Total:</span>
                <span data-testid="checkout-total">${total.toFixed(2)}</span>
              </div>
            </div>

            {!orderId ? (
              <button
                onClick={handleCreateOrder}
                disabled={loading || !shippingInfo.full_name || !shippingInfo.address}
                className="create-order-button"
                data-testid="create-order-button"
              >
                {loading ? "Creating Order..." : "Continue to Payment"}
              </button>
            ) : (
              <div className="paypal-container" data-testid="paypal-container">
                <PayPalScriptProvider options={{ "client-id": PAYPAL_CLIENT_ID, currency: "USD" }}>
                  <PayPalButtons
                    createOrder={createPayPalOrder}
                    onApprove={(data) => capturePayPalOrder(data.orderID)}
                    onError={(err) => {
                      console.error("PayPal error:", err);
                      setError("Payment failed. Please try again.");
                    }}
                  />
                </PayPalScriptProvider>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Order Success Page
const OrderSuccessPage = ({ setCurrentPage }) => {
  return (
    <div className="order-success-page" data-testid="order-success-page">
      <div className="success-container">
        <div className="success-icon">✓</div>
        <h1 data-testid="success-title">Order Complete!</h1>
        <p data-testid="success-message">
          Thank you for your purchase. We've sent a confirmation email with your order details.
        </p>
        <p>Your natural gut strings will be handcrafted and shipped soon.</p>
        <div className="success-actions">
          <button 
            onClick={() => setCurrentPage("orders")}
            className="view-orders-button"
            data-testid="view-orders-button"
          >
            View My Orders
          </button>
          <button 
            onClick={() => setCurrentPage("home")}
            className="continue-shopping-button"
            data-testid="continue-shopping-button"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

// Orders Page
const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-page">Loading orders...</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="empty-orders-page" data-testid="empty-orders">
        <h2>No Orders Yet</h2>
        <p>You haven't placed any orders yet.</p>
      </div>
    );
  }

  return (
    <div className="orders-page" data-testid="orders-page">
      <div className="orders-container">
        <h1 data-testid="orders-title">My Orders</h1>
        
        <div className="orders-list" data-testid="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card" data-testid={`order-${order.id}`}>
              <div className="order-header">
                <div>
                  <h3>Order #{order.id.substring(0, 8)}</h3>
                  <p className="order-date">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="order-status" data-testid={`order-status-${order.id}`}>
                  <span className={`status-badge ${order.status}`}>
                    {order.status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="order-items">
                {order.items.map((item, idx) => (
                  <div key={idx} className="order-item">
                    <span>{item.product_name} x {item.quantity}</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="order-footer">
                <div className="order-total">
                  <strong>Total:</strong> ${order.total.toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Admin Page
const AdminPage = () => {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      const token = localStorage.getItem("token");
      const [ordersRes, statsRes] = await Promise.all([
        axios.get(`${API}/admin/orders`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setOrders(ordersRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error("Failed to load admin data:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`${API}/admin/orders/${orderId}/status?status=${newStatus}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadAdminData();
    } catch (error) {
      console.error("Failed to update order status:", error);
    }
  };

  if (loading) {
    return <div className="loading-page">Loading admin data...</div>;
  }

  return (
    <div className="admin-page" data-testid="admin-page">
      <div className="admin-container">
        <div className="admin-security-notice">
          <h3>🔒 Secure Admin Dashboard</h3>
          <p>You are logged in as administrator. All actions are logged. Always logout when finished.</p>
        </div>
        
        <h1 data-testid="admin-title">Admin Dashboard</h1>

        {stats && (
          <div className="admin-stats" data-testid="admin-stats">
            <div className="stat-card">
              <h3>Total Revenue</h3>
              <p className="stat-value" data-testid="total-revenue">${stats.total_revenue.toFixed(2)}</p>
            </div>
            <div className="stat-card">
              <h3>Total Orders</h3>
              <p className="stat-value" data-testid="total-orders">{stats.total_orders}</p>
            </div>
            <div className="stat-card">
              <h3>Paid Orders</h3>
              <p className="stat-value" data-testid="paid-orders">{stats.paid_orders}</p>
            </div>
            <div className="stat-card">
              <h3>Total Users</h3>
              <p className="stat-value" data-testid="total-users">{stats.total_users}</p>
            </div>
          </div>
        )}

        <div className="admin-orders" data-testid="admin-orders">
          <h2>All Orders</h2>
          <div className="admin-orders-table">
            {orders.map((order) => (
              <div key={order.id} className="admin-order-card" data-testid={`admin-order-${order.id}`}>
                <div className="admin-order-header">
                  <div>
                    <h3>Order #{order.id.substring(0, 8)}</h3>
                    <p>Customer: {order.user_name} ({order.user_email})</p>
                    <p className="order-date">{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="admin-order-actions">
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className="status-select"
                      data-testid={`status-select-${order.id}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                <div className="admin-order-details">
                  <div className="order-items">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="order-item">
                        <span>{item.product_name} x {item.quantity}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="shipping-details">
                    <h4>Shipping Address:</h4>
                    <p>{order.shipping.full_name}</p>
                    <p>{order.shipping.address}</p>
                    <p>{order.shipping.city}, {order.shipping.state} {order.shipping.postal_code}</p>
                    <p>{order.shipping.country}</p>
                    <p>Phone: {order.shipping.phone}</p>
                    <p>Shipping: {order.shipping.shipping_type}</p>
                  </div>

                  <div className="order-total">
                    <strong>Total:</strong> ${order.total.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </AuthProvider>
  );
}

function AppContent() {
  const [currentPage, setCurrentPage] = useState("home");
  const [activeSection, setActiveSection] = useState("home");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const { user, loading, logout } = useAuth();
  const { cartCount } = useCart();

  // Admin Route Protection - Redirect if not admin
  useEffect(() => {
    if (!loading && currentPage === "admin" && (!user || !user.is_admin)) {
      alert("Access Denied: Admin credentials required");
      setCurrentPage("home");
      if (!user) {
        setShowAuthModal(true);
        setAuthMode("login");
      }
    }
  }, [currentPage, user, loading]);

  useEffect(() => {
    const handleScroll = () => {
      if (currentPage !== "home") return;
      
      const sections = ["home", "about", "guide", "shop"];
      const scrollPosition = window.scrollY + 100;

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [currentPage]);

  const scrollToSection = (sectionId) => {
    if (currentPage !== "home") {
      setCurrentPage("home");
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          const offsetTop = element.offsetTop - 80;
          window.scrollTo({ top: offsetTop, behavior: "smooth" });
        }
      }, 100);
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        const offsetTop = element.offsetTop - 80;
        window.scrollTo({ top: offsetTop, behavior: "smooth" });
      }
    }
  };

  const filteredProducts = selectedCategory === "All" 
    ? DEFAULT_PRODUCTS 
    : DEFAULT_PRODUCTS.filter(p => p.category === selectedCategory);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
      </div>
    );
  }

  if (!user && showAuthModal) {
    return authMode === "login" ? (
      <LoginPage onSwitch={() => setAuthMode("signup")} />
    ) : (
      <SignupPage onSwitch={() => setAuthMode("login")} />
    );
  }

  return (
    <div className="App">
      {/* Header */}
      <header className="fixed-header" data-testid="main-header">
        <div className="header-content">
          <div className="logo" data-testid="logo" onClick={() => setCurrentPage("home")} style={{cursor: 'pointer'}}>
            Global Gut
          </div>
          <nav className="nav-menu" data-testid="nav-menu">
            {currentPage === "home" && (
              <>
                <button onClick={() => scrollToSection("home")} className={activeSection === "home" ? "active" : ""}>Home</button>
                <button onClick={() => scrollToSection("about")} className={activeSection === "about" ? "active" : ""}>About</button>
                <button onClick={() => scrollToSection("guide")} className={activeSection === "guide" ? "active" : ""}>Gut Guide</button>
                <button onClick={() => scrollToSection("shop")} className={activeSection === "shop" ? "active" : ""}>Shop</button>
              </>
            )}
            {currentPage !== "home" && (
              <button onClick={() => setCurrentPage("home")}>Home</button>
            )}
            {user && (
              <>
                <button onClick={() => setCurrentPage("cart")} className="cart-btn" data-testid="cart-button">
                  Cart {cartCount > 0 && <span className="cart-badge" data-testid="cart-count">{cartCount}</span>}
                </button>
                <button onClick={() => setCurrentPage("orders")} data-testid="orders-button">Orders</button>
                {user.is_admin && (
                  <button onClick={() => setCurrentPage("admin")} className="admin-btn" data-testid="admin-button">
                    🔐 Admin
                  </button>
                )}
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  {user.is_admin && <span className="admin-badge">ADMIN</span>}
                </div>
                <button onClick={logout} className="logout-btn" data-testid="logout-button">Logout</button>
              </>
            )}
            {!user && (
              <button onClick={() => { setShowAuthModal(true); setAuthMode("login"); }} data-testid="login-nav-button">
                Login
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Page Content */}
      {currentPage === "home" && <HomePage filteredProducts={filteredProducts} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} scrollToSection={scrollToSection} />}
      {currentPage === "cart" && user && <CartPage setCurrentPage={setCurrentPage} />}
      {currentPage === "checkout" && user && <CheckoutPage setCurrentPage={setCurrentPage} />}
      {currentPage === "order-success" && user && <OrderSuccessPage setCurrentPage={setCurrentPage} />}
      {currentPage === "orders" && user && <OrdersPage />}
      {currentPage === "admin" && user && user.is_admin && <AdminPage />}
    </div>
  );
}
