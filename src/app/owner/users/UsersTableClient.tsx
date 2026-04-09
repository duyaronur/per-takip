"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import {
  UserPlus,
  Loader2,
  AlertCircle,
  MoreHorizontal,
  Edit,
  KeyRound,
  UserCheck,
  UserX,
  Search,
} from "lucide-react";
import { formatRelative, cn } from "@/lib/utils";

interface UserRow {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
  department: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  _count?: { tasks: number };
}

const createUserSchema = z.object({
  username: z.string().min(3, "En az 3 karakter").max(50).regex(/^[a-z0-9_]+$/, "Küçük harf, rakam ve _ kullanın"),
  full_name: z.string().min(2, "En az 2 karakter").max(100),
  email: z.string().email("Geçerli email girin"),
  password: z.string().min(6, "En az 6 karakter"),
  role: z.enum(["owner", "employee"]),
  department: z.string().max(100).optional(),
});

const editUserSchema = z.object({
  full_name: z.string().min(2).max(100),
  email: z.string().email(),
  username: z.string().min(3).max(50),
  department: z.string().max(100).optional(),
  role: z.enum(["owner", "employee"]),
});

type CreateFormData = z.infer<typeof createUserSchema>;
type EditFormData = z.infer<typeof editUserSchema>;

export function UsersTableClient() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [editUser, setEditUser] = useState<UserRow | null>(null);
  const createModalRef = useRef<HTMLDialogElement>(null);
  const editModalRef = useRef<HTMLDialogElement>(null);
  const resetPwModalRef = useRef<HTMLDialogElement>(null);
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (roleFilter) params.set("role", roleFilter);
  if (activeFilter !== "") params.set("isActive", activeFilter);
  params.set("pageSize", "50");

  const { data, isLoading } = useQuery<{ data: UserRow[]; total: number }>({
    queryKey: ["users", search, roleFilter, activeFilter],
    queryFn: async () => {
      const res = await fetch(`/api/users?${params.toString()}`);
      if (!res.ok) throw new Error("Kullanıcılar yüklenemedi");
      return res.json();
    },
  });

  const users = data?.data || [];

  const {
    register: registerCreate,
    handleSubmit: handleCreate,
    reset: resetCreate,
    formState: { errors: createErrors, isSubmitting: isCreating },
  } = useForm<CreateFormData>({ resolver: zodResolver(createUserSchema), defaultValues: { role: "employee" } });

  const {
    register: registerEdit,
    handleSubmit: handleEdit,
    reset: resetEdit,
    formState: { errors: editErrors, isSubmitting: isEditing },
  } = useForm<EditFormData>({ resolver: zodResolver(editUserSchema) });

  const createMutation = useMutation({
    mutationFn: async (data: CreateFormData) => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Kullanıcı oluşturuldu!");
      createModalRef.current?.close();
      resetCreate();
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const editMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: EditFormData }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Kullanıcı güncellendi!");
      editModalRef.current?.close();
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const res = await fetch(`/api/users/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: (_, { is_active }) => {
      toast.success(is_active ? "Kullanıcı aktif edildi" : "Kullanıcı deaktive edildi");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      const res = await fetch(`/api/users/${id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: password }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Şifre sıfırlandı!");
      resetPwModalRef.current?.close();
      setNewPassword("");
      setResetTarget(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const DEPARTMENTS = ["Yazılım", "Tasarım", "Pazarlama", "Satış", "İnsan Kaynakları", "Muhasebe", "Operasyon", "Yönetim"];

  return (
    <>
      {/* Filters + Add */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-base-content/40" />
          <input
            type="text"
            placeholder="İsim, email, kullanıcı adı ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="grow bg-transparent outline-none text-sm"
          />
        </div>
        <select
          className="select select-bordered select-sm"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">Tüm Roller</option>
          <option value="owner">Yönetici</option>
          <option value="employee">Personel</option>
        </select>
        <select
          className="select select-bordered select-sm"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
        >
          <option value="">Tüm Durum</option>
          <option value="true">Aktif</option>
          <option value="false">Pasif</option>
        </select>
        <button className="btn btn-primary btn-sm gap-2" onClick={() => createModalRef.current?.showModal()}>
          <UserPlus className="w-4 h-4" /> Yeni Kullanıcı
        </button>
      </div>

      <div className="card bg-base-100 border border-base-300">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center items-center h-40"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-base-content/40">
              <AlertCircle className="w-8 h-8" /><p>Kullanıcı bulunamadı</p>
            </div>
          ) : (
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Ad Soyad</th>
                  <th>Email / Kullanıcı Adı</th>
                  <th>Rol</th>
                  <th>Departman</th>
                  <th>Durum</th>
                  <th>Son Giriş</th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="hover">
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="avatar placeholder">
                          <div className={cn("rounded-full w-8", u.is_active ? "bg-primary text-primary-content" : "bg-base-300 text-base-content/40")}>
                            <span className="text-xs">{u.full_name.charAt(0).toUpperCase()}</span>
                          </div>
                        </div>
                        <span className="font-medium">{u.full_name}</span>
                      </div>
                    </td>
                    <td>
                      <p className="text-sm">{u.email}</p>
                      <p className="text-xs text-base-content/40">@{u.username}</p>
                    </td>
                    <td>
                      <span className={cn("badge badge-sm", u.role === "owner" ? "badge-primary" : "badge-ghost")}>
                        {u.role === "owner" ? "Yönetici" : "Personel"}
                      </span>
                    </td>
                    <td className="text-sm text-base-content/70">{u.department || "—"}</td>
                    <td>
                      <span className={cn("badge badge-sm", u.is_active ? "badge-success" : "badge-error")}>
                        {u.is_active ? "Aktif" : "Pasif"}
                      </span>
                    </td>
                    <td className="text-xs text-base-content/40">
                      {u.last_login_at ? formatRelative(u.last_login_at) : "—"}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          className="btn btn-xs btn-ghost"
                          title="Düzenle"
                          onClick={() => {
                            setEditUser(u);
                            resetEdit({
                              full_name: u.full_name,
                              email: u.email,
                              username: u.username,
                              department: u.department || "",
                              role: u.role as "owner" | "employee",
                            });
                            editModalRef.current?.showModal();
                          }}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className="btn btn-xs btn-ghost"
                          title="Şifre Sıfırla"
                          onClick={() => { setResetTarget(u); resetPwModalRef.current?.showModal(); }}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className={cn("btn btn-xs btn-ghost", u.is_active ? "text-error" : "text-success")}
                          title={u.is_active ? "Deaktive Et" : "Aktive Et"}
                          onClick={() => statusMutation.mutate({ id: u.id, is_active: !u.is_active })}
                        >
                          {u.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <dialog ref={createModalRef} className="modal">
        <div className="modal-box w-11/12 max-w-lg">
          <h3 className="font-bold text-lg mb-4">Yeni Kullanıcı</h3>
          <form onSubmit={handleCreate((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="form-control col-span-2">
                <label className="label pb-1"><span className="label-text">Ad Soyad <span className="text-error">*</span></span></label>
                <input {...registerCreate("full_name")} className={`input input-bordered input-sm ${createErrors.full_name ? "input-error" : ""}`} />
                {createErrors.full_name && <label className="label pt-0.5"><span className="label-text-alt text-error">{createErrors.full_name.message}</span></label>}
              </div>
              <div className="form-control">
                <label className="label pb-1"><span className="label-text">Kullanıcı Adı <span className="text-error">*</span></span></label>
                <input {...registerCreate("username")} className={`input input-bordered input-sm ${createErrors.username ? "input-error" : ""}`} />
                {createErrors.username && <label className="label pt-0.5"><span className="label-text-alt text-error">{createErrors.username.message}</span></label>}
              </div>
              <div className="form-control">
                <label className="label pb-1"><span className="label-text">Şifre <span className="text-error">*</span></span></label>
                <input {...registerCreate("password")} type="password" className={`input input-bordered input-sm ${createErrors.password ? "input-error" : ""}`} />
                {createErrors.password && <label className="label pt-0.5"><span className="label-text-alt text-error">{createErrors.password.message}</span></label>}
              </div>
              <div className="form-control col-span-2">
                <label className="label pb-1"><span className="label-text">Email <span className="text-error">*</span></span></label>
                <input {...registerCreate("email")} type="email" className={`input input-bordered input-sm ${createErrors.email ? "input-error" : ""}`} />
                {createErrors.email && <label className="label pt-0.5"><span className="label-text-alt text-error">{createErrors.email.message}</span></label>}
              </div>
              <div className="form-control">
                <label className="label pb-1"><span className="label-text">Rol</span></label>
                <select {...registerCreate("role")} className="select select-bordered select-sm">
                  <option value="employee">Personel</option>
                  <option value="owner">Yönetici</option>
                </select>
              </div>
              <div className="form-control">
                <label className="label pb-1"><span className="label-text">Departman</span></label>
                <select {...registerCreate("department")} className="select select-bordered select-sm">
                  <option value="">Seçin</option>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-action mt-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { createModalRef.current?.close(); resetCreate(); }}>İptal</button>
              <button type="submit" disabled={isCreating} className="btn btn-primary btn-sm gap-2">
                {isCreating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                Oluştur
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>

      {/* Edit Modal */}
      <dialog ref={editModalRef} className="modal">
        <div className="modal-box w-11/12 max-w-lg">
          <h3 className="font-bold text-lg mb-4">Kullanıcı Düzenle</h3>
          {editUser && (
            <form onSubmit={handleEdit((d) => editMutation.mutate({ id: editUser.id, data: d }))} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="form-control col-span-2">
                  <label className="label pb-1"><span className="label-text">Ad Soyad</span></label>
                  <input {...registerEdit("full_name")} className={`input input-bordered input-sm ${editErrors.full_name ? "input-error" : ""}`} />
                </div>
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text">Kullanıcı Adı</span></label>
                  <input {...registerEdit("username")} className="input input-bordered input-sm" />
                </div>
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text">Rol</span></label>
                  <select {...registerEdit("role")} className="select select-bordered select-sm">
                    <option value="employee">Personel</option>
                    <option value="owner">Yönetici</option>
                  </select>
                </div>
                <div className="form-control col-span-2">
                  <label className="label pb-1"><span className="label-text">Email</span></label>
                  <input {...registerEdit("email")} type="email" className={`input input-bordered input-sm ${editErrors.email ? "input-error" : ""}`} />
                </div>
                <div className="form-control col-span-2">
                  <label className="label pb-1"><span className="label-text">Departman</span></label>
                  <select {...registerEdit("department")} className="select select-bordered select-sm">
                    <option value="">Seçin</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-action">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => editModalRef.current?.close()}>İptal</button>
                <button type="submit" disabled={isEditing} className="btn btn-primary btn-sm gap-2">
                  {isEditing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Kaydet"}
                </button>
              </div>
            </form>
          )}
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>

      {/* Reset Password Modal */}
      <dialog ref={resetPwModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-2">Şifre Sıfırla</h3>
          <p className="text-sm text-base-content/70 mb-4">{resetTarget?.full_name} kullanıcısı için yeni şifre</p>
          <div className="form-control">
            <label className="label pb-1"><span className="label-text">Yeni Şifre <span className="text-error">*</span></span></label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="En az 6 karakter"
              className="input input-bordered"
            />
          </div>
          <div className="modal-action">
            <button className="btn btn-ghost" onClick={() => { resetPwModalRef.current?.close(); setNewPassword(""); setResetTarget(null); }}>İptal</button>
            <button
              className="btn btn-warning"
              disabled={newPassword.length < 6 || resetPasswordMutation.isPending}
              onClick={() => { if (resetTarget) resetPasswordMutation.mutate({ id: resetTarget.id, password: newPassword }); }}
            >
              {resetPasswordMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><KeyRound className="w-4 h-4 mr-1" />Sıfırla</>}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>
    </>
  );
}
