import { ProductCard } from './product-card';

export default function HomePage({ products = [], onNavigate }: { products?: any[]; onNavigate?: (p: string) => void }) {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-white shadow">
        <h1 className="text-xl font-bold">Tash Stores ZM</h1>
        <button className="relative">
          🛒
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full px-1">0</span>
        </button>
      </header>

      {/* Hero Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-gray-50">
        <FeatureCard title="Nationwide Delivery" text="We deliver to all corners of Zambia..." />
        <FeatureCard title="Secure Payments" text="Pay with confidence using mobile money..." />
        <FeatureCard title="Authentic & Local" text="Partnering with local artisans..." />
      </section>

      {/* Products */}
      <section className="p-6">
        <h2 className="text-2xl font-bold mb-4">New Arrivals</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {products && products.length > 0 ? (
            products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))
          ) : (
            <div className="col-span-full text-center py-8 text-gray-500">No products yet. Check back soon!</div>
          )}
        </div>
        <div className="mt-4">
          <button onClick={() => onNavigate?.('shop')} className="bg-green-600 text-white px-4 py-2 rounded">View All Products</button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-gray-800 text-white p-6">
        <div className="flex flex-col md:flex-row justify-between">
          <div className="mb-4 md:mb-0">
            <h3 className="font-bold">Customer Service</h3>
            <ul>
              <li>Contact Us</li>
              <li>Shipping & Returns</li>
              <li>FAQ</li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold">Follow Us</h3>
            <div className="flex gap-2 mt-2">
              <span>🐦</span>
              <span>📘</span>
              <span>📸</span>
            </div>
          </div>
        </div>
        <p className="text-center mt-4">© 2026 Tash Stores Zambia. All rights reserved.</p>
      </footer>
    </div>
  );
}

function FeatureCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="bg-white p-4 rounded shadow">
      <h3 className="font-bold mb-2">{title}</h3>
      <p>{text}</p>
    </div>
  );
}
