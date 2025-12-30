package com.assetinventory.data.models

data class InventoryCheck(
    val _id: String? = null,
    val sheetId: String,
    val assetId: String,
    val checked: Boolean = false,
    val checkedBy: String? = null,
    val checkedAt: String? = null,
    val note: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null
)







































































































