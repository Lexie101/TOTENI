import React, { useState, FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';

type FormState = {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
};

export function ProductUploadForm() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormState>({
    name: '',
    description: '',
    price: '',
    imageUrl: '',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const priceNumber = parseFloat(formData.price);
      if (isNaN(priceNumber)) {
        alert('Please enter a valid price');
        setLoading(false);
        return;
      }

      const payload = {
        name: formData.name,
        description: formData.description,
        price: priceNumber,
        imageUrl: formData.imageUrl,
      };

      const { error } = await supabase.from('products').insert([payload]);
      if (error) throw error;
      alert('Product uploaded successfully!');
      setFormData({ name: '', description: '', price: '', imageUrl: '' });
    } catch (error) {
      console.error('Error uploading product:', error);
      alert('Failed to upload product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 max-w-md">
      <input
        type="text"
        placeholder="Product name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      <textarea
        placeholder="Description"
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
      />
      <input
        type="number"
        placeholder="Price"
        value={formData.price}
        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
        required
      />
      <input
        type="url"
        placeholder="Image URL"
        value={formData.imageUrl}
        onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Uploading...' : 'Upload Product'}
      </button>
    </form>
  );
}
