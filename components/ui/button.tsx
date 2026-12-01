import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";

export function Button({ asChild, className = "", type = "button", ...props }: ComponentProps<"button"> & { asChild?: boolean }) {
  if (asChild) return <Slot className={`button ${className}`} {...props} />;
  return <button type={type} className={`button ${className}`} {...props} />;
}
