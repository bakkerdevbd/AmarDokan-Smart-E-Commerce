import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { DynamicSection } from './components/DynamicSection';
import { ProductCard } from './components/ProductCard';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { ProductDetailView } from './components/ProductDetailView';
import { OrderSuccessView } from './components/OrderSuccessView';
import { OrdersTrackingView } from './components/OrdersTrackingView';
import { WishlistView } from './components/WishlistView';
import { AdminDashboard } from './components/AdminDashboard';
import { PaymentGatewayCheckout } from './components/PaymentGatewayCheckout';
import { InvoiceModal } from './components/InvoiceModal';
import { AuthModal } from './components/AuthModal';
import { CategoryFilteredCatalog } from './components/CategoryFilteredCatalog';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { FaqView } from './components/FaqView';
import { TermsView } from './components/TermsView';
import { OfferPopupModal } from './components/OfferPopupModal';
import { matchesProductSearch } from './utils/predictiveSearch';
import {
  Sparkles,
  SlidersHorizontal,
  Flame,
  Grid,
  List,
  Filter
} from 'lucide-react';

const MainAppContent: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    theme,
    sections,
    categories,
    selectedCategory,
    setSelectedCategory,
    activeProducts,
    searchQuery,
    setSearchQuery,
    lang,
    t
  } = useStore();

  // Filter products when category or search is active (exclude soft-deleted)
  const filteredProducts = activeProducts.filter(p => {
    const matchesCategory = selectedCategory ? p.category === selectedCategory : true;
    const matchesSearch = searchQuery ? matchesProductSearch(p, searchQuery) : true;
    return matchesCategory && matchesSearch;
  });

  // If on external payment gateway session, render full screen portal without store layout
  if (currentView === 'payment-gateway') {
    return (
      <div className="min-h-screen bg-[#4a4d52] font-sans">
        <PaymentGatewayCheckout />
        <InvoiceModal />
      </div>
    );
  }

  // If on standalone Admin Console (/admin), render completely separate from storefront Header/Footer
  if (currentView === 'admin') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
        <AdminDashboard />
        <InvoiceModal />
      </div>
    );
  }

  return (
    <div className="storefront-themed min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <Header />

      {/* Main Container - Controlled by theme.layoutMode with compact spacing before footer */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 pb-2 sm:pb-3 lg:pb-4 transition-all duration-200 ${
          theme.layoutMode === 'full' ? 'max-w-full' : 'max-w-[1440px]'
        }`}
      >
        {/* VIEW 1: Storefront Home */}
        {currentView === 'store' && (
          <div>
            {/* If user is filtering by category or searching, show the dedicated filtered catalog with on-scroll pagination */}
            {selectedCategory || searchQuery ? (
              <CategoryFilteredCatalog
                category={categories.find(c => c.id === selectedCategory || c.slug === selectedCategory)}
                searchQuery={searchQuery}
                filteredProducts={filteredProducts}
                onClear={() => {
                  setSelectedCategory(null);
                  setSearchQuery('');
                }}
              />
            ) : (
              /* Default Homepage with Hero and Dynamic Sections */
              <div className="space-y-3 sm:space-y-4">
                <HeroBanner />

                {/* Quick Category Badges Strip */}
                <div className="py-2 overflow-x-auto scrollbar-none flex items-center gap-2 border-b border-slate-200/60 dark:border-slate-800/60">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className="storefront-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap bg-emerald-600 text-white shadow-xs cursor-pointer"
                  >
                    {t('সকল ক্যাটাগরি', 'All Categories')}
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <span>{cat.name[lang]}</span>
                      <span className="text-[10px] text-slate-400 ml-1.5 font-normal">({cat.itemCount})</span>
                    </button>
                  ))}
                </div>

                {/* Render Dynamic Sections Configured by Admin (Just for you, Top selling, New arrival, Category 5/6/7/8) */}
                <div id="store-sections" className="space-y-0">
                  {sections.map(section => (
                    <DynamicSection key={section.id} section={section} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: Cart */}
        {currentView === 'cart' && <CartDrawer />}

        {/* VIEW 3: Checkout */}
        {currentView === 'checkout' && <CheckoutView />}

        {/* VIEW 4: Product Detail */}
        {currentView === 'product-detail' && <ProductDetailView />}

        {/* VIEW 5: Order Success & Invoice */}
        {currentView === 'order-success' && <OrderSuccessView />}

        {/* VIEW 6: Orders & Tracking */}
        {currentView === 'orders' && <OrdersTrackingView />}

        {/* VIEW 7: Wishlist */}
        {currentView === 'wishlist' && <WishlistView />}

        {/* VIEW 8: FAQ */}
        {currentView === 'faq' && <FaqView />}

        {/* VIEW 9: Terms & Conditions */}
        {currentView === 'terms' && <TermsView />}
      </main>

      {/* Global Official Printable Invoice Modal */}
      <InvoiceModal />

      {/* Global Auth Modal for Customer and Admin */}
      <AuthModal />

      {/* Storefront Promotional Offer Popup Modal */}
      <OfferPopupModal />

      {/* Global Footer */}
      <Footer />

      {/* Mobile App-Style Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MainAppContent />
    </StoreProvider>
  );
}
