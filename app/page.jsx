"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Calculator from "@/the-real-cost";

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/get-session", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        } else {
          router.replace("/login");
        }
      })
      .catch(() => router.replace("/login"))
      .finally(() => setChecking(false));
  }, [router]);

  if (checking || !user) return null;

  async function handleSignOut() {
    await fetch("/api/auth/sign-out", {
      method: "POST",
      credentials: "include",
    });
    router.replace("/login");
  }

  return <Calculator user={user} onSignOut={handleSignOut} />;
}
