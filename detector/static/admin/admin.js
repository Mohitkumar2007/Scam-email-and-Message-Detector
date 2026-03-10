(() => {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem("admin-theme");
  if (storedTheme) {
    root.dataset.theme = storedTheme;
  }

  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const current = root.dataset.theme === "light" ? "light" : "dark";
      const next = current === "light" ? "dark" : "light";
      root.dataset.theme = next;
      localStorage.setItem("admin-theme", next);
    });
  }

  const trainBtn = document.getElementById("train-model-btn");
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(";").shift();
    return "";
  };

  if (trainBtn) {
    trainBtn.addEventListener("click", async () => {
      const url = trainBtn.dataset.url;
      trainBtn.disabled = true;
      const originalText = trainBtn.textContent;
      trainBtn.textContent = "Training...";
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "X-Requested-With": "XMLHttpRequest",
            "X-CSRFToken": getCookie("csrftoken"),
          },
        });
        const data = await res.json();
        alert(data.message || "Training request sent.");
      } catch {
        alert("Failed to trigger training.");
      } finally {
        trainBtn.disabled = false;
        trainBtn.textContent = originalText;
      }
    });
  }

  const statusUrl = window.ADMIN_TRAIN_STATUS_URL;
  if (statusUrl) {
    const statusPill = document.getElementById("training-status-pill");
    const statusMessage = document.getElementById("training-status-message");
    const logTail = document.getElementById("training-log-tail");
    const applyStatusTone = (status) => {
      if (!statusPill) return;
      statusPill.classList.remove("is-running", "is-completed", "is-failed");
      const normalized = String(status || "IDLE").toUpperCase();
      if (normalized === "RUNNING") statusPill.classList.add("is-running");
      if (normalized === "COMPLETED") statusPill.classList.add("is-completed");
      if (normalized === "FAILED") statusPill.classList.add("is-failed");
    };
    const poll = async () => {
      try {
        const res = await fetch(statusUrl);
        const data = await res.json();
        if (statusPill) {
          statusPill.textContent = `Status: ${data.status || "IDLE"}`;
        }
        if (statusMessage) {
          statusMessage.textContent = data.message || "Ready for the next training cycle.";
        }
        applyStatusTone(data.status);
        if (logTail && Array.isArray(data.log_tail)) {
          logTail.textContent = data.log_tail.join("\n") || "No logs yet.";
        }
      } catch {
        // ignore
      }
    };
    setInterval(poll, 4000);
    poll();
  }

  const fileInput = document.querySelector("input[type='file']");
  const previewTable = document.getElementById("preview-table");
  const previewWrapper = document.querySelector(".preview-table-wrapper");
  const placeholder = document.querySelector(".dataset-preview .placeholder");

  const parseCsv = (text) => {
    const lines = text.split(/\r?\n/).filter(Boolean).slice(0, 6);
    return lines.map((line) => {
      const cells = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' ) {
          inQuotes = !inQuotes;
          continue;
        }
        if (ch === "," && !inQuotes) {
          cells.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
      cells.push(current);
      return cells;
    });
  };

  const renderPreview = (rows) => {
    if (!previewTable || !previewWrapper || !placeholder) return;
    previewTable.innerHTML = "";
    if (!rows.length) return;
    const header = rows[0];
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    header.forEach((cell) => {
      const th = document.createElement("th");
      th.textContent = cell;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    previewTable.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.slice(1, 6).forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((cell) => {
        const td = document.createElement("td");
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    previewTable.appendChild(tbody);
    previewWrapper.classList.remove("hidden");
    placeholder.classList.add("hidden");
  };

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rows = parseCsv(reader.result || "");
        renderPreview(rows);
      };
      reader.readAsText(file);
    });

    const wrapper = fileInput.closest(".form-row") || fileInput.parentElement;
    if (wrapper) {
      const dropzone = document.createElement("div");
      dropzone.className = "dropzone";
      dropzone.textContent = "Drag & drop CSV here, or click to browse.";
      wrapper.insertBefore(dropzone, fileInput);
      dropzone.addEventListener("click", () => fileInput.click());
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer && e.dataTransfer.files.length) {
          fileInput.files = e.dataTransfer.files;
          fileInput.dispatchEvent(new Event("change"));
        }
      });
    }
  }

  document.querySelectorAll("a.deletelink, input[name='delete']").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (!confirm("Are you sure you want to delete this item?")) {
        e.preventDefault();
      }
    });
  });
})();
