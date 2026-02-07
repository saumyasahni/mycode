"use client";

import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";

interface UserProfile {
  name: string;
  email: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddr: string;
  plan: string;
}

function SettingsContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [upgrading, setUpgrading] = useState(false);

  const success = searchParams.get("success");
  const canceled = searchParams.get("canceled");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => setProfile(data))
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const formData = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          businessName: formData.get("businessName"),
          businessEmail: formData.get("businessEmail"),
          businessPhone: formData.get("businessPhone"),
          businessAddr: formData.get("businessAddr"),
        }),
      });

      if (res.ok) {
        setMessage("Settings saved successfully!");
        const data = await res.json();
        setProfile(data);
      } else {
        setMessage("Failed to save settings");
      }
    } catch {
      setMessage("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpgrade(priceId: string) {
    setUpgrading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setUpgrading(false);
    }
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Settings</h1>
      <p className="text-gray-600 mb-8">
        Manage your business profile and subscription
      </p>

      {success && (
        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
          Subscription activated successfully! You now have access to all Pro
          features.
        </div>
      )}
      {canceled && (
        <div className="mb-6 rounded-lg bg-yellow-50 p-4 text-sm text-yellow-700">
          Checkout was canceled. You can upgrade anytime.
        </div>
      )}
      {message && (
        <div className="mb-6 rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
          {message}
        </div>
      )}

      {/* Business Profile */}
      <form onSubmit={handleSave} className="card mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Business Profile
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          This information appears on your invoices
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Your name
              </label>
              <input
                type="text"
                name="name"
                defaultValue={profile.name}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business name
              </label>
              <input
                type="text"
                name="businessName"
                defaultValue={profile.businessName}
                className="input-field"
                placeholder="Appears on invoices"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business email
              </label>
              <input
                type="email"
                name="businessEmail"
                defaultValue={profile.businessEmail}
                className="input-field"
                placeholder="billing@yourbusiness.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business phone
              </label>
              <input
                type="tel"
                name="businessPhone"
                defaultValue={profile.businessPhone}
                className="input-field"
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Business address
            </label>
            <input
              type="text"
              name="businessAddr"
              defaultValue={profile.businessAddr}
              className="input-field"
              placeholder="123 Main St, City, State 12345"
            />
          </div>
        </div>
        <div className="mt-6">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>

      {/* Subscription */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Subscription
        </h2>
        <div className="flex items-center gap-3 mb-6">
          <span className="text-sm text-gray-600">Current plan:</span>
          <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700 ring-1 ring-brand-200">
            {profile.plan.charAt(0).toUpperCase() + profile.plan.slice(1)}
          </span>
        </div>

        {profile.plan === "free" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border-2 border-brand-200 p-5">
              <h3 className="font-semibold text-gray-900">Pro Plan</h3>
              <p className="text-2xl font-bold mt-1">
                $12<span className="text-sm font-normal text-gray-500">/mo</span>
              </p>
              <ul className="mt-3 space-y-1 text-sm text-gray-600">
                <li>Unlimited invoices</li>
                <li>Unlimited clients</li>
                <li>Custom branding</li>
              </ul>
              <button
                onClick={() =>
                  handleUpgrade(process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || "")
                }
                disabled={upgrading}
                className="btn-primary w-full mt-4"
              >
                {upgrading ? "Redirecting..." : "Upgrade to Pro"}
              </button>
            </div>
            <div className="rounded-lg border-2 border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900">Business Plan</h3>
              <p className="text-2xl font-bold mt-1">
                $29<span className="text-sm font-normal text-gray-500">/mo</span>
              </p>
              <ul className="mt-3 space-y-1 text-sm text-gray-600">
                <li>Everything in Pro</li>
                <li>Expense tracking</li>
                <li>Financial reports</li>
              </ul>
              <button
                onClick={() =>
                  handleUpgrade(
                    process.env.NEXT_PUBLIC_STRIPE_BUSINESS_PRICE_ID || ""
                  )
                }
                disabled={upgrading}
                className="btn-secondary w-full mt-4"
              >
                {upgrading ? "Redirecting..." : "Upgrade to Business"}
              </button>
            </div>
          </div>
        )}

        {profile.plan !== "free" && (
          <p className="text-sm text-gray-500">
            Manage your subscription and billing details through the Stripe
            customer portal. Contact support if you need help.
          </p>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="text-gray-400">Loading...</div></div>}>
      <SettingsContent />
    </Suspense>
  );
}
