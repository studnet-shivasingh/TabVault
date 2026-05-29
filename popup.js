const saveCurrentTabBtn = document.getElementById("saveCurrentTab");
const saveAllTabsBtn = document.getElementById("saveAllTabs");
const savedTabsContainer = document.getElementById("savedTabsContainer");

saveCurrentTabBtn.addEventListener("click", async () => {
  const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });

  const tabData = {
    title: currentTab.title,
    url: currentTab.url,
    timestamp: new Date().toLocaleString()
  };

  const { savedTabs = [] } = await chrome.storage.local.get("savedTabs");
  savedTabs.unshift(tabData);

  await chrome.storage.local.set({ savedTabs });
  await chrome.tabs.remove(currentTab.id);

  renderSavedTabs(savedTabs);
});

saveAllTabsBtn.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ currentWindow: true });

  const { savedTabs = [] } = await chrome.storage.local.get("savedTabs");

  const newEntries = tabs.map(tab => ({
    title: tab.title,
    url: tab.url,
    timestamp: new Date().toLocaleString()
  }));

  savedTabs.unshift(...newEntries);
  await chrome.storage.local.set({ savedTabs });

  const idsToRemove = tabs.filter(tab => !tab.pinned).map(tab => tab.id);
  if (idsToRemove.length) await chrome.tabs.remove(idsToRemove);

  renderSavedTabs(savedTabs);
});


function renderOpenAllBar(savedTabs) {
  const existing = document.getElementById("openAllBar");
  if (existing) existing.remove();

  if (!savedTabs.length) return;

  const bar = document.createElement("div");
  bar.id = "openAllBar";
  bar.style.cssText = `
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    margin-bottom: 8px;
    background: #1e1e2e;
    border-radius: 8px;
    border: 1px solid #313244;
  `;

  const countLabel = document.createElement("span");
  countLabel.style.cssText = "font-size: 12px; color: #a6adc8;";
  countLabel.textContent = `${savedTabs.length} tab${savedTabs.length !== 1 ? "s" : ""} saved`;

  const openAllBtn = document.createElement("button");
  openAllBtn.textContent = "Open All";
  openAllBtn.style.cssText = `
    font-size: 12px;
    padding: 5px 14px;
    background: #89b4fa;
    color: #1e1e2e;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 600;
  `;

  openAllBtn.addEventListener("click", () => {
    savedTabs.forEach(tab => chrome.tabs.create({ url: tab.url }));
  });

  bar.appendChild(countLabel);
  bar.appendChild(openAllBtn);
  savedTabsContainer.before(bar);
}

function renderSavedTabs(savedTabs) {
  savedTabsContainer.innerHTML = "";
  renderOpenAllBar(savedTabs);

  if (!savedTabs.length) {
    savedTabsContainer.innerHTML = `<p class="empty-msg">No saved tabs yet.</p>`;
    return;
  }

  savedTabs.forEach((tab, index) => {
    const card = document.createElement("div");
    card.className = "tab-card";

    const titleDiv = document.createElement("div");
    titleDiv.className = "tab-title";
    titleDiv.textContent = tab.title;

    const urlDiv = document.createElement("div");
    urlDiv.className = "tab-url";
    urlDiv.textContent = tab.url;

    const timestampDiv = document.createElement("div");
    timestampDiv.className = "timestamp";
    timestampDiv.textContent = "Saved: " + tab.timestamp;

    const openBtn = document.createElement("button");
    openBtn.className = "open-btn";
    openBtn.textContent = "Open";
    openBtn.addEventListener("click", () => chrome.tabs.create({ url: tab.url }));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      savedTabs.splice(index, 1);
      await chrome.storage.local.set({ savedTabs });
      renderSavedTabs(savedTabs);
    });

    const buttonContainer = document.createElement("div");
    buttonContainer.className = "card-buttons";
    buttonContainer.appendChild(openBtn);
    buttonContainer.appendChild(deleteBtn);

    card.append(titleDiv, urlDiv, buttonContainer, timestampDiv);
    savedTabsContainer.appendChild(card);
  });
}


chrome.storage.local.get("savedTabs", ({ savedTabs = [] }) => {
  renderSavedTabs(savedTabs);
});