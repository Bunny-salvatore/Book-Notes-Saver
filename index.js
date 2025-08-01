import express from "express";
import axios from "axios";
import bodyParser from "body-parser";

const app = express();
const port = 3000;

app.set("view engine", "ejs");
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let saved_notes = [];
let tempBookStore = {};

// Search function
async function searchBooks(query) {
  if (!query || !query.trim()) return [];
  try {
    const encoded = encodeURIComponent(query.trim());
    const response = await axios.get(`https://openlibrary.org/search.json?title=${encoded}`);
    return response.data.docs.slice(0, 10);
  } catch (err) {
    console.error("Search error:", err.message);
    return [];
  }
}

// GET /
app.get("/", async (req, res) => {
  const query = req.query.search;
  const books = query ? await searchBooks(query) : [];
  res.render("index.ejs", { books });
});

// POST /search → redirect to GET /
app.post("/search", (req, res) => {
  const { search } = req.body;
  res.redirect(`/?search=${encodeURIComponent(search.trim())}`);
});

// POST /add → go to /save/:id form
app.post("/add", (req, res) => {
  const { title, author_name, author_key } = req.body;
  const id = Date.now().toString();
  tempBookStore[id] = { id, title, author_name, author_key };
  res.redirect(`/save/${id}`);
});

// GET /save/:id → render save form
app.get("/save/:id", (req, res) => {
  const book = tempBookStore[req.params.id];
  if (!book) return res.status(404).send("Book not found");

  res.render("save.ejs", {
    book: { ...book, note: "" },
    isEdit: false
  });
});

// POST /save/:id → save or update note
app.post("/save/:id", (req, res) => {
  const { title, author_name, author_key, note } = req.body;
  const id = req.params.id;

  const existing = saved_notes.find(n => n.id === id);
  if (existing) {
    existing.note = note;
  } else {
    saved_notes.push({ id, title, author_name, author_key, note });
  }

  delete tempBookStore[id];
  res.redirect("/notes");
});

// GET /notes → list all notes
app.get("/notes", (req, res) => {
  res.render("notes.ejs", { notes: saved_notes });
});

// GET /edit/:id → load save.ejs with existing note
app.get("/edit/:id", (req, res) => {
  const id = req.params.id;
  const note = saved_notes.find(n => n.id === id);
  if (!note) return res.status(404).send("Note not found");

  res.render("save.ejs", {
    book: note,
    isEdit: true
  });
});

// POST /delete → remove note
app.post("/delete", (req, res) => {
  const { id } = req.body;
  saved_notes = saved_notes.filter(n => n.id !== id);
  res.redirect("/notes");
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
