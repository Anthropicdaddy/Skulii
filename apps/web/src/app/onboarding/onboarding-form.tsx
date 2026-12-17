"use client";

import { provisionSchoolAction } from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function OnboardingForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await provisionSchoolAction({ schoolName });

      if (result.success) {
        window.location.href = "/dashboard";
      } else {
        setError(result.error ?? "Something went wrong");
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-md border bg-card p-6">
      <div className="space-y-2">
        <Label htmlFor="schoolName">School Name</Label>
        <Input
          id="schoolName"
          value={schoolName}
          onChange={(e) => setSchoolName(e.target.value)}
          placeholder="e.g. Greenfield Academy"
          required
          minLength={2}
          autoFocus
        />
        <p className="text-xs text-muted-foreground">
          A short school code will be generated automatically.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        disabled={loading || schoolName.trim().length < 2}
        className="w-full"
      >
        {loading ? "Setting up your school..." : "Continue"}
      </Button>
    </form>
  );
}
