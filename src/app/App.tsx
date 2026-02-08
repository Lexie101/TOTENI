import { useState, useEffect } from 'react';
import { Toaster } from 'sonner';
import { supabase } from '../lib/supabaseClient';
import { projectId, publicAnonKey } from '/utils/supabase/info';
import { Navbar } from './components/navbar';
import { Footer } from './components/footer';
import HomePage from './components/home-page';
import { ShopPage } from './components/shop-page';
import { ContactPage } from './components/contact-page';
import { AdminLogin } from './components/admin-login';
import { AdminDashboard } from './components/admin-dashboard';

type Page = 'home' | 'shop' | 'contact' | 'admin';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // use shared supabase client to avoid multiple GoTrueClient instances
  // `supabase` already initialized in src/lib/supabaseClient.ts

  useEffect(() => {
    checkExistingSession();
    fetchProducts();
  }, []);

  const checkExistingSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        setAccessToken(session.access_token);
      }
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      setIsCheckingSession(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const { data: products, error } = await supabase
        .from('products')
        .select('*');

      if (error) {
        console.error('Error fetching products:', error);
        return;
      }

      // normalize snake_case -> camelCase for frontend
      const normalized = (products || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        imageUrl: p.image_url ?? p.imageUrl ?? '',
      }));

      setProducts(normalized);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleLoginSuccess = (token: string) => {
    setAccessToken(token);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAccessToken(null);
    setCurrentPage('home');
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
  };

  // Admin route
  if (currentPage === 'admin') {
    if (isCheckingSession) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      );
    }

    if (!accessToken) {
      return (
        <>
          <AdminLogin onLoginSuccess={handleLoginSuccess} />
          <Toaster position="top-center" richColors />
        </>
      );
    }

    return (
      <>
        <AdminDashboard accessToken={accessToken} onLogout={handleLogout} />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  // Public routes
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />
      
      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage products={products} onNavigate={handleNavigate} />
        )}
        {currentPage === 'shop' && <ShopPage products={products} />}
        {currentPage === 'contact' && <ContactPage />}
      </main>

      <Footer />
      <Toaster position="top-center" richColors />

      {/* Admin Access Link - Hidden in footer */}
      <button
        onClick={() => setCurrentPage('admin')}
        className="fixed bottom-4 right-4 w-12 h-12 bg-black text-white rounded-full opacity-10 hover:opacity-30 transition-opacity text-xs"
        title="Admin Access"
      >
        A
      </button>
    </div>
  );
}
