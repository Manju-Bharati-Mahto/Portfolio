import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names; when two Tailwind classes conflict, the last one wins. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
