const clearBtn = document.getElementById("clearBtn");
const selectAllBtn = document.getElementById("selectAllBtn");
const timeRangeSelect = document.getElementById("timeRange");
const statusDiv = document.getElementById("status");
const themeToggle = document.getElementById("themeToggle");
const viewToggle = document.getElementById("viewToggle");
const optionsContainer = document.getElementById("optionsContainer");
const buttonsContainer = document.getElementById("buttonsContainer");
const progressBar = document.getElementById("progressBar");

const checkboxes = {
  history: document.getElementById("history"),
  cookies: document.getElementById("cookies"),
  cache: document.getElementById("cache"),
  downloads: document.getElementById("downloads"),
  formData: document.getElementById("formData"),
  passwords: document.getElementById("passwords"),
  localStorage: document.getElementById("localStorage"),
};

function getTimeSince(range) {
  const now = new Date().getTime();
  const times = {
    hour: 60 * 60 * 1000,
    day: 24 * 60 * 60 * 1000,
    week: 7 * 24 * 60 * 60 * 1000,
    month: 30 * 24 * 60 * 60 * 1000,
    all: 0,
  };
  return times[range] ? now - times[range] : now - times.day;
}

function showStatus(message, type, details) {
  statusDiv.className = "status " + type;
  statusDiv.innerHTML = message;

  if (details) {
    statusDiv.innerHTML += `<div class="status-details">${details}</div>`;
  }

  statusDiv.style.display = "block";

  setTimeout(() => {
    statusDiv.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, 100);

  if (type !== "clearing") {
    setTimeout(() => {
      statusDiv.style.display = "none";
      statusDiv.className = "status";
    }, 3000);
  }
}

function animateProgress() {
  let width = 0;
  const interval = setInterval(() => {
    if (width >= 100) {
      clearInterval(interval);
      progressBar.style.width = "0%";
    } else {
      width += 2;
      progressBar.style.width = width + "%";
    }
  }, 30);
  return interval;
}

function clearData() {
  const timeRange = timeRangeSelect.value;
  const since = getTimeSince(timeRange);

  const dataToRemove = {};
  const selectedItems = [];

  if (checkboxes.history.checked) {
    dataToRemove.history = true;
    selectedItems.push("History");
  }
  if (checkboxes.cookies.checked) {
    dataToRemove.cookies = true;
    selectedItems.push("Cookies");
  }
  if (checkboxes.cache.checked) {
    dataToRemove.cache = true;
    dataToRemove.cacheStorage = true;
    selectedItems.push("Cache");
  }
  if (checkboxes.downloads.checked) {
    dataToRemove.downloads = true;
    selectedItems.push("Downloads");
  }
  if (checkboxes.formData.checked) {
    dataToRemove.formData = true;
    selectedItems.push("Form Data");
  }
  if (checkboxes.passwords.checked) {
    dataToRemove.passwords = true;
    selectedItems.push("Passwords");
  }
  if (checkboxes.localStorage.checked) {
    dataToRemove.localStorage = true;
    selectedItems.push("Local Storage");
  }

  if (Object.keys(dataToRemove).length === 0) {
    showStatus("⚠️ Please select at least one option", "error");
    return;
  }

  const selectedCount = selectedItems.length;

  clearBtn.disabled = true;
  clearBtn.classList.add("clearing");
  clearBtn.textContent = "Clearing...";

  showStatus(
    "🔄 Clearing data...",
    "clearing",
    `Removing: ${selectedItems.join(", ")}`
  );

  const progressInterval = animateProgress();

  chrome.browsingData.remove({ since: since }, dataToRemove, function () {
    clearInterval(progressInterval);
    progressBar.style.width = "100%";

    setTimeout(() => {
      progressBar.style.width = "0%";
    }, 300);

    if (chrome.runtime.lastError) {
      showStatus("❌ Error: " + chrome.runtime.lastError.message, "error");
    } else {
      const timeText = timeRange === "all" ? "All time" : `Last ${timeRange}`;
      const typeText = selectedCount === 1 ? "type" : "types";
      showStatus(
        "✓ Data cleared successfully!",
        "success",
        `${timeText} • ${selectedCount} ${typeText} cleared`
      );
    }

    clearBtn.disabled = false;
    clearBtn.classList.remove("clearing");
    clearBtn.textContent = "Clear Data";
  });
}

function toggleAllCheckboxes() {
  const allChecked = Object.values(checkboxes).every((cb) => cb.checked);
  Object.values(checkboxes).forEach((cb) => {
    cb.checked = !allChecked;
  });
  updateSelectAllButton();
}

function updateSelectAllButton() {
  const allChecked = Object.values(checkboxes).every((cb) => cb.checked);
  selectAllBtn.textContent = allChecked ? "Deselect All" : "Select All";
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  chrome.storage.sync.set({ theme: isDark ? "dark" : "light" });
}

function toggleView() {
  const isCompact = optionsContainer.classList.toggle("compact");
  buttonsContainer.classList.toggle("compact");
  viewToggle.textContent = isCompact ? "📋" : "📊";
  chrome.storage.sync.set({ view: isCompact ? "compact" : "normal" });
}

clearBtn.addEventListener("click", clearData);
selectAllBtn.addEventListener("click", toggleAllCheckboxes);
themeToggle.addEventListener("click", toggleTheme);
viewToggle.addEventListener("click", toggleView);

Object.values(checkboxes).forEach((cb) => {
  cb.addEventListener("change", updateSelectAllButton);
});

chrome.storage.sync.get(
  ["timeRange", "selectedOptions", "theme", "view"],
  function (result) {
    if (result.timeRange) {
      timeRangeSelect.value = result.timeRange;
    }

    if (result.selectedOptions) {
      Object.keys(result.selectedOptions).forEach((key) => {
        if (checkboxes[key]) {
          checkboxes[key].checked = result.selectedOptions[key];
        }
      });
    }

    if (result.theme === "dark") {
      document.body.classList.add("dark");
      themeToggle.textContent = "☀️";
    }

    if (result.view === "compact") {
      optionsContainer.classList.add("compact");
      buttonsContainer.classList.add("compact");
      viewToggle.textContent = "📋";
    }

    updateSelectAllButton();
  }
);

timeRangeSelect.addEventListener("change", function () {
  chrome.storage.sync.set({ timeRange: timeRangeSelect.value });
});

Object.keys(checkboxes).forEach((key) => {
  checkboxes[key].addEventListener("change", function () {
    const selectedOptions = {};
    Object.keys(checkboxes).forEach((k) => {
      selectedOptions[k] = checkboxes[k].checked;
    });
    chrome.storage.sync.set({ selectedOptions });
  });
});
