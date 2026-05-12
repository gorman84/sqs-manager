import { useState, useMemo, useCallback } from "react";
import { sqsRequest, parseXml, xmlAll, xmlOne } from "./aws-sig-v4.js";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&family=Syne:wght@400;500;600;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0a0c10;
    --surface: #10141c;
    --surface2: #161b26;
    --border: #1e2736;
    --border2: #263044;
    --accent: #00d4aa;
    --accent2: #0090ff;
    --warn: #f59e0b;
    --danger: #ef4444;
    --success: #22c55e;
    --text: #e2e8f0;
    --text2: #94a3b8;
    --text3: #475569;
    --mono: 'JetBrains Mono', monospace;
    --sans: 'Syne', sans-serif;
  }

  body { background: var(--bg); color: var(--text); font-family: var(--sans); }

  .app {
    min-height: 100vh;
    background: var(--bg);
    background-image:
      radial-gradient(ellipse 80% 50% at 50% -20%, rgba(0,212,170,0.07) 0%, transparent 60%),
      radial-gradient(ellipse 40% 30% at 80% 80%, rgba(0,144,255,0.05) 0%, transparent 50%);
  }

  .header {
    display: flex; align-items: center; gap: 16px;
    padding: 20px 32px;
    border-bottom: 1px solid var(--border);
    background: rgba(16,20,28,0.8);
    backdrop-filter: blur(12px);
    position: sticky; top: 0; z-index: 100;
  }
  .header-logo {
    width: 36px; height: 36px;
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px;
  }
  .header-title { font-family: var(--sans); font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
  .header-title span { color: var(--accent); }
  .header-region {
    margin-left: auto;
    font-family: var(--mono); font-size: 11px; color: var(--text3);
    background: var(--surface2); border: 1px solid var(--border);
    padding: 4px 10px; border-radius: 20px;
  }
  .header-status {
    width: 8px; height: 8px; border-radius: 50%;
    background: var(--success); box-shadow: 0 0 8px var(--success);
    animation: pulse 2s infinite;
  }
  .header-status.off { background: var(--text3); box-shadow: none; animation: none; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

  .config-panel { margin: 24px 32px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
  .config-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--border); cursor: pointer; user-select: none; }
  .config-header:hover { background: var(--surface2); }
  .config-title { font-size: 13px; font-weight: 600; color: var(--text2); text-transform: uppercase; letter-spacing: 0.08em; }
  .config-body { padding: 20px; display: grid; grid-template-columns: 1fr 1fr 1fr 1fr auto; gap: 12px; align-items: end; }
  .field label { display: block; font-size: 11px; font-weight: 600; color: var(--text3); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; font-family: var(--mono); }
  .field input { width: 100%; background: var(--surface2); border: 1px solid var(--border2); border-radius: 8px; padding: 10px 14px; font-family: var(--mono); font-size: 13px; color: var(--text); outline: none; transition: border-color 0.15s; }
  .field input:focus { border-color: var(--accent); }
  .field input::placeholder { color: var(--text3); }

  .btn { padding: 10px 20px; border-radius: 8px; font-family: var(--sans); font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all 0.15s; }
  .btn-primary { background: var(--accent); color: #000; }
  .btn-primary:hover { background: #00f2c3; transform: translateY(-1px); }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
  .btn-secondary { background: transparent; color: var(--text2); border: 1px solid var(--border2); }
  .btn-secondary:hover { border-color: var(--accent); color: var(--accent); }
  .btn-danger { background: rgba(239,68,68,0.1); color: var(--danger); border: 1px solid rgba(239,68,68,0.3); }
  .btn-danger:hover { background: rgba(239,68,68,0.2); }
  .btn-warn { background: rgba(245,158,11,0.1); color: var(--warn); border: 1px solid rgba(245,158,11,0.3); }
  .btn-warn:hover { background: rgba(245,158,11,0.2); }
  .btn-sm { padding: 6px 12px; font-size: 12px; }
  .btn-icon { padding: 8px; border-radius: 6px; display: flex; align-items: center; justify-content: center; }

  .toolbar { display: flex; align-items: center; gap: 12px; margin: 0 32px 20px; flex-wrap: wrap; }
  .search-wrap { flex: 1; min-width: 240px; position: relative; }
  .search-wrap svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text3); }
  .search-input { width: 100%; background: var(--surface); border: 1px solid var(--border2); border-radius: 8px; padding: 10px 14px 10px 38px; font-family: var(--mono); font-size: 13px; color: var(--text); outline: none; transition: border-color 0.15s; }
  .search-input:focus { border-color: var(--accent); }
  .search-input::placeholder { color: var(--text3); }
  .search-count { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); font-family: var(--mono); font-size: 11px; color: var(--text3); }

  .sort-group { display: flex; gap: 4px; }
  .sort-btn { padding: 8px 14px; border-radius: 6px; font-family: var(--mono); font-size: 12px; cursor: pointer; border: 1px solid var(--border2); background: transparent; color: var(--text2); transition: all 0.12s; }
  .sort-btn.active { background: rgba(0,212,170,0.1); border-color: var(--accent); color: var(--accent); }

  .filter-group { display: flex; gap: 4px; }
  .filter-chip { padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid var(--border2); background: transparent; color: var(--text2); transition: all 0.12s; font-family: var(--sans); }
  .filter-chip.active { background: rgba(0,144,255,0.15); border-color: var(--accent2); color: var(--accent2); }

  .stats-bar { display: flex; gap: 1px; margin: 0 32px 20px; background: var(--border); border-radius: 10px; overflow: hidden; }
  .stat { flex: 1; padding: 12px 16px; background: var(--surface); display: flex; flex-direction: column; gap: 2px; }
  .stat-val { font-family: var(--mono); font-size: 20px; font-weight: 700; }
  .stat-label { font-size: 11px; color: var(--text3); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }

  .queue-list { margin: 0 32px; display: flex; flex-direction: column; gap: 4px; }
  .queue-row {
    background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 14px 18px;
    display: grid; grid-template-columns: 1fr auto auto auto; align-items: center; gap: 16px;
    transition: all 0.15s; position: relative; overflow: hidden;
  }
  .queue-row::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--border2); transition: background 0.15s; }
  .queue-row:hover { background: var(--surface2); }
  .queue-row:hover::before { background: var(--accent); }
  .queue-row.has-messages::before { background: var(--accent2); }
  .queue-row.is-dlq::before { background: var(--warn); }
  .queue-row.has-messages.is-dlq::before { background: var(--danger); }

  .queue-name-wrap { min-width: 0; }
  .queue-name { font-family: var(--mono); font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .queue-name mark { background: rgba(0,212,170,0.25); color: var(--accent); border-radius: 2px; padding: 0 1px; }
  .queue-url { font-family: var(--mono); font-size: 10px; color: var(--text3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .queue-tags { display: flex; gap: 6px; }
  .tag { padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-family: var(--mono); }
  .tag-dlq { background: rgba(245,158,11,0.15); color: var(--warn); border: 1px solid rgba(245,158,11,0.3); }
  .tag-msgs { background: rgba(0,144,255,0.15); color: var(--accent2); border: 1px solid rgba(0,144,255,0.3); }
  .tag-empty { background: var(--surface2); color: var(--text3); border: 1px solid var(--border); }

  .queue-msgs { text-align: right; min-width: 70px; }
  .msgs-count { font-family: var(--mono); font-size: 16px; font-weight: 700; }
  .msgs-count.has { color: var(--accent2); }
  .msgs-count.empty { color: var(--text3); }
  .msgs-label { font-size: 10px; color: var(--text3); }
  .queue-actions { display: flex; gap: 6px; }

  .empty { text-align: center; padding: 80px 32px; color: var(--text3); }
  .empty-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.3; }
  .empty-title { font-size: 16px; font-weight: 600; color: var(--text2); margin-bottom: 8px; }
  .empty-sub { font-size: 13px; }

  .spinner { width: 20px; height: 20px; border: 2px solid var(--border2); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; vertical-align: middle; }
  @keyframes spin { to { transform: rotate(360deg); } }

  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 200; padding: 32px; }
  .modal { background: var(--surface); border: 1px solid var(--border2); border-radius: 14px; width: 100%; max-width: 600px; max-height: 80vh; display: flex; flex-direction: column; animation: slideUp 0.2s ease; }
  @keyframes slideUp { from { opacity:0; transform: translateY(16px); } to { opacity:1; transform: translateY(0); } }
  .modal-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); }
  .modal-title { font-size: 15px; font-weight: 700; }
  .modal-body { padding: 24px; overflow-y: auto; flex: 1; }
  .modal-footer { padding: 16px 24px; border-top: 1px solid var(--border); display: flex; gap: 10px; justify-content: flex-end; align-items: center; }

  .msg-card { background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 14px; margin-bottom: 10px; }
  .msg-id { font-family: var(--mono); font-size: 10px; color: var(--text3); margin-bottom: 8px; }
  .msg-body { font-family: var(--mono); font-size: 12px; color: var(--text); white-space: pre-wrap; word-break: break-all; }

  .info-row { display: flex; gap: 8px; align-items: baseline; margin-bottom: 10px; }
  .info-label { color: var(--text3); font-family: var(--mono); font-size: 11px; min-width: 110px; }
  .info-val { font-family: var(--mono); font-size: 12px; color: var(--text2); }

  .progress-bar { height: 3px; background: var(--border); border-radius: 2px; margin-top: 12px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--accent); transition: width 0.3s; }

  .toast-stack { position: fixed; bottom: 24px; right: 24px; z-index: 300; display: flex; flex-direction: column; gap: 8px; }
  .toast { background: var(--surface2); border: 1px solid var(--border2); border-radius: 8px; padding: 12px 18px; font-size: 13px; color: var(--text); display: flex; align-items: center; gap: 10px; animation: slideLeft 0.25s ease; max-width: 340px; box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
  .toast.success .t-icon { color: var(--success); }
  .toast.error .t-icon { color: var(--danger); }
  .toast.info .t-icon { color: var(--accent2); }
  @keyframes slideLeft { from { opacity:0; transform: translateX(20px); } to { opacity:1; transform: translateX(0); } }
`;

function queueName(url) { return url?.split("/").pop() ?? url; }
function isDLQ(name) { return /dlq|dead.?letter|dead_letter/i.test(name); }
function highlight(text, query) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return <>{text.slice(0, idx)}<mark>{text.slice(idx, idx + query.length)}</mark>{text.slice(idx + query.length)}</>;
}

let _tid = 0;
function useToasts() {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((msg, type = "info") => {
    const id = ++_tid;
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return { toasts, add };
}

// SQS API helpers — pure fetch, no SDK
async function listAllQueues(creds) {
  let urls = [], nextToken = null;
  do {
    const params = nextToken ? { NextToken: nextToken } : {};
    const xml = await sqsRequest({ ...creds, action: "ListQueues", params });
    const doc = parseXml(xml);
    urls = [...urls, ...xmlAll(doc, "QueueUrl")];
    nextToken = xmlOne(doc, "NextToken");
  } while (nextToken);
  return urls;
}

async function getQueueAttributes(creds, queueUrl) {
  const params = {
    "AttributeName.1": "ApproximateNumberOfMessages",
    "AttributeName.2": "ApproximateNumberOfMessagesNotVisible",
    "AttributeName.3": "RedrivePolicy",
  };
  const xml = await sqsRequest({ ...creds, action: "GetQueueAttributes", params, queueUrl });
  const doc = parseXml(xml);
  const result = {};
  for (const entry of doc.getElementsByTagName("Attribute")) {
    const name = entry.getElementsByTagName("Name")[0]?.textContent;
    const value = entry.getElementsByTagName("Value")[0]?.textContent;
    if (name) result[name] = value;
  }
  return result;
}

async function receiveMessages(creds, queueUrl, visibilityTimeout = 0) {
  const params = { MaxNumberOfMessages: "10", WaitTimeSeconds: "0", VisibilityTimeout: String(visibilityTimeout), "AttributeName.1": "All" };
  const xml = await sqsRequest({ ...creds, action: "ReceiveMessage", params, queueUrl });
  const doc = parseXml(xml);
  return Array.from(doc.getElementsByTagName("Message")).map((m) => ({
    MessageId: m.getElementsByTagName("MessageId")[0]?.textContent,
    ReceiptHandle: m.getElementsByTagName("ReceiptHandle")[0]?.textContent,
    Body: m.getElementsByTagName("Body")[0]?.textContent,
  }));
}

async function sendMessage(creds, queueUrl, body) {
  await sqsRequest({ ...creds, action: "SendMessage", params: { MessageBody: body }, queueUrl });
}

async function deleteMessage(creds, queueUrl, receiptHandle) {
  await sqsRequest({ ...creds, action: "DeleteMessage", params: { ReceiptHandle: receiptHandle }, queueUrl });
}

async function purgeQueueApi(creds, queueUrl) {
  await sqsRequest({ ...creds, action: "PurgeQueue", params: {}, queueUrl });
}

export default function App() {
  const [config, setConfig] = useState({ region: "us-east-1", accessKeyId: "", secretAccessKey: "", sessionToken: "" });
  const [configOpen, setConfigOpen] = useState(true);
  const [queues, setQueues] = useState([]);
  const [attrs, setAttrs] = useState({});
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [filterMode, setFilterMode] = useState("all");
  const [modal, setModal] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [replayProgress, setReplayProgress] = useState(null);
  const { toasts, add: addToast } = useToasts();

  const ready = !!(config.region && config.accessKeyId && config.secretAccessKey);

  async function handleLoadQueues() {
    setLoading(true);
    try {
      const urls = await listAllQueues(config);
      setQueues(urls);
      addToast(`Loaded ${urls.length} queue${urls.length !== 1 ? "s" : ""}`, "success");
      const batch = urls.slice(0, 50);
      const results = await Promise.allSettled(batch.map((url) => getQueueAttributes(config, url)));
      const map = {};
      results.forEach((r, i) => { map[batch[i]] = r.status === "fulfilled" ? r.value : {}; });
      setAttrs(map);
      if (urls.length > 50) addToast("Attributes shown for first 50 queues", "info");
    } catch (e) {
      addToast(`Error: ${e.message}`, "error");
    } finally {
      setLoading(false);
    }
  }

  async function handlePeek(queueUrl) {
    setModal({ type: "peek", url: queueUrl });
    setModalData(null);
    setModalLoading(true);
    try {
      const msgs = await receiveMessages(config, queueUrl, 0);
      setModalData(msgs);
    } catch (e) {
      addToast(`Error: ${e.message}`, "error");
      setModal(null);
    } finally {
      setModalLoading(false);
    }
  }

  async function handleReplay(dlqUrl) {
    const dlqName = queueName(dlqUrl);
    const sourceName = dlqName.replace(/-?dlq$/i, "").replace(/-?dead-?letter$/i, "");
    const sourceUrl = queues.find((u) => queueName(u) === sourceName);
    if (!sourceUrl) { addToast("Could not auto-detect source queue", "error"); return; }
    setModalLoading(true);
    setReplayProgress({ done: 0, total: 0 });
    let done = 0, total = 0;
    try {
      while (true) {
        const msgs = await receiveMessages(config, dlqUrl, 30);
        if (!msgs.length) break;
        total += msgs.length;
        setReplayProgress({ done, total });
        for (const msg of msgs) {
          await sendMessage(config, sourceUrl, msg.Body);
          await deleteMessage(config, dlqUrl, msg.ReceiptHandle);
          done++;
          setReplayProgress({ done, total });
        }
      }
      addToast(`Replayed ${done} message${done !== 1 ? "s" : ""} → ${queueName(sourceUrl)}`, "success");
    } catch (e) {
      addToast(`Replay error: ${e.message}`, "error");
    } finally {
      setModalLoading(false);
      setReplayProgress(null);
      setModal(null);
      handleLoadQueues();
    }
  }

  async function handlePurge(queueUrl) {
    setModalLoading(true);
    try {
      await purgeQueueApi(config, queueUrl);
      addToast(`Purged ${queueName(queueUrl)}`, "success");
      setModal(null);
      setTimeout(handleLoadQueues, 2000);
    } catch (e) {
      addToast(`Error: ${e.message}`, "error");
    } finally {
      setModalLoading(false);
    }
  }

  const filtered = useMemo(() => {
    let list = queues.filter((url) => {
      const name = queueName(url).toLowerCase();
      if (search && !name.includes(search.toLowerCase())) return false;
      if (filterMode === "has-messages") return parseInt(attrs[url]?.ApproximateNumberOfMessages ?? 0) > 0;
      if (filterMode === "dlq") return isDLQ(queueName(url));
      return true;
    });
    list.sort((a, b) => {
      const na = queueName(a).toLowerCase(), nb = queueName(b).toLowerCase();
      return sortDir === "asc" ? na.localeCompare(nb) : nb.localeCompare(na);
    });
    return list;
  }, [queues, search, sortDir, filterMode, attrs]);

  const stats = useMemo(() => ({
    total: queues.length,
    withMsgs: queues.filter((u) => parseInt(attrs[u]?.ApproximateNumberOfMessages ?? 0) > 0).length,
    dlqs: queues.filter((u) => isDLQ(queueName(u))).length,
    totalMsgs: queues.reduce((s, u) => s + parseInt(attrs[u]?.ApproximateNumberOfMessages ?? 0), 0),
  }), [queues, attrs]);

  return (
    <>
      <style>{STYLES}</style>
      <div className="app">
        <header className="header">
          <div className="header-logo">⚡</div>
          <span className="header-title">SQS <span>Manager</span></span>
          <div className={`header-status ${ready ? "" : "off"}`} />
          {config.region && <span className="header-region">{config.region}</span>}
        </header>

        <div className="config-panel">
          <div className="config-header" onClick={() => setConfigOpen((o) => !o)}>
            <span className="config-title">AWS Credentials</span>
            <span style={{ color: "var(--text3)", fontSize: 12 }}>{configOpen ? "▲" : "▼"}</span>
          </div>
          {configOpen && (
            <div className="config-body">
              <div className="field"><label>Region</label><input value={config.region} onChange={(e) => setConfig((c) => ({ ...c, region: e.target.value }))} placeholder="us-east-1" /></div>
              <div className="field"><label>Access Key ID</label><input value={config.accessKeyId} onChange={(e) => setConfig((c) => ({ ...c, accessKeyId: e.target.value }))} placeholder="AKIA…" /></div>
              <div className="field"><label>Secret Access Key</label><input type="password" value={config.secretAccessKey} onChange={(e) => setConfig((c) => ({ ...c, secretAccessKey: e.target.value }))} placeholder="••••••••" /></div>
              <div className="field"><label>Session Token <span style={{ color: "var(--text3)" }}>(optional)</span></label><input value={config.sessionToken} onChange={(e) => setConfig((c) => ({ ...c, sessionToken: e.target.value }))} placeholder="Temporary credentials" /></div>
              <button className="btn btn-primary" onClick={handleLoadQueues} disabled={!ready || loading} style={{ whiteSpace: "nowrap" }}>
                {loading ? <span className="spinner" /> : "Load Queues"}
              </button>
            </div>
          )}
        </div>

        {queues.length > 0 && (
          <div className="stats-bar">
            <div className="stat"><div className="stat-val" style={{ color: "var(--accent)" }}>{stats.total}</div><div className="stat-label">Total Queues</div></div>
            <div className="stat"><div className="stat-val" style={{ color: "var(--warn)" }}>{stats.withMsgs}</div><div className="stat-label">With Messages</div></div>
            <div className="stat"><div className="stat-val" style={{ color: "var(--danger)" }}>{stats.dlqs}</div><div className="stat-label">Dead Letter</div></div>
            <div className="stat"><div className="stat-val">{stats.totalMsgs.toLocaleString()}</div><div className="stat-label">Total Messages</div></div>
            <div className="stat"><div className="stat-val" style={{ color: "var(--text2)" }}>{filtered.length}</div><div className="stat-label">Showing</div></div>
          </div>
        )}

        {queues.length > 0 && (
          <div className="toolbar">
            <div className="search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              <input className="search-input" placeholder="Search queues… (partial match)" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <span className="search-count">{filtered.length}</span>}
            </div>
            <div className="sort-group">
              <button className={`sort-btn ${sortDir === "asc" ? "active" : ""}`} onClick={() => setSortDir("asc")}>↑ A–Z</button>
              <button className={`sort-btn ${sortDir === "desc" ? "active" : ""}`} onClick={() => setSortDir("desc")}>↓ Z–A</button>
            </div>
            <div className="filter-group">
              {["all", "has-messages", "dlq"].map((f) => (
                <button key={f} className={`filter-chip ${filterMode === f ? "active" : ""}`} onClick={() => setFilterMode(f)}>
                  {f === "all" ? "All" : f === "has-messages" ? "Has Messages" : "DLQ Only"}
                </button>
              ))}
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleLoadQueues} disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : "↻ Refresh"}
            </button>
          </div>
        )}

        <div className="queue-list">
          {queues.length === 0 && !loading && (
            <div className="empty">
              <div className="empty-icon">📭</div>
              <div className="empty-title">No queues loaded</div>
              <div className="empty-sub">Enter your AWS credentials above and click Load Queues</div>
            </div>
          )}
          {filtered.map((url) => {
            const name = queueName(url);
            const a = attrs[url] ?? {};
            const msgCount = parseInt(a.ApproximateNumberOfMessages ?? 0);
            const invisible = parseInt(a.ApproximateNumberOfMessagesNotVisible ?? 0);
            const hasMsgs = msgCount > 0;
            const dlq = isDLQ(name);
            return (
              <div key={url} className={`queue-row ${hasMsgs ? "has-messages" : ""} ${dlq ? "is-dlq" : ""}`}>
                <div className="queue-name-wrap">
                  <div className="queue-name">{highlight(name, search)}</div>
                  <div className="queue-url">{url}</div>
                </div>
                <div className="queue-tags">
                  {dlq && <span className="tag tag-dlq">DLQ</span>}
                  {hasMsgs && <span className="tag tag-msgs">{msgCount} msg{msgCount !== 1 ? "s" : ""}</span>}
                  {!hasMsgs && !dlq && <span className="tag tag-empty">empty</span>}
                </div>
                <div className="queue-msgs">
                  <div className={`msgs-count ${hasMsgs ? "has" : "empty"}`}>{msgCount}</div>
                  <div className="msgs-label">{invisible > 0 ? `+${invisible} hidden` : "messages"}</div>
                </div>
                <div className="queue-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => handlePeek(url)}>Peek</button>
                  {dlq && hasMsgs && <button className="btn btn-warn btn-sm" onClick={() => setModal({ type: "replay", url })}>Replay</button>}
                  {hasMsgs && <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: "purge", url })}>Purge</button>}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && queues.length > 0 && (
            <div className="empty">
              <div className="empty-icon">🔍</div>
              <div className="empty-title">No queues match</div>
              <div className="empty-sub">Try a different search term or filter</div>
            </div>
          )}
        </div>

        <div style={{ height: 48 }} />

        {modal && (
          <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && !modalLoading && setModal(null)}>
            <div className="modal">
              {modal.type === "peek" && (
                <>
                  <div className="modal-header">
                    <div>
                      <div className="modal-title">Peek Messages</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--mono)", marginTop: 4 }}>{queueName(modal.url)}</div>
                    </div>
                    <button className="btn btn-secondary btn-icon" onClick={() => setModal(null)}>✕</button>
                  </div>
                  <div className="modal-body">
                    {modalLoading && <div style={{ textAlign: "center", padding: 40 }}><span className="spinner" /></div>}
                    {!modalLoading && modalData?.length === 0 && <div className="empty"><div className="empty-title">No messages received</div><div className="empty-sub">Queue may be empty or messages are in-flight</div></div>}
                    {!modalLoading && modalData?.map((msg) => (
                      <div key={msg.MessageId} className="msg-card">
                        <div className="msg-id">ID: {msg.MessageId}</div>
                        <div className="msg-body">{msg.Body}</div>
                      </div>
                    ))}
                  </div>
                  <div className="modal-footer">
                    <span style={{ fontSize: 11, color: "var(--text3)", marginRight: "auto" }}>VisibilityTimeout: 0 — messages stay in queue</span>
                    <button className="btn btn-secondary" onClick={() => setModal(null)}>Close</button>
                    <button className="btn btn-primary" onClick={() => handlePeek(modal.url)}>Refresh</button>
                  </div>
                </>
              )}

              {modal.type === "replay" && (() => {
                const dlqName = queueName(modal.url);
                const sourceName = dlqName.replace(/-?dlq$/i, "").replace(/-?dead-?letter$/i, "");
                const sourceUrl = queues.find((u) => queueName(u) === sourceName);
                return (
                  <>
                    <div className="modal-header">
                      <div>
                        <div className="modal-title">Replay Dead Letter Queue</div>
                        <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--mono)", marginTop: 4 }}>{dlqName}</div>
                      </div>
                      <button className="btn btn-secondary btn-icon" onClick={() => !modalLoading && setModal(null)}>✕</button>
                    </div>
                    <div className="modal-body">
                      <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.7, marginBottom: 16 }}>Moves all messages from this DLQ back to the source queue. Each message is deleted from the DLQ after being sent.</p>
                      <div className="info-row"><span className="info-label">DLQ</span><span className="info-val">{dlqName}</span></div>
                      <div className="info-row"><span className="info-label">Source Queue</span><span className="info-val" style={{ color: sourceUrl ? "var(--success)" : "var(--danger)" }}>{sourceUrl ? queueName(sourceUrl) : "Not found — cannot replay"}</span></div>
                      <div className="info-row"><span className="info-label">Messages</span><span className="info-val">{attrs[modal.url]?.ApproximateNumberOfMessages ?? "?"}</span></div>
                      {replayProgress && (
                        <>
                          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 16, fontFamily: "var(--mono)" }}>Replaying… {replayProgress.done} / {replayProgress.total || "?"}</div>
                          <div className="progress-bar"><div className="progress-fill" style={{ width: replayProgress.total ? `${(replayProgress.done / replayProgress.total) * 100}%` : "5%" }} /></div>
                        </>
                      )}
                    </div>
                    <div className="modal-footer">
                      <button className="btn btn-secondary" onClick={() => setModal(null)} disabled={modalLoading}>Cancel</button>
                      <button className="btn btn-warn" onClick={() => handleReplay(modal.url)} disabled={modalLoading || !sourceUrl}>
                        {modalLoading ? <><span className="spinner" style={{ width: 14, height: 14, marginRight: 8 }} />Replaying…</> : "⚡ Start Replay"}
                      </button>
                    </div>
                  </>
                );
              })()}

              {modal.type === "purge" && (
                <>
                  <div className="modal-header">
                    <div>
                      <div className="modal-title" style={{ color: "var(--danger)" }}>⚠ Purge Queue</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--mono)", marginTop: 4 }}>{queueName(modal.url)}</div>
                    </div>
                    <button className="btn btn-secondary btn-icon" onClick={() => setModal(null)}>✕</button>
                  </div>
                  <div className="modal-body">
                    <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.7 }}>
                      This will permanently delete <strong style={{ color: "var(--danger)" }}>all messages</strong> from{" "}
                      <code style={{ fontFamily: "var(--mono)", color: "var(--accent)" }}>{queueName(modal.url)}</code>. This cannot be undone.
                    </p>
                    <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, fontSize: 12, color: "var(--danger)" }}>
                      AWS may take up to 60 seconds to fully delete all messages.
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                    <button className="btn btn-danger" onClick={() => handlePurge(modal.url)} disabled={modalLoading}>
                      {modalLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : "Purge All Messages"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="toast-stack">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type}`}>
              <span className="t-icon">{t.type === "success" ? "✓" : t.type === "error" ? "✗" : "ℹ"}</span>
              {t.msg}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
