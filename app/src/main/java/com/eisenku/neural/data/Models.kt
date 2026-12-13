package com.eisenku.neural.data

data class Doc(val id: Long, val title: String, val type: String, val category: String, val chars: Int, val chunks: Int, val version: Int, val created: Long, val enabled: Boolean)
data class SearchHit(val docId: Long, val docTitle: String, val text: String, val score: Double)
data class MemoryItem(val id: Long, val kind: String, val text: String, val pinned: Boolean, val created: Long)
data class Conversation(val id: Long, val title: String, val updated: Long)
data class Message(val id: Long, val convId: Long, val role: String, val text: String, val sources: String, val created: Long)
data class QA(val id: Long, val question: String, val answer: String, val rating: Int, val correction: String, val created: Long)
data class RegEntry(val id: Long, val kind: String, val name: String, val note: String, val created: Long)
data class LogEntry(val id: Long, val ts: Long, val actor: String, val action: String, val detail: String)
data class ModelEntry(val id: Long, val name: String, val path: String, val sizeBytes: Long, val arch: String, val params: String, val ctxTrain: Int, val quant: String, val added: Long)
data class Project(val id: Long, val name: String, val created: Long)
