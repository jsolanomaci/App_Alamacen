import { supabase } from './supabase';
import { generateId } from './utils';

const BUCKET = 'warehouse-photos';

/**
 * Sube una imagen en base64 al bucket de Supabase Storage.
 * Devuelve la URL pública del archivo.
 */
export async function uploadPhoto(base64DataUrl: string, recordId: string): Promise<string> {
  // Convertir data URL a Blob
  const res = await fetch(base64DataUrl);
  const blob = await res.blob();
  const filename = `${recordId}_${generateId()}.jpg`;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(`photos/${filename}`, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(data.path);

  return publicUrl;
}
