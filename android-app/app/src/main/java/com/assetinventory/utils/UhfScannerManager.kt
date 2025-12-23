package com.assetinventory.utils

import android.util.Log
import com.seuic.uhf.UHFService
import com.seuic.uhf.EPC
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.util.concurrent.ConcurrentHashMap

class UhfScannerManager {
    private val uhf: UHFService = UHFService.getInstance()
    private var pollingJob: Job? = null
    private val seenEpc = ConcurrentHashMap.newKeySet<String>()

    interface Listener {
        fun onEpcScanned(epc: String, rssi: Int)
        fun onError(message: String)
        fun onStateChanged(running: Boolean)
    }

    fun open(listener: Listener? = null): Boolean {
        val ok = uhf.open()
        if (!ok) {
            listener?.onError("Không mở được UHF scanner")
        }
        return ok
    }

    fun close() {
        stopInventory()
        uhf.close()
    }

    fun startInventory(listener: Listener) {
        if (!uhf.inventoryStart()) {
            listener.onError("Không start được inventory")
            return
        }
        listener.onStateChanged(true)
        // reset cache for a new session
        seenEpc.clear()

        pollingJob?.cancel()
        pollingJob = CoroutineScope(Dispatchers.IO).launch {
            while (isActive) {
                try {
                    val tags: List<EPC>? = uhf.tagIDs
                    tags?.forEach { epc ->
                        val id = epc.idString()
                        if (id != null && seenEpc.add(id)) {
                            listener.onEpcScanned(id, epc.rssi)
                        }
                    }
                } catch (e: Exception) {
                    Log.e("UhfScanner", "poll error", e)
                    listener.onError(e.message ?: "Lỗi đọc EPC")
                }
                delay(120L)
            }
        }
    }

    fun stopInventory() {
        pollingJob?.cancel()
        pollingJob = null
        uhf.inventoryStop()
    }

    private fun EPC.idString(): String? {
        return try {
            // Sử dụng getId() để lấy String từ EPC
            this.getId()
        } catch (e: Exception) {
            null
        }
    }
}

