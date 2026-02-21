import { useState, useRef, useEffect, useCallback } from "react";
import { useStore } from "@/store/useStore";

const LINE_HEIGHT = 24;

const CODE_TEMPLATES = {
  typescript: `interface User {
  id: number;
  name: string;
  email: string;
}

class UserManager {
  private users: User[] = [];

  addUser(user: User): void {
    this.users.push(user);
    console.log(\`User \${user.name} added\`);
  }

  getUser(id: number): User | undefined {
    return this.users.find(u => u.id === id);
  }
}

const manager = new UserManager();
manager.addUser({ id: 1, name: "Alice", email: "alice@example.com" });`,

  tsx: `import React, { useState, useEffect } from 'react';

interface Props {
  title: string;
  initialCount?: number;
}

export const Counter: React.FC<Props> = ({ title, initialCount = 0 }) => {
  const [count, setCount] = useState<number>(initialCount);

  useEffect(() => {
    document.title = \`\${title}: \${count}\`;
  }, [title, count]);

  return (
    <div className="p-4 border rounded-lg">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-2xl my-2">{count}</p>
      <button
        onClick={() => setCount(c => c + 1)}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        Increment
      </button>
    </div>
  );
};`,

  javascript: `class DataProcessor {
  constructor(data) {
    this.data = data;
    this.cache = new Map();
  }

  async fetchData(url) {
    try {
      const response = await fetch(url);
      const json = await response.json();
      this.cache.set(url, json);
      return json;
    } catch (error) {
      console.error('Fetch error:', error);
      throw error;
    }
  }

  processItems(callback) {
    return this.data.map((item, index) => {
      return callback(item, index);
    });
  }
}

const processor = new DataProcessor([1, 2, 3, 4, 5]);
console.log(processor.processItems(x => x * 2));`,

  jsx: `import { useState } from 'react';

function TodoApp() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', done: false },
    { id: 2, text: 'Build app', done: false }
  ]);

  const toggleTodo = (id) => {
    setTodos(todos.map(todo =>
      todo.id === id ? { ...todo, done: !todo.done } : todo
    ));
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Todo List</h1>
      <ul className="space-y-2">
        {todos.map(todo => (
          <li
            key={todo.id}
            onClick={() => toggleTodo(todo.id)}
            className={\`p-2 cursor-pointer \${todo.done ? 'line-through' : ''}\`}
          >
            {todo.text}
          </li>
        ))}
      </ul>
    </div>
  );
}`,

  html: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Modern Web Page</title>
</head>
<body>
    <header class="main-header">
        <nav class="container">
            <h1>Welcome</h1>
            <ul class="nav-links">
                <li><a href="#home">Home</a></li>
                <li><a href="#about">About</a></li>
                <li><a href="#contact">Contact</a></li>
            </ul>
        </nav>
    </header>
    <main class="container">
        <section class="hero">
            <h2>Hello World</h2>
            <p>Semantic HTML5 structure.</p>
        </section>
    </main>
    <script src="app.js"></script>
</body>
</html>`,

  css: `:root {
  --primary: #3b82f6;
  --secondary: #8b5cf6;
  --text: #1f2937;
  --bg: #f9fafb;
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: 'Inter', system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
}

.btn {
  display: inline-flex;
  align-items: center;
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, var(--primary), var(--secondary));
  color: white;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59,130,246,0.4);
}`,

  python: `from typing import List, Dict
from dataclasses import dataclass
import asyncio
import json

@dataclass
class Product:
    id: int
    name: str
    price: float
    category: str

class InventoryManager:
    def __init__(self):
        self.products: Dict[int, Product] = {}
        self._lock = asyncio.Lock()

    async def add_product(self, product: Product) -> None:
        async with self._lock:
            self.products[product.id] = product
            print(f"Added: {product.name}")

    def get_by_category(self, category: str) -> List[Product]:
        return [p for p in self.products.values()
                if p.category == category]

async def main():
    manager = InventoryManager()
    await manager.add_product(
        Product(1, "Laptop", 999.99, "Electronics")
    )

if __name__ == "__main__":
    asyncio.run(main())`,

  go: `package main

import (
  "encoding/json"
  "fmt"
  "log"
  "net/http"
  "time"
)

type User struct {
  ID        int       \`json:"id"\`
  Username  string    \`json:"username"\`
  Email     string    \`json:"email"\`
  CreatedAt time.Time \`json:"created_at"\`
}

type UserHandler struct {
  users map[int]User
}

func NewUserHandler() *UserHandler {
  return &UserHandler{users: make(map[int]User)}
}

func (h *UserHandler) GetUser(w http.ResponseWriter, r *http.Request) {
  id := 1
  user, exists := h.users[id]
  if !exists {
    http.Error(w, "User not found", http.StatusNotFound)
    return
  }
  w.Header().Set("Content-Type", "application/json")
  json.NewEncoder(w).Encode(user)
}

func main() {
  handler := NewUserHandler()
  http.HandleFunc("/api/users/", handler.GetUser)
  fmt.Println("Server starting on :8080")
  log.Fatal(http.ListenAndServe(":8080", nil))
}`,

  rust: `use std::collections::HashMap;
use std::sync::{Arc, Mutex};

#[derive(Debug, Clone)]
pub struct Task {
    id: u64,
    title: String,
    completed: bool,
}

pub struct TaskManager {
    tasks: Arc<Mutex<HashMap<u64, Task>>>,
    next_id: Arc<Mutex<u64>>,
}

impl TaskManager {
    pub fn new() -> Self {
        Self {
            tasks: Arc::new(Mutex::new(HashMap::new())),
            next_id: Arc::new(Mutex::new(1)),
        }
    }

    pub fn add_task(&self, title: &str) -> u64 {
        let mut id_lock = self.next_id.lock().unwrap();
        let id = *id_lock;
        *id_lock += 1;
        drop(id_lock);
        let task = Task { id, title: title.to_string(), completed: false };
        self.tasks.lock().unwrap().insert(id, task);
        id
    }
}

fn main() {
    let manager = TaskManager::new();
    let id = manager.add_task("Learn Rust");
    println!("Created task: {}", id);
}`,

  java: `import java.util.*;
import java.util.concurrent.*;
import java.time.LocalDateTime;

public class OrderService {
    private final Map<String, Order> orders = new ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    public static class Order {
        private final String id;
        private final String customerName;
        private final double amount;
        private final LocalDateTime createdAt;

        public Order(String id, String customerName, double amount) {
            this.id = id;
            this.customerName = customerName;
            this.amount = amount;
            this.createdAt = LocalDateTime.now();
        }
    }

    public CompletableFuture<Order> createOrderAsync(String customer, double amount) {
        return CompletableFuture.supplyAsync(() -> {
            String id = UUID.randomUUID().toString();
            Order order = new Order(id, customer, amount);
            orders.put(id, order);
            return order;
        }, executor);
    }

    public static void main(String[] args) {
        OrderService service = new OrderService();
        service.createOrderAsync("John Doe", 99.99)
              .thenAccept(order -> System.out.println("Created: " + order.id));
    }
}`,

  bash: `#!/bin/bash
set -euo pipefail

readonly LOG_FILE="/var/log/deploy.log"

log() {
    local level="$1"; shift
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] [$level] $*" | tee -a "$LOG_FILE"
}

check_dependencies() {
    local deps=("docker" "docker-compose" "curl")
    for dep in "\${deps[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            log "ERROR" "Missing: $dep"
            exit 1
        fi
    done
    log "INFO" "All dependencies satisfied"
}

deploy() {
    local environment="\${1:-production}"
    log "INFO" "Deploying to $environment"
    check_dependencies
    docker-compose pull
    docker-compose up -d --remove-orphans
    log "INFO" "Deployment successful"
}

main() {
    trap 'log "ERROR" "Failed on line $LINENO"' ERR
    deploy "$@"
}

main "$@"`,

  json: `{
  "name": "my-awesome-project",
  "version": "2.1.0",
  "description": "A modern web application",
  "main": "dist/index.js",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc && vite build",
    "test": "vitest",
    "lint": "eslint . --ext .ts,.tsx"
  },
  "dependencies": {
    "express": "^4.18.2",
    "zod": "^3.22.4",
    "@prisma/client": "^5.6.0"
  },
  "devDependencies": {
    "@types/node": "^20.9.0",
    "typescript": "^5.3.2",
    "vitest": "^0.34.6"
  },
  "engines": { "node": ">=18.0.0" },
  "license": "MIT"
}`,

  yaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-application
  namespace: production
  labels:
    app: web
    version: v2.1.0
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web
  template:
    spec:
      containers:
        - name: app
          image: registry.example.com/app:v2.1.0
          ports:
            - containerPort: 8080
          resources:
            requests:
              memory: "256Mi"
              cpu: "250m"
            limits:
              memory: "512Mi"
              cpu: "500m"`,

  sql: `WITH RECURSIVE category_tree AS (
    SELECT id, name, parent_id, 0 as level
    FROM categories
    WHERE parent_id IS NULL

    UNION ALL

    SELECT c.id, c.name, c.parent_id, ct.level + 1
    FROM categories c
    INNER JOIN category_tree ct ON c.parent_id = ct.id
),
product_stats AS (
    SELECT
        p.category_id,
        COUNT(*) as product_count,
        AVG(p.price) as avg_price
    FROM products p
    WHERE p.is_active = true
    GROUP BY p.category_id
)
SELECT
    ct.id,
    ct.name as category_name,
    COALESCE(ps.product_count, 0) as total_products,
    ROUND(ps.avg_price::numeric, 2) as average_price
FROM category_tree ct
LEFT JOIN product_stats ps ON ct.id = ps.category_id
ORDER BY ct.level, ct.name;`,
};

const DEFAULT_TITLES = {
  typescript: "index",
  tsx: "App",
  javascript: "index",
  jsx: "App",
  html: "index",
  css: "styles",
  scss: "styles",
  python: "main",
  go: "main",
  rust: "main",
  java: "Main",
  kotlin: "Main",
  csharp: "Program",
  cpp: "main",
  c: "main",
  php: "index",
  ruby: "app",
  bash: "deploy",
  json: "package",
  yaml: "config",
  markdown: "README",
  sql: "query",
  graphql: "schema",
};

// ── Type aliases for safe indexing ──
type DefaultTitleKey = keyof typeof DEFAULT_TITLES;
type CodeTemplateKey = keyof typeof CODE_TEMPLATES;

const LANGUAGES = [
  {
    group: "Web",
    items: [
      { id: "typescript", label: "TypeScript", ext: "ts", color: "#3178c6" },
      { id: "tsx", label: "TSX / React", ext: "tsx", color: "#61dafb" },
      { id: "javascript", label: "JavaScript", ext: "js", color: "#f7df1e" },
      { id: "jsx", label: "JSX / React", ext: "jsx", color: "#61dafb" },
      { id: "html", label: "HTML", ext: "html", color: "#e34c26" },
      { id: "css", label: "CSS", ext: "css", color: "#264de4" },
      { id: "scss", label: "SCSS", ext: "scss", color: "#cc6699" },
    ],
  },
  {
    group: "Backend",
    items: [
      { id: "python", label: "Python", ext: "py", color: "#3776ab" },
      { id: "go", label: "Go", ext: "go", color: "#00add8" },
      { id: "rust", label: "Rust", ext: "rs", color: "#dea584" },
      { id: "java", label: "Java", ext: "java", color: "#b07219" },
      { id: "bash", label: "Bash", ext: "sh", color: "#4eaa25" },
    ],
  },
  {
    group: "Data",
    items: [
      { id: "json", label: "JSON", ext: "json", color: "#cb171e" },
      { id: "yaml", label: "YAML", ext: "yaml", color: "#cb171e" },
      { id: "sql", label: "SQL", ext: "sql", color: "#f29111" },
    ],
  },
];

const ALL_LANGS = LANGUAGES.flatMap((g) => g.items);

export default function Editor() {
  const { code, lang: storeLangId, title: storeTitle, set } = useStore();

  const initialLang =
    ALL_LANGS.find((l) => l.id === storeLangId) || ALL_LANGS[1];

  const [focused, setFocused] = useState(false);
  const [cursorLine, setCursorLine] = useState(0);
  const [cursorCol, setCursorCol] = useState(0);
  const [lang, setLang] = useState(initialLang);
  const [title, setTitle] = useState(
    // ── FIX 1: cast initialLang.id to DefaultTitleKey ──
    storeTitle || DEFAULT_TITLES[initialLang.id as DefaultTitleKey] || "untitled",
  );
  const [editingTitle, setEditingTitle] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [selectionRange, setSelectionRange] = useState({ start: 0, end: 0 });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineColRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const langPickerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── FIX 2: cast initialLang.id to CodeTemplateKey ──
  useEffect(() => {
    if (!code && CODE_TEMPLATES[initialLang.id as CodeTemplateKey]) {
      set({ code: CODE_TEMPLATES[initialLang.id as CodeTemplateKey] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lineCount = Math.max((code || "").split("\n").length, 12);
  const wordCount = code?.trim() ? code.trim().split(/\s+/).length : 0;
  const charCount = code?.length || 0;
  const linePercent = Math.min(
    (cursorLine / Math.max(lineCount - 1, 1)) * 100,
    100,
  );

  const filteredGroups = LANGUAGES.map((g) => ({
    ...g,
    items: g.items.filter(
      (l) =>
        l.label.toLowerCase().includes(langSearch.toLowerCase()) ||
        l.ext.toLowerCase().includes(langSearch.toLowerCase()),
    ),
  })).filter((g) => g.items.length > 0);

  useEffect(() => {
    if (editingTitle) titleInputRef.current?.select();
  }, [editingTitle]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langPickerRef.current && !langPickerRef.current.contains(e.target as Node)) {
        setShowLangPicker(false);
        setLangSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleScroll = () => {
    if (lineColRef.current && textareaRef.current) {
      lineColRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newCode =
        (code || "").substring(0, start) + "  " + (code || "").substring(end);
      set({ code: newCode });
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
    setIsTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 500);
  };

  const updateCursor = useCallback(() => {
    if (!textareaRef.current) return;
    const pos = textareaRef.current.selectionStart;
    const before = (code || "").substring(0, pos);
    const lines = before.split("\n");
    setCursorLine(lines.length - 1);
    setCursorCol(lines[lines.length - 1].length);
    setSelectionRange({
      start: textareaRef.current.selectionStart,
      end: textareaRef.current.selectionEnd,
    });
  }, [code]);

  // ── FIX 3: cast l.id to both key types in selectLang ──
  const selectLang = (l: typeof ALL_LANGS[number]) => {
    setLang(l);
    setShowLangPicker(false);
    setLangSearch("");
    const newTitle = DEFAULT_TITLES[l.id as DefaultTitleKey] || "untitled";
    setTitle(newTitle);
    set({
      lang: l.id,
      title: newTitle,
      code: CODE_TEMPLATES[l.id as CodeTemplateKey] || "",
    });
  };

  const updateTitle = (val: string) => {
    setTitle(val);
    set({ title: val });
  };

  const fullFileName = `${title}.${lang.ext}`;

  return (
    <div
      style={{
        width: "100%",
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }

        @keyframes glow {
          0%, 100% { box-shadow: 0 0 0 1px rgba(255,255,255,0.06), 0 4px 24px rgba(0,0,0,0.4); }
          50% { box-shadow: 0 0 0 1px rgba(255,255,255,0.1), 0 4px 32px rgba(0,0,0,0.5); }
        }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes slideIn {
          from { opacity:0; transform:translateY(-6px) scale(0.98); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(8px); }
          to   { opacity:1; transform:translateY(0); }
        }

        .editor-root { animation: fadeUp 0.4s ease both; }

        .editor-frame {
          background: rgba(10,13,20,0.95);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px;
          overflow: hidden;
          animation: glow 4s ease-in-out infinite;
          transition: border-color 0.2s;
        }
        .editor-frame.focused { border-color: rgba(255,255,255,0.15); }

        .topbar {
          display:flex; align-items:center; justify-content:space-between;
          padding:10px 16px;
          background:rgba(0,0,0,0.3);
          border-bottom:1px solid rgba(255,255,255,0.05);
        }

        .dots { display:flex; gap:6px; align-items:center; }
        .dot { width:11px; height:11px; border-radius:50%; opacity:0.8; transition:opacity 0.15s; }
        .dot:hover { opacity:1; }
        .dot-red { background:#ff5f57; }
        .dot-yellow { background:#ffbd2e; }
        .dot-green { background:#28c840; }

        .filename-display {
          font-size:12px; color:rgba(255,255,255,0.4); letter-spacing:0.02em;
          display:flex; align-items:center; gap:8px;
        }
        .typing-dot {
          width:6px; height:6px; border-radius:50%;
          background:#63b3ed;
          animation:blink 0.7s ease-in-out infinite;
          display:inline-block;
        }

        .editor-body { display:flex; height:380px; position:relative; }

        .line-numbers {
          width:52px; flex-shrink:0; padding:16px 0;
          overflow:hidden;
          background:rgba(0,0,0,0.2);
          border-right:1px solid rgba(255,255,255,0.04);
          user-select:none; position:relative;
        }
        .line-num {
          height:24px; display:flex; align-items:center; justify-content:flex-end;
          padding-right:12px; font-size:11px;
          font-family:'JetBrains Mono',monospace;
          color:rgba(255,255,255,0.18); cursor:pointer;
          transition:color 0.1s; position:relative; z-index:1;
        }
        .line-num:hover { color:rgba(255,255,255,0.5); }
        .line-num.active { color:rgba(255,255,255,0.75); font-weight:600; }

        .active-line-bg {
          position:absolute; left:0; right:0; height:24px;
          background:rgba(255,255,255,0.04); border-right:2px solid;
          transition:top 0.12s cubic-bezier(0.4,0,0.2,1); pointer-events:none;
        }

        .textarea-wrap { flex:1; position:relative; }

        textarea.code-input {
          position:absolute; inset:0; width:100%; height:100%;
          background:transparent; color:rgba(255,255,255,0.82);
          font-family:'JetBrains Mono',monospace;
          font-size:13px; line-height:24px;
          padding:16px; resize:none; border:none; outline:none;
          tab-size:2; overflow-y:auto;
          scrollbar-width:thin;
          scrollbar-color:rgba(255,255,255,0.1) transparent;
        }
        textarea.code-input::placeholder { color:rgba(255,255,255,0.12); }
        textarea.code-input::-webkit-scrollbar { width:5px; }
        textarea.code-input::-webkit-scrollbar-thumb {
          background:rgba(255,255,255,0.1); border-radius:3px;
        }

        .selection-badge {
          position:absolute; bottom:12px; right:12px;
          background:rgba(20,24,36,0.9);
          border:1px solid rgba(255,255,255,0.08);
          padding:4px 10px; border-radius:8px;
          font-size:11px; color:rgba(255,255,255,0.4);
          animation:slideIn 0.15s ease both; pointer-events:none;
        }

        .progress-bar { height:2px; background:rgba(255,255,255,0.04); overflow:hidden; }
        .progress-fill { height:100%; transition:width 0.3s cubic-bezier(0.4,0,0.2,1); }

        .header-row {
          display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;
        }

        .file-info {
          display:flex; align-items:center; gap:10px;
          background:rgba(14,17,26,0.85);
          border:1px solid rgba(255,255,255,0.07);
          border-radius:10px; padding:8px 12px;
        }
        .lang-dot-badge { width:10px; height:10px; border-radius:50%; flex-shrink:0; }

        .file-name-btn {
          background:none; border:none; cursor:pointer;
          font-family:'JetBrains Mono',monospace; font-size:13px;
          color:rgba(255,255,255,0.65); padding:0;
          transition:color 0.15s; display:flex; align-items:center; gap:2px;
        }
        .file-name-btn:hover { color:rgba(255,255,255,0.9); }

        .title-input-inline {
          background:none; border:none;
          border-bottom:1px solid rgba(255,255,255,0.2);
          font-family:'JetBrains Mono',monospace;
          font-size:13px; color:#63b3ed; outline:none; width:100px; padding:0 2px;
        }

        .action-btn {
          background:rgba(14,17,26,0.85);
          border:1px solid rgba(255,255,255,0.07);
          border-radius:8px; padding:7px 9px; cursor:pointer;
          color:rgba(255,255,255,0.35); transition:all 0.15s;
          display:flex; align-items:center; justify-content:center;
        }
        .action-btn:hover { color:rgba(255,255,255,0.75); border-color:rgba(255,255,255,0.15); }
        .actions-group { display:flex; gap:6px; }

        .lang-selector-wrap { position:relative; }
        .lang-selector-btn {
          display:flex; align-items:center; gap:8px;
          background:rgba(14,17,26,0.85);
          border:1px solid rgba(255,255,255,0.07);
          border-radius:10px; padding:8px 14px; cursor:pointer;
          font-family:'JetBrains Mono',monospace; font-size:12px;
          color:rgba(255,255,255,0.65); transition:all 0.15s;
        }
        .lang-selector-btn:hover, .lang-selector-btn.open {
          border-color:rgba(255,255,255,0.15); color:rgba(255,255,255,0.9);
        }
        .chevron {
          width:12px; height:12px; fill:none; stroke:currentColor;
          stroke-width:2; transition:transform 0.2s;
        }
        .chevron.open { transform:rotate(180deg); }

        .lang-picker-dropdown {
          position:absolute; top:calc(100% + 8px); right:0; width:260px;
          background:rgba(12,15,24,0.97);
          border:1px solid rgba(255,255,255,0.1);
          border-radius:14px; overflow:hidden;
          box-shadow:0 16px 48px rgba(0,0,0,0.6);
          z-index:100; animation:slideIn 0.18s ease both;
        }
        .lang-search-wrap { padding:10px 12px; border-bottom:1px solid rgba(255,255,255,0.05); }
        .lang-search {
          width:100%; background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.07); border-radius:8px;
          padding:7px 10px 7px 32px;
          font-family:'JetBrains Mono',monospace; font-size:12px;
          color:rgba(255,255,255,0.7); outline:none; transition:border-color 0.15s;
        }
        .lang-search:focus { border-color:rgba(255,255,255,0.2); }
        .lang-search::placeholder { color:rgba(255,255,255,0.2); }
        .lang-search-icon {
          position:absolute; left:22px; top:50%; transform:translateY(-50%);
          width:13px; height:13px; color:rgba(255,255,255,0.25); pointer-events:none;
        }

        .lang-list { max-height:260px; overflow-y:auto; padding:8px; }
        .lang-list::-webkit-scrollbar { width:4px; }
        .lang-list::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.08); border-radius:2px; }

        .lang-group-label {
          padding:6px 8px; font-size:9px; font-weight:700;
          letter-spacing:0.12em; text-transform:uppercase;
          color:rgba(255,255,255,0.2);
          display:flex; align-items:center; gap:8px;
        }
        .lang-group-line { flex:1; height:1px; background:rgba(255,255,255,0.06); }

        .lang-item {
          display:flex; align-items:center; justify-content:space-between;
          width:100%; padding:8px 10px; border-radius:8px;
          border:none; background:none; cursor:pointer;
          font-family:'JetBrains Mono',monospace; font-size:12px;
          color:rgba(255,255,255,0.5); transition:all 0.12s; text-align:left;
        }
        .lang-item:hover { background:rgba(255,255,255,0.05); color:rgba(255,255,255,0.85); }
        .lang-item.active {
          background:rgba(255,255,255,0.07); color:rgba(255,255,255,0.9);
          border:1px solid rgba(255,255,255,0.1);
        }
        .lang-item-left { display:flex; align-items:center; gap:8px; }
        .lang-item-ext { font-size:10px; color:rgba(255,255,255,0.2); }

        .statusbar {
          display:flex; align-items:center; justify-content:space-between; margin-top:10px;
        }
        .status-pill {
          display:flex; align-items:center; gap:7px;
          background:rgba(14,17,26,0.85);
          border:1px solid rgba(255,255,255,0.06);
          border-radius:8px; padding:5px 10px; font-size:11px;
          color:rgba(255,255,255,0.35); font-family:'JetBrains Mono',monospace;
        }
        .status-dot { width:7px; height:7px; border-radius:50%; transition:background 0.3s; }
        .status-dot.active { background:#48bb78; }
        .status-dot.idle { background:rgba(255,255,255,0.2); }
        .stat-pills { display:flex; gap:6px; }
        .stat-label { color:rgba(255,255,255,0.2); margin-right:3px; }
        .stat-val { color:rgba(255,255,255,0.55); }
      `}</style>

      <div className="editor-root">
        {/* ── Header Row ── */}
        <div className="header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="file-info">
              <div
                className="lang-dot-badge"
                style={{ backgroundColor: lang.color }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {editingTitle ? (
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <input
                      ref={titleInputRef}
                      className="title-input-inline"
                      value={title}
                      onChange={(e) => updateTitle(e.target.value)}
                      onBlur={() => setEditingTitle(false)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && setEditingTitle(false)
                      }
                      maxLength={32}
                    />
                    <span
                      style={{
                        color: lang.color,
                        fontSize: 13,
                        fontFamily: "JetBrains Mono,monospace",
                      }}
                    >
                      .{lang.ext}
                    </span>
                  </div>
                ) : (
                  <button
                    className="file-name-btn"
                    onClick={() => setEditingTitle(true)}
                    title="Click to rename"
                  >
                    <span style={{ color: "rgba(255,255,255,0.35)" }}>~/</span>
                    <span
                      style={{
                        borderBottom: "1px dashed rgba(255,255,255,0.15)",
                      }}
                    >
                      {title}
                    </span>
                    <span style={{ color: "rgba(255,255,255,0.2)" }}>.</span>
                    <span style={{ color: lang.color, fontWeight: 600 }}>
                      {lang.ext}
                    </span>
                  </button>
                )}
                <span
                  style={{
                    fontSize: 10,
                    color: "rgba(255,255,255,0.2)",
                    fontFamily: "JetBrains Mono,monospace",
                  }}
                >
                  {lang.label} · UTF-8
                </span>
              </div>
            </div>

            <div className="actions-group">
              <button
                className="action-btn"
                title="Clear"
                onClick={() => set({ code: "" })}
              >
                <svg
                  width="14"
                  height="14"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                </svg>
              </button>
              <button
                className="action-btn"
                title="Copy"
                onClick={() => navigator.clipboard.writeText(code || "")}
              >
                <svg
                  width="14"
                  height="14"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
              </button>
            </div>
          </div>

          {/* Lang picker */}
          <div className="lang-selector-wrap" ref={langPickerRef}>
            <button
              className={`lang-selector-btn${showLangPicker ? " open" : ""}`}
              onClick={() => setShowLangPicker(!showLangPicker)}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: lang.color,
                  display: "inline-block",
                }}
              />
              <span>{lang.label}</span>
              <svg
                className={`chevron${showLangPicker ? " open" : ""}`}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 9l6 6 6-6"
                />
              </svg>
            </button>

            {showLangPicker && (
              <div className="lang-picker-dropdown">
                <div
                  className="lang-search-wrap"
                  style={{ position: "relative" }}
                >
                  <svg
                    className="lang-search-icon"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
                  </svg>
                  <input
                    autoFocus
                    className="lang-search"
                    value={langSearch}
                    onChange={(e) => setLangSearch(e.target.value)}
                    placeholder="Search languages…"
                  />
                </div>
                <div className="lang-list">
                  {filteredGroups.map((group) => (
                    <div key={group.group}>
                      <div className="lang-group-label">
                        <div className="lang-group-line" />
                        {group.group}
                        <div className="lang-group-line" />
                      </div>
                      {group.items.map((l) => (
                        <button
                          key={l.id}
                          className={`lang-item${l.id === lang.id ? " active" : ""}`}
                          onClick={() => selectLang(l)}
                        >
                          <div className="lang-item-left">
                            <div
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                backgroundColor: l.color,
                                flexShrink: 0,
                              }}
                            />
                            <span>{l.label}</span>
                          </div>
                          <span className="lang-item-ext">.{l.ext}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Editor Frame ── */}
        <div className={`editor-frame${focused ? " focused" : ""}`}>
          <div className="topbar">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="dots">
                <div className="dot dot-red" />
                <div className="dot dot-yellow" />
                <div className="dot dot-green" />
              </div>
              <div className="filename-display">
                <span>{fullFileName}</span>
                {isTyping && <span className="typing-dot" />}
              </div>
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
                fontFamily: "JetBrains Mono,monospace",
                display: "flex",
                gap: 12,
              }}
            >
              <span>Ln {cursorLine + 1}</span>
              <span>Col {cursorCol + 1}</span>
              <span style={{ opacity: 0.5 }}>|</span>
              <span>{(code || "").split("\n").length} lines</span>
            </div>
          </div>

          <div className="editor-body">
            <div className="line-numbers" ref={lineColRef}>
              <div
                className="active-line-bg"
                style={{
                  top: cursorLine * LINE_HEIGHT + 16,
                  borderRightColor: lang.color + "80",
                }}
              />
              {Array.from({ length: lineCount }, (_, i) => (
                <div
                  key={i}
                  className={`line-num${i === cursorLine ? " active" : ""}`}
                  onClick={() => {
                    if (textareaRef.current) {
                      const lines = (code || "").split("\n");
                      const pos =
                        lines.slice(0, i).join("\n").length + (i > 0 ? 1 : 0);
                      textareaRef.current.focus();
                      textareaRef.current.setSelectionRange(pos, pos);
                      updateCursor();
                    }
                  }}
                >
                  {i + 1}
                </div>
              ))}
            </div>

            <div className="textarea-wrap">
              <textarea
                ref={textareaRef}
                className="code-input"
                value={code || ""}
                onChange={(e) => {
                  set({ code: e.target.value });
                  setIsTyping(true);
                  if (typingTimeoutRef.current)
                    clearTimeout(typingTimeoutRef.current);
                  typingTimeoutRef.current = setTimeout(
                    () => setIsTyping(false),
                    500,
                  );
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onScroll={handleScroll}
                onKeyDown={handleKeyDown}
                onClick={updateCursor}
                onKeyUp={updateCursor}
                onSelect={updateCursor}
                placeholder={`// Start typing your ${lang.label} code here…`}
                spellCheck={false}
                style={{ caretColor: lang.color }}
              />
              {selectionRange.start !== selectionRange.end && (
                <div className="selection-badge">
                  {selectionRange.end - selectionRange.start} chars selected
                </div>
              )}
            </div>
          </div>

          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${linePercent}%`,
                background: `linear-gradient(90deg, ${lang.color}90, ${lang.color}40)`,
              }}
            />
          </div>
        </div>

        {/* ── Status Bar ── */}
        <div className="statusbar">
          <div style={{ display: "flex", gap: 8 }}>
            <div className="status-pill">
              <div className={`status-dot${focused ? " active" : " idle"}`} />
              <span
                style={{ color: focused ? "rgba(255,255,255,0.6)" : undefined }}
              >
                {focused ? "Editing" : "Ready"}
              </span>
            </div>
            <div className="status-pill">
              <span>
                Ln {cursorLine + 1}, Col {cursorCol + 1}
              </span>
            </div>
          </div>
          <div className="stat-pills">
            <div className="status-pill">
              <span className="stat-label">chars</span>
              <span className="stat-val">{charCount.toLocaleString()}</span>
            </div>
            <div className="status-pill">
              <span className="stat-label">words</span>
              <span className="stat-val">{wordCount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}