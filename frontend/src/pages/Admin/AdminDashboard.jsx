import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  createPost, deletePost, getSession, listPosts, logout, mediaType, updatePost, uploadMedia,
} from "@/Services/adminApi";
import RichTextEditor from "./RichTextEditor";

const emptyPost = () => ({ title: "", description: "", content: "", coverImage: "", media: [], published: true });
const inputClass = "mt-1 w-full rounded border border-gray-600 bg-[#0a1522] p-2 text-white";

function MediaPreview({ item }) {
  if (item.type === "image") return <img src={item.url} alt={item.name} className="h-24 w-full object-cover rounded" />;
  if (item.type === "video") return <video src={item.url} controls className="h-24 w-full rounded bg-black" />;
  return <audio src={item.url} controls className="w-full" />;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState(null); // null = new post
  const [form, setForm] = useState(emptyPost);
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);
  const coverInput = useRef(null);

  const handleError = useCallback((err) => {
    if (err.status === 401) navigate("/admin/login", { replace: true });
    else setError(err.message);
  }, [navigate]);

  useEffect(() => {
    getSession()
      .then((session) => {
        if (!session.authenticated) return navigate("/admin/login", { replace: true });
        return listPosts().then(setPosts);
      })
      .catch(handleError);
  }, [navigate, handleError]);

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const startNew = () => { setEditingId(null); setForm(emptyPost()); setResetKey((k) => k + 1); setStatus(""); setError(""); };
  const edit = (post) => {
    setEditingId(post.id);
    setForm({ ...emptyPost(), ...post, coverImage: post.coverImage || "", media: post.media || [] });
    setResetKey((k) => k + 1);
    setStatus("");
    setError("");
  };

  const upload = async (files, onDone) => {
    setError("");
    try {
      for (const file of files) {
        if (!["image", "video", "audio"].includes(mediaType(file))) throw new Error(`${file.name}: only image, video or audio files.`);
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
      setPosts((current) => editingId ? current.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...current]);
      setEditingId(saved.id);
      setForm({ ...emptyPost(), ...saved, coverImage: saved.coverImage || "" });
      setStatus("Saved.");
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await deletePost(post.id);
      setPosts((current) => current.filter((p) => p.id !== post.id));
      if (editingId === post.id) startNew();
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <section className="min-h-screen py-10 px-4 text-white" style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}>
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Admin · Content</h1>
          <div className="flex gap-4 text-sm">
            <Link to="/news" className="text-gray-300 hover:text-white">View news</Link>
            <button onClick={() => logout().then(() => navigate("/admin/login"))} className="text-[#ff6b6b]">Log out</button>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-2">
            <button onClick={startNew} className="w-full rounded bg-[#A50C0C] py-2 font-semibold">+ New content</button>
            {posts.map((post) => (
              <div key={post.id} className={`rounded border p-3 ${post.id === editingId ? "border-[#A50C0C]" : "border-gray-700"} bg-[#0d1b2a]`}>
                <button onClick={() => edit(post)} className="block w-full text-left font-medium truncate">{post.title}</button>
                <div className="mt-1 flex justify-between text-xs text-gray-400">
                  <span>{post.published ? "Published" : "Draft"} · {new Date(post.publishedAt).toLocaleDateString()}</span>
                  <button onClick={() => remove(post)} className="text-red-400">Delete</button>
                </div>
              </div>
            ))}
            {!posts.length && <p className="text-sm text-gray-400">No content yet.</p>}
          </aside>

          <form onSubmit={save} className="space-y-5 rounded-2xl bg-[#0d1b2a] p-6">
            <h2 className="text-xl font-semibold">{editingId ? "Edit content" : "New content"}</h2>

            <label className="block text-sm">Title
              <input value={form.title} onChange={set("title")} required maxLength={200} className={inputClass} />
            </label>
            <label className="block text-sm">Description
              <textarea value={form.description} onChange={set("description")} rows={2} maxLength={1000} className={inputClass} />
            </label>

            <div className="text-sm">
              <span>Content</span>
              <div className="mt-1">
                <RichTextEditor value={form.content} resetKey={resetKey} onChange={(content) => setForm((c) => ({ ...c, content }))} />
              </div>
            </div>

            <div className="text-sm">
              <span>Cover image</span>
              <div className="mt-1 flex items-center gap-3">
                {form.coverImage && <img src={form.coverImage} alt="Cover" className="h-20 rounded" />}
                <button type="button" onClick={() => coverInput.current.click()} className="rounded border border-gray-600 px-3 py-1">
                  {form.coverImage ? "Replace" : "Upload"}
                </button>
                {form.coverImage && <button type="button" onClick={() => setForm((c) => ({ ...c, coverImage: "" }))} className="text-red-400">Remove</button>}
                <input ref={coverInput} type="file" accept="image/*" hidden
                  onChange={(e) => { upload([...e.target.files], (m) => setForm((c) => ({ ...c, coverImage: m.url }))); e.target.value = ""; }} />
              </div>
            </div>

            <div className="text-sm">
              <span>Images, videos &amp; audio</span>
              <div className="mt-1 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {form.media.map((item, index) => (
                  <div key={item.url} className="rounded border border-gray-700 p-2">
                    <MediaPreview item={item} />
                    <div className="mt-1 flex justify-between text-xs text-gray-400">
                      <span className="truncate">{item.type}: {item.name}</span>
                      <button type="button" onClick={() => setForm((c) => ({ ...c, media: c.media.filter((_, i) => i !== index) }))} className="text-red-400">Remove</button>
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => fileInput.current.click()} className="mt-2 rounded border border-gray-600 px-3 py-1">Add files</button>
              <input ref={fileInput} type="file" multiple accept="image/*,video/*,audio/*" hidden
                onChange={(e) => { upload([...e.target.files], (m) => setForm((c) => ({ ...c, media: [...c.media, m] }))); e.target.value = ""; }} />
              {progress !== null && <p role="status" className="mt-2 text-gray-300">Uploading… {Math.round(progress)}%</p>}
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((c) => ({ ...c, published: e.target.checked }))} />
              Published
            </label>

            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {status && <p role="status" className="text-sm text-green-400">{status}</p>}
            <button disabled={saving || progress !== null} className="rounded bg-[#A50C0C] px-6 py-2 font-semibold disabled:opacity-50">
              {saving ? "Saving…" : "Save"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
