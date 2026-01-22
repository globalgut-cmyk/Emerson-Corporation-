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
        price: parseFloat(product.price.replace('$', '')),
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

// Products Data
const PRODUCTS = [
  {
    id: 1,
    name: 'Double Bass "EADG String Set"',
    category: "Double Bass",
    description: "Complete set for 3/4 size, 180cm length. Handcrafted from premium sheep gut.",
    price: "$145.99",
    image: "https://i.etsystatic.com/14696266/r/il/4608a4/7446448086/il_340x270.7446448086_qer7.jpg",
    etsyUrl: "https://www.etsy.com/listing/1513860634/double-bass-gut-strings-eadg-string-set",
    featured: true
  },
  {
    id: 2,
    name: 'Double Bass Natural "DG" Strings',
    category: "Double Bass",
    description: "Natural 3/4 Upright strings, 2.1-2.8mm diameter. Perfect for authentic tone.",
    price: "$79.99",
    image: "https://i.etsystatic.com/14696266/r/il/33fad1/7540319502/il_340x270.7540319502_isc9.jpg",
    etsyUrl: "https://www.etsy.com/listing/633906940/34-upright-double-bass-gut-strings",
    featured: true
  },
  {
    id: 3,
    name: 'Tennis Strings 16G PU Coated',
    category: "Tennis",
    description: "Natural gut tennis strings, 1.30mm with polyurethane coating. One set.",
    price: "$27.25",
    image: "https://i.etsystatic.com/14696266/r/il/33d0b9/7527464373/il_340x270.7527464373_d90z.jpg",
    etsyUrl: "https://www.etsy.com/listing/4418913276/globalgut-natural-gut-tennis-strings-16g",
    featured: true
  },
  {
    id: 4,
    name: 'Double Bass "G String"',
    category: "Double Bass",
    description: "Single G string, 2.10mm diameter, 3/4 size (180cm). Handmade quality.",
    price: "$35.99",
    image: "https://i.etsystatic.com/14696266/r/il/162735/7446522600/il_340x270.7446522600_f7os.jpg",
    etsyUrl: "https://www.etsy.com/listing/1724182549/double-bass-gut-string-g-string210mm-34"
  },
  {
    id: 5,
    name: 'Double Bass "A String"',
    category: "Double Bass",
    description: "Single A string, 3.70mm diameter, 3/4 Upright (180cm). Premium handmade.",
    price: "$63.99",
    image: "https://i.etsystatic.com/14696266/r/il/2d0b6d/7512108577/il_340x270.7512108577_3hmn.jpg",
    etsyUrl: "https://www.etsy.com/listing/4413105121/double-bass-gut-string-a-string370mm-34"
  },
  {
    id: 6,
    name: 'Double Bass "D String"',
    category: "Double Bass",
    description: "Single D string, 2.60mm diameter, 3/4 Upright (180cm). Handmade excellence.",
    price: "$45.99",
    image: "https://i.etsystatic.com/14696266/r/il/6a53d4/7446557360/il_340x270.7446557360_ecur.jpg",
    etsyUrl: "https://www.etsy.com/listing/4343397115/double-bass-gut-string-d-string260mm-34"
  },
  {
    id: 7,
    name: 'Orchestral Gut Strings 6M',
    category: "Orchestral",
    description: "6 meter length, ideal for Violin, Harp, Viola & Cello. Natural mutton serosa.",
    price: "$9.59",
    image: "https://i.etsystatic.com/14696266/r/il/78a514/7312600474/il_340x270.7312600474_jtq4.jpg",
    etsyUrl: "https://www.etsy.com/listing/4391299144/musical-natural-gut-strings-6-meter"
  },
  {
    id: 8,
    name: 'Tennis Strings 15G Black (3 Sets)',
    category: "Tennis",
    description: "Natural gut tennis strings in black, 15 gauge. Three complete sets (6 pieces).",
    price: "$69.00",
    image: "https://i.etsystatic.com/14696266/r/il/a2e12b/7031569169/il_340x270.7031569169_7dzd.jpg",
    etsyUrl: "https://www.etsy.com/listing/4328679977/3-sets-of-15g-tennis-natural-gut-strings"
  }
];

// Pages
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
    ? PRODUCTS 
    : PRODUCTS.filter(p => p.category === selectedCategory);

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

  // Rest of the component continues in next part...
  return (
    <div className="App">
      {/* Header */}
      <header className="fixed-header" data-testid="main-header">
        <div className="header-content">
          <div className="logo" data-testid="logo" onClick={() => setCurrentPage("home")}>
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
                  <button onClick={() => setCurrentPage("admin")} data-testid="admin-button">Admin</button>
                )}
                <button onClick={logout} data-testid="logout-button">Logout</button>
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

// Continue with other components in next file...
