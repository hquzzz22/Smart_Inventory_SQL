package com.assetinventory.data.models

data class ApiResponse<T>(
    val success: Boolean? = null,
    val data: T? = null,
    val message: String? = null
)

// Response từ GET /api/assets
data class AssetListResponse(
    val assets: List<Asset>,
    val pagination: Pagination
)

data class Pagination(
    val total: Int,
    val page: Int,
    val limit: Int,
    val totalPages: Int
)

// Response từ GET /api/assets/factories
data class FactoriesResponse(
    val factories: List<String>
)

// Response từ GET /api/auth/me
data class UserResponse(
    val user: User
)

data class MetaResponse(
    val areas: List<String>? = null,
    val departments: List<Department>? = null,
    val departmentCodes: List<String>? = null,
    val departmentNames: List<String>? = null
)

data class Department(
    val code: String,
    val name: String
)

// Summary response
data class SheetSummaryResponse(
    val totalAssets: Int,
    val totalChecked: Int,
    val totalUnchecked: Int,
    val totalExtraScanned: Int? = 0
)

// Alias for use in ApiService
typealias SheetSummary = SheetSummaryResponse

