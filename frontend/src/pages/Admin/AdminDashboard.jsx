import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  createPost,
  deletePost,
  getSession,
  listPosts,
  logout,
  togglePostPublished,
  updatePost,
  uploadMedia,
} from "@/Services/adminApi";
import RichTextEditor from "./RichTextEditor";

const emptyPost = () => ({ title: "", description: "", content: "", coverImage: "", media: [], published: true });
const inputClass =
  "mt-1 w-full rounded border border-gray-600 bg-[#0a1522] p-2.5 text-white focus:border-[#A50C0C] focus:outline-none";

function MediaPreview({ item }) {
  if (item.type === "image") return <img src={item.url} alt={item.name} className="h-24 w-full object-cover rounded" />;
  if (item.type === "video") return <video src={item.url} controls className="h-24 w-full rounded bg-black" />;
  return <audio src={item.url} controls className="w-full" />;
}

const getPostThumbnail = (post) =>
  post.coverImage || (Array.isArray(post.media) ? post.media.find((m) => m.type === "image")?.url : "") || "";

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [authReady, setAuthReady] = useState(false);
  const [sessionExpiresAt, setSessionExpiresAt] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [view, setView] = useState("list"); // "list" | "editor"
  const [filter, setFilter] = useState("all"); // "all" | "published" | "draft"
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null); // null = new post
  const [form, setForm] = useState(emptyPost);
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const fileInput = useRef(null);
  const coverInput = useRef(null);

  const handleError = useCallback(
    (err) => {
      if (err.status === 401 || err.status === 403) navigate("/admin/login", { replace: true });
      else setError(err.message || "Something went wrong.");
    },
    [navigate]
  );

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    setError("");
    try {
      const data = await listPosts();
      setPosts(data);
    } catch (err) {
      handleError(err);
    } finally {
      setLoadingPosts(false);
    }
  }, [handleError]);

  useEffect(() => {
    document.title = "Admin Dashboard · Bright Marketing";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);

    let active = true;
    getSession()
      .then((session) => {
        if (!active) return;
        if (!session.authenticated) {
          navigate("/admin/login", { replace: true });
          return;
        }
        setSessionExpiresAt(session.expiresAt || null);
        setAuthReady(true);
        return listPosts().then((data) => {
          if (active) setPosts(data);
        });
      })
      .catch((err) => {
        if (active) handleError(err);
      });

    return () => {
      active = false;
      meta.remove();
    };
  }, [navigate, handleError]);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.published).length;
    return { total: posts.length, published, drafts: posts.length - published };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (filter === "published" && !post.published) return false;
      if (filter === "draft" && post.published) return false;
      if (!q) return true;
      return `${post.title} ${post.description || ""} ${post.slug || ""}`.toLowerCase().includes(q);
    });
  }, [posts, filter, search]);

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const startNew = () => {
    setEditingId(null);
    setForm(emptyPost());
    setResetKey((k) => k + 1);
    setStatus("");
    setError("");
    setView("editor");
  };

  const edit = (post) => {
    setEditingId(post.id);
    setForm({ ...emptyPost(), ...post, coverImage: post.coverImage || "", media: post.media || [] });
    setResetKey((k) => k + 1);
    setStatus("");
    setError("");
    setView("editor");
  };

  const upload = async (files, onDone) => {
    setError("");
    try {
      for (const file of files) {
        setProgress(0);
        onDone(await uploadMedia(file, setProgress));
      }
    } catch (err) {
      handleError(err);
    } finally {
      setProgress(null);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const payload = { ...form, coverImage: form.coverImage || null };
      const saved = editingId ? await updatePost(editingId, payload) : await createPost(payload);
      setPosts((current) => (editingId ? current.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...current]));
      setEditingId(saved.id);
      setForm({ ...emptyPost(), ...saved, coverImage: saved.coverImage || "", media: saved.media || [] });
      setStatus(saved.published ? "Saved & published." : "Saved as draft.");
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (post) => {
    setBusyId(post.id);
    setError("");
    try {
      const updated = await togglePostPublished(post.id, !post.published);
      setPosts((current) => current.map((p) => (p.id === updated.id ? updated : p)));
      if (editingId === updated.id) {
        setForm((current) => ({ ...current, published: updated.published }));
      }
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    setBusyId(post.id);
    setError("");
    try {
      await deletePost(post.id);
      setPosts((current) => current.filter((p) => p.id !== post.id));
      if (editingId === post.id) {
        setEditingId(null);
        setForm(emptyPost());
        setResetKey((k) => k + 1);
      }
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/admin/login", { replace: true });
    }
  };

  // Never render admin UI before session verification completes.
  if (!authReady) {
    return (
      <section
        className="min-h-screen flex items-center justify-center text-gray-300"
        style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}
      >
        <p className="text-sm">Verifying admin session…</p>
      </section>
    );
  }

  return (
    <section
      className="min-h-screen py-10 px-4 text-white"
      style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-3xl font-bold">Admin Dashboard</h1>
              <span
                title={sessionExpiresAt ? `Session expires ${new Date(sessionExpiresAt).toLocaleString()}` : "Secured session"}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-700/60 bg-emerald-950/50 px-2.5 py-0.5 text-xs text-emerald-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Secured
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-400">Manage all shared posts and drafts</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-gray-200 hover:border-gray-500 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              View news
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded border border-red-900/60 bg-red-950/30 px-3 py-1.5 text-[#ff6b6b] hover:bg-red-950/60"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        </header>

        {/* Stats strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-800 bg-[#0d1b2a] p-4">
            <p className="text-xs uppercase tracking-wider text-gray-400">Total Posts</p>
            <p className="mt-1 text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-[#0d1b2a] p-4">
            <p className="text-xs uppercase tracking-wider text-emerald-400">Shared (Published)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">{stats.published}</p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-[#0d1b2a] p-4">
            <p className="text-xs uppercase tracking-wider text-amber-400">Drafts</p>
            <p className="mt-1 text-2xl font-bold text-amber-300">{stats.drafts}</p>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                view === "list"
                  ? "bg-[#A50C0C] text-white"
                  : "border border-gray-700 bg-[#0d1b2a] text-gray-300 hover:text-white"
              }`}
            >
              <FileText className="h-4 w-4" />
              All Shared Posts ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => (view === "editor" ? startNew() : setView("editor"))}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                view === "editor"
                  ? "bg-[#A50C0C] text-white"
                  : "border border-gray-700 bg-[#0d1b2a] text-gray-300 hover:text-white"
              }`}
            >
              <Plus className="h-4 w-4" />
              {editingId ? "Editing Post" : "New Post"}
            </button>
          </div>

          {view === "list" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadPosts}
                disabled={loadingPosts}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-700 bg-[#0d1b2a] px-3 py-2 text-sm text-gray-300 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loadingPosts ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={startNew}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A50C0C] px-4 py-2 text-sm font-semibold hover:bg-[#8c0a0a]"
              >
                <Plus className="h-4 w-4" />
                New Content
              </button>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {view === "list" ? (
          <div className="space-y-4">
            {/* Search & filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-800 bg-[#0d1b2a] p-4">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search posts by title, description, or slug…"
                  className="w-full rounded-lg border border-gray-700 bg-[#0a1522] py-2 pl-9 pr-3 text-sm text-white placeholder-gray-400 focus:border-[#A50C0C] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {[
                  { key: "all", label: `All (${stats.total})` },
                  { key: "published", label: `Published (${stats.published})` },
                  { key: "draft", label: `Drafts (${stats.drafts})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      filter === tab.key
                        ? "bg-[#A50C0C] text-white"
                        : "bg-[#0a1522] text-gray-300 hover:bg-gray-800 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Posts grid */}
            {filteredPosts.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredPosts.map((post) => {
                  const thumb = getPostThumbnail(post);
                  const mediaCount = Array.isArray(post.media) ? post.media.length : 0;
                  const isBusy = busyId === post.id;
                  return (
                    <article
                      key={post.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-gray-800 bg-[#0d1b2a] transition hover:border-gray-600"
                    >
                      <div className="relative h-44 w-full bg-[#0a1522]">
                        {thumb ? (
                          <img src={thumb} alt={post.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-gray-600">
                            <ImageIcon className="h-10 w-10" />
                          </div>
                        )}
                        <span
                          className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            post.published
                              ? "bg-emerald-600/90 text-white"
                              : "bg-amber-600/90 text-white"
                          }`}
                        >
                          {post.published ? "Published" : "Draft"}
                        </span>
                        {mediaCount > 0 && (
                          <span className="absolute top-3 right-3 rounded-full bg-black/70 px-2.5 py-0.5 text-xs text-gray-200">
                            {mediaCount} media
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <h2 className="text-lg font-semibold leading-snug line-clamp-2">{post.title}</h2>
                        {post.description && (
                          <p className="mt-1.5 text-sm text-gray-400 line-clamp-2">{post.description}</p>
                        )}
                        <p className="mt-3 text-xs text-gray-500">
                          {post.published ? "Shared" : "Created"} {formatDate(post.publishedAt)}
                          {post.updatedAt && post.updatedAt !== post.createdAt
                            ? ` · Updated ${formatDate(post.updatedAt)}`
                            : ""}
                        </p>

                        <div className="mt-auto pt-4 flex flex-wrap items-center gap-2 border-t border-gray-800/80">
                          <button
                            type="button"
                            onClick={() => edit(post)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#112135] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1c3350]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {post.published && post.slug && (
                            <Link
                              to={`/news/article/${encodeURIComponent(post.slug)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-700 px-3 py-1.5 text-xs text-gray-200 hover:border-gray-500 hover:text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View
                            </Link>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => togglePublish(post)}
                            title={post.published ? "Move to drafts" : "Publish now"}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-700 px-2.5 py-1.5 text-xs text-gray-300 hover:border-gray-500 hover:text-white disabled:opacity-50"
                          >
                            {post.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {post.published ? "Unpublish" : "Publish"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => remove(post)}
                            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-900/50 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-800 bg-[#0d1b2a] p-12 text-center">
                <p className="text-gray-300 font-medium">
                  {posts.length ? "No posts match your filter." : "No posts shared yet."}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  {posts.length
                    ? "Try clearing your search or switching tabs."
                    : "Create your first post to publish it to the News page."}
                </p>
                {!posts.length && (
                  <button
                    type="button"
                    onClick={startNew}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#A50C0C] px-4 py-2 text-sm font-semibold hover:bg-[#8c0a0a]"
                  >
                    <Plus className="h-4 w-4" />
                    Create first post
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={save} className="space-y-5 rounded-2xl border border-gray-800 bg-[#0d1b2a] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-1.5 text-sm text-gray-300 hover:border-gray-500 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  All Posts
                </button>
                <h2 className="text-xl font-semibold">{editingId ? "Edit content" : "New content"}</h2>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={startNew}
                  className="text-sm text-gray-300 hover:text-white underline"
                >
                  + Start another post
                </button>
              )}
            </div>

            <label className="block text-sm">
              Title
              <input value={form.title} onChange={set("title")} required maxLength={200} className={inputClass} />
            </label>
            <label className="block text-sm">
              Description
              <textarea value={form.description} onChange={set("description")} rows={2} maxLength={1000} className={inputClass} />
            </label>

            <div className="text-sm">
              <span>Content</span>
              <div className="mt-1">
                <RichTextEditor
                  value={form.content}
                  resetKey={resetKey}
                  onChange={(content) => setForm((c) => ({ ...c, content }))}
                />
              </div>
            </div>

            <div className="text-sm">
              <span>Cover image</span>
              <div className="mt-1 flex items-center gap-3">
                {form.coverImage && <img src={form.coverImage} alt="Cover" className="h-20 rounded" />}
                <button
                  type="button"
                  onClick={() => coverInput.current.click()}
                  className="rounded border border-gray-600 px-3 py-1.5 hover:border-gray-400"
                >
                  {form.coverImage ? "Replace" : "Upload"}
                </button>
                {form.coverImage && (
                  <button
                    type="button"
                    onClick={() => setForm((c) => ({ ...c, coverImage: "" }))}
                    className="text-red-400 hover:text-red-300"
                  >
                    Remove
                  </button>
                )}
                <input
                  ref={coverInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  hidden
                  onChange={(e) => {
                    upload([...e.target.files], (m) => setForm((c) => ({ ...c, coverImage: m.url })));
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            <div className="text-sm">
              <span>Images, videos &amp; audio</span>
              <div className="mt-1 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {form.media.map((item, index) => (
                  <div key={item.url} className="rounded border border-gray-700 p-2">
                    <MediaPreview item={item} />
                    <div className="mt-1 flex justify-between text-xs text-gray-400">
                      <span className="truncate">
                        {item.type}: {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setForm((c) => ({ ...c, media: c.media.filter((_, i) => i !== index) }))}
                        className="text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => fileInput.current.click()}
                className="mt-2 rounded border border-gray-600 px-3 py-1.5 hover:border-gray-400"
              >
                Add files
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm"
                hidden
                onChange={(e) => {
                  upload([...e.target.files], (m) => setForm((c) => ({ ...c, media: [...c.media, m] })));
                  e.target.value = "";
                }}
              />
              {progress !== null && (
                <p role="status" className="mt-2 text-gray-300">
                  Uploading… {Math.round(progress)}%
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((c) => ({ ...c, published: e.target.checked }))}
              />
              Published (visible on News page)
            </label>

            {status && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-800/60 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-300"
              >
                <span>{status}</span>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="underline hover:text-white"
                >
                  View in All Posts
                </button>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                disabled={saving || progress !== null}
                className="rounded-lg bg-[#A50C0C] px-6 py-2.5 font-semibold hover:bg-[#8c0a0a] disabled:opacity-50"
              >
                {saving ? "Saving…" : editingId ? "Save changes" : "Publish post"}
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                className="rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 hover:border-gray-500 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
