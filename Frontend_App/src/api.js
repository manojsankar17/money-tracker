export const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

async function call(path, opts) {
  const res = await fetch("/api" + path, opts);
  if (!res.ok) {
    let msg = "Request failed";
    try { msg = (await res.json()).error || msg; } catch {}
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  get: (p) => call(p),
  post: (p, b) => call(p, json("POST", b)),
  put: (p, b) => call(p, json("PUT", b)),
  del: (p) => call(p, { method: "DELETE" }),
};
