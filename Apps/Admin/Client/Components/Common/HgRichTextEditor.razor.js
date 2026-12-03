// Thin wrapper around Quill (loaded globally from lib/quill/quill.js) for the HgRichTextEditor component.
// Blazor renders only an empty host element; the editor and its toolbar are created inside it here.

const editors = new WeakMap();

// Only the formats the toolbar offers, plus underline (Ctrl+U). Anything else, such as lists or headings
// pasted in or typed as "- " at the start of a line, is reduced to plain paragraphs.
const formats = ["bold", "italic", "underline", "link"];

export function create(host, html) {
    const container = document.createElement("div");
    host.replaceChildren(container);

    const quill = new Quill(container, {
        theme: "snow",
        formats,
        modules: {
            toolbar: [["bold", "italic", "link"]],
        },
    });

    if (html) {
        quill.setContents(quill.clipboard.convert({ html }), Quill.sources.SILENT);
        quill.history.clear();
    }

    editors.set(host, quill);
}

// Returns the editor's HTML as Quill renders it. getSemanticHTML() is not used because Quill 2.0.3
// turns every space into &nbsp;, which stops the text wrapping where it is displayed.
export function getHtml(host) {
    return editors.get(host)?.root.innerHTML ?? "";
}

export function dispose(host) {
    editors.delete(host);
    host?.replaceChildren();
}
