"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { SiteSettingsConfig } from "@/lib/settings";

interface SettingsManagerProps {
  initialSite: SiteSettingsConfig;
  initialAccount: {
    name: string;
    email: string;
    bio: string;
  };
}

export function SettingsManager({ initialSite, initialAccount }: SettingsManagerProps) {
  const { toast } = useToast();

  // Website settings state
  const [siteName, setSiteName] = useState(initialSite.siteName);
  const [siteTagline, setSiteTagline] = useState(initialSite.siteTagline);
  const [contactEmail, setContactEmail] = useState(initialSite.contactEmail);
  const [footerNote, setFooterNote] = useState(initialSite.footerNote);
  const [moderateComments, setModerateComments] = useState(initialSite.moderateComments);
  const [savingSite, setSavingSite] = useState(false);

  // Admin account state
  const [name, setName] = useState(initialAccount.name);
  const [bio, setBio] = useState(initialAccount.bio);
  const [savingAccount, setSavingAccount] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSite(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "site",
          siteName,
          siteTagline,
          contactEmail,
          footerNote,
          moderateComments,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast({ title: "Website settings saved", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not save website settings",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingSite(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "account",
          name,
          bio,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      toast({ title: "Administrator profile updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not update profile",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ title: "New passwords do not match", variant: "error" });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "password",
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Password update failed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Password updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not update password",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Configuration
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage basic website details, comment moderation, and your administrator account.
        </p>
      </header>

      {/* Website Settings */}
      <form onSubmit={handleSaveSite} className="space-y-4 border border-border bg-card p-6">
        <div className="border-b border-border pb-3">
          <h2 className="font-serif text-xl font-semibold">Website Settings</h2>
          <p className="text-xs text-muted-foreground">
            Displayed across the public magazine header, footer, and contact page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Website Name</label>
            <Input
              required
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Contact Email</label>
            <Input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium">Site Tagline</label>
          <Textarea
            required
            rows={2}
            value={siteTagline}
            onChange={(e) => setSiteTagline(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium">Footer Note</label>
          <Input
            value={footerNote}
            onChange={(e) => setFooterNote(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-sm font-medium">Moderate Reader Comments</p>
            <p className="text-xs text-muted-foreground">
              Require administrator approval before new reader comments appear publicly.
            </p>
          </div>
          <Switch checked={moderateComments} onCheckedChange={setModerateComments} />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="accent" disabled={savingSite}>
            {savingSite ? "Saving..." : "Save Website Settings"}
          </Button>
        </div>
      </form>

      {/* Administrator Profile */}
      <form onSubmit={handleSaveAccount} className="space-y-4 border border-border bg-card p-6">
        <div className="border-b border-border pb-3">
          <h2 className="font-serif text-xl font-semibold">Administrator Profile</h2>
          <p className="text-xs text-muted-foreground">
            Your name and bio appear on articles you publish.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Display Name</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Authorized Email Address</label>
            <Input
              type="email"
              value={initialAccount.email}
              disabled
              readOnly
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium">Author Bio</label>
          <Textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Brief editorial biography shown beneath your articles..."
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="default" disabled={savingAccount}>
            {savingAccount ? "Updating..." : "Update Profile"}
          </Button>
        </div>
      </form>

      {/* Password Change */}
      <form onSubmit={handleChangePassword} className="space-y-4 border border-border bg-card p-6">
        <div className="border-b border-border pb-3">
          <h2 className="font-serif text-xl font-semibold">Change Password</h2>
          <p className="text-xs text-muted-foreground">
            Minimum 12 characters with uppercase, lowercase, and at least one number.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Current Password</label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">New Password</label>
            <Input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Confirm New Password</label>
            <Input
              type="password"
              required
              minLength={12}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="outline" disabled={savingPassword}>
            {savingPassword ? "Updating..." : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
