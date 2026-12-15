"use client";

import * as React from "react";
import { toast as sonnerToast } from "sonner";
import { Toaster as SonnerToaster } from "sonner";

const Toaster = (props: React.ComponentProps<typeof SonnerToaster>) => {
  return <SonnerToaster {...props} />;
};

function toast(
  message: string | React.ReactNode,
  options?: {
    description?: string | React.ReactNode;
    title?: string | React.ReactNode;
    [key: string]: unknown;
  },
) {
  if (options?.title || options?.description) {
    return sonnerToast(options.title as string, {
      description: options.description,
      ...options,
    });
  }
  return sonnerToast(message as string, options);
}

export { toast, Toaster };
