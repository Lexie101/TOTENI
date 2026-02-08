import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { projectId, publicAnonKey } from '/utils/supabase/info';
import { LogOut, Plus, Edit2, Trash2, Upload } from 'lucide-react';
import { ProductGrid } from './product-grid';
import { EditProductModal } from './edit-product-modal';
import { toast } from 'sonner';

interface AdminDashboardProps {
  accessToken: string;
  onLogout: () => void;
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export function AdminDashboard({ accessToken, onLogout }: AdminDashboardProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    imageUrl: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data: products, error } = await supabase.from('products').select('*');

      if (error) {
        console.error('Error fetching products:', error);
        toast.error('Failed to load products');
        return;
      }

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
      toast.error('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    setUploadingImage(true);

    try {
      console.log('Uploading image...', file.name, file.type, file.size);
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(`products/${file.name}`, file);

      if (uploadError) {
        console.error('Upload error:', uploadError.message || uploadError);
        throw new Error(uploadError.message || 'Upload failed');
      }

      console.log('Upload successful:', uploadData);

      // Get the public URL for display (bucket must be public)
      const { data: publicUrlData } = supabase.storage
        .from('product-images')
        .getPublicUrl(`products/${file.name}`);

      const imageUrl = publicUrlData?.publicUrl || '';
      setFormData({ ...formData, imageUrl });
      setImagePreview(imageUrl);
      toast.success('Image uploaded successfully');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const productName = formData.name?.trim();
    const productPrice = parseFloat(formData.price);
    const productDescription = formData.description;

    if (!productName || isNaN(productPrice)) {
      toast.error('Name and valid price are required');
      return;
    }

    try {
      if (editingProduct) {
        const { data, error } = await supabase
          .from('products')
          .update({
            name: productName,
            price: productPrice,
            description: productDescription,
            image_url: formData.imageUrl,
          })
          .eq('id', editingProduct.id)
          .select();

        if (error) {
          console.error('Save error:', error);
          toast.error(error.message || 'Failed to update product');
          return;
        }

        const updated = data?.[0];
        const normalized = {
          id: updated.id,
          name: updated.name,
          description: updated.description,
          price: updated.price,
          imageUrl: updated.image_url ?? updated.imageUrl ?? '',
        };

        setProducts((prev) => prev.map((p) => (p.id === normalized.id ? normalized : p)));
        toast.success('Product updated!');
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert([
            {
              name: productName,
              price: productPrice,
              description: productDescription,
              image_url: formData.imageUrl,
            },
          ])
          .select();

        if (error) {
          console.error('Save error:', error.message || error);
          toast.error(error.message || 'Failed to save product');
          return;
        }

        const created = data?.[0];
        const normalized = {
          id: created.id,
          name: created.name,
          description: created.description,
          price: created.price,
          imageUrl: created.image_url ?? created.imageUrl ?? '',
        };

        setProducts((prev) => [normalized, ...prev]);
        toast.success('Product created!');
      }

      setShowForm(false);
      setEditingProduct(null);
      setFormData({ name: '', description: '', price: '', imageUrl: '' });
    } catch (err: any) {
      console.error('Save error:', err);
      toast.error(err.message || 'Failed to save product');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      imageUrl: product.imageUrl,
    });
    setShowForm(true);
  };

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const { error } = await supabase.from('products').delete().eq('id', productId);
      if (error) {
        console.error('Delete error:', error);
        toast.error(error.message || 'Failed to delete product');
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== productId));
      toast.success('Product deleted');
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.message || 'Failed to delete product');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData({ name: '', description: '', price: '', imageUrl: '' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-black">TOTENI Admin</h1>
              <p className="text-sm text-gray-600">Product Management</p>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-md transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Add Product Button */}
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="mb-6 flex items-center space-x-2 px-4 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>Add New Product</span>
          </button>
        )}

        {/* Product Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price (ZMW) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Image
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md cursor-pointer transition-colors">
                    <Upload className="w-5 h-5" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                  {(imagePreview || formData.imageUrl) && (
                    <img
                      src={imagePreview || (formData.imageUrl.startsWith('http') ? formData.imageUrl : '')}
                      alt="Preview"
                      className="w-16 h-16 object-cover rounded"
                    />
                  )}
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-colors"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b">
            <h2 className="text-xl font-semibold">All Products</h2>
          </div>
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : products.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No products yet. Add your first product!
            </div>
          ) : (
            <ProductGrid products={products} onEdit={handleEdit} onDelete={handleDelete} />
          )}
          {editingProduct && (
            <EditProductModal
              product={editingProduct}
              onClose={() => setEditingProduct(null)}
              onSave={(updated) => {
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                setEditingProduct(null);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}