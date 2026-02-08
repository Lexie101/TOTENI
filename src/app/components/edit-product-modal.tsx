import { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

interface EditProductModalProps {
  product: any;
  onClose: () => void;
  onSave: (updated: any) => void;
}

export function EditProductModal({ product, onClose, onSave }: EditProductModalProps) {
  const [name, setName] = useState(product?.name || '');
  const [price, setPrice] = useState(product?.price?.toString() || '0');
  const [description, setDescription] = useState(product?.description || '');
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? product?.imageUrl ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      let finalImageUrl = imageUrl;

      // If a new file is selected, upload it
      if (file) {
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(`products/${file.name}`, file, { upsert: true });

        if (uploadError) {
          console.error('Upload error:', uploadError.message || uploadError);
          setSaving(false);
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(`products/${file.name}`);

        finalImageUrl = publicUrlData?.publicUrl || '';
      }

      const { data, error } = await supabase
        .from('products')
        .update({ name, price: parseFloat(price), description, image_url: finalImageUrl })
        .eq('id', product.id)
        .select();

      if (error) {
        console.error('Update error:', error.message || error);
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

      onSave(normalized);
    } catch (err: any) {
      console.error('Update error:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
        <h3 className="text-xl font-bold mb-4">Edit Product</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full mb-2 border p-2 rounded" />
        <input value={price} onChange={(e) => setPrice(e.target.value)} className="w-full mb-2 border p-2 rounded" />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mb-2 border p-2 rounded" />
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full mb-2 border p-2 rounded" />

        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="bg-gray-400 text-white px-3 py-1 rounded">Cancel</button>
          <button onClick={handleUpdate} disabled={saving} className="bg-green-500 text-white px-3 py-1 rounded">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
