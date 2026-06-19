import { User } from "@/types";

const TOKEN_KEY = "bookbuddy_token";
const USER_KEY = "bookbuddy_user";

// =====================================================
// TOKEN MANAGEMENT
// =====================================================

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    console.error("Failed to store token");
  }
}

export function removeToken(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    console.error("Failed to remove token");
  }
}

// =====================================================
// USER CACHE
// =====================================================

export function getCachedUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setCachedUser(user: User): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    console.error("Failed to cache user");
  }
}

// =====================================================
// AUTH STATE
// =====================================================

export function isAuthenticated(): boolean {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = parseJwt(token);
    if (!payload) return false;
    const now = Math.floor(Date.now() / 1000);
    return payload.exp > now;
  } catch {
    return false;
  }
}

export function getUserFromToken(): { id: string; email: string; role: string } | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = parseJwt(token);
    if (!payload) return null;
    return {
      id: payload.sub ?? payload.id,
      email: payload.email,
      role: payload.role ?? "student",
    };
  } catch {
    return null;
  }
}

// =====================================================
// JWT PARSER (client-side, no verification)
// =====================================================

interface JwtPayload {
  sub?: string;
  id?: string;
  email: string;
  role?: string;
  exp: number;
  iat: number;
  [key: string]: unknown;
}

function parseJwt(token: string): JwtPayload | null {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

// =====================================================
// LOGOUT
// =====================================================

export function logout(): void {
  removeToken();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}
