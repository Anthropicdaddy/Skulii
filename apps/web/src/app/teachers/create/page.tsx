"use client";

import { createTeacherAction } from "@/lib/actions/teachers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const createTeacherSchema = z.object({
  staff_number: z.string().min(1, "Staff number is required"),
  qualification: z.string().optional().nullable(),
  hire_date: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export default function CreateTeacherPage() {
  const [loading, setLoading] = useState(false);

  const form = useForm<CreateTeacherInput>({
    resolver: zodResolver(createTeacherSchema) as any,
    defaultValues: {
      staff_number: "",
      qualification: undefined,
      hire_date: new Date().toISOString().split("T")[0],
      is_active: true,
    },
  });

  const onSubmit = async (values: CreateTeacherInput) => {
    setLoading(true);
    try {
      const result = await createTeacherAction({
        staff_number: values.staff_number,
        qualification: values.qualification || undefined,
        hire_date: values.hire_date || undefined,
        subject_ids: [],
        is_active: values.is_active,
      });

      if (result.success) {
        window.location.href = "/teachers";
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
          <span>Back to Teachers</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">New Teacher</h1>
          <p className="text-muted-foreground">
            Add a new teacher record
          </p>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6 md:w-[600px]">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <Label htmlFor="staff_number">Staff Number</Label>
              <Input
                id="staff_number"
                {...form.register("staff_number")}
                placeholder="e.g. TCH-001"
              />
              {form.formState.errors.staff_number && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.staff_number.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="qualification">Qualification</Label>
              <Input
                id="qualification"
                {...form.register("qualification")}
                placeholder="e.g. Bachelor of Education"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hire_date">Hire Date</Label>
              <Input
                id="hire_date"
                type="date"
                defaultValue={new Date().toISOString().split("T")[0]}
                {...form.register("hire_date")}
              />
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
                  Save Teacher
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
