// DOM Elements
const fileInput = document.getElementById("fileInput");
const chooseBtn = document.getElementById("chooseBtn");
const dropzone = document.getElementById("dropzone");
const preview = document.getElementById("preview");
const errorBox = document.getElementById("errorBox");
const questionBox = document.getElementById("question");
const askBtn = document.getElementById("askBtn");
const threadsBox = document.getElementById("threads");
const resetBtn = document.getElementById("resetBtn");
const removeModal = document.getElementById("removeModal");
const removeYes = document.getElementById("removeYes");
const removeNo = document.getElementById("removeNo");
const removeModalText = document.getElementById("removeModalText");

// State
const MAX = 4; // max number of images allowed
let images = []; // [{id, file, url, name}]
let threads = {}; // chat messages per image
let busyMap = {}; // track if an image is still "analyzing"
let imageToRemove = null;

// Creates structured console logs with timestamps and log levels
const LOG_LEVELS = { info: "info", warn: "warn", error: "error" };
function logEvent(level, code, message, meta = {}) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    code,
    message,
    ...meta,
  };
  try {
    const line = `[${payload.ts}] [${level.toUpperCase()}] ${code}: ${message}`;
    if (level === LOG_LEVELS.error) console.error(line, meta);
    else if (level === LOG_LEVELS.warn) console.warn(line, meta);
    else console.info(line, meta);
  } catch {
    // fail-safe: never crash app due to logging
  }
  // store latest log for debugging
  window.__lastBatchQueryLog = payload;
}

// Utility: generate a short unique ID for uploaded images
const uid = () => Math.random().toString(36).slice(2);

// Show and clear alerts
function showAlert(type, msg) {
  if (!msg) {
    errorBox.innerHTML = "";
    return;
  }
  const classes = {
    error:
      "background:#fee2e2;color:#7f1d1d;border:1px solid #fecaca;padding:8px 10px;border-radius:10px;font-size:13px;",
    warn: "background:#fff7ed;color:#7c2d12;border:1px solid #ffedd5;padding:8px 10px;border-radius:10px;font-size:13px;",
    info: "background:#eef2ff;color:#1e1b4b;border:1px solid #c7d2fe;padding:8px 10px;border-radius:10px;font-size:13px;",
  };
  const label =
    type === "error" ? "Error" : type === "warn" ? "Notice" : "Info";
  errorBox.innerHTML = `<div class="alert" role="alert" aria-live="polite" style="${
    classes[type] || classes.info
  }"><strong>${label}:</strong> ${msg}</div>`;
}
function clearAlert() {
  showAlert("", "");
}

// Update "Ask All" button state
function updateAskButton() {
  const anyBusy = Object.values(busyMap).some(Boolean);
  const ready =
    questionBox.value.trim().length > 1 && images.length > 0 && !anyBusy;
  askBtn.disabled = !ready;
  askBtn.textContent = `Ask All (${images.length})`;
  if (anyBusy) {
    askBtn.title = "Please wait for ongoing analysis to finish.";
  } else {
    askBtn.removeAttribute("title");
  }
}

// Uploaded image preview
function renderPreviews() {
  preview.innerHTML = "";
  images.forEach((item, idx) => {
    const fig = document.createElement("figure");
    fig.className = "thumb";

    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.name;
    img.onerror = () => {
      const msg = `Preview is not available for this file type: ${item.name}`;
      showAlert("warn", msg);
      logEvent(LOG_LEVELS.warn, "PREVIEW_FAILED", msg, {
        name: item.name,
        type: item.file.type,
      });
      const placeholder = document.createElement("div");
      placeholder.className = "thumb-placeholder";
      placeholder.textContent = "No preview";
      img.replaceWith(placeholder);
    };

    fig.appendChild(img);
    fig.innerHTML += `
      <figcaption>${item.name}</figcaption>
      <button type="button" class="remove" data-id="${item.id}" aria-label="Remove ${item.name}">×</button>
    `;

    // Open the remove confirmation modal
    fig.querySelector(".remove").onclick = () => {
      imageToRemove = { idx, item };
      removeModalText.textContent = `Are you sure you want to remove "${item.name}"?`;
      removeModal.classList.remove("hidden");
    };

    preview.appendChild(fig);
  });
}
// When user clicks "Remove" in the confirmation modal
removeYes.onclick = () => {
  if (!imageToRemove) return;

  try {
    const { idx, item } = imageToRemove;
    images.splice(idx, 1);
    delete threads[item.id];
    delete busyMap[item.id];
    renderPreviews();
    renderThreads();
    updateAskButton();
    clearAlert();
    removeModal.classList.add("hidden");
    logEvent(LOG_LEVELS.info, "IMAGE_REMOVED", "User confirmed image removal", {
      removed: item.name,
      remaining: images.length,
    });
  } catch (e) {
    showAlert("error", "Unexpected error removing image.");
    logEvent(LOG_LEVELS.error, "REMOVE_IMAGE_FAILED", e?.message || String(e));
  } finally {
    imageToRemove = null;
  }
};
// When user clicks "Cancel" in the remove modal
removeNo.onclick = () => {
  removeModal.classList.add("hidden");
  logEvent(LOG_LEVELS.info, "REMOVE_CANCELLED", "User cancelled image removal");
  imageToRemove = null;
};

// Chat threads per image
function renderThreads() {
  if (images.length === 0) {
    threadsBox.innerHTML = `<div class="muted">Upload images to see per-image results here.</div>`;
    return;
  }
  threadsBox.innerHTML = "";
  images.forEach((item) => {
    const list = threads[item.id] || [];
    const card = document.createElement("div");
    card.className = "thread";
    card.innerHTML = `
      <div class="thread-header">
        <div class="thread-meta">
          <img class="thread-thumb" src="${item.url}" alt="${item.name}">
          <div>
            <div style="font-weight:600;font-size:14px;">${item.name}</div>
            <div class="thread-status" data-busy="${busyMap[item.id]}">
            ${busyMap[item.id] ? "Analyzing…" : "Ready"}
          </div>          
          </div>
        </div>
      </div>
      <div class="thread-messages"></div>
    `;
    const msgs = card.querySelector(".thread-messages");
    if (list.length === 0) {
      msgs.innerHTML = `<p class="empty">No messages yet. Ask a question to start.</p>`;
    } else {
      list.forEach((m) => {
        const b = document.createElement("div");
        b.className = `bubble ${
          m.role === "user" ? "user-bubble" : "ai-bubble"
        }`;
        b.textContent = m.text;
        msgs.appendChild(b);
      });
    }
    threadsBox.appendChild(card);
  });
}

// Validation & file handling
function addFiles(fileList) {
  try {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList);

    // Non-image validation
    const nonImages = incoming.filter((f) => !f.type.startsWith("image/"));
    if (nonImages.length) {
      const names = nonImages.map((f) => f.name).join(", ");
      const msg = `Only image files are allowed (PNG, JPG, JPEG, GIF, WEBP). Blocked: ${names}`;
      showAlert("error", msg);
      logEvent(LOG_LEVELS.error, "NON_IMAGE_FILE", msg, { names });
      return;
    }
    // File size check
    const MAX_MB = 10;
    const tooBig = Array.from(fileList).filter(
      (f) => f.size > MAX_MB * 1024 * 1024
    );
    if (tooBig.length) {
      const names = tooBig.map((f) => f.name).join(", ");
      showAlert(
        "warn",
        `Some files exceed ${MAX_MB}MB and were skipped: ${names}`
      );
      logEvent(LOG_LEVELS.warn, "FILE_TOO_LARGE", "Skipped large files", {
        names,
      });
    }

    // Error message if users upload more than 4 images
    if (images.length >= MAX) {
      const msg = "Cannot upload more than 4 images. Remove 1 to add another.";
      showAlert("error", msg);
      logEvent(LOG_LEVELS.error, "MAX_IMAGES_REACHED", msg, {
        currentCount: images.length,
      });
      return;
    }

    // Handle upload limit logic when user selects multiple files
    const allowed = Math.max(0, MAX - images.length);
    if (incoming.length > allowed) {
      const msg = `Cannot upload more than 4 images. You can add ${allowed} more image${
        allowed === 1 ? "" : "s"
      }. Extra file(s) were ignored.`;
      showAlert("warn", msg);
      logEvent(LOG_LEVELS.warn, "UPLOAD_EXCEEDS_MAX", msg, {
        incoming: incoming.length,
        allowed,
      });
    }
    // Keep only the allowed number of files and convert them into usable objects
    const accepted = incoming.slice(0, allowed).map((file) => ({
      id: uid(),
      file,
      url: URL.createObjectURL(file),
      name: file.name || "image",
    }));
    // Initialize thread and busy state for each new image
    accepted.forEach((it) => {
      threads[it.id] = threads[it.id] || [];
      busyMap[it.id] = false;
    });
    // Add valid images to the main list
    images = images.concat(accepted);

    // If nothing got accepted, keep the warning on screen; otherwise clear
    if (accepted.length > 0) {
      clearAlert();
      logEvent(LOG_LEVELS.info, "IMAGES_ADDED", "Images added", {
        added: accepted.length,
        total: images.length,
      });
    }
    renderPreviews();
    renderThreads();
    updateAskButton();
  } catch (e) {
    showAlert("error", "Unexpected error while processing files.");
    logEvent(LOG_LEVELS.error, "ADD_FILES_FAILED", e?.message || String(e));
  }
}

// Asking section
function askAll() {
  try {
    const q = questionBox.value.trim();
    // Question validation
    if (!q || q.length < 2) {
      const msg = "Please enter a question (at least 2 characters).";
      showAlert("error", msg);
      logEvent(LOG_LEVELS.error, "QUESTION_TOO_SHORT", msg, {
        length: q.length,
      });
      return;
    }
    if (images.length === 0) {
      const msg = "Please upload at least one image.";
      showAlert("error", msg);
      logEvent(LOG_LEVELS.error, "NO_IMAGES", msg);
      return;
    }
    if (Object.values(busyMap).some(Boolean)) {
      const msg = "Analysis in progress. Please wait for it to finish.";
      showAlert("warn", msg);
      logEvent(LOG_LEVELS.warn, "BUSY_ANALYSIS", msg);
      return;
    }
    clearAlert();

    // Push user question + set the loading spinner and "Analyzing..."
    const canned = [
      "Exposure looks reasonable; no obvious defects.",
      "Possible softness/blur — consider retaking.",
      "Background seems consistent; likely white.",
      "Lighting is uneven on the left.",
      "Minor reflections; try diffused light.",
      "Edge crop is tight; leave a bit more margin.",
    ];
    images.forEach((item) => {
      threads[item.id].push({ role: "user", text: q });
      threads[item.id].push({ role: "ai", text: "Analyzing…" }); // temporary placeholder
      busyMap[item.id] = true;
    });
    renderThreads();
    updateAskButton();

    // Simulate parallel AI analysis for each uploaded image
    Promise.all(
      images.map(async (item) => {
        await new Promise((r) => setTimeout(r, 500 + Math.random() * 900));
        // Randomly select a placeholder response from the canned list above
        const answer = canned[Math.floor(Math.random() * canned.length)];
        // replace last "Analyzing…" with final answer
        const list = threads[item.id];
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i].role === "ai" && list[i].text === "Analyzing…") {
            list[i] = { role: "ai", text: answer };
            break;
          }
        }
        busyMap[item.id] = false;
      })
    )
      .then(() => {
        logEvent(
          LOG_LEVELS.info,
          "ANALYSIS_COMPLETE",
          "Mock analysis completed"
        );
      })
      .catch((e) => {
        showAlert("error", "There was a problem during analysis.");
        logEvent(LOG_LEVELS.error, "ANALYSIS_FAILED", e?.message || String(e));
      })
      .finally(() => {
        renderThreads();
        updateAskButton();
        questionBox.value = "";
        questionBox.focus();
      });
  } catch (e) {
    showAlert("error", "Unexpected error running analysis.");
    logEvent(LOG_LEVELS.error, "ASK_ALL_FAILED", e?.message || String(e));
  }
}

// Drag & drop images
["dragenter", "dragover"].forEach((eName) =>
  dropzone.addEventListener(eName, (e) => {
    e.preventDefault();
    dropzone.classList.add("drag");
  })
);
["dragleave", "drop"].forEach((eName) =>
  dropzone.addEventListener(eName, (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
  })
);
dropzone.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));
dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fileInput.click();
  }
});

// File picker
chooseBtn.onclick = () => fileInput.click();
fileInput.onchange = () => {
  addFiles(fileInput.files);
  fileInput.value = ""; // allow reselecting same files
};

// Set up ask button and text area behavior
askBtn.onclick = askAll;
// Enable or disable the ask button based on user input
questionBox.addEventListener("input", updateAskButton);
// Allow Enter key to submit
questionBox.addEventListener("keydown", (e) => {
  // Allow Shift+Enter to make a new line
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!askBtn.disabled) {
      askAll();
    }
  }
});

// Elements for reset confirmation dialog
const confirmModal = document.getElementById("confirmModal");
const confirmYes = document.getElementById("confirmYes");
const confirmNo = document.getElementById("confirmNo");

// Open the modal (dialog) when reset is clicked
resetBtn.onclick = () => {
  confirmModal.classList.remove("hidden");
};

// When user confirms "Reset"
confirmYes.onclick = () => {
  try {
    images.forEach((i) => URL.revokeObjectURL(i.url));
    images = [];
    threads = {};
    busyMap = {};
    questionBox.value = "";
    clearAlert();
    renderPreviews();
    renderThreads();
    updateAskButton();
    confirmModal.classList.add("hidden");
    logEvent(LOG_LEVELS.info, "RESET", "App state reset");
  } catch (e) {
    showAlert("error", "Unexpected error while resetting.");
    logEvent(LOG_LEVELS.error, "RESET_FAILED", e?.message || String(e));
  }
};

// When user clicks "Cancel"
confirmNo.onclick = () => {
  confirmModal.classList.add("hidden");
  logEvent(LOG_LEVELS.info, "RESET_CANCELLED", "User cancelled reset");
};

// Global error handler: catches unexpected runtime errors
window.onerror = function (message, source, lineno, colno, error) {
  logEvent(LOG_LEVELS.error, "GLOBAL_ERROR", String(message), {
    source,
    lineno,
    colno,
    error: error?.stack || String(error),
  });
  showAlert("error", "An unexpected error occurred. Please try again.");
};

// Initial setup: render empty previews and result threads, then update button state
renderPreviews();
renderThreads();
updateAskButton();
