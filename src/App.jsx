import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { AuthProvider } from "./context/AuthContext";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import Features from "./components/Features";
import WhyUs from "./components/WhyUs";
import OurStory from "./components/OurStory";
import RecipesPage from "./components/RecipesPage";
import Testimonials from "./components/Testimonials";
import Contact from "./components/Contact";
import ProductsPage from "./components/ProductsPage";
import ProductDetail from "./components/ProductDetail";
import Footer from "./components/Footer";
import CartSidebar from "./components/CartSidebar";
import { ShippingPage, TermsPage, TrackOrderPage } from "./components/InfoPages";
import PrivacyPolicyPage from "./components/PrivacyPolicyPage";
import AccountPage from "./components/AccountPage";
import AdminPanel from "./components/AdminPanel";
import { CheckoutPage, OrderSuccessPage } from "./components/CheckoutPage";
import { flushPendingCodOrders } from "./store";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Pending COD orders ko dashboard/server par retry karke save karo.
function OrderSync() {
  useEffect(() => {
    flushPendingCodOrders().catch(() => {});
  }, []);
  return null;
}

function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/919355701335?text=Hi%20Mr%20%26%20Mrs%20Masala!%20Mujhe%20masale%20ke%20baare%20mein%20jaanna%20hai."
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-all duration-200 group"
      aria-label="Chat on WhatsApp"
    >
      <svg className="w-7 h-7 text-white group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    </a>
  );
}

function Home() {
  return (
    <>
      <Hero />
      <Features />
      <Categories />
      <ProductsPage />
      <OurStory />
      <WhyUs />
      <Testimonials />
      <Contact />
    </>
  );
}

function NotFound() {
  return (
    <section className="min-h-screen bg-white pt-[136px] lg:pt-[158px] flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <p className="text-6xl mb-4">🔍</p>
        <h1 className="font-['Cormorant_Garamond'] text-3xl font-bold text-[#1a1a1a] mb-2">Page nahi mila</h1>
        <p className="text-sm text-gray-500 mb-6">Ye link galat hai ya page hat gaya hai. Purana page khula ho to ek baar refresh kar lo.</p>
        <div className="flex gap-2 justify-center">
          <Link to="/" className="px-6 py-3 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-xl text-sm font-bold transition-colors">
            Home jao
          </Link>
          <button onClick={() => window.location.reload()} className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold transition-colors">
            Refresh karo
          </button>
        </div>
      </div>
    </section>
  );
}

const DEFAULT_TITLE = "Mr & Mrs Masala | Sabut Masale, Pise Masale & Combo Packs";
const ROUTE_TITLES = {
  "/": DEFAULT_TITLE,
  "/products": "Sabut Masale, Pise Masale & Combo Packs | Mr & Mrs Masala",
  "/recipes": "Recipes | Mr & Mrs Masala Kitchen",
  "/shipping": "Shipping Policy | Mr & Mrs Masala",
  "/terms": "Terms of Service | Mr & Mrs Masala",
  "/privacy-policy": "Privacy Policy | Mr & Mrs Masala",
  "/track-order": "Track Order | Mr & Mrs Masala",
  "/account": "My Account | Mr & Mrs Masala",
  "/admin": "Admin Panel | Mr & Mrs Masala",
  "/checkout": "Checkout | Mr & Mrs Masala",
};

function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title =
      ROUTE_TITLES[pathname] ||
      (pathname.startsWith("/product/") ? "Product | Mr & Mrs Masala" : DEFAULT_TITLE);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <AuthProvider>
    <WishlistProvider>
      <CartProvider>
        <BrowserRouter>
        <ScrollToTop />
        <PageTitle />
        <OrderSync />
        <div className="min-h-screen bg-white">
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/recipes" element={<RecipesPage />} />
              <Route path="/product/:slug" element={<ProductDetail />} />
              <Route path="/shipping" element={<ShippingPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="*" element={<NotFound />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-success/:id" element={<OrderSuccessPage />} />
            </Routes>
          </main>
          <Footer />
          <CartSidebar />
          <WhatsAppButton />
        </div>
      </BrowserRouter>
      </CartProvider>
    </WishlistProvider>
    </AuthProvider>
  );
}

export default App;