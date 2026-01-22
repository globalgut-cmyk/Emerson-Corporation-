import React, { useState, useEffect } from "react";
import "@/App.css";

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

function App() {
  const [activeSection, setActiveSection] = useState("home");
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    const handleScroll = () => {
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
  }, []);

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offsetTop = element.offsetTop - 80;
      window.scrollTo({ top: offsetTop, behavior: "smooth" });
    }
  };

  const filteredProducts = selectedCategory === "All" 
    ? PRODUCTS 
    : PRODUCTS.filter(p => p.category === selectedCategory);

  return (
    <div className="App">
      {/* Fixed Header */}
      <header className="fixed-header" data-testid="main-header">
        <div className="header-content">
          <div className="logo" data-testid="logo">
            Global Gut
          </div>
          <nav className="nav-menu" data-testid="nav-menu">
            <button 
              data-testid="nav-home"
              onClick={() => scrollToSection("home")}
              className={activeSection === "home" ? "active" : ""}
            >
              Home
            </button>
            <button 
              data-testid="nav-about"
              onClick={() => scrollToSection("about")}
              className={activeSection === "about" ? "active" : ""}
            >
              About
            </button>
            <button 
              data-testid="nav-guide"
              onClick={() => scrollToSection("guide")}
              className={activeSection === "guide" ? "active" : ""}
            >
              Gut Guide
            </button>
            <button 
              data-testid="nav-shop"
              onClick={() => scrollToSection("shop")}
              className={activeSection === "shop" ? "active" : ""}
            >
              Shop
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="hero-section" data-testid="hero-section">
        <div className="hero-content">
          <div className="hero-badge" data-testid="hero-badge">Est. Since Tradition</div>
          <h1 className="hero-title" data-testid="hero-title">Global Gut</h1>
          <p className="hero-subtitle" data-testid="hero-subtitle">
            Authentic Natural Gut Strings
          </p>
          <p className="hero-description" data-testid="hero-description">
            Handcrafted from premium sheep and mutton serosa, our strings deliver 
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
              Each string is carefully processed from premium sheep and mutton serosa, 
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

      {/* New to Gut Guide */}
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
                      {product.price}
                    </span>
                    <a 
                      href={product.etsyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="buy-button"
                      data-testid={`buy-button-${product.id}`}
                    >
                      Buy on Etsy
                    </a>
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
    </div>
  );
}

export default App;
