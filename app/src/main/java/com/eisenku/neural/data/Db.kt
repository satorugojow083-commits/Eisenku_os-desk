package com.eisenku.neural.data

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Capa de persistencia local (SQLite). Todo funciona sin conexión. */
class Db(context: Context) : SQLiteOpenHelper(context, "neural.db", null, 1) {

    override fun onConfigure(db: SQLiteDatabase) { db.setForeignKeyConstraintsEnabled(true) }

    override fun onCreate(db: SQLiteDatabase) {
        listOf(
            "CREATE TABLE documents(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT,type TEXT,category TEXT,chars INTEGER,chunks INTEGER,version INTEGER,created INTEGER,enabled INTEGER DEFAULT 1)",
            "CREATE TABLE chunks(id INTEGER PRIMARY KEY AUTOINCREMENT,doc_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,idx INTEGER,text TEXT)",
            "CREATE INDEX idx_chunks_doc ON chunks(doc_id)",
            "CREATE INDEX idx_doc_title ON documents(title)",
            "CREATE UNIQUE INDEX uq_memory_text ON memory(text)",
            "CREATE UNIQUE INDEX uq_qa_question ON qa(question)",
            "CREATE VIRTUAL TABLE chunks_fts USING fts4(text, tokenize=unicode61 \"remove_diacritics=2\")",
            "CREATE TABLE memory(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,text TEXT,pinned INTEGER DEFAULT 0,created INTEGER)",
            "CREATE TABLE conversations(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT,created INTEGER,updated INTEGER)",
            "CREATE TABLE messages(id INTEGER PRIMARY KEY AUTOINCREMENT,conv_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,role TEXT,text TEXT,sources TEXT,created INTEGER)",
            "CREATE TABLE qa(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT,answer TEXT,rating INTEGER DEFAULT 0,correction TEXT,created INTEGER)",
            "CREATE TABLE registry(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,name TEXT,note TEXT,created INTEGER)",
            "CREATE TABLE oplog(id INTEGER PRIMARY KEY AUTOINCREMENT,ts INTEGER,actor TEXT,action TEXT,detail TEXT)",
            "CREATE TABLE models(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,path TEXT,size INTEGER,arch TEXT,params TEXT,ctx INTEGER,quant TEXT,added INTEGER)",
            "CREATE TABLE projects(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,created INTEGER)"
        ).forEach(db::execSQL)
    }

    override fun onUpgrade(db: SQLiteDatabase, o: Int, n: Int) {}

    private fun <T> rows(sql: String, args: Array<String> = emptyArray(), map: (Cursor) -> T): List<T> =
        readableDatabase.rawQuery(sql, args).use { c -> buildList { while (c.moveToNext()) add(map(c)) } }

    private fun now() = System.currentTimeMillis()

    // ---------- Registro de operaciones y versiones ----------
    suspend fun log(actor: String, action: String, detail: String = "") = withContext(Dispatchers.IO) {
        writableDatabase.insert("oplog", null, ContentValues().apply { put("ts", now()); put("actor", actor); put("action", action); put("detail", detail) })
        writableDatabase.execSQL("DELETE FROM oplog WHERE id <= (SELECT MAX(id) FROM oplog) - 2000")
    }
    suspend fun logs(limit: Int = 200) = withContext(Dispatchers.IO) {
        rows("SELECT id,ts,actor,action,detail FROM oplog ORDER BY id DESC LIMIT $limit") { LogEntry(it.getLong(0), it.getLong(1), it.getString(2), it.getString(3), it.getString(4)) }
    }
    suspend fun addRegistry(kind: String, name: String, note: String) = withContext(Dispatchers.IO) {
        writableDatabase.insert("registry", null, ContentValues().apply { put("kind", kind); put("name", name); put("note", note); put("created", now()) })
    }
    suspend fun registry() = withContext(Dispatchers.IO) {
        rows("SELECT id,kind,name,note,created FROM registry ORDER BY id DESC LIMIT 300") { RegEntry(it.getLong(0), it.getString(1), it.getString(2), it.getString(3), it.getLong(4)) }
    }

    // ---------- Biblioteca de conocimientos ----------
    suspend fun addDocument(title: String, type: String, category: String, chunks: List<String>): Long = withContext(Dispatchers.IO) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            val prev = rows("SELECT MAX(version) FROM documents WHERE title=?", arrayOf(title)) { it.getInt(0) }.firstOrNull() ?: 0
            val id = db.insert("documents", null, ContentValues().apply {
                put("title", title); put("type", type); put("category", category)
                put("chars", chunks.sumOf { it.length }); put("chunks", chunks.size); put("version", prev + 1); put("created", now()); put("enabled", 1)
            })
            chunks.forEachIndexed { i, t ->
                val cid = db.insert("chunks", null, ContentValues().apply { put("doc_id", id); put("idx", i); put("text", t) })
                db.insert("chunks_fts", null, ContentValues().apply { put("docid", cid); put("text", t) })
            }
            db.setTransactionSuccessful()
            id
        } finally { db.endTransaction() }
    }
    suspend fun documents() = withContext(Dispatchers.IO) {
        rows("SELECT id,title,type,category,chars,chunks,version,created,enabled FROM documents ORDER BY id DESC LIMIT 300") {
            Doc(it.getLong(0), it.getString(1), it.getString(2), it.getString(3), it.getInt(4), it.getInt(5), it.getInt(6), it.getLong(7), it.getInt(8) == 1)
        }
    }
    suspend fun deleteDocument(id: Long) = withContext(Dispatchers.IO) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.execSQL("DELETE FROM chunks_fts WHERE docid IN (SELECT id FROM chunks WHERE doc_id=?)", arrayOf<Any?>(id))
            db.delete("documents", "id=?", arrayOf(id.toString()))
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
    suspend fun setDocEnabled(id: Long, on: Boolean) = withContext(Dispatchers.IO) {
        writableDatabase.execSQL("UPDATE documents SET enabled=? WHERE id=?", arrayOf<Any?>(if (on) 1 else 0, id))
    }

    /** Búsqueda de texto completo (FTS4). [match] es una expresión MATCH ya construida. */
    suspend fun search(match: String, limit: Int): List<SearchHit> = withContext(Dispatchers.IO) {
        if (match.isBlank()) return@withContext emptyList()
        rows(
            "SELECT d.id,d.title,c.text FROM chunks_fts f JOIN chunks c ON c.id=f.docid JOIN documents d ON d.id=c.doc_id " +
                "WHERE chunks_fts MATCH ? AND d.enabled=1 LIMIT $limit", arrayOf(match)
        ) { SearchHit(it.getLong(0), it.getString(1), it.getString(2), 0.0) }
    }

    // ---------- Memoria a largo plazo ----------
    suspend fun addMemory(kind: String, text: String, pinned: Boolean = false) = withContext(Dispatchers.IO) {
        writableDatabase.insertWithOnConflict("memory", null, ContentValues().apply { put("kind", kind); put("text", text); put("pinned", if (pinned) 1 else 0); put("created", now()) }, SQLiteDatabase.CONFLICT_IGNORE)
    }
    suspend fun memories() = withContext(Dispatchers.IO) {
        rows("SELECT id,kind,text,pinned,created FROM memory ORDER BY pinned DESC,id DESC LIMIT 300") { MemoryItem(it.getLong(0), it.getString(1), it.getString(2), it.getInt(3) == 1, it.getLong(4)) }
    }
    suspend fun deleteMemory(id: Long) = withContext(Dispatchers.IO) { writableDatabase.delete("memory", "id=?", arrayOf(id.toString())) }
    suspend fun toggleMemoryPin(id: Long) = withContext(Dispatchers.IO) { writableDatabase.execSQL("UPDATE memory SET pinned=1-pinned WHERE id=?", arrayOf<Any?>(id)) }

    // ---------- Conversaciones ----------
    suspend fun newConversation(title: String): Long = withContext(Dispatchers.IO) {
        writableDatabase.insert("conversations", null, ContentValues().apply { put("title", title); put("created", now()); put("updated", now()) })
    }
    suspend fun conversations() = withContext(Dispatchers.IO) {
        rows("SELECT id,title,updated FROM conversations ORDER BY updated DESC") { Conversation(it.getLong(0), it.getString(1), it.getLong(2)) }
    }
    suspend fun deleteConversation(id: Long) = withContext(Dispatchers.IO) { writableDatabase.delete("conversations", "id=?", arrayOf(id.toString())) }
    suspend fun addMessage(conv: Long, role: String, text: String, sources: String = ""): Long = withContext(Dispatchers.IO) {
        writableDatabase.execSQL("UPDATE conversations SET updated=? WHERE id=?", arrayOf<Any?>(now(), conv))
        writableDatabase.insert("messages", null, ContentValues().apply { put("conv_id", conv); put("role", role); put("text", text); put("sources", sources); put("created", now()) })
    }
    suspend fun updateMessage(id: Long, text: String) = withContext(Dispatchers.IO) { writableDatabase.execSQL("UPDATE messages SET text=? WHERE id=?", arrayOf<Any?>(text, id)) }
    suspend fun messages(conv: Long) = withContext(Dispatchers.IO) {
        rows("SELECT id,conv_id,role,text,sources,created FROM messages WHERE conv_id=? ORDER BY id", arrayOf(conv.toString())) {
            Message(it.getLong(0), it.getLong(1), it.getString(2), it.getString(3), it.getString(4) ?: "", it.getLong(5))
        }
    }

    // ---------- Ejemplos Q&A, evaluación y corrección ----------
    suspend fun addQA(q: String, a: String, rating: Int = 0, correction: String = "") = withContext(Dispatchers.IO) {
        writableDatabase.insertWithOnConflict("qa", null, ContentValues().apply { put("question", q); put("answer", a); put("rating", rating); put("correction", correction); put("created", now()) }, SQLiteDatabase.CONFLICT_IGNORE)
    }
    suspend fun qaList() = withContext(Dispatchers.IO) {
        rows("SELECT id,question,answer,rating,correction,created FROM qa ORDER BY id DESC LIMIT 300") { QA(it.getLong(0), it.getString(1), it.getString(2), it.getInt(3), it.getString(4) ?: "", it.getLong(5)) }
    }
    suspend fun rateQA(id: Long, rating: Int, correction: String) = withContext(Dispatchers.IO) {
        writableDatabase.execSQL("UPDATE qa SET rating=?,correction=? WHERE id=?", arrayOf<Any?>(rating, correction, id))
    }
    suspend fun deleteQA(id: Long) = withContext(Dispatchers.IO) { writableDatabase.delete("qa", "id=?", arrayOf(id.toString())) }

    // ---------- Modelos ----------
    suspend fun addModel(m: ModelEntry): Long = withContext(Dispatchers.IO) {
        writableDatabase.insert("models", null, ContentValues().apply {
            put("name", m.name); put("path", m.path); put("size", m.sizeBytes); put("arch", m.arch); put("params", m.params); put("ctx", m.ctxTrain); put("quant", m.quant); put("added", now())
        })
    }
    suspend fun models() = withContext(Dispatchers.IO) {
        rows("SELECT id,name,path,size,arch,params,ctx,quant,added FROM models ORDER BY id DESC") {
            ModelEntry(it.getLong(0), it.getString(1), it.getString(2), it.getLong(3), it.getString(4) ?: "", it.getString(5) ?: "", it.getInt(6), it.getString(7) ?: "", it.getLong(8))
        }
    }
    suspend fun deleteModel(id: Long) = withContext(Dispatchers.IO) { writableDatabase.delete("models", "id=?", arrayOf(id.toString())) }

    // ---------- Proyectos ----------
    suspend fun addProject(name: String): Long = withContext(Dispatchers.IO) {
        writableDatabase.insert("projects", null, ContentValues().apply { put("name", name); put("created", now()) })
    }
    suspend fun projects() = withContext(Dispatchers.IO) { rows("SELECT id,name,created FROM projects ORDER BY id DESC") { Project(it.getLong(0), it.getString(1), it.getLong(2)) } }
    suspend fun deleteProject(id: Long) = withContext(Dispatchers.IO) { writableDatabase.delete("projects", "id=?", arrayOf(id.toString())) }

    suspend fun docVersion(id: Long): Int = withContext(Dispatchers.IO) { rows("SELECT version FROM documents WHERE id=?", arrayOf(id.toString())) { it.getInt(0) }.firstOrNull() ?: 1 }

    /**
     * Importación masiva: una transacción con confirmaciones parciales cada 2000 filas.
     * El bloque es síncrono a propósito (las transacciones de SQLite están ligadas al hilo).
     */
    suspend fun <T> bulk(block: (Bulk) -> T): T = withContext(Dispatchers.IO) {
        val d = writableDatabase; d.beginTransaction()
        try { val r = block(Bulk(d)); d.setTransactionSuccessful(); r } finally { d.endTransaction() }
    }

    inner class Bulk(private val d: SQLiteDatabase) {
        private var pending = 0
        private fun step() { if (++pending >= 2000) { d.setTransactionSuccessful(); d.endTransaction(); d.beginTransaction(); pending = 0 } }

        fun doc(title: String, type: String, category: String, chunks: List<String>): Long {
            val prev = d.rawQuery("SELECT MAX(version) FROM documents WHERE title=?", arrayOf(title)).use { c -> if (c.moveToFirst()) c.getInt(0) else 0 }
            val id = d.insert("documents", null, ContentValues().apply {
                put("title", title); put("type", type); put("category", category); put("chars", chunks.sumOf { it.length }); put("chunks", chunks.size); put("version", prev + 1); put("created", now()); put("enabled", 1)
            })
            chunks.forEach { t ->
                val cid = d.insert("chunks", null, ContentValues().apply { put("doc_id", id); put("idx", 0); put("text", t) })
                d.insert("chunks_fts", null, ContentValues().apply { put("docid", cid); put("text", t) })
            }
            step(); return id
        }
        fun memory(kind: String, text: String): Boolean {
            val r = d.insertWithOnConflict("memory", null, ContentValues().apply { put("kind", kind); put("text", text); put("pinned", 1); put("created", now()) }, SQLiteDatabase.CONFLICT_IGNORE)
            step(); return r != -1L
        }
        fun qa(q: String, a: String, rating: Int, correction: String): Boolean {
            val r = d.insertWithOnConflict("qa", null, ContentValues().apply { put("question", q); put("answer", a); put("rating", rating); put("correction", correction); put("created", now()) }, SQLiteDatabase.CONFLICT_IGNORE)
            step(); return r != -1L
        }
    }

    /** Estadísticas para Inicio y Diagnóstico. */
    suspend fun count(table: String): Int = withContext(Dispatchers.IO) { rows("SELECT COUNT(*) FROM $table") { it.getInt(0) }.first() }
}
