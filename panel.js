const entriesEl = document.getElementById("entries");
const countEl = document.getElementById("count");
const clearBtn = document.getElementById("clear");

const RPC_METHODS_WITH_CALLDATA = [
  "eth_call",
  "eth_sendTransaction",
  "eth_estimateGas",
  "eth_sendRawTransaction",
];

const cache = new Map();
let callCount = 0;

clearBtn.addEventListener("click", () => {
  entriesEl.innerHTML =
    '<div class="empty">Waiting for JSON-RPC calls with calldata...</div>';
  callCount = 0;
  countEl.textContent = "0 calls";
});

async function lookupSelector(selector) {
  if (cache.has(selector)) return cache.get(selector);

  try {
    const resp = await fetch(
      `https://www.4byte.directory/api/v1/signatures/?hex_signature=${selector}&format=json&ordering=created_at`
    );
    const data = await resp.json();
    const results = data.results || [];
    cache.set(selector, results);
    return results;
  } catch {
    return [];
  }
}

function extractCalldata(rpcBody) {
  if (!rpcBody || !rpcBody.method) return null;

  if (!RPC_METHODS_WITH_CALLDATA.includes(rpcBody.method)) return null;

  const params = rpcBody.params;
  if (!Array.isArray(params) || params.length === 0) return null;

  const txObj = params[0];
  if (typeof txObj === "object" && txObj.data) {
    return { method: rpcBody.method, data: txObj.data, to: txObj.to || null };
  }
  if (typeof txObj === "object" && txObj.input) {
    return {
      method: rpcBody.method,
      data: txObj.input,
      to: txObj.to || null,
    };
  }

  if (rpcBody.method === "eth_sendRawTransaction" && typeof txObj === "string") {
    return { method: rpcBody.method, data: txObj, to: null, raw: true };
  }

  return null;
}

function formatCalldata(data, selector) {
  const selectorPart = data.slice(0, 10);
  const paramsPart = data.slice(10);

  if (!paramsPart) {
    return `<span class="selector-highlight">${selectorPart}</span>`;
  }

  const chunks = paramsPart.match(/.{1,64}/g) || [];
  const paramsFormatted = chunks.join("\n");

  return `<span class="selector-highlight">${selectorPart}</span>\n<span class="params-dim">${paramsFormatted}</span>`;
}

async function addEntry(url, calldata) {
  if (callCount === 0) {
    entriesEl.innerHTML = "";
  }
  callCount++;
  countEl.textContent = `${callCount} call${callCount === 1 ? "" : "s"}`;

  const selector = calldata.data.slice(0, 10);
  const entry = document.createElement("div");
  entry.className = "entry";

  entry.innerHTML = `
    <div class="entry-header">
      <span class="method-badge">${calldata.method}</span>
      <span class="signature">Loading...</span>
      <span class="selector">${selector}</span>
    </div>
    <div class="entry-body">
      ${calldata.to ? `<div class="label">to</div><div class="value">${calldata.to}</div>` : ""}
      <div class="label">calldata</div>
      <pre class="calldata">${formatCalldata(calldata.data, selector)}</pre>
      <div class="label url">${url}</div>
    </div>
  `;

  entry.querySelector(".entry-header").addEventListener("click", () => {
    entry.classList.toggle("open");
  });

  entriesEl.prepend(entry);

  const sigEl = entry.querySelector(".signature");
  const results = await lookupSelector(selector);

  if (results.length > 0) {
    sigEl.textContent = results[0].text_signature;
    if (results.length > 1) {
      sigEl.textContent += ` (+${results.length - 1})`;
    }
  } else {
    sigEl.innerHTML = `<span class="no-match">${selector} (unknown)</span>`;
  }
}

chrome.devtools.network.onRequestFinished.addListener((har) => {
  const postData = har.request && har.request.postData;
  if (!postData || !postData.text) return;

  try {
    const parsed = JSON.parse(postData.text);
    const items = Array.isArray(parsed) ? parsed : [parsed];

    for (const rpc of items) {
      const calldata = extractCalldata(rpc);
      if (calldata && !calldata.raw && calldata.data.length >= 10) {
        addEntry(har.request.url, calldata);
      }
    }
  } catch {
    // not JSON
  }
});
