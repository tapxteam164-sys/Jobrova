import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDebounce } from "../hooks/useDebounce";

type Props = {
  value: string; // the search currently in the URL
  live: boolean; // true on the home page: search while typing
  resetKey: string; // changes when the page changes
  placeholder?: string;
  onSearch: (q: string) => void;
};

export default function SearchBar({ value, live, resetKey, onSearch, placeholder = "Search jobs, e.g. accountant Lagos" }: Props) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text, 400);
  const lastSent = useRef(value);

  // On the home page, search 0.4s after the user stops typing
  useEffect(() => {
    if (!live) return;
    if (debounced.trim() !== text.trim()) return; // still catching up
    const q = debounced.trim();
    if (q !== lastSent.current) {
      lastSent.current = q;
      onSearch(q);
    }
  }, [debounced, text, live, onSearch]);

  // If the URL changes from outside (back button, clear button), update the box
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  // New page: start with a box that matches the address
  useEffect(() => {
    lastSent.current = value;
    setText(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim();
    lastSent.current = q;
    onSearch(q);
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="relative flex h-10 items-center rounded-md border border-line bg-paper transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20"
    >
      <Search className="pointer-events-none ml-3 shrink-0 text-muted" size={17} />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label="Search jobs"
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-muted/70"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            setText("");
            lastSent.current = "";
            onSearch("");
          }}
          aria-label="Clear search"
          className="mr-1.5 grid h-7 w-7 place-items-center rounded text-muted hover:bg-line"
        >
          <X size={16} />
        </button>
      )}
    </form>
  );
}
