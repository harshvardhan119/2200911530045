import React, { useState, useEffect } from "react";

const Log = (stack, level, packageName, message) => {
  console.log(`[${stack.toUpperCase()}] [${level.toUpperCase()}] [${packageName}] ${message}`);
};

const URLShortener = () => {
  const [activeTab, setActiveTab] = useState("create");
  const [urls, setUrls] = useState([]);
  const [allUrls, setAllUrls] = useState([]);
  const API_BASE = "http://localhost:3001";

  useEffect(() => {
    const initialUrls = Array(5)
      .fill()
      .map((_, index) => ({
        id: index,
        originalUrl: "",
        customShortcode: "",
        validity: 30,
        result: null,
        error: null,
        loading: false,
      }));
    setUrls(initialUrls);
    Log("frontend", "info", "ui", "URL Shortener application initialized");
    fetchAllUrls();
  }, []);

  const fetchAllUrls = async () => {
    try {
      Log("frontend", "info", "api", "Fetching URL statistics from backend");
      const response = await fetch(`${API_BASE}/shorturls`);
      if (response.ok) {
        const data = await response.json();
        setAllUrls(data);
        Log("frontend", "info", "api", `Successfully fetched ${data.length} URLs`);
      } else {
        Log("frontend", "error", "api", "Failed to fetch URL statistics");
      }
    } catch (error) {
      Log("frontend", "error", "api", `Error fetching statistics: ${error.message}`);
    }
  };

  const isValidURL = (string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const updateUrl = (id, field, value) => {
    setUrls((prevUrls) =>
      prevUrls.map((url) => (url.id === id ? { ...url, [field]: value, error: null } : url))
    );
  };

  const shortenUrl = async (id) => {
    const url = urls.find((u) => u.id === id);
    if (!url.originalUrl.trim()) {
      updateUrl(id, "error", "URL is required");
      return;
    }
    if (!isValidURL(url.originalUrl)) {
      updateUrl(id, "error", "Invalid URL format");
      return;
    }

    setUrls((prevUrls) => prevUrls.map((u) => (u.id === id ? { ...u, loading: true } : u)));

    try {
      const requestBody = {
        url: url.originalUrl,
        validity: url.validity || 30,
      };
      if (url.customShortcode.trim()) requestBody.shortcode = url.customShortcode.trim();

      const response = await fetch(`${API_BASE}/shorturls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (response.ok) {
        updateUrl(id, "result", {
          shortLink: data.shortLink,
          expiry: data.expiry,
          originalUrl: url.originalUrl,
        });
        fetchAllUrls();
      } else {
        updateUrl(id, "error", data.error || "Failed to shorten URL");
      }
    } catch (error) {
      updateUrl(id, "error", "Network error occurred");
    } finally {
      setUrls((prevUrls) => prevUrls.map((u) => (u.id === id ? { ...u, loading: false } : u)));
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
    } catch {
      alert("Failed to copy");
    }
  };

  const formatDate = (dateString) => new Date(dateString).toLocaleString();

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", padding: "40px" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1 style={{ fontSize: "32px", fontWeight: "700", color: "#111" }}>URL Shortener</h1>
          <p style={{ color: "#555" }}>Shorten your long URLs and track their performance</p>
        </div>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: "30px" }}>
          <button
            onClick={() => setActiveTab("create")}
            style={{
              padding: "10px 25px",
              border: "1px solid #ccc",
              background: activeTab === "create" ? "#2563eb" : "#fff",
              color: activeTab === "create" ? "#fff" : "#444",
              cursor: "pointer",
            }}
          >
            Create URLs
          </button>
          <button
            onClick={() => {
              setActiveTab("stats");
              fetchAllUrls();
            }}
            style={{
              padding: "10px 25px",
              border: "1px solid #ccc",
              background: activeTab === "stats" ? "#2563eb" : "#fff",
              color: activeTab === "stats" ? "#fff" : "#444",
              cursor: "pointer",
            }}
          >
            Statistics
          </button>
        </div>

        {activeTab === "create" && (
          <div>
            {urls.map((url, index) => (
              <div
                key={url.id}
                style={{
                  background: "#fff",
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  padding: "20px",
                  marginBottom: "20px",
                }}
              >
                <h3 style={{ fontSize: "18px", marginBottom: "15px" }}>URL #{index + 1}</h3>
                <input
                  type="url"
                  placeholder="Enter your URL"
                  value={url.originalUrl}
                  onChange={(e) => updateUrl(url.id, "originalUrl", e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    marginBottom: "10px",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                  }}
                />
                <input
                  type="number"
                  placeholder="Validity (minutes)"
                  value={url.validity}
                  onChange={(e) => updateUrl(url.id, "validity", parseInt(e.target.value) || 30)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    marginBottom: "10px",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                  }}
                />
                <input
                  type="text"
                  placeholder="Custom Shortcode "
                  value={url.customShortcode}
                  onChange={(e) => updateUrl(url.id, "customShortcode", e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    marginBottom: "10px",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                  }}
                />
                <button
                  onClick={() => shortenUrl(url.id)}
                  disabled={url.loading}
                  style={{
                    padding: "10px 20px",
                    background: url.loading ? "#ccc" : "#2563eb",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: url.loading ? "not-allowed" : "pointer",
                  }}
                >
                  {url.loading ? "Shortening..." : "Shorten"}
                </button>

                {url.result && (
                  <div
                    style={{
                      marginTop: "15px",
                      padding: "10px",
                      border: "1px solid #a3e635",
                      background: "#f0fdf4",
                      borderRadius: "6px",
                    }}
                  >
                    <p>
                      Short URL:{" "}
                      <a href={url.result.shortLink} target="_blank" rel="noreferrer">
                        {url.result.shortLink}
                      </a>
                    </p>
                    <p>Expires: {formatDate(url.result.expiry)}</p>
                    <button
                      onClick={() => copyToClipboard(url.result.shortLink)}
                      style={{
                        padding: "6px 12px",
                        marginTop: "8px",
                        background: "#16a34a",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                      }}
                    >
                      Copy
                    </button>
                  </div>
                )}

                {url.error && (
                  <p style={{ marginTop: "10px", color: "#dc2626" }}>⚠ {url.error}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === "stats" && (
          <div
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "20px",
            }}
          >
            {allUrls.length === 0 ? (
              <p style={{ textAlign: "center", color: "#666" }}>No URLs have been shortened yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f3f4f6" }}>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Short URL</th>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Original URL</th>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Clicks</th>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Created</th>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Expires</th>
                    <th style={{ padding: "10px", border: "1px solid #ddd" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allUrls.map((url, index) => (
                    <tr key={index} style={{ borderBottom: "1px solid #ddd" }}>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                        <a href={url.shortLink} target="_blank" rel="noreferrer">
                          {url.shortLink}
                        </a>
                      </td>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>{url.originalUrl}</td>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>{url.clicks}</td>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                        {formatDate(url.createdAt)}
                      </td>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                        {formatDate(url.expiryDate)}
                      </td>
                      <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                        <button
                          onClick={() => copyToClipboard(url.shortLink)}
                          style={{
                            padding: "6px 12px",
                            background: "#2563eb",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                          }}
                        >
                          Copy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default URLShortener;
