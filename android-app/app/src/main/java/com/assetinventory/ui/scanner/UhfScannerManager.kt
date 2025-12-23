package com.assetinventory.ui.scanner

import android.util.Log
import com.seuic.uhf.EPC
import com.seuic.uhf.UHFService
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Wrapper đơn giản cho AutoID UHF SDK.
 * Quản lý open/close và inventoryStart/Stop, đọc EPC list.
 * Scanner sẽ tự động quét khi bóp cò (trigger) sau khi startInventory().
 */
class UhfScannerManager private constructor() {
    private val service: UHFService = UHFService.getInstance()
    private var isOpened = false
    private var isInventoryRunning = false

    suspend fun open(): Boolean = withContext(Dispatchers.IO) {
        try {
            if (isOpened) {
                Log.d("UhfScanner", "Scanner already opened")
                return@withContext true
            }
            val result = service.open()
            isOpened = result
            Log.d("UhfScanner", "Scanner open: $result")
            result
        } catch (e: Exception) {
            Log.e("UhfScanner", "Error opening scanner", e)
            false
        }
    }

    suspend fun close() {
        withContext(Dispatchers.IO) {
            try {
                if (isInventoryRunning) {
                    stopInventory()
                }
                if (isOpened) {
                    service.close()
                    isOpened = false
                    Log.d("UhfScanner", "Scanner closed")
                }
                Unit // Explicit Unit return to ensure this is a statement block
            } catch (e: Exception) {
                Log.e("UhfScanner", "Error closing scanner", e)
            }
        }
    }

    suspend fun startInventory(): Boolean = withContext(Dispatchers.IO) {
        try {
            if (!isOpened) {
                Log.w("UhfScanner", "Scanner not opened, cannot start inventory")
                return@withContext false
            }
            if (isInventoryRunning) {
                Log.d("UhfScanner", "Inventory already running")
                return@withContext true
            }
            val result = service.inventoryStart()
            isInventoryRunning = result
            Log.d("UhfScanner", "Inventory start: $result")
            result
        } catch (e: Exception) {
            Log.e("UhfScanner", "Error starting inventory", e)
            false
        }
    }

    suspend fun stopInventory(): Boolean = withContext(Dispatchers.IO) {
        try {
            if (!isInventoryRunning) {
                return@withContext true
            }
            val result = service.inventoryStop()
            isInventoryRunning = false
            Log.d("UhfScanner", "Inventory stop: $result")
            result
        } catch (e: Exception) {
            Log.e("UhfScanner", "Error stopping inventory", e)
            false
        }
    }

    suspend fun getEpcList(): List<EpcTag> = withContext(Dispatchers.IO) {
        try {
            if (!isOpened) {
                Log.w("UhfScanner", "getEpcList: Scanner not opened")
                return@withContext emptyList()
            }
            if (!isInventoryRunning) {
                Log.w("UhfScanner", "getEpcList: Inventory not running")
                return@withContext emptyList()
            }
            
            val rawList: List<EPC>? = service.tagIDs
            if (rawList == null) {
                Log.d("UhfScanner", "getEpcList: tagIDs is null")
                return@withContext emptyList()
            }
            
            Log.d("UhfScanner", "getEpcList: Found ${rawList.size} raw EPC tags")
            
            val result = rawList.mapNotNull { epc ->
                try {
                    val epcString = epc.getId()
                    if (epcString != null) {
                        Log.d("UhfScanner", "getEpcList: EPC=$epcString, RSSI=${epc.rssi}, Count=${epc.count}")
                        EpcTag(
                            epc = epcString,
                            rssi = epc.rssi,
                            count = epc.count
                        )
                    } else {
                        Log.w("UhfScanner", "getEpcList: EPC string is null")
                        null
                    }
                } catch (e: Exception) {
                    Log.w("UhfScanner", "Error getting EPC ID", e)
                    null
                }
            }
            
            Log.d("UhfScanner", "getEpcList: Returning ${result.size} valid EPC tags")
            result
        } catch (e: Exception) {
            Log.e("UhfScanner", "Error getting EPC list", e)
            emptyList()
        }
    }

    companion object {
        @Volatile
        private var instance: UhfScannerManager? = null

        fun get(): UhfScannerManager {
            return instance ?: synchronized(this) {
                instance ?: UhfScannerManager().also { instance = it }
            }
        }
    }
}

data class EpcTag(
    val epc: String?,
    val rssi: Int,
    val count: Int
)

