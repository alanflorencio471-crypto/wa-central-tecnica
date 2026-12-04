'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedUserContext, createAdminSupabase } from '@/lib/supabase/server';

export async function updateDocumentAction(data: {
  documentId: string;
  name: string;
  manufacturerId: string | null;
  documentType: string;
  relatedModelsText: string | null;
}) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) {
    return { ok: false, error: 'Acesso negado: apenas administradores podem editar manuais.' };
  }

  const { documentId, name, manufacturerId, documentType, relatedModelsText } = data;
  if (!documentId || !name.trim()) {
    return { ok: false, error: 'Título do documento é obrigatório.' };
  }

  const supa = createAdminSupabase();
  const { error } = await supa
    .from('documents')
    .update({
      name: name.trim(),
      manufacturer_id: manufacturerId || null,
      document_type: documentType.trim() || 'Manual de serviço',
      related_models_text: relatedModelsText?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', documentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin');
  revalidatePath('/manuais');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteDocumentAction(data: {
  documentId: string;
  storagePath?: string | null;
}) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) {
    return { ok: false, error: 'Acesso negado: apenas administradores podem excluir manuais.' };
  }

  const { documentId, storagePath } = data;
  if (!documentId) {
    return { ok: false, error: 'ID do documento é obrigatório.' };
  }

  const supa = createAdminSupabase();

  // 1. Remove arquivo do bucket de storage se houver storagePath
  if (storagePath) {
    try {
      await supa.storage.from('technical-manuals').remove([storagePath]);
    } catch (e) {
      console.warn('Aviso ao remover do storage:', e);
    }
  }

  // 2. Apaga páginas indexadas
  await supa.from('manual_pages').delete().eq('document_id', documentId);

  // 3. Exclui o registro em documents
  const { error } = await supa.from('documents').delete().eq('id', documentId);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin');
  revalidatePath('/manuais');
  revalidatePath('/dashboard');
  return { ok: true };
}
