(() => {
  document.querySelectorAll("form[data-enquiry]").forEach((form) => {
    const endpoint = (form.dataset.endpoint || "").trim();
    if (endpoint)
      form.querySelector('button[type="submit"]').textContent = "Send enquiry";
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const status = form.querySelector('[role="status"]');
      const button = form.querySelector('button[type="submit"]');
      const data = new FormData(form);
      if (String(data.get("website") || "").trim()) {
        status.textContent = "Unable to submit this enquiry.";
        return;
      }
      const fields = ["name", "email", "phone", "service", "message"];

      if (!endpoint) {
        const body = fields
          .map((key) => `${key}: ${String(data.get(key) || "")}`)
          .join("\n");
        status.textContent =
          "Your email app will open with a draft. Please send it to complete your enquiry.";
        window.location.href = `mailto:scabhopal98@gmail.com?subject=${encodeURIComponent("Website enquiry")}&body=${encodeURIComponent(body)}`;
        return;
      }
      button.disabled = true;
      status.textContent = "Submitting your enquiry…";
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: new URLSearchParams(data),
          signal: AbortSignal.timeout?.(30000),
        });
        const result = await response.json();
        if (!response.ok || result.ok !== true)
          throw new Error("Submission failed");
        form.reset();
        status.textContent = "Your enquiry was saved. Thank you.";
      } catch (_) {
        status.textContent =
          "We could not confirm your enquiry was saved. Please try again or email scabhopal98@gmail.com.";
      } finally {
        button.disabled = false;
      }
    });
  });
})();
