package com.assetinventory.data.api

import com.assetinventory.data.models.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {
    
    // Auth
    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<AuthResponse>
    
    @POST("auth/register")
    suspend fun register(@Body request: RegisterRequest): Response<AuthResponse>
    
    @GET("auth/me")
    suspend fun getCurrentUser(): Response<UserResponse>
    
    // Assets
    @GET("assets")
    suspend fun getAssets(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20,
        @Query("search") search: String? = null,
        @Query("factory") factory: String? = null,
        @Query("area") area: String? = null,
        @Query("departmentCode") departmentCode: String? = null
    ): Response<AssetListResponse>
    
    @GET("assets/{id}")
    suspend fun getAssetById(@Path("id") id: String): Response<Asset>
    
    @POST("assets")
    suspend fun createAsset(@Body asset: Asset): Response<Asset>
    
    @PUT("assets/{id}")
    suspend fun updateAsset(
        @Path("id") id: String,
        @Body asset: Asset
    ): Response<Asset>
    
    @DELETE("assets/{id}")
    suspend fun deleteAsset(@Path("id") id: String): Response<DeleteResponse>
    
    @GET("assets/factories")
    suspend fun getFactories(): Response<FactoriesResponse>
    
    @GET("assets/meta/{factory}")
    suspend fun getMetaByFactory(@Path("factory") factory: String): Response<MetaResponse>
    
    @GET("assets/meta")
    suspend fun getMeta(): Response<MetaResponse>
    
    @GET("assets/export")
    suspend fun exportAssets(
        @Query("search") search: String? = null,
        @Query("factory") factory: String? = null,
        @Query("area") area: String? = null,
        @Query("departmentCode") departmentCode: String? = null
    ): Response<ExportAssetsResponse>

    // Extra scanned
    @GET("inventory-sheets/{sheetId}/extra-scanned")
    suspend fun getExtraScanned(
        @Path("sheetId") sheetId: String,
        @Query("search") search: String? = null,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 10
    ): Response<ExtraScannedResponse>

    @DELETE("inventory-sheets/{sheetId}/extra-scanned/{assetId}")
    suspend fun deleteExtraScanned(
        @Path("sheetId") sheetId: String,
        @Path("assetId") assetId: String
    ): Response<DeleteResponse>

    @DELETE("inventory-sheets/{sheetId}/extra-scanned")
    suspend fun deleteAllExtraScanned(
        @Path("sheetId") sheetId: String
    ): Response<DeleteResponse>

    // Batch EPC check
    @POST("inventory-checks/batch-by-epc")
    suspend fun batchCheckByEpc(
        @Body request: BatchEpcRequest
    ): Response<BatchEpcResponse>
    
    // Inventory Sheets
    @GET("inventory-sheets")
    suspend fun getSheets(): Response<List<InventorySheet>>
    
    @GET("inventory-sheets/search")
    suspend fun searchSheets(
        @Query("factory") factory: String? = null,
        @Query("fromDate") fromDate: String? = null,
        @Query("toDate") toDate: String? = null,
        @Query("keyword") keyword: String? = null
    ): Response<List<InventorySheet>>
    
    @GET("inventory-sheets/{id}")
    suspend fun getSheetById(@Path("id") id: String): Response<InventorySheet>
    
    @POST("inventory-sheets")
    suspend fun createSheet(@Body sheet: CreateSheetRequest): Response<InventorySheet>
    
    @PATCH("inventory-sheets/{id}/lock")
    suspend fun lockSheet(@Path("id") id: String): Response<LockSheetResponse>
    
    @PATCH("inventory-sheets/{id}/unlock")
    suspend fun unlockSheet(@Path("id") id: String): Response<UnlockSheetResponse>
    
    @DELETE("inventory-sheets/{id}")
    suspend fun deleteSheet(@Path("id") id: String): Response<DeleteResponse>
    
    @GET("inventory-sheets/{sheetId}/summary")
    suspend fun getSheetSummary(@Path("sheetId") sheetId: String): Response<SheetSummary>
    
    @GET("inventory-sheets/{sheetId}/assets")
    suspend fun getSheetAssets(
        @Path("sheetId") sheetId: String,
        @Query("search") search: String? = null,
        @Query("status") status: String? = null, // "checked" | "unchecked"
        @Query("onlyUnchecked") onlyUnchecked: Int? = null, // 1
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 10
    ): Response<SheetAssetsResponse>
    
    @GET("inventory-sheets/{sheetId}/assets/grouped")
    suspend fun getSheetAssetsGrouped(
        @Path("sheetId") sheetId: String,
        @Query("search") search: String? = null
    ): Response<SheetAssetsGrouped>
    
    // Inventory Checks
    @POST("inventory-checks")
    suspend fun updateCheck(@Body check: UpdateCheckRequest): Response<InventoryCheck>
    
    // Users
    @GET("users")
    suspend fun getAllUsers(): Response<List<com.assetinventory.data.models.User>>
}

data class CreateSheetRequest(
    val sheetCode: String,
    val name: String,
    val factoryShortName: String,
    val areas: List<String>? = null,
    val departments: List<String>? = null,
    val createdBy: String? = null,
    val note: String? = null,
    val assignments: List<SheetAssignmentRequest>? = null
)

data class SheetAssignmentRequest(
    val userId: String,
    val areas: List<String>,
    val departments: List<String>
)

data class UpdateCheckRequest(
    val sheetId: String,
    val assetId: String,
    val checked: Boolean,
    val checkedBy: String? = null
)

data class LockSheetResponse(
    val message: String,
    val sheet: InventorySheet
)

data class UnlockSheetResponse(
    val message: String,
    val sheet: InventorySheet
)

data class DeleteResponse(
    val message: String
)

data class ExportAssetsResponse(
    val assets: List<Asset>,
    val total: Int
)

data class BatchEpcRequest(
    val sheetId: String,
    val epcList: List<String>,
    val checked: Boolean = true,
    val checkedBy: String? = null
)

data class BatchEpcResult(
    val epc: String,
    val assetId: String? = null,
    val assetCode: String? = null,
    val assetName: String? = null,
    val success: Boolean,
    val type: String? = null,
    val message: String? = null
)

data class BatchEpcResponse(
    val success: Int,
    val failed: Int,
    val extraScanned: Int? = 0,
    val total: Int,
    val results: List<BatchEpcResult>
)

data class LoginRequest(
    val username: String,
    val password: String
)

data class RegisterRequest(
    val username: String,
    val password: String,
    val fullName: String,
    val role: String
)

