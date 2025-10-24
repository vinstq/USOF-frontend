import React from 'react';

export default function PostEditor({ initial = {}, onSubmit }) {
  const [title, setTitle] = React.useState(initial.title || '');
  const [content, setContent] = React.useState(initial.content || '');
  const [category, setCategory] = React.useState(initial.category || '');

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onSubmit({ title: title.trim(), content: content.trim(), category: category.trim() || undefined });
  };

  return (
    <form onSubmit={submit} style={{ display:'grid', gap:8 }}>
      <input
        required
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Title"
        aria-label="Post title"
      />

      <input
        value={category}
        onChange={e => setCategory(e.target.value)}
        placeholder="Category"
        aria-label="Post category"
      />

      <textarea
        required
        rows={8}
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="Content"
        aria-label="Post content"
      />

      <button type="submit">Save</button>
    </form>
  );
}
