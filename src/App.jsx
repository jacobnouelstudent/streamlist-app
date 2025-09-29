import React, { useEffect, useMemo, useRef, useState } from "react";
import { HashRouter, Routes, Route, NavLink, useLocation } from "react-router-dom";

const LS = {
  list: "streamlist.notes.v1",
  cart: "streamlist.cart.v1",
  tmdbKey: "streamlist.tmdb.key",
  lastQuery: "streamlist.tmdb.lastQuery",
};

const FALLBACK_POSTER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='342' height='513'><rect width='100%' height='100%' fill='%23111a2b' /><text x='50%' y='50%' fill='%23e6edf7' font-size='18' text-anchor='middle' dominant-baseline='middle'>No%20Image</text></svg>";

const sanitize = (s) => (typeof s === "string" ? s.replace(/[\u0000-\u001F\u007F]+/g, "").trim() : "");

function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return deb;
}

function usePersistentState(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState];
}

const BaselineStyles = () => (
  <style>{`
    *{box-sizing:border-box}
    html,body,#root{height:100%}
    body{margin:0;background:#0b1220;color:#e6edf7;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial}
    a{color:#8ab4ff;text-decoration:none}
    a.active{font-weight:600;text-decoration:underline}
    .container{max-width:1100px;margin-inline:auto;padding:1rem}
    header{border-bottom:1px solid rgba(255,255,255,.08);padding:.75rem 1rem;background:linear-gradient(to bottom, rgba(255,255,255,.02), transparent)}
    nav{display:flex;gap:.5rem;flex-wrap:wrap}
    .btn{display:inline-flex;align-items:center;gap:.5rem;padding:.55rem .9rem;border:1px solid rgba(255,255,255,.12);border-radius:.7rem;background:rgba(255,255,255,.04);color:inherit;cursor:pointer}
    .input{width:100%;padding:.6rem .9rem;border-radius:.6rem;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.12);color:inherit}
    .glass{background:linear-gradient(180deg, rgba(255,255,255,.03), rgba(255,255,255,.01));border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:1rem}
    .muted{color:rgba(230,237,247,.7)}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:1rem}
    img.poster{width:100%;border-radius:.6rem;display:block}
    .price{color:#aef}
    .row{display:flex;gap:.6rem;align-items:center}
    .spacer{flex:1}
    table{width:100%;border-collapse:collapse}
    th,td{padding:.5rem;border-bottom:1px solid rgba(255,255,255,.08)}
    tfoot td{font-weight:600}
  `}</style>
);

function Layout({ children }) {
  const location = useLocation();
  useEffect(() => { console.log("[navigate]", location.pathname + location.search); }, [location]);
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <BaselineStyles />
      <header>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, background: "rgba(255,255,255,.06)", display: "grid", placeItems: "center", borderRadius: 8 }}>🎬</div>
            <div>
              <div style={{ fontWeight: 700 }}>StreamList</div>
              <div className="muted" style={{ fontSize: 12 }}>React • Router • TMDB • PWA</div>
            </div>
          </div>
          <nav>
            <NavLink className="btn" to="/">Home</NavLink>
            <NavLink className="btn" to="/movies">Movies</NavLink>
            <NavLink className="btn" to="/cart">Cart</NavLink>
            <NavLink className="btn" to="/about">About</NavLink>
          </nav>
        </div>
      </header>
      <main className="container" style={{ flex: 1, paddingTop: 16 }}>{children}</main>
      <footer style={{ borderTop: "1px solid rgba(255,255,255,.08)", padding: 12 }}>
        <div className="container muted">© {new Date().getFullYear()} StreamList</div>
      </footer>
    </div>
  );
}

function Home() {
  const [text, setText] = useState("");
  const [entries, setEntries] = usePersistentState(LS.list, []);

  const submit = (e) => {
    e.preventDefault();
    const s = sanitize(text);
    if (!s) return;
    const next = [...entries, { id: Date.now(), text: s }];
    if (next.length > 200) next.splice(0, next.length - 200);
    setEntries(next);
    console.log("StreamList submitted:", s);
    setText("");
  };

  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "1.2fr .8fr" }}>
      <section className="glass">
        <h2>StreamList</h2>
        <p className="muted">Add quick notes or titles you want to watch. Notes are persisted locally.</p>
        <form onSubmit={submit} className="row">
          <input className="input" placeholder="e.g., Dune: Part Two" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn">Add</button>
        </form>
        <ul style={{ marginTop: 8 }}>
          {entries.length ? entries.slice().reverse().map((e) => <li key={e.id}>{e.text}</li>) : <li className="muted">No entries yet.</li>}
        </ul>
      </section>

      <aside className="glass">
        <h3>Tips</h3>
        <ul>
          <li>Use the <strong>Movies</strong> page to search TMDB.</li>
          <li>Click <strong>Add to Cart</strong> to save picks.</li>
          <li>Install as a PWA via your browser menu.</li>
        </ul>
      </aside>
    </div>
  );
}

function Movies() {
  const envKey = (typeof import.meta !== "undefined" && import.meta.env?.VITE_TMDB_KEY) || "";
  const [apiKey, setApiKey] = usePersistentState(LS.tmdbKey, envKey || "");
  const [cart, setCart] = usePersistentState(LS.cart, []);
  const [q, setQ] = usePersistentState(LS.lastQuery, "");
  const dq = useDebounce(q, 500);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const abortRef = useRef(null);

  const cartIds = useMemo(() => new Set(cart.map((m) => m.id)), [cart]);

  useEffect(() => {
    const query = sanitize(dq);
    if (!query) { setResults([]); setErr(""); setLoading(false); return; }
    if (!apiKey) { setErr("Missing TMDB API key. Paste your key to search."); setResults([]); setLoading(false); return; }

    if (abortRef.current) abortRef.current.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setLoading(true); setErr("");
    (async () => {
      try {
        const url = new URL("https://api.themoviedb.org/3/search/movie");
        url.searchParams.set("api_key", apiKey);
        url.searchParams.set("query", query);
        url.searchParams.set("include_adult", "false");
        const res = await fetch(url.toString(), { signal: ac.signal });
        if (!res.ok) throw new Error(`TMDB ${res.status}`);
        const data = await res.json();
        setResults(Array.isArray(data.results) ? data.results : []);
      } catch (e) {
        if (e.name === "AbortError") return;
        console.error(e);
        setErr(String(e.message || e));
      } finally {
        setLoading(false);
      }
    })();

    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, [dq, apiKey]);

  const addToCart = (movie) => {
    if (cartIds.has(movie.id)) return;
    const item = {
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path || "",
      release_date: movie.release_date || "",
      vote_average: movie.vote_average ?? null,
      price: 9.99,
    };
    setCart([...cart, item]);
  };

  const posterUrl = (p) => (p ? `https://image.tmdb.org/t/p/w342${p}` : FALLBACK_POSTER);

  return (
    <div className="glass">
      <h2>Movies</h2>
      <div className="row" style={{ marginBottom: 8 }}>
        <div style={{ flex: 2 }}>
          <label className="muted">TMDB API Key</label>
          <input className="input" value={apiKey} onChange={(e) => setApiKey(e.target.value.trim())} placeholder="Paste your TMDB API key" />
        </div>
        <div className="spacer" />
        <div style={{ flex: 3 }}>
          <label className="muted">Search title</label>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g., Dune" />
        </div>
        <button className="btn" onClick={() => setQ((s) => s)} disabled={loading}>{loading ? "Searching…" : "Search"}</button>
      </div>
      {err && <div role="alert" style={{ color: "#fbb6b6", marginBottom: 8 }}>⚠ {err}</div>}
      {!loading && results.length === 0 && !err && <div className="muted">No results.</div>}

      <div className="grid" style={{ marginTop: 12 }}>
        {results.map((m) => (
          <article key={m.id} className="glass" style={{ padding: ".75rem" }}>
            <img className="poster" src={posterUrl(m.poster_path)} alt={m.title || "Poster"} onError={(e) => (e.currentTarget.src = FALLBACK_POSTER)} />
            <h4 style={{ margin: ".5rem 0 0" }}>{m.title}</h4>
            <div className="muted" style={{ fontSize: 13 }}>Release: {m.release_date || "—"} • Rating: {m.vote_average ?? "—"}</div>
            <button className="btn" style={{ marginTop: 8 }} disabled={cartIds.has(m.id)} onClick={() => addToCart(m)} aria-label={`Add ${m.title} to cart`}>
              {cartIds.has(m.id) ? "Added" : "Add to Cart"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function Cart() {
  const [cart, setCart] = usePersistentState(LS.cart, []);
  const total = useMemo(() => cart.reduce((sum, i) => sum + (i.price || 0), 0), [cart]);

  const remove = (id) => setCart(cart.filter((i) => i.id !== id));
  const clear = () => setCart([]);

  const posterUrl = (p) => (p ? `https://image.tmdb.org/t/p/w185${p}` : FALLBACK_POSTER);

  return (
    <div className="glass">
      <h2>Cart</h2>
      {cart.length === 0 ? (
        <p className="muted">Your cart is empty. Go to <NavLink to="/movies">Movies</NavLink> to add items.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Item</th>
                <th>Release</th>
                <th>Rating</th>
                <th>Price</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {cart.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div className="row">
                      <img src={posterUrl(i.poster_path)} alt="" width="42" height="62" style={{ borderRadius: 6, objectFit: "cover" }} onError={(e) => (e.currentTarget.src = FALLBACK_POSTER)} />
                      <div>{i.title}</div>
                    </div>
                  </td>
                  <td style={{ textAlign: "center" }}>{i.release_date || "—"}</td>
                  <td style={{ textAlign: "center" }}>{i.vote_average ?? "—"}</td>
                  <td style={{ textAlign: "center" }} className="price">${(i.price || 0).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>
                    <button className="btn" onClick={() => remove(i.id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} />
                <td className="price">${total.toFixed(2)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="btn" onClick={clear}>Clear Cart</button>
            <button className="btn" onClick={() => alert("Checkout not implemented in demo.")}>Checkout</button>
          </div>
        </>
      )}
    </div>
  );
}

function About() {
  return (
    <div className="glass">
      <h2>About</h2>
      <p>
        StreamList is a demo React application built across five weeks to showcase
        routing, state management with <code>localStorage</code>, third-party API
        integration (TMDB), and Progressive Web App (PWA) features including a web
        app manifest and service worker for offline support and installability.
      </p>
      <ul>
        <li><strong>Home:</strong> add notes/titles you want to track (persisted locally).</li>
        <li><strong>Movies:</strong> search TMDB (debounced) and add items to Cart.</li>
        <li><strong>Cart:</strong> persistent selections with remove/clear and totals.</li>
        <li><strong>PWA:</strong> install from your browser; loads offline (app shell + cached assets).</li>
      </ul>
      <p className="muted">This project is for educational purposes and does not store any personal data on a server.</p>
    </div>
  );
}

export default function App() {
  return (
    <React.StrictMode>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/movies" element={<Movies />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Layout>
      </HashRouter>
    </React.StrictMode>
  );
}
