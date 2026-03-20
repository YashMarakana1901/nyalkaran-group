"use client";

import React from "react";
import { useState } from 'react';
import { CREDENTIALS } from '@/utils/data';
import { Btn, Input } from '@/app/components/UI';
 
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";


// Define the shape of a credential object
interface Credential {
  username: string;
  password: string;
  role: string;
}

// Define the shape of the CREDENTIALS object
interface Credentials {
  [key: string]: Credential;
}

// Define the props for the Login component
interface LoginProps {
  onLogin: (user: Credential) => void;
} 


// ... (rest of your imports and interfaces)

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [u, setU] = useState<string>("admin");
  const [p, setP] = useState<string>("admin123");
  const [err, setErr] = useState<string>("");

  const handle = (e: React.FormEvent) => {
    e.preventDefault();
    const found = Object.values(CREDENTIALS as Credentials).find(
      (c: Credential) => c.username === u && c.password === p
    );
    if (found) {
      login(found); // Update auth state
      router.push("/admin/dashboard"); // Redirect to dashboard
    } else {
      setErr("Invalid username or password");
    }
  };
 


  // Define the structure for demo credentials
  const demoCredentials: [string, string, string][] = [
    ["🔑 Admin", "admin", "admin123"],
    ["👤 Yash (loan)", "yash", "yash123"],
    ["👤 Nikhil (loan)", "nikhil", "nikhil123"],
  ];

  return (
    <div className="min-h-screen w-[calc(100vw-15px)] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-amber-400 flex items-center justify-center text-slate-900 font-black text-3xl mx-auto mb-4 shadow-xl">₹</div>
          <h1 className="text-white text-2xl font-black">ChitFund Pro</h1>
          <p className="text-slate-400 text-sm mt-1">Savings Group Management</p>
        </div>

        <form onSubmit={handle} className="bg-white rounded-2xl p-6 shadow-2xl space-y-4">
          <Input
            label="Username"
            value={u}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setU(e.target.value)}
            placeholder="admin"
          />
          <Input
            label="Password"
            type="password"
            value={p}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setP(e.target.value)}
            placeholder="••••••••"
          />
          {err && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{err}</p>}
          <Btn variant="primary" type="submit" className="w-full py-2.5 text-center">Sign In →</Btn>

          <div className="bg-slate-50 rounded-xl p-3 text-xs text-gray-500 space-y-1.5">
            <div className="font-semibold text-gray-600 mb-1">Demo Credentials</div>
            {demoCredentials.map(([label, username, password]) => (
              <div key={username} className="flex items-center justify-between">
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => { setU(username); setP(password); setErr(""); }}
                  className="text-amber-600 hover:text-amber-700 font-semibold text-xs underline"
                >
                  Use
                </button>
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
