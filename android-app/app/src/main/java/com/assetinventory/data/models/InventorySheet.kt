package com.assetinventory.data.models

data class InventorySheet(
    val _id: String? = null,
    val sheetCode: String,
    val name: String,
    val factoryShortName: String,
    val areas: List<String>? = null,
    val departments: List<String>? = null,
    val status: String = "in_progress", // "in_progress" | "locked"
    val createdBy: String? = null,
    val note: String? = null,
    val startDate: String? = null,
    val endDate: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null,
    val isDeleted: Boolean = false,
    val assignments: List<SheetAssignment>? = null // Phân công kiểm kê
)

data class SheetAssignment(
    val userId: String,
    val username: String,
    val fullName: String? = null,
    val areas: List<String>? = null,
    val departments: List<String>? = null,
    val assignedBy: String? = null,
    val assignedAt: String? = null
)


































