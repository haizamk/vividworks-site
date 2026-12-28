import type grapesjs from "grapesjs";
import {
  ANIMATED_TEXT_STANDALONE_CSS,
  DEFAULT_ANIMATED_TEXT_CONFIG,
  HOMEPAGE_ANIMATED_MESSAGES,
  HOMEPAGE_HIGHLIGHT_WORDS,
  buildStaticAnimatedTextInnerHtml,
  cleanupAnimatedTextInDocument,
  mountAnimatedTextElement,
  parseAnimatedTextConfigFromDataset,
  parseMessagesAttribute,
  sanitizeHighlightColor,
  syncAnimatedTextInDocument,
  unmountAnimatedTextElement,
} from "../../lib/animatedTextRuntime.ts";

type GjsEditor = ReturnType<typeof grapesjs.init>;

type TraitComponentLike = {
  getAttributes: () => Record<string, string>;
  addAttributes: (attrs: Record<string, string>) => void;
  getEl?: () => HTMLElement | null;
  getStyle?: () => Record<string, string>;
  addStyle?: (style: Record<string, string>) => void;
  get?: (key: string) => unknown;
  components?: (content: string) => unknown;
};

const ANIMATED_TEXT_ICON = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5h16v2"/><path d="M9 19h6"/><path d="M12 5v14"/><path d="M18 11v6"/></svg>`;

const STYLE_ELEMENT_ID = "gosme-animated-text-style";

function ensureCanvasAnimatedTextStyle(doc: Document | null | undefined): void {
  if (!doc?.head) return;
  let styleEl = doc.head.querySelector<HTMLStyleElement>(`#${STYLE_ELEMENT_ID}`);
  if (!styleEl) {
    styleEl = doc.createElement("style");
    styleEl.id = STYLE_ELEMENT_ID;
    doc.head.appendChild(styleEl);
  }
  if (styleEl.textContent !== ANIMATED_TEXT_STANDALONE_CSS) {
    styleEl.textContent = ANIMATED_TEXT_STANDALONE_CSS;
  }
}

function buildDefaultAttributes(): Record<string, string> {
  return {
    "data-gosme-animated-text": "1",
    "data-messages": JSON.stringify([...HOMEPAGE_ANIMATED_MESSAGES]),
    "data-animation-type": DEFAULT_ANIMATED_TEXT_CONFIG.animationType,
    "data-highlight-enabled": "true",
    "data-highlight-words": HOMEPAGE_HIGHLIGHT_WORDS.join(", "),
    "data-highlight-color": "#00d4a4",
    "data-typing-speed": String(DEFAULT_ANIMATED_TEXT_CONFIG.typingSpeed),
    "data-erasing-speed": String(DEFAULT_ANIMATED_TEXT_CONFIG.erasingSpeed),
    "data-pause-duration": String(DEFAULT_ANIMATED_TEXT_CONFIG.pauseDuration),
    "data-loop": "true",
    "data-alignment": DEFAULT_ANIMATED_TEXT_CONFIG.alignment,
    "data-cursor": "true",
  };
}

function renderMessagesTraitUi(
  container: HTMLElement,
  messages: string[],
  onChange: (nextMessages: string[]) => void,
): void {
  container.innerHTML = "";
  container.style.display = "flex";
  container.style.flexDirection = "column";
  container.style.gap = "6px";
  container.style.width = "100%";

  messages.forEach((msg, index) => {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.gap = "4px";

    const input = document.createElement("input");
    input.type = "text";
    input.value = msg;
    input.placeholder = `Mesej ${index + 1}`;
    input.setAttribute("aria-label", `Mesej ${index + 1}`);
    input.style.flex = "1";
    input.style.minWidth = "0";
    input.style.padding = "5px 7px";
    input.style.fontSize = "12px";
    input.style.border = "1px solid #D4D4CE";
    input.style.borderRadius = "6px";
    input.style.background = "#FFFFFF";
    input.style.color = "#18181B";
    input.addEventListener("input", () => {
      const updated = [...messages];
      updated[index] = input.value;
      messages[index] = input.value;
      onChange(updated);
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "×";
    removeBtn.title = "Buang mesej";
    removeBtn.setAttribute("aria-label", `Buang mesej ${index + 1}`);
    removeBtn.style.width = "26px";
    removeBtn.style.height = "26px";
    removeBtn.style.flex = "none";
    removeBtn.style.border = "1px solid #E4E4E0";
    removeBtn.style.borderRadius = "6px";
    removeBtn.style.background = "#F9F9F8";
    removeBtn.style.color = "#52525B";
    removeBtn.style.cursor = "pointer";
    removeBtn.style.fontSize = "14px";
    removeBtn.style.lineHeight = "1";
    removeBtn.addEventListener("click", () => {
      const updated = messages.filter((_, i) => i !== index);
      onChange(updated);
      renderMessagesTraitUi(container, updated, onChange);
    });

    row.appendChild(input);
    row.appendChild(removeBtn);
    container.appendChild(row);
  });

  if (messages.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Tiada mesej. Klik + Tambah Mesej di bawah.";
    empty.style.margin = "0";
    empty.style.fontSize = "11px";
    empty.style.color = "#71717A";
    container.appendChild(empty);
  }

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.textContent = "+ Tambah Mesej";
  addBtn.style.padding = "6px 8px";
  addBtn.style.fontSize = "11px";
  addBtn.style.fontWeight = "600";
  addBtn.style.border = "1px solid #0F6B54";
  addBtn.style.borderRadius = "6px";
  addBtn.style.background = "#EFFDF8";
  addBtn.style.color = "#08765F";
  addBtn.style.cursor = "pointer";
  addBtn.addEventListener("click", () => {
    const updated = [...messages, "Mesej baharu perniagaan anda"];
    onChange(updated);
    renderMessagesTraitUi(container, updated, onChange);
  });

  container.appendChild(addBtn);
}

export function registerAnimatedTextComponent(editor: GjsEditor): () => void {
  const tm = editor.TraitManager;

  // Custom multi-message editor trait (add/edit/remove animated messages).
  tm.addType("gosme-messages-editor", {
    createInput({ trait }) {
      const wrap = document.createElement("div");
      wrap.className = "gosme-at-trait-messages";
      const target = trait.target as unknown as TraitComponentLike | undefined;
      const initial = parseMessagesAttribute(target?.getAttributes?.()["data-messages"]);
      const current = initial.length > 0 ? initial : [];
      renderMessagesTraitUi(wrap, current, (nextMessages) => {
        const cleaned = nextMessages.map((m) => m.trim()).filter((m) => m.length > 0);
        trait.set("value", JSON.stringify(cleaned));
      });
      return wrap;
    },
    onEvent() {
      // Handled directly inside createInput controls.
    },
    onUpdate({ elInput, component }) {
      const comp = component as unknown as TraitComponentLike | undefined;
      if (!comp || !elInput) return;
      const activeEl = document.activeElement;
      if (activeEl && elInput.contains(activeEl) && activeEl.tagName === "INPUT") {
        return;
      }
      const next = parseMessagesAttribute(comp.getAttributes?.()["data-messages"]);
      renderMessagesTraitUi(elInput, next, (updated) => {
        const cleaned = updated.map((m) => m.trim()).filter((m) => m.length > 0);
        comp.addAttributes({ "data-messages": JSON.stringify(cleaned) });
      });
    },
  });

  const syncModelDomAndRuntime = (comp: TraitComponentLike) => {
    const attrs = comp.getAttributes();
    const config = parseAnimatedTextConfigFromDataset(attrs);
    const safeColor = sanitizeHighlightColor(config.highlightColor);

    comp.addStyle?.({
      "text-align": config.alignment,
      "--gosme-at-accent": safeColor,
    });

    // Update static inner HTML so saved drafts / exports always carry fresh messages & SEO text.
    const staticHtml = buildStaticAnimatedTextInnerHtml(config);
    const el = comp.getEl?.();
    if (el) {
      el.classList.add("gosme-at-root");
      el.style.setProperty("--gosme-at-accent", safeColor);
      el.style.textAlign = config.alignment;
      // Preserve editor live mount cleanly: cancel previous timer before replacing inner markup.
      unmountAnimatedTextElement(el);
      el.innerHTML = staticHtml;
      ensureCanvasAnimatedTextStyle(el.ownerDocument);
      mountAnimatedTextElement(el, config);
    }
  };

  editor.Components.addType("gosme-animated-text", {
    isComponent: (el) =>
      el instanceof HTMLElement && el.getAttribute("data-gosme-animated-text") === "1",
    model: {
      defaults: {
        name: "Animated Text",
        tagName: "div",
        droppable: false,
        editable: false,
        attributes: buildDefaultAttributes(),
        classes: ["gosme-at-root"],
        style: {
          padding: "12px 16px",
          "font-size": "1.35rem",
          "font-weight": "700",
          "line-height": "1.45",
          "text-align": "center",
          width: "100%",
          "max-width": "100%",
          "box-sizing": "border-box",
          "--gosme-at-accent": "#00d4a4",
        },
        components: buildStaticAnimatedTextInnerHtml(
          parseAnimatedTextConfigFromDataset(buildDefaultAttributes()),
        ),
        traits: [
          {
            type: "gosme-messages-editor",
            name: "data-messages",
            label: "Mesej Animasi",
            changeProp: false,
          },
          {
            type: "select",
            name: "data-animation-type",
            label: "Jenis Animasi",
            options: [
              { id: "typewriter", label: "Typewriter" },
              { id: "typewriter-highlight", label: "Typewriter + Highlight" },
            ],
          },
          {
            type: "checkbox",
            name: "data-highlight-enabled",
            label: "Aktifkan Highlight",
            valueTrue: "true",
            valueFalse: "false",
          },
          {
            type: "text",
            name: "data-highlight-words",
            label: "Perkataan Highlight (koma)",
            placeholder: "Percuma, 5 minit, Sub Domain",
          },
          {
            type: "color",
            name: "data-highlight-color",
            label: "Warna Highlight",
          },
          {
            type: "number",
            name: "data-typing-speed",
            label: "Kelajuan Taip (ms)",
            min: 20,
            max: 300,
            step: 5,
          },
          {
            type: "number",
            name: "data-erasing-speed",
            label: "Kelajuan Padam (ms)",
            min: 10,
            max: 200,
            step: 5,
          },
          {
            type: "number",
            name: "data-pause-duration",
            label: "Tempoh Jeda (ms)",
            min: 300,
            max: 8000,
            step: 100,
          },
          {
            type: "checkbox",
            name: "data-loop",
            label: "Ulang Berterusan (Loop)",
            valueTrue: "true",
            valueFalse: "false",
          },
          {
            type: "select",
            name: "data-alignment",
            label: "Jajaran Teks",
            options: [
              { id: "left", label: "Kiri" },
              { id: "center", label: "Tengah" },
              { id: "right", label: "Kanan" },
            ],
          },
          {
            type: "checkbox",
            name: "data-cursor",
            label: "Papar Kursor",
            valueTrue: "true",
            valueFalse: "false",
          },
        ],
      },
      init() {
        this.on("change:attributes", () => {
          syncModelDomAndRuntime(this as unknown as TraitComponentLike);
        });
      },
      toHTML(opts?: Record<string, unknown>) {
        const comp = this as unknown as TraitComponentLike;
        const attrs = comp.getAttributes();
        const config = parseAnimatedTextConfigFromDataset(attrs);
        const safeColor = sanitizeHighlightColor(config.highlightColor);
        const staticInner = buildStaticAnimatedTextInnerHtml(config);
        const attrPairs = Object.entries({
          ...attrs,
          class: "gosme-at-root",
          "data-highlight-color": safeColor,
          "data-alignment": config.alignment,
        })
          .map(([k, v]) => `${k}="${String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`)
          .join(" ");
        void opts;
        return `<div ${attrPairs}>${staticInner}</div>`;
      },
    },
    view: {
      onRender() {
        const comp = this.model as unknown as TraitComponentLike;
        const el = this.el;
        if (!el) return;
        ensureCanvasAnimatedTextStyle(el.ownerDocument);
        const config = parseAnimatedTextConfigFromDataset(comp.getAttributes());
        el.innerHTML = buildStaticAnimatedTextInnerHtml(config);
        mountAnimatedTextElement(el, config);
      },
      removed() {
        if (this.el) {
          unmountAnimatedTextElement(this.el);
        }
      },
    },
  });

  editor.BlockManager.add("gosme-animated-text", {
    label: "Animated Text",
    category: "Asas",
    media: ANIMATED_TEXT_ICON,
    content: { type: "gosme-animated-text" },
  });

  const onCanvasFrameLoad = () => {
    const doc = editor.Canvas.getDocument();
    if (!doc) return;
    ensureCanvasAnimatedTextStyle(doc);
    syncAnimatedTextInDocument(doc);
  };

  const onComponentAdd = (comp: unknown) => {
    const c = comp as TraitComponentLike | undefined;
    if (c?.get?.("type") === "gosme-animated-text") {
      syncModelDomAndRuntime(c);
    }
  };

  const onComponentRemove = (comp: unknown) => {
    const c = comp as TraitComponentLike | undefined;
    const el = c?.getEl?.();
    if (el) unmountAnimatedTextElement(el);
  };

  onCanvasFrameLoad();
  editor.on("canvas:frame:load", onCanvasFrameLoad);
  editor.on("component:add", onComponentAdd);
  editor.on("component:remove", onComponentRemove);

  return () => {
    editor.off("canvas:frame:load", onCanvasFrameLoad);
    editor.off("component:add", onComponentAdd);
    editor.off("component:remove", onComponentRemove);
    const doc = editor.Canvas.getDocument();
    if (doc) {
      cleanupAnimatedTextInDocument(doc);
    }
  };
}
