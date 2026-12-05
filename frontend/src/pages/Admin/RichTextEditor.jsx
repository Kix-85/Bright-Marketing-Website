import { useEffect, useRef } from "react";

const exec = (command, value = null) => document.execCommand(command, false, value);

function Button({ label, title, onClick, children }) {
  return (
    <button
      type="button"
      title={title || label}
      aria-label={title || label}
      onMouseDown={(event) => { event.preventDefault(); onClick(); }}
      className="min-w-8 h-8 px-2 rounded border border-gray-600 bg-[#0d1b2a] text-sm text-white hover:bg-[#1c3350]"
    >
      {children || label}
    </button>
  );
}

function ColorPick({ label, command, initial }) {
  return (
    <label className="flex items-center gap-1 text-xs text-gray-300">
      {label}
      <input
        type="color"
        defaultValue={initial}
        aria-label={label}
        onChange={(event) => exec(command, event.target.value)}
        onMouseDown={() => exec("styleWithCSS", true)}
        className="h-8 w-8 cursor-pointer rounded border border-gray-600 bg-transparent p-0"
      />
    </label>
  );
}

// Rich-text input built on contentEditable. Output HTML is sanitized again on the server.
export default function RichTextEditor({ value, onChange, resetKey }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = value || "";
    // Only reload content when switching posts, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const emit = () => onChange(ref.current.innerHTML);
  const run = (command, arg) => { ref.current.focus(); exec("styleWithCSS", true); exec(command, arg); emit(); };

  return (
    <div className="rounded-lg border border-gray-600 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-2 bg-[#112135] border-b border-gray-600" onMouseUp={emit}>
        <Button label="B" title="Bold" onClick={() => run("bold")}><b>B</b></Button>
        <Button label="I" title="Italic" onClick={() => run("italic")}><i>I</i></Button>
        <Button label="U" title="Underline" onClick={() => run("underline")}><u>U</u></Button>
        <Button label="S" title="Strikethrough" onClick={() => run("strikeThrough")}><s>S</s></Button>
        <Button label="H2" title="Heading" onClick={() => run("formatBlock", "H2")} />
        <Button label="H3" title="Subheading" onClick={() => run("formatBlock", "H3")} />
        <Button label="P" title="Paragraph" onClick={() => run("formatBlock", "P")} />
        <Button label="• List" title="Bulleted list" onClick={() => run("insertUnorderedList")} />
        <Button label="1. List" title="Numbered list" onClick={() => run("insertOrderedList")} />
        <Button label="Quote" title="Quote" onClick={() => run("formatBlock", "BLOCKQUOTE")} />
        <Button label="Left" onClick={() => run("justifyLeft")} />
        <Button label="Center" onClick={() => run("justifyCenter")} />
        <Button label="Right" onClick={() => run("justifyRight")} />
        <select
          aria-label="Font size"
          defaultValue=""
          onChange={(event) => { if (event.target.value) run("fontSize", event.target.value); event.target.value = ""; }}
          className="h-8 rounded border border-gray-600 bg-[#0d1b2a] text-sm text-white px-1"
        >
          <option value="">Size</option>
          <option value="2">Small</option>
          <option value="3">Normal</option>
          <option value="5">Large</option>
          <option value="6">Huge</option>
        </select>
        <ColorPick label="Text" command="foreColor" initial="#ff0000" />
        <ColorPick label="Highlight" command="hiliteColor" initial="#ffff00" />
        <Button
          label="Link"
          onClick={() => {
            const url = window.prompt("Link URL (https://...)");
            if (url && /^(https?:\/\/|mailto:)/i.test(url)) run("createLink", url);
          }}
        />
        <Button label="Clear" title="Clear formatting" onClick={() => run("removeFormat")} />
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Content"
        onInput={emit}
        onBlur={emit}
        onPaste={(event) => {
          event.preventDefault();
          exec("insertText", event.clipboardData.getData("text/plain"));
        }}
        className="article-content min-h-[280px] max-h-[600px] overflow-y-auto p-4 bg-[#0a1522] text-white outline-none"
      />
    </div>
  );
}
