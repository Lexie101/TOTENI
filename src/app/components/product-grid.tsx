import { Edit2, Trash2 } from 'lucide-react';

interface ProductGridProps {
  products: Array<{
    id: string;
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    image_url?: string;
  }>;
  onEdit?: (product: any) => void;
  onDelete?: (id: string) => void;
}

export function ProductGrid({ products, onEdit, onDelete }: ProductGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <div key={product.id} className="border p-4 rounded shadow bg-white">
          {product.imageUrl || product.image_url ? (
            <img
              src={product.imageUrl || product.image_url}
              alt={product.name}
              className="w-full h-48 object-cover mb-2 rounded"
            />
          ) : (
            <div className="w-full h-48 bg-gray-100 mb-2 rounded flex items-center justify-center text-gray-400">
              No Image
            </div>
          )}

          <h3 className="text-lg font-bold mb-1">{product.name}</h3>
          {product.description && (
            <p className="text-sm text-gray-600 mb-2 line-clamp-2">{product.description}</p>
          )}
          <div className="text-green-600 font-semibold">ZMW {product.price.toFixed(2)}</div>

          {(onEdit || onDelete) && (
            <div className="mt-3 flex items-center space-x-2">
              {onEdit && (
                <button
                  onClick={() => onEdit(product)}
                  className="flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  <span className="text-sm">Edit</span>
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(product.id)}
                  className="flex items-center space-x-2 px-3 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="text-sm">Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
