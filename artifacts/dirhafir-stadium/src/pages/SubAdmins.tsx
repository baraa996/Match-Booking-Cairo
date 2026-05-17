import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AdminNav } from "@/components/AdminNav";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Shield, Plus, Trash2, RefreshCw, X, Check,
  CheckCircle2, XCircle, Eye, DollarSign, Pencil,
} from "lucide-react";

interface SubAdmin {
  id: number;
  name: string;
  phone: string;
  permissions: {
    approveReject: boolean;
    editCancel: boolean;
    viewStats: boolean;
    editRate: boolean;
  };
}

const PERM_LABELS = [
  { key: "approveReject", label: "قبول ورفض",        icon: CheckCircle2 },
  { key: "editCancel",    label: "تعديل وإلغاء",     icon: Pencil       },
  { key: "viewStats",     label: "مشاهدة الإحصائيات", icon: Eye          },
  { key: "editRate",      label: "تعديل سعر الصرف",  icon: DollarSign   },
] as const;

const DEFAULT_PERMS = { approveReject: false, editCancel: false, viewStats: false, editRate: false };

async function fetchSubAdmins(): Promise<SubAdmin[]> {
  const res = await fetch("/api/sub-admins");
  if (!res.ok) throw new Error();
  return (await res.json()).subAdmins;
}

export default function SubAdmins() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", password: "" });
  const [perms, setPerms] = useState({ ...DEFAULT_PERMS });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPerms, setEditPerms] = useState({ ...DEFAULT_PERMS });

  const { data: subAdmins = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["subadmins"],
    queryFn: fetchSubAdmins,
  });

  const handleAdd = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.password.trim()) {
      setError("جميع الحقول مطلوبة"); return;
    }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/sub-admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, permissions: perms }),
      });
      const d = await res.json();
      if (!res.ok) { setError(d.error || "خطأ"); return; }
      qc.invalidateQueries({ queryKey: ["subadmins"] });
      setShowAdd(false); setForm({ name: "", phone: "", password: "" }); setPerms({ ...DEFAULT_PERMS });
    } catch { setError("تعذّر الاتصال"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل تريد حذف هذا الأدمن؟")) return;
    setDeletingId(id);
    await fetch(`/api/sub-admins/${id}`, { method: "DELETE" });
    qc.invalidateQueries({ queryKey: ["subadmins"] });
    setDeletingId(null);
  };

  const handleEditPerms = async (id: number) => {
    await fetch(`/api/sub-admins/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: editPerms }),
    });
    qc.invalidateQueries({ queryKey: ["subadmins"] });
    setEditingId(null);
  };

  const togglePerm = (key: keyof typeof DEFAULT_PERMS, target: "add" | "edit") => {
    if (target === "add") setPerms(p => ({ ...p, [key]: !p[key] }));
    else setEditPerms(p => ({ ...p, [key]: !p[key] }));
  };

  return (
    <div className="min-h-screen bg-background pb-28 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-[80px] bg-secondary" />
      </div>

      <header className="p-6 pb-3 relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-secondary/15 text-secondary px-3 py-1 rounded-full text-xs font-bold mb-2 border border-secondary/20">
              <Shield size={12} /> إدارة المشرفين
            </div>
            <h1 className="text-white font-bold text-xl">المشرفون الفرعيون</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => refetch()}
              className={`w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors ${isFetching ? "animate-spin" : ""}`}>
              <RefreshCw size={16} />
            </button>
            <button onClick={() => { setShowAdd(true); setError(""); }}
              className="w-10 h-10 rounded-full flex items-center justify-center text-white border-0"
              style={{ background: "linear-gradient(135deg,#10c878,#2278dc)" }}>
              <Plus size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="px-6 space-y-3 relative z-10">

        {isLoading && [1,2].map(i => (
          <div key={i} className="h-36 rounded-2xl bg-card/50 animate-pulse" />
        ))}

        {!isLoading && subAdmins.length === 0 && (
          <div className="text-center py-16 text-white/30">
            <Shield size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">لا يوجد مشرفون فرعيون</p>
            <p className="text-xs mt-1 text-white/20">اضغط + لإضافة مشرف جديد</p>
          </div>
        )}

        {subAdmins.map((sa, i) => {
          const isEditing = editingId === sa.id;
          const ep = isEditing ? editPerms : sa.permissions;
          return (
            <motion.div key={sa.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-card border border-white/5 rounded-2xl p-4 space-y-3">

              <div className="flex items-start justify-between">
                <div>
                  <p className="text-white font-bold">{sa.name}</p>
                  <p className="text-white/40 text-xs font-mono mt-0.5" dir="ltr">{sa.phone}</p>
                </div>
                <div className="flex gap-2">
                  {!isEditing ? (
                    <button onClick={() => { setEditingId(sa.id); setEditPerms({ ...sa.permissions }); }}
                      className="w-8 h-8 rounded-xl bg-blue-400/10 border border-blue-400/20 flex items-center justify-center text-blue-400 hover:bg-blue-400/20 transition-colors">
                      <Pencil size={13} />
                    </button>
                  ) : (
                    <>
                      <button onClick={() => setEditingId(null)}
                        className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white/70">
                        <X size={13} />
                      </button>
                      <button onClick={() => handleEditPerms(sa.id)}
                        className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 hover:bg-emerald-500/30">
                        <Check size={13} />
                      </button>
                    </>
                  )}
                  <button onClick={() => handleDelete(sa.id)} disabled={deletingId === sa.id}
                    className="w-8 h-8 rounded-xl bg-red-400/10 border border-red-400/20 flex items-center justify-center text-red-400 hover:bg-red-400/20 transition-colors disabled:opacity-50">
                    {deletingId === sa.id ? <RefreshCw size={13} className="animate-spin" /> : <Trash2 size={13} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {PERM_LABELS.map(({ key, label, icon: Icon }) => {
                  const active = isEditing ? editPerms[key] : sa.permissions[key];
                  return (
                    <button key={key} type="button"
                      onClick={() => isEditing && togglePerm(key, "edit")}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? "border-primary/40 text-primary bg-primary/10"
                          : "border-white/8 text-white/30 bg-white/3"
                      } ${isEditing ? "cursor-pointer" : "cursor-default"}`}>
                      <Icon size={12} />
                      {label}
                      {active
                        ? <CheckCircle2 size={11} className="mr-auto text-primary" />
                        : <XCircle size={11} className="mr-auto text-white/20" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Add modal */}
      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm"
            onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="w-full max-w-lg bg-[#0d1f35] border border-white/10 rounded-t-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto pb-10">

              <div className="flex items-center justify-between">
                <h2 className="text-white font-bold">إضافة مشرف جديد</h2>
                <button onClick={() => setShowAdd(false)}
                  className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/50">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2">
                {[
                  { ph: "الاسم الكامل",    key: "name",     type: "text"     },
                  { ph: "رقم الهاتف",     key: "phone",    type: "tel"      },
                  { ph: "كلمة السر",      key: "password", type: "text"     },
                ].map(f => (
                  <input key={f.key} type={f.type}
                    value={form[f.key as keyof typeof form]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.ph}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-primary/50" />
                ))}
              </div>

              <div>
                <p className="text-white/60 text-xs font-semibold mb-2">الصلاحيات</p>
                <div className="grid grid-cols-2 gap-2">
                  {PERM_LABELS.map(({ key, label, icon: Icon }) => (
                    <button key={key} type="button" onClick={() => togglePerm(key, "add")}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                        perms[key]
                          ? "border-primary/50 text-primary bg-primary/10"
                          : "border-white/10 text-white/40 bg-white/3 hover:border-white/25"
                      }`}>
                      <Icon size={12} /> {label}
                      {perms[key]
                        ? <CheckCircle2 size={11} className="mr-auto text-primary" />
                        : <XCircle size={11} className="mr-auto text-white/20" />}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button onClick={handleAdd} disabled={saving}
                className="w-full py-3 rounded-xl text-sm font-bold text-white border-0 flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: "linear-gradient(90deg,#10c878,#2278dc)" }}>
                {saving ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
                إضافة المشرف
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AdminNav />
    </div>
  );
}
