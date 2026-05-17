import { createContext, useContext, useState, ReactNode } from "react";

export interface Permissions {
  approveReject: boolean;
  editCancel:    boolean;
  viewStats:     boolean;
  editRate:      boolean;
}

export type UserRole = "admin" | "subadmin" | "subscriber";

export interface AuthUser {
  phone:        string;
  role:         UserRole;
  name:         string;
  permissions?: Permissions;
}

interface AuthContextType {
  user: AuthUser | null;
  registerSendOtp:  (phone: string, name: string)            => Promise<{ success: boolean; error?: string }>;
  registerVerify:   (phone: string, code: string)            => Promise<{ success: boolean; error?: string; password?: string }>;
  login:            (phone: string, password: string, remember?: boolean) => Promise<{ success: boolean; error?: string }>;
  forgotPassword:   (phone: string)                          => Promise<{ success: boolean; error?: string; devPassword?: string }>;
  updateProfile:    (field: "name" | "phone" | "password", value: string) => Promise<{ success: boolean; error?: string }>;
  logout:           () => void;
  canDo:            (perm: keyof Permissions) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);
const API         = "/api";
const STORAGE_KEY = "maskanah_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch { return null; }
  });

  const persist = (u: AuthUser) => {
    setUser(u);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
  };

  /** True if the user is the main admin OR a sub-admin with the given permission */
  const canDo = (perm: keyof Permissions): boolean => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (user.role === "subadmin") return !!user.permissions?.[perm];
    return false;
  };

  const registerSendOtp = async (phone: string, name: string) => {
    try {
      const res  = await fetch(`${API}/auth/register/send-otp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, name }) });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      return { success: true };
    } catch { return { success: false, error: "تعذّر الاتصال بالخادم" }; }
  };

  const registerVerify = async (phone: string, code: string) => {
    try {
      const res  = await fetch(`${API}/auth/register/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, code }) });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      persist({ phone: data.user.phone, role: data.user.role, name: data.user.name });
      return { success: true, password: data.password };
    } catch { return { success: false, error: "تعذّر الاتصال بالخادم" }; }
  };

  const login = async (phone: string, password: string, remember = false) => {
    try {
      const res  = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, password }) });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      const u: AuthUser = {
        phone:       data.user.phone,
        role:        data.user.role,
        name:        data.user.name,
        permissions: data.user.permissions,
      };
      if (remember) persist(u); else setUser(u);
      return { success: true };
    } catch { return { success: false, error: "تعذّر الاتصال بالخادم" }; }
  };

  const forgotPassword = async (phone: string) => {
    try {
      const res  = await fetch(`${API}/auth/forgot-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      return { success: true, devPassword: data.devPassword };
    } catch { return { success: false, error: "تعذّر الاتصال بالخادم" }; }
  };

  const updateProfile = async (field: "name" | "phone" | "password", value: string) => {
    if (!user) return { success: false, error: "غير مسجّل" };
    try {
      const res  = await fetch(`${API}/auth/profile`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: user.phone, field, value }) });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      if (field === "name") persist({ ...user, name: value });
      else if (field === "phone" && data.updated?.phone) persist({ ...user, phone: data.updated.phone });
      return { success: true };
    } catch { return { success: false, error: "تعذّر الاتصال بالخادم" }; }
  };

  const logout = () => { setUser(null); localStorage.removeItem(STORAGE_KEY); };

  return (
    <AuthContext.Provider value={{ user, registerSendOtp, registerVerify, login, forgotPassword, updateProfile, logout, canDo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
