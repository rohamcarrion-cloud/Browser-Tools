(function (root) {
  const STORAGE_KEY = "snippets";

  function createSnippet({ text, url, title, now, id }) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      throw new Error("Snippet text is empty");
    }

    return {
      id: id || "snip-" + String(now || Date.now()) + "-" + Math.random().toString(16).slice(2, 8),
      text: trimmed,
      url: url || "",
      title: title || "",
      savedAt: now || Date.now(),
    };
  }

  async function loadSnippets(storage) {
    const data = await storage.get(STORAGE_KEY);
    return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
  }

  async function saveSnippet(storage, snippet) {
    const snippets = await loadSnippets(storage);
    const next = [snippet, ...snippets];
    await storage.set({ [STORAGE_KEY]: next });
    return next;
  }

  async function deleteSnippet(storage, id) {
    const snippets = await loadSnippets(storage);
    const next = snippets.filter((snippet) => snippet.id !== id);
    await storage.set({ [STORAGE_KEY]: next });
    return next;
  }

  function splitSentences(text) {
    return String(text || "")
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  const STOPWORDS = {
    a: true,
    an: true,
    the: true,
    and: true,
    or: true,
    but: true,
    to: true,
    of: true,
    in: true,
    on: true,
    for: true,
    with: true,
    is: true,
    are: true,
    was: true,
    were: true,
    be: true,
    this: true,
    that: true,
    it: true,
    as: true,
    at: true,
    by: true,
    from: true,
  };

  const PLAIN_WORDS = {
    highlighted: "selected",
    snippet: "saved note",
    snippets: "saved notes",
    markdown: "formatted text",
    popup: "small window",
    selection: "chosen text",
    extension: "browser add-on",
    clipboard: "copy area",
    url: "address",
  };

  function contentWords(text) {
    return (String(text).toLowerCase().match(/[a-z0-9']+/g) || []).filter(
      (word) => !STOPWORDS[word] && word.length >= 3
    );
  }

  function shortenAtWord(text, limit) {
    if (text.length <= limit) {
      return text;
    }
    const cut = text.slice(0, limit);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim() + "…";
  }

  function scoreSentences(sentences) {
    const freq = {};
    sentences.forEach((sentence) => {
      contentWords(sentence).forEach((word) => {
        freq[word] = (freq[word] || 0) + 1;
      });
    });

    return sentences.map((sentence, index) => {
      const words = contentWords(sentence);
      const score = words.reduce((sum, word) => sum + (freq[word] || 0), 0) / Math.max(words.length, 1);
      return { sentence, index, score };
    });
  }

  function summarizeText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      return "";
    }

    const sentences = splitSentences(trimmed);
    if (sentences.length <= 1) {
      return trimmed.length <= 180 ? trimmed : shortenAtWord(trimmed, 140);
    }

    if (sentences.length === 2 && trimmed.length <= 180) {
      return trimmed;
    }

    const scored = scoreSentences(sentences);
    const chosen = [{ sentence: sentences[0], index: 0 }];

    if (sentences.length >= 3) {
      const middle = scored
        .slice(1, -1)
        .sort((a, b) => b.score - a.score || a.index - b.index)[0];
      if (middle) {
        chosen.push(middle);
      }
      chosen.push({ sentence: sentences[sentences.length - 1], index: sentences.length - 1 });
    } else {
      chosen.push({ sentence: sentences[1], index: 1 });
    }

    chosen.sort((a, b) => a.index - b.index);
    let summary = chosen.map((item) => item.sentence).join(" ");

    if (summary.length >= trimmed.length && chosen.length > 2) {
      summary = chosen
        .filter((item) => item.index === 0 || item.index === sentences.length - 1)
        .map((item) => item.sentence)
        .join(" ");
    }

    if (summary.length >= trimmed.length) {
      summary = shortenAtWord(summary, Math.max(80, Math.floor(trimmed.length * 0.7)));
    }

    return summary;
  }

  function restateSentence(sentence) {
    return sentence.replace(/\b([A-Za-z']+)\b/g, (word) => {
      const replacement = PLAIN_WORDS[word.toLowerCase()];
      if (!replacement) {
        return word;
      }
      if (word === word.toUpperCase()) {
        return replacement;
      }
      if (word[0] === word[0].toUpperCase()) {
        return replacement[0].toUpperCase() + replacement.slice(1);
      }
      return replacement;
    });
  }

  function explainText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      return "";
    }

    const sentences = splitSentences(trimmed);
    const words = trimmed.split(/\s+/);
    const restated = sentences.map((sentence, index) => index + 1 + ". " + restateSentence(sentence));

    return (
      "In plain language, this selection says:\n" +
      restated.join("\n") +
      "\nExtra detail: " +
      words.length +
      " word" +
      (words.length === 1 ? "" : "s") +
      " in " +
      sentences.length +
      " sentence" +
      (sentences.length === 1 ? "" : "s") +
      "."
    );
  }

  function toMarkdown({ text, title, url }) {
    const body = String(text || "").trim();
    const label = String(title || url || "Source").trim();
    const href = String(url || "").trim();
    if (!href) {
      return body;
    }
    return body + "\n\n[" + label + "](" + href + ")";
  }

  function filterSnippets(snippets, query) {
    const needle = String(query || "")
      .trim()
      .toLowerCase();
    if (!needle) {
      return snippets.slice();
    }

    return snippets.filter((snippet) => {
      const haystack = [snippet.text, snippet.title, snippet.url].join(" ").toLowerCase();
      return haystack.includes(needle);
    });
  }

  root.RohamSnippets = {
    STORAGE_KEY,
    createSnippet,
    loadSnippets,
    saveSnippet,
    deleteSnippet,
    summarizeText,
    explainText,
    toMarkdown,
    filterSnippets,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
