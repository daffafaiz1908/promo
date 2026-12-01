"use client";

import { useEffect } from "react";

type LeadPayload = {
  name: string;
  email: string;
  phone_number: string;
  cluster: string;
};

function field(form: HTMLFormElement, name: string) {
  const element = form.elements.namedItem(name);
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  ) {
    return element.value.trim();
  }
  return "";
}

function setStatus(form: HTMLFormElement, message: string) {
  let status = form.querySelector<HTMLElement>("[data-lead-status]");
  if (!status) {
    status = document.createElement("p");
    status.setAttribute("data-lead-status", "");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.className = "sr-only";
    form.appendChild(status);
  }
  status.textContent = message;
}

export default function LeadFormEnhancer() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("form#lp-lead-form, form");
    if (!form) return;

    const onSubmit = async (event: SubmitEvent) => {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        setStatus(form, "Lengkapi field wajib dengan benar.");
        return;
      }

      const clusterElement = form.elements.namedItem("attr_1") ?? form.elements.namedItem("cluster");
      const cluster =
        clusterElement instanceof HTMLSelectElement || clusterElement instanceof HTMLInputElement
          ? clusterElement.value.trim()
          : "";

      const payload: LeadPayload = {
        name: field(form, "name"),
        email: field(form, "email").toLowerCase(),
        phone_number: field(form, "phone_number"),
        cluster,
      };

      const functionUrl = process.env.NEXT_PUBLIC_SUPABASE_FUNCTION_URL;
      const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');

      if (!functionUrl) {
        setStatus(form, "Backend Supabase belum dikonfigurasi.");
        return;
      }

      form.setAttribute("aria-busy", "true");
      if (submitButton) submitButton.disabled = true;
      setStatus(form, "Mengirim...");

      try {
        const response = await fetch(functionUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const result = await response.json().catch(() => null);
        if (!response.ok || result?.ok !== true) {
          throw new Error("submit_failed");
        }

        form.reset();
        setStatus(form, "Formulir berhasil dikirim.");
      } catch {
        setStatus(form, "Formulir belum berhasil dikirim. Coba lagi.");
      } finally {
        form.removeAttribute("aria-busy");
        if (submitButton) submitButton.disabled = false;
      }
    };

    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);

  return null;
}
