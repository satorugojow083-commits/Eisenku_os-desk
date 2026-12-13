package com.eisenku.neural

import android.app.Application
import com.arm.aichat.AiChat
import com.arm.aichat.InferenceEngine
import com.eisenku.neural.core.*
import com.eisenku.neural.data.Db
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader

class NeuralApp : Application() {
    lateinit var db: Db
    lateinit var engine: InferenceEngine
    lateinit var models: ModelManager
    lateinit var rag: Rag
    lateinit var knowledge: KnowledgeService
    lateinit var sandbox: Sandbox
    lateinit var packages: PackageImporter
    lateinit var speaker: Speaker

    override fun onCreate() {
        super.onCreate()
        instance = this
        PDFBoxResourceLoader.init(applicationContext)
        db = Db(this)
        engine = AiChat.getInferenceEngine(this)
        models = ModelManager(this, db, engine)
        rag = Rag(db)
        knowledge = KnowledgeService(this, db)
        sandbox = Sandbox(this, db)
        packages = PackageImporter(this, db)
        speaker = Speaker(this)
    }

    companion object { lateinit var instance: NeuralApp }
}
