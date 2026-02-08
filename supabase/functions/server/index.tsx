import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-0810158d/health", (c) => {
  return c.json({ status: "ok" });
});

// Test endpoint to check storage setup
app.get("/make-server-0810158d/test-storage", async (c) => {
  try {
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    
    if (error) {
      return c.json({ 
        status: 'error', 
        message: 'Failed to list buckets',
        error: error.message 
      }, 500);
    }

    const ourBucket = buckets?.find(b => b.name === BUCKET_NAME);
    
    return c.json({ 
      status: 'ok',
      bucketName: BUCKET_NAME,
      bucketExists: !!ourBucket,
      bucketInfo: ourBucket,
      allBuckets: buckets?.map(b => b.name)
    });
  } catch (error: any) {
    return c.json({ 
      status: 'error', 
      message: error.message 
    }, 500);
  }
});

// Initialize Supabase Storage bucket on startup
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

const BUCKET_NAME = 'make-0810158d-products';

// Create storage bucket for product images
const initStorage = async () => {
  try {
    console.log('Initializing storage bucket...');
    const { data: buckets, error: listError } = await supabaseAdmin.storage.listBuckets();
    
    if (listError) {
      console.error('Error listing buckets:', listError);
      return;
    }

    const bucketExists = buckets?.some(bucket => bucket.name === BUCKET_NAME);
    
    if (!bucketExists) {
      console.log('Bucket does not exist, creating:', BUCKET_NAME);
      const { data, error } = await supabaseAdmin.storage.createBucket(BUCKET_NAME, { 
        public: false,
        fileSizeLimit: 5242880 // 5MB limit
      });
      
      if (error) {
        console.error('Error creating bucket:', error);
      } else {
        console.log('Successfully created storage bucket:', BUCKET_NAME);
      }
    } else {
      console.log('Storage bucket already exists:', BUCKET_NAME);
    }
  } catch (error) {
    console.error('Error initializing storage:', error);
  }
};

// Initialize storage on startup
initStorage();

// Admin Signup Endpoint
app.post("/make-server-0810158d/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      user_metadata: { name: name || 'Admin' },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.error('Signup error:', error);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ 
      message: "Admin user created successfully",
      user: { id: data.user?.id, email: data.user?.email }
    });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ error: "Failed to create admin user" }, 500);
  }
});

// Get all products (public)
app.get("/make-server-0810158d/products", async (c) => {
  try {
    const products = await kv.getByPrefix('product:');
    return c.json({ products: products || [] });
  } catch (error) {
    console.error('Error fetching products:', error);
    return c.json({ error: "Failed to fetch products" }, 500);
  }
});

// Create product (auth required)
app.post("/make-server-0810158d/products", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: "Unauthorized - please login as admin" }, 401);
    }

    const { name, description, price, imageUrl } = await c.req.json();

    if (!name || !price) {
      return c.json({ error: "Name and price are required" }, 400);
    }

    const productId = crypto.randomUUID();
    const product = {
      id: productId,
      name,
      description: description || '',
      price: parseFloat(price),
      imageUrl: imageUrl || '',
      createdAt: new Date().toISOString()
    };

    await kv.set(`product:${productId}`, product);
    console.log('Product created:', productId);

    return c.json({ product, message: "Product created successfully" });
  } catch (error) {
    console.error('Error creating product:', error);
    return c.json({ error: "Failed to create product" }, 500);
  }
});

// Update product (auth required)
app.put("/make-server-0810158d/products/:id", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: "Unauthorized - please login as admin" }, 401);
    }

    const productId = c.req.param('id');
    const existingProduct = await kv.get(`product:${productId}`);

    if (!existingProduct) {
      return c.json({ error: "Product not found" }, 404);
    }

    const { name, description, price, imageUrl } = await c.req.json();

    const updatedProduct = {
      ...existingProduct,
      name: name ?? existingProduct.name,
      description: description ?? existingProduct.description,
      price: price !== undefined ? parseFloat(price) : existingProduct.price,
      imageUrl: imageUrl ?? existingProduct.imageUrl,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`product:${productId}`, updatedProduct);
    console.log('Product updated:', productId);

    return c.json({ product: updatedProduct, message: "Product updated successfully" });
  } catch (error) {
    console.error('Error updating product:', error);
    return c.json({ error: "Failed to update product" }, 500);
  }
});

// Delete product (auth required)
app.delete("/make-server-0810158d/products/:id", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: "Unauthorized - please login as admin" }, 401);
    }

    const productId = c.req.param('id');
    const existingProduct = await kv.get(`product:${productId}`);

    if (!existingProduct) {
      return c.json({ error: "Product not found" }, 404);
    }

    await kv.del(`product:${productId}`);
    console.log('Product deleted:', productId);

    return c.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error('Error deleting product:', error);
    return c.json({ error: "Failed to delete product" }, 500);
  }
});

// Upload product image (auth required)
app.post("/make-server-0810158d/upload-image", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: "Unauthorized - please login as admin" }, 401);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return c.json({ error: "No file provided" }, 400);
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const bucketName = 'make-0810158d-products';

    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    const { data, error } = await supabaseAdmin.storage
      .from(bucketName)
      .upload(fileName, uint8Array, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      console.error('Upload error:', error);
      return c.json({ error: error.message }, 400);
    }

    // Generate signed URL (valid for 1 year)
    const { data: signedUrlData } = await supabaseAdmin.storage
      .from(bucketName)
      .createSignedUrl(fileName, 31536000);

    return c.json({ 
      imageUrl: signedUrlData?.signedUrl || '',
      message: "Image uploaded successfully"
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    return c.json({ error: "Failed to upload image" }, 500);
  }
});

Deno.serve(app.fetch);