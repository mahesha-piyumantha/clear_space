const clearBtn = document.getElementById("clearBtn");
const selectAllBtn = document.getElementById("selectAllBtn");
const timeRangeSelect = document.getElementById("timeRange");
const statusDiv = document.getElementById("status");
const themeToggle = document.getElementById("themeToggle");
const progressBar = document.getElementById("progressBar");

const dataItems = document.querySelectorAll('.data-item');

const checkboxMapping = {
  history: 'history',
  cookies: 'cookies',
  cache: 'cache',
  downloads: 'downloads',
  formData: 'formData',
  passwords: 'passwords',
  localStorage: 'localStorage'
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

function getSelectedItems() {
  const selected = [];
  dataItems.forEach(item => {
    if (item.classList.contains('selected')) {
      selected.push({
        type: item.dataset.type,
        label: item.querySelector('.data-label').textContent
      });
    }
  });
  return selected;
}

function clearData() {
  const timeRange = timeRangeSelect.value;
  const since = getTimeSince(timeRange);

  const selectedItems = getSelectedItems();
  const dataToRemove = {};

  selectedItems.forEach(item => {
    const type = item.type;
    if (type === 'history') dataToRemove.history = true;
    else if (type === 'cookies') dataToRemove.cookies = true;
    else if (type === 'cache') {
      dataToRemove.cache = true;
      dataToRemove.cacheStorage = true;
    }
    else if (type === 'downloads') dataToRemove.downloads = true;
    else if (type === 'formData') dataToRemove.formData = true;
    else if (type === 'passwords') dataToRemove.passwords = true;
    else if (type === 'localStorage') dataToRemove.localStorage = true;
  });

  if (Object.keys(dataToRemove).length === 0) {
    showStatus("⚠️ Please select at least one option", "error");
    return;
  }

  const selectedCount = selectedItems.length;
  const selectedLabels = selectedItems.map(item => item.label);

  clearBtn.disabled = true;
  clearBtn.classList.add("clearing");
  clearBtn.textContent = "Clearing...";

  showStatus(
    "🔄 Clearing data...",
    "clearing",
    `Removing: ${selectedLabels.join(", ")}`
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
  const allSelected = Array.from(dataItems).every(item => item.classList.contains('selected'));
  
  dataItems.forEach(item => {
    if (allSelected) {
      item.classList.remove('selected');
    } else {
      item.classList.add('selected');
    }
  });
  
  updateSelectAllButton();
  saveSelectedOptions();
}

function updateSelectAllButton() {
  const allSelected = Array.from(dataItems).every(item => item.classList.contains('selected'));
  selectAllBtn.textContent = allSelected ? "Deselect All" : "Select All";
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  chrome.storage.sync.set({ theme: isDark ? "dark" : "light" });
}

function saveSelectedOptions() {
  const selectedOptions = {};
  dataItems.forEach(item => {
    selectedOptions[item.dataset.type] = item.classList.contains('selected');
  });
  chrome.storage.sync.set({ selectedOptions });
}

dataItems.forEach(item => {
  item.addEventListener('click', () => {
    item.classList.toggle('selected');
    updateSelectAllButton();
    saveSelectedOptions();
  });
});

clearBtn.addEventListener("click", clearData);
selectAllBtn.addEventListener("click", toggleAllCheckboxes);
themeToggle.addEventListener("click", toggleTheme);

chrome.storage.sync.get(
  ["timeRange", "selectedOptions", "theme"],
  function (result) {
    if (result.timeRange) {
      timeRangeSelect.value = result.timeRange;
    }

    if (result.selectedOptions) {
      dataItems.forEach(item => {
        const type = item.dataset.type;
        if (result.selectedOptions[type] !== undefined) {
          if (result.selectedOptions[type]) {
            item.classList.add('selected');
          } else {
            item.classList.remove('selected');
          }
        }
      });
    }

    if (result.theme === "dark") {
      document.body.classList.add("dark");
      themeToggle.textContent = "☀️";
    }

    updateSelectAllButton();
  }
);

timeRangeSelect.addEventListener("change", function () {
  chrome.storage.sync.set({ timeRange: timeRangeSelect.value });
});

updateSelectAllButton();