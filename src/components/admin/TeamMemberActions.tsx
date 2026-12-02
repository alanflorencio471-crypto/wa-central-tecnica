'use client';

import { useState } from 'react';
import { KeyRound, Trash2, X } from 'lucide-react';

interface TeamMemberActionsProps {
  userId: string;
  userName: string;
  status: string;
  toggleStatusAction: (formData: FormData) => Promise<void>;
  resetPasswordAction: (formData: FormData) => Promise<void>;
  deleteUserAction: (formData: FormData) => Promise<void>;
}

export function TeamMemberActions({
  userId,
  userName,
  status,
  toggleStatusAction,
  resetPasswordAction,
  deleteUserAction,
}: TeamMemberActionsProps) {
  const [editingPass, setEditingPass] = useState(false);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <form action={toggleStatusAction}>
          <input type="hidden" name="user_id" value={userId} />
          <input type="hidden" name="next_status" value={status === 'active' ? 'blocked' : 'active'} />
          <button
            type="submit"
            className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition ${
              status === 'active'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            {status === 'active' ? 'Ativo (Bloquear)' : 'Bloqueado (Ativar)'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setEditingPass((v) => !v)}
          title="Definir nova senha para este usuário"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition"
        >
          <KeyRound className="w-3 h-3" />
          <span>Senha</span>
        </button>

        <form
          action={deleteUserAction}
          onSubmit={(e) => {
            if (!window.confirm(`Tem certeza que deseja EXCLUIR permanentemente o acesso de ${userName}?`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="user_id" value={userId} />
          <button
            type="submit"
            title="Excluir usuário permanentemente"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
          >
            <Trash2 className="w-3 h-3" />
            <span>Excluir</span>
          </button>
        </form>
      </div>

      {editingPass && (
        <form action={resetPasswordAction} className="flex items-center gap-1.5 mt-1">
          <input type="hidden" name="user_id" value={userId} />
          <input
            type="text"
            name="new_password"
            required
            minLength={6}
            placeholder="Nova senha (min. 6)"
            className="w-36 px-2 py-1 text-[11px] border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-lg bg-[#091E3A] hover:bg-[#102F59] text-white text-[11px] font-bold transition"
          >
            Salvar
          </button>
          <button
            type="button"
            onClick={() => setEditingPass(false)}
            className="p-1 text-slate-400 hover:text-slate-600"
            title="Cancelar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}
