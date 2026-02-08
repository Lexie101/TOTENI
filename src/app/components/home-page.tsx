import { ProductCard } from './product-card';

interface HomePageProps {
  products: any[];
  onNavigate: (page: string) => void;
}

export function HomePage({ products, onNavigate }: HomePageProps) {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-gray-50 to-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-black">
            TOTENI
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 font-light">
            Authentic wigs and sales in Zambia
          </p>
          <button
            onClick={() => onNavigate('shop')}
            className="mt-8 px-8 py-3 bg-black text-white font-medium rounded-md hover:bg-gray-800 transition-colors"
          >
            Shop Now
          </button>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-black mb-8 text-center">
            Featured Products
          </h2>
          {products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">
                No products available yet. Check back soon!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
          {products.length > 8 && (
            <div className="text-center mt-12">
              <button
                onClick={() => onNavigate('shop')}
                className="px-6 py-2 border-2 border-black text-black font-medium rounded-md hover:bg-black hover:text-white transition-colors"
              >
                View All Products
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
