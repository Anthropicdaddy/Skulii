"use client";

import { createStudentAction } from "@/lib/actions/students";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const createStudentSchema = z.object({
  admission_number: z.string().min(1, "Admission number is required"),
  gender: z.enum(["male", "female", "other"]).optional().nullable(),
  date_of_birth: z.string().optional().nullable(),
  guardian_name: z.string().min(1, "Guardian name is required"),
  guardian_phone: z.string().min(1, "Guardian phone is required"),
  guardian_email: z.string().email("Invalid email").optional().nullable(),
  address: z.string().optional().nullable(),
  enrollment_date: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

type CreateStudentInput = z.infer<typeof createStudentSchema>;

export default function CreateStudentPage() {
  const [loading, setLoading] = useState(false);

  const form = useForm<CreateStudentInput>({
    resolver: zodResolver(createStudentSchema) as any,
    defaultValues: {
      admission_number: "",
      gender: undefined,
      date_of_birth: undefined,
      guardian_name: "",
      guardian_phone: "",
      guardian_email: undefined,
      address: undefined,
      enrollment_date: new Date().toISOString().split("T")[0],
      is_active: true,
    },
  });

  const onSubmit = async (values: CreateStudentInput) => {
    setLoading(true);
    try {
      const result = await createStudentAction({
        admission_number: values.admission_number,
        stream_id: undefined,
        date_of_birth: values.date_of_birth || undefined,
        gender: values.gender || undefined,
        guardian_name: values.guardian_name,
        guardian_phone: values.guardian_phone,
        guardian_email: values.guardian_email || undefined,
        address: values.address || undefined,
        enrollment_date: values.enrollment_date || undefined,
        is_active: values.is_active,
      });

      if (result.success) {
        window.location.href = "/students";
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.history.back()}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Students</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">New Student</h1>
          <p className="text-muted-foreground">
            Add a new student record
          </p>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6 md:w-[600px]">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="admission_number">Admission Number</Label>
                <Input
                  id="admission_number"
                  {...form.register("admission_number")}
                  placeholder="e.g. STU-2026-001"
                />
                {form.formState.errors.admission_number && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.admission_number.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  {...form.register("gender")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="guardian_name">Guardian Name</Label>
              <Input
                id="guardian_name"
                {...form.register("guardian_name")}
                placeholder="Full name"
              />
              {form.formState.errors.guardian_name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.guardian_name.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="guardian_phone">Guardian Phone</Label>
                <Input
                  id="guardian_phone"
                  {...form.register("guardian_phone")}
                  placeholder="+254 7xx xxx xxx"
                />
                {form.formState.errors.guardian_phone && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.guardian_phone.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="guardian_email">Guardian Email</Label>
                <Input
                  id="guardian_email"
                  type="email"
                  {...form.register("guardian_email")}
                  placeholder="guardian@example.com"
                />
                {form.formState.errors.guardian_email && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.guardian_email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                {...form.register("address")}
                placeholder="Physical address"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  {...form.register("date_of_birth")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="enrollment_date">Enrollment Date</Label>
                <Input
                  id="enrollment_date"
                  type="date"
                  defaultValue={new Date().toISOString().split("T")[0]}
                  {...form.register("enrollment_date")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  id="is_active"
                  type="checkbox"
                  className="rounded border-input border bg-background text-primary focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                  defaultChecked
                />
                <Label htmlFor="is_active">Is Active</Label>
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Saving...
                </span>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 mr-2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  Save Student
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
