"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      title="Log out"
      className="p-2 rounded-full hover:bg-emerald-900/30 text-slate-300"
    >
      <LogOut className="w-5 h-5" />
    </button>
  );
}
