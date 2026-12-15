const res = await fetch("https://mcp.pasal.id/mcp", {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "Mozilla/5.0" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "kuhp-local", version: "1.0" } } }),
});
console.log("status", res.status);
console.log([...res.headers].filter(([k]) => /mcp|session|auth/i.test(k)));
console.log((await res.text()).slice(0, 1000));
