"use client";

import { useEffect } from "react";

const ORIGINAL_ERROR = "Gagal mengirim formulir. Silakan periksa koneksi Anda lalu coba lagi.";
const ORIGINAL_SUBMIT = "DAPATKAN PROMO SPESIAL";
const SENDING_SUBMIT = "MENGIRIM…";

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

function clearStatus(form: HTMLFormElement) {
  form.querySelector("[data-lead-status]")?.remove();
}

function setStatus(form: HTMLFormElement, message: string) {
  clearStatus(form);
  const status = document.createElement("p");
  status.setAttribute("data-lead-status", "");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.className = "alert";
  status.textContent = message;
  form.appendChild(status);
}

function showSuccess(form: HTMLFormElement) {
  clearStatus(form);
  form.innerHTML = `
    <div class="success" role="status" aria-live="polite">
      <span class="success-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </span>
      <p class="success-title">Terima kasih!</p>
      <p class="success-text">Data Anda sudah kami terima. Tim marketing Sentul City akan segera menghubungi Anda.</p>
    </div>
    <button type="button" class="success-reset">Isi Form Lagi</button>
  `;
}

export default function LeadFormEnhancer() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("form#lp-lead-form, form");
    if (!form) return;

    const originalFormHTML = form.innerHTML;

    const onSubmit = async (event: SubmitEvent) => {
      event.preventDefault();
      clearStatus(form);

      if (!form.checkValidity()) {
        form.reportValidity();
        setStatus(form, ORIGINAL_ERROR);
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
      const originalSubmitText = submitButton?.textContent?.trim() || ORIGINAL_SUBMIT;

      if (!functionUrl) {
        setStatus(form, ORIGINAL_ERROR);
        return;
      }

      form.setAttribute("aria-busy", "true");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = SENDING_SUBMIT;
      }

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
        showSuccess(form);
      } catch {
        setStatus(form, ORIGINAL_ERROR);
      } finally {
        form.removeAttribute("aria-busy");
        const currentSubmitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
        if (currentSubmitButton) {
          currentSubmitButton.disabled = false;
          currentSubmitButton.textContent = originalSubmitText;
        }
      }
    };

    const onResetClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || !target.classList.contains("success-reset")) return;

      form.innerHTML = originalFormHTML;
      form.reset();
      form.removeAttribute("aria-busy");
      clearStatus(form);
    };

    form.addEventListener("submit", onSubmit);
    form.addEventListener("click", onResetClick);

    return () => {
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("click", onResetClick);
    };
  }, []);

  return null;
}
