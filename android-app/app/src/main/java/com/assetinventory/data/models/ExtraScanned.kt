package com.assetinventory.data.models

import com.google.gson.annotations.SerializedName

data class ExtraScanned(
    @SerializedName("_id")
    val id: String,
    val assetCode: String,
    val assetName: String,
    val area: String? = null,
    val departmentCode: String? = null,
    val departmentName: String? = null,
    val epc: String? = null,
    val factoryShortName: String? = null,
    val scannedBy: String? = null,
    val scannedAt: String? = null,
    val note: String? = null
)

// Response model cho pagination (dùng chung PaginationInfo trong SheetAsset.kt)
data class ExtraScannedResponse(
    val data: List<ExtraScanned>,
    val pagination: PaginationInfo
)
