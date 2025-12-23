package com.assetinventory.data.models

data class SheetAsset(
    val _id: String,
    val assetCode: String,
    val assetName: String,
    val area: String? = null,
    val departmentCode: String? = null,
    val departmentName: String? = null,
    val epc: String? = null,
    val checked: Boolean = false,
    val checkedBy: String? = null,
    val checkedAt: String? = null
)

// SheetSummary đã được định nghĩa trong ApiResponse.kt
// Sử dụng typealias SheetSummary = SheetSummaryResponse

data class SheetAssetsGrouped(
    val checked: List<SheetAsset>,
    val unchecked: List<SheetAsset>,
    val totalChecked: Int,
    val totalUnchecked: Int
)

// Response model cho pagination
data class SheetAssetsResponse(
    val data: List<SheetAsset>,
    val pagination: PaginationInfo
)

data class PaginationInfo(
    val page: Int,
    val limit: Int,
    val total: Int,
    val totalAfterFilter: Int,
    val hasMore: Boolean,
    val totalPages: Int
)





